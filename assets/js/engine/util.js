// 可复现的随机排序：同样的输入得到同样的结果，“换一批”时轮换到下一组。
export function hash(text) {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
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
/**
 * 从打乱后的列表里取第 round 批、每批 n 个。
 * 修复旧版取模重叠：同一轮次内不重复；池子取完后用新种子重洗，
 * 并通过 batchInfo 告诉调用方“已看完一轮”，而不是悄悄重复。
 */
export function batchInfo(list, seed, round, n) {
  const size = list.length;
  if (!size) return { items: [], cycle: 0, exhausted: false, total: 0 };
  const perCycle = Math.max(1, Math.floor(size / n));
  const cycle = Math.floor(round / perCycle);
  const within = round % perCycle;
  const all = shuffle(list, seed + cycle * 7919);
  const items = all.slice(within * n, within * n + n);
  return { items, cycle, exhausted: cycle > 0, total: size, perCycle };
}
export function batch(list, seed, round, n) {
  return batchInfo(list, seed, round, n).items;
}
export const fill = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
export const length = (text) => [...String(text)].length;
/** 去掉句末标点和空白，用于拼接。 */
export const trimEnd = (text) => String(text || '').replace(/[，,、；;：:。.\s]+$/, '');
