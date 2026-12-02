import { describe, expect, it } from 'vitest';
import { backoffDelay, wsUrl } from './mse-player';

describe('backoffDelay', () => {
  it('doubles from 1s and caps at 30s', () => {
    expect([0, 1, 2, 3, 4, 5, 10].map(backoffDelay)).toEqual([
      1000, 2000, 4000, 8000, 16000, 30000, 30000,
    ]);
  });
});

describe('wsUrl', () => {
  it('maps http(s) to ws(s) and encodes the source', () => {
    expect(wsUrl('http://10.0.0.2:1984', 'cam 1')).toBe('ws://10.0.0.2:1984/api/ws?src=cam%201');
    expect(wsUrl('https://h', 'cam1')).toBe('wss://h/api/ws?src=cam1');
  });
});
