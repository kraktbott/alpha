import { Paint } from './paint';
import { INK } from './palette';

/** Hand-drawn 5 x 7 digits for damage numbers, with an ink outline. */
const D: Record<string, string> = {
  '0': '.###. ##.## ##.## ##.## ##.## ##.## .###.',
  '1': '..##. .###. ..##. ..##. ..##. ..##. .####',
  '2': '####. ...## ...## ..##. .##.. ##... #####',
  '3': '####. ...## ...## .###. ...## ...## ####.',
  '4': '...## ..### .#.## #..## ##### ...## ...##',
  '5': '##### ##... ####. ...## ...## ...## ####.',
  '6': '.###. ##... ##... ####. ##.## ##.## .###.',
  '7': '##### ...## ...## ..##. ..##. .##.. .##..',
  '8': '.###. ##.## ##.## .###. ##.## ##.## .###.',
  '9': '.###. ##.## ##.## .#### ...## ...## .###.',
  '+': '..... ..##. ..##. ##### ..##. ..##. .....',
};
export function drawNumber(text: string, color: string, scale = 1): Paint {
  const p = new Paint(([...text].length * 6 + 1) * scale + 1, 9 * scale + 1);
  const lay = (dx: number, dy: number, c: string) => [...text].forEach((ch, i) => {
    const g = D[ch]!.split(' ').join('');
    for (let k = 0; k < 35; k++) if (g[k] === '#') for (let a = 0; a < scale; a++) for (let b = 0; b < scale; b++) p.dot((1 + i * 6 + (k % 5)) * scale + a + dx, (1 + Math.floor(k / 5)) * scale + b + dy, c);
  });
  for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, 1], [1, 1], [-1, -1], [1, -1], [0, 2]] as const) lay(x, y, INK);
  lay(0, 0, color);
  return p;
}
