// Minimal go2rtc MSE client for Chromium 53.
// Protocol and buffering approach follow go2rtc's www/video-rtc.js (MIT, AlexxIT),
// which itself can't run here: it needs Custom Elements v1 (Chrome 54+) and
// MediaSource.setLiveSeekableRange (Chrome 62+).

// go2rtc only recognises this exact string as "H.264" (pkg/mp4 MimeH264). The
// real profile comes back in the server's reply, which is what we hand to MSE.
// Video only: audio is out of scope.
export const H264 = 'avc1.640029';

const MAX_QUEUE_BYTES = 8 * 1024 * 1024;
const KEEP_BEHIND_S = 10; // buffer kept behind the playhead
const MAX_LAG_S = 2; // further than this from the live edge → jump
// No bytes for this long → reconnect. Covers the mosaic cold start and a camera
// drop on the server (~13s to rebuild the mosaic); a closed socket is caught
// at once by onclose, so this only handles silent stalls.
const STALL_MS = 30000;

export interface PlayerStats {
  state: string;
  codec: string;
  bytes: number;
  reconnects: number;
}

export interface Player {
  destroy(): void;
}

/** 1s, 2s, 4s… capped at 30s. */
export function backoffDelay(attempt: number): number {
  return Math.min(30000, 1000 * 2 ** attempt);
}

export function wsUrl(server: string, src: string): string {
  return `${server.replace(/^http/, 'ws')}/api/ws?src=${encodeURIComponent(src)}`;
}

export function createPlayer(
  video: HTMLVideoElement,
  url: string,
  onStats: (s: PlayerStats) => void,
): Player {
  const stats: PlayerStats = { state: '', codec: '', bytes: 0, reconnects: 0 };
  let ws: WebSocket | null = null;
  let ms: MediaSource | null = null;
  let sb: SourceBuffer | null = null;
  let queue: ArrayBuffer[] = [];
  let queueBytes = 0;
  let lastData = 0;
  let attempt = 0;
  let retryTimer = 0;
  let destroyed = false;

  const setState = (state: string) => {
    stats.state = state;
    onStats(stats);
  };

  const watchdog = window.setInterval(() => {
    if (ws && lastData && Date.now() - lastData > STALL_MS) fail(`no data for ${STALL_MS / 1000}s`);
  }, 2000);

  function start() {
    setState('connecting');
    const mediaSource = (ms = new MediaSource());
    const objectUrl = URL.createObjectURL(mediaSource);
    mediaSource.addEventListener('sourceopen', () => {
      URL.revokeObjectURL(objectUrl);
      if (ms === mediaSource) openSocket(mediaSource);
    });
    video.src = objectUrl;
  }

  function openSocket(mediaSource: MediaSource) {
    const sock = (ws = new WebSocket(url));
    sock.binaryType = 'arraybuffer';
    sock.onopen = () => {
      lastData = Date.now();
      if (!MediaSource.isTypeSupported(`video/mp4; codecs="${H264}"`)) {
        // Ask anyway: the camera's actual profile may still be decodable.
        console.warn(`[owleye] isTypeSupported(${H264}) = false`);
      }
      sock.send(JSON.stringify({ type: 'mse', value: H264 }));
    };
    sock.onclose = () => fail('socket closed');
    sock.onmessage = (ev: MessageEvent) => {
      if (typeof ev.data !== 'string') {
        const data = ev.data as ArrayBuffer;
        lastData = Date.now();
        if (stats.state !== 'live') {
          // Data is flowing again: reset the backoff. (The video 'playing' event
          // is not a reliable signal on Chromium 53.)
          attempt = 0;
          setState('live');
        }
        stats.bytes += data.byteLength;
        queueBytes += data.byteLength;
        if (queueBytes > MAX_QUEUE_BYTES) return fail('decoder too slow, queue full');
        queue.push(data);
        pump();
        return;
      }
      const msg = JSON.parse(ev.data) as { type: string; value: string };
      if (msg.type !== 'mse') return fail(`server: ${msg.type} ${msg.value}`);
      try {
        sb = mediaSource.addSourceBuffer(msg.value);
      } catch (e) {
        return fail(`addSourceBuffer(${msg.value}): ${e}`);
      }
      sb.addEventListener('updateend', pump);
      sb.addEventListener('error', () => fail('SourceBuffer error'));
      stats.codec = msg.value;
      setState('buffering');
      pump(); // flush fragments that arrived before the SourceBuffer existed
      video.play().catch(() => undefined); // muted video, so autoplay is allowed
    };
  }

  function pump() {
    if (!sb || sb.updating || !ms || ms.readyState !== 'open') return;
    try {
      if (followLiveEdge(sb)) return; // a remove() is running; updateend calls us again
      if (!queue.length) return;
      sb.appendBuffer(queue.length === 1 ? queue[0] : concat(queue, queueBytes));
      queue = [];
      queueBytes = 0;
    } catch (e) {
      fail(`append: ${e}`);
    }
  }

  /** Jumps to the live edge and trims old data. Returns true if it started a remove(). */
  function followLiveEdge(buf: SourceBuffer): boolean {
    const r = buf.buffered;
    if (!r.length) return false;
    const start = r.start(0);
    const end = r.end(r.length - 1);
    // Seek instead of speeding up playback: cheaper and more predictable on weak decoders.
    if (video.currentTime < start || end - video.currentTime > MAX_LAG_S) {
      video.currentTime = Math.max(start, end - 0.5);
    }
    if (video.currentTime - start > KEEP_BEHIND_S + 5) {
      buf.remove(start, video.currentTime - KEEP_BEHIND_S);
      return true;
    }
    return false;
  }

  function teardown() {
    if (ws) {
      ws.onclose = ws.onmessage = ws.onopen = null;
      ws.close();
    }
    ws = ms = sb = null;
    queue = [];
    queueBytes = 0;
    lastData = 0;
    video.removeAttribute('src');
    video.load(); // releases the decoder
  }

  function fail(reason: string) {
    if (destroyed || retryTimer) return;
    console.warn(`[owleye] ${url}: ${reason}`);
    teardown();
    stats.reconnects++;
    const delay = backoffDelay(attempt++);
    setState(`${reason}; retry in ${delay / 1000}s`);
    retryTimer = window.setTimeout(() => {
      retryTimer = 0;
      start();
    }, delay);
  }

  start();

  return {
    destroy() {
      destroyed = true;
      window.clearInterval(watchdog);
      window.clearTimeout(retryTimer);
      teardown();
    },
  };
}

function concat(chunks: ArrayBuffer[], total: number): Uint8Array {
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(new Uint8Array(c), offset);
    offset += c.byteLength;
  }
  return out;
}
