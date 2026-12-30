/** Every colour in the game. Ramps run dark to light. Nothing on the canvas may use a colour that is not here. */
export const RAMPS = {
  night: ['#0d0b1a', '#171430', '#221d47', '#322a63', '#4a3f86', '#6c62ab', '#9b94cf', '#cfcaec'],
  gold: ['#2e1020', '#5e1f2b', '#a33a2a', '#d9652f', '#f2a03f', '#f9cf6e', '#fff1b8'],
  moss: ['#101c1f', '#1b352d', '#2f5539', '#54804a', '#8bab5b', '#c9d888'],
  ice: ['#122238', '#1d4560', '#2f7a8c', '#57b3b3', '#a3e3d6', '#ebfcf3'],
  rose: ['#241030', '#4a1d4c', '#7d2f6b', '#b84c86', '#e688a6', '#ffcdd0'],
  skin: ['#3b2233', '#6b4048', '#a56d5c', '#d9a17c', '#f3cfa6', '#fff0d8'],
  tan: ['#2f1a26', '#54303a', '#8a5145', '#b97a54', '#dba878', '#f6d5a2'],
  umber: ['#24141f', '#40232d', '#643a37', '#8c5743', '#b57e5a', '#deb083'],
  deep: ['#1a0f1a', '#2f1a26', '#4a2a30', '#6b4038', '#8f5f4b', '#b98a68'],
  stone: ['#161525', '#28273c', '#404159', '#63657d', '#9396ab', '#c9cbd8'],
  wood: ['#1f131d', '#3b2229', '#633a32', '#93603f', '#c4905a'],
  wax: ['#5a3a42', '#96685a', '#cfa67e', '#f0dcae', '#fff8dc'],
} as const;
export type RampName = keyof typeof RAMPS;

export const INK = RAMPS.night[0];

/** Status colours. Each status also has its own icon shape, so colour is never the only cue. */
export const STATUS_COLOR = {
  burn: RAMPS.gold[4], frost: RAMPS.ice[4], hex: RAMPS.rose[4], ward: RAMPS.night[6], power: RAMPS.gold[5], thorns: RAMPS.moss[4],
} as const;

export const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
export const num = (hex: string): number => parseInt(hex.slice(1), 16);
