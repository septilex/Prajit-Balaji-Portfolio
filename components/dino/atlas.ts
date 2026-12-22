// ─── World atlas metadata ────────────────────────────────────────────────────
// Where each frame sits in /public/sprites/runner/world.webp. One cell is half
// an art pixel (PX / 2). Creatures face left, the way they travel. Frames:
// ground creatures stand, stride, stride; flyers wings up, level, down.
// The individual sprites are kept in docs/dino-sprites.

export interface Frames { w: number; h: number; at: [number, number][] }

export const ATLAS = {
  armoured: { w: 71, h: 45, at: [[325, 1], [398, 1], [1, 72]] },
  barrier: { w: 52, h: 23, at: [[56, 309]] },
  bird: { w: 38, h: 24, at: [[387, 280], [427, 280], [467, 280]] },
  boostPad: { w: 54, h: 20, at: [[176, 309]] },
  boostPlatform: { w: 74, h: 26, at: [[287, 280]] },
  boulder: { w: 36, h: 27, at: [[81, 280]] },
  buzzer: { w: 38, h: 27, at: [[451, 244], [1, 280], [41, 280]] },
  cactusL: { w: 34, h: 37, at: [[446, 204]] },
  cactusM: { w: 25, h: 27, at: [[148, 280]] },
  cactusS: { w: 20, h: 21, at: [[154, 309]] },
  coin: { w: 14, h: 17, at: [[357, 309]] },
  crate: { w: 27, h: 27, at: [[119, 280]] },
  crateStack: { w: 44, h: 29, at: [[311, 244]] },
  crusher: { w: 69, h: 49, at: [[112, 1], [183, 1], [254, 1]] },
  drone: { w: 55, h: 32, at: [[154, 244]] },
  gap: { w: 86, h: 19, at: [[250, 309]] },
  gem: { w: 17, h: 17, at: [[373, 309]] },
  hanging: { w: 71, h: 38, at: [[229, 204]] },
  hawk: { w: 46, h: 37, at: [[302, 204], [350, 204], [398, 204]] },
  heart: { w: 18, h: 16, at: [[392, 309]] },
  ice: { w: 69, h: 41, at: [[72, 119], [143, 119], [214, 119]] },
  laser: { w: 21, h: 32, at: [[250, 244]] },
  log: { w: 54, h: 15, at: [[412, 309]] },
  magma: { w: 69, h: 43, at: [[326, 72], [397, 72], [1, 119]] },
  mine: { w: 30, h: 26, at: [[175, 280]] },
  movingPlatform: { w: 78, h: 26, at: [[207, 280]] },
  platform: { w: 60, h: 29, at: [[357, 244]] },
  portal: { w: 109, h: 69, at: [[1, 1]] },
  ptera: { w: 74, h: 38, at: [[1, 204], [77, 204], [153, 204]] },
  raptor: { w: 49, h: 38, at: [[1, 164], [52, 164], [103, 164]] },
  robo: { w: 63, h: 41, at: [[285, 119], [350, 119], [415, 119]] },
  rockPile: { w: 42, h: 21, at: [[110, 309]] },
  rockSmall: { w: 23, h: 13, at: [[1, 335]] },
  rollingRock: { w: 36, h: 30, at: [[273, 244]] },
  runner: { w: 49, h: 34, at: [[1, 244], [52, 244], [103, 244]] },
  shell: { w: 51, h: 38, at: [[328, 164], [381, 164], [434, 164]] },
  shield: { w: 17, h: 19, at: [[338, 309]] },
  speed: { w: 16, h: 20, at: [[232, 309]] },
  spiked: { w: 56, h: 38, at: [[154, 164], [212, 164], [270, 164]] },
  spikesL: { w: 53, h: 24, at: [[1, 309]] },
  spikesM: { w: 40, h: 14, at: [[468, 309]] },
  spikesS: { w: 34, h: 11, at: [[26, 335]] },
  spikyBall: { w: 30, h: 28, at: [[419, 244]] },
  spring: { w: 22, h: 25, at: [[363, 280]] },
  stego: { w: 82, h: 44, at: [[74, 72], [158, 72], [242, 72]] },
  turret: { w: 37, h: 32, at: [[211, 244]] },
} satisfies Record<string, Frames>;

export type SpriteName = keyof typeof ATLAS;
