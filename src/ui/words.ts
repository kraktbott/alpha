/** Numbers without end still have to fit on a phone: 9500, 12.3k, 4.56m. */
export function short(n: number): string {
  if (n < 10000) return String(n);
  let i = -1;
  while (n >= 1000 && i < 3) { n /= 1000; i++; }
  if (n >= 1000) { const e = Math.floor(Math.log10(n)); return `${(n / 10 ** e).toFixed(1)}e${e + 12}`; }
  return `${n >= 100 ? Math.floor(n) : (Math.floor(n * 10) / 10).toFixed(1)}${'kmbt'[i]}`;
}
/** Rules text is written for a wizard of ordinary strength. This rewrites the damage, healing and Ward in it for how strong you really are. */
export function scaleText(text: string, might: number): string {
  if (might === 100) return text;
  const up = (n: string) => short(Math.max(1, Math.round((Number(n) * might) / 100)));
  return text.replace(/\b(for|plus|[Hh]eal|Lose) (\d+)(?!\d| for each \{ward\})/g, (_, w: string, n: string) => `${w} ${up(n)}`).replace(/(\d+) \{ward\}/g, (_, n: string) => `${up(n)} {ward}`);
}
/** Rules text speaks to whoever casts it. This turns it around for the one it is aimed at. */
export function fromThem(text: string): string {
  return text.replace(/\byou (have|cast)\b/g, 'they $1').replace(/\bYour\b/g, 'Their').replace(/\byour\b/g, 'their').replace(/\bthe foe\b/g, 'you')
    .replace(/\b([Gg]ive|[Hh]it|[Gg]ain|[Ll]ose|[Hh]eal|[Tt]ake)\b/g, '$1s');
}
