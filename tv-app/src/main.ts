import './style.css';
import { createPlayer, wsUrl, type Player, type PlayerStats } from './mse-player';

// M0 spike: one full-screen camera, or the grid. webOS can only show one
// <video> at a time, so the grid is a single "mosaic" stream composed by go2rtc.
// Remote: OK toggles camera ↔ grid, ←/→ cycles cameras. Starts on the grid; browser: ?view=single.

const KEY_LEFT = 37;
const KEY_RIGHT = 39;
const KEY_OK = 13;

const SINGLE = [['cam1'], ['cam2'], ['test']];
const GRID = [['mosaic']];

// On the TV the app runs from file://, so the server must be set at build time.
const server = import.meta.env.VITE_GO2RTC_URL || `http://${location.hostname}:1984`;

const wall = document.getElementById('wall') as HTMLElement;
let grid = !/[?&]view=single\b/.test(location.search);
let index = 0;
let players: Player[] = [];

interface FrameCounters {
  webkitDecodedFrameCount?: number;
  webkitDroppedFrameCount?: number;
}

function render() {
  for (const p of players) p.destroy(); // never keep an off-screen stream alive
  players = [];
  wall.innerHTML = '';
  const sets = grid ? GRID : SINGLE;
  for (const src of sets[index % sets.length]) {
    const tile = document.createElement('div');
    tile.className = 'tile';
    const video = document.createElement('video');
    video.muted = true;
    video.autoplay = true;
    const osd = document.createElement('div');
    osd.className = 'osd';
    tile.appendChild(video);
    tile.appendChild(osd);
    wall.appendChild(tile);

    let last: PlayerStats | null = null;
    let lastBytes = 0;
    const draw = () => {
      if (!last) return;
      const f = video as FrameCounters;
      osd.textContent = [
        `${src}  ${last.state}`,
        `codec ${last.codec || '-'}  ${video.videoWidth}x${video.videoHeight}`,
        `${Math.round((last.bytes - lastBytes) / 2048)} KB/s  reconnects ${last.reconnects}`,
        `frames ${f.webkitDecodedFrameCount ?? '-'} dropped ${f.webkitDroppedFrameCount ?? '-'}`,
      ].join('\n');
      lastBytes = last.bytes;
    };
    const player = createPlayer(video, wsUrl(server, src), (s) => {
      last = s;
      draw();
    });
    const timer = window.setInterval(draw, 2000);
    players.push({
      destroy() {
        window.clearInterval(timer);
        player.destroy();
      },
    });
  }
}

document.addEventListener('keydown', (e) => {
  if (e.keyCode === KEY_OK) {
    grid = !grid;
    index = 0;
  } else if (e.keyCode === KEY_RIGHT) {
    index++;
  } else if (e.keyCode === KEY_LEFT) {
    index += (grid ? GRID : SINGLE).length - 1;
  } else {
    return;
  }
  e.preventDefault();
  render();
});

render();
