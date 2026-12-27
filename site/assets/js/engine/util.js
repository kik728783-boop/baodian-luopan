// 可复现的随机排序：同样的输入得到同样的结果，“换一批”时轮换到下一组。
export function hash(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
}
export function shuffle(list, seed) {
  const out = [...list];
  let s = seed || 1;
  for (let i = out.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((s / 4294967296) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
/** 从打乱后的列表里取第 round 批、每批 n 个（循环）。 */
export function batch(list, seed, round, n) {
  const all = shuffle(list, seed);
  return Array.from({ length: Math.min(n, all.length) }, (_, i) => all[(round * n + i) % all.length]);
}
export const fill = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
export const length = (text) => [...text].length;
