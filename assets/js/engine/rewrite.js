import { batch, hash, length } from './util.js';

// 多平台格式适配：规则整理（分段/排序/补引导语），不是 AI 语义改写，不换说法、不编造。
const FILLER = /^(?:(?:大家好|哈喽[啊呀]?)(?:[，,!！。~～\s]+|$)|(?:嗯+|呃+|那个|就是说|然后呢)[，,])+/;

export function sentences(text) {
  // 默认保留原文：重复句子可能是用户有意强调，不自动去重删除。
  return (String(text).match(/[^。！？!?；;\n]+[。！？!?；;]*[”"』」）)]*/g) || [])
    .map((s) => s.trim().replace(FILLER, '').trim())
    .filter((s) => /[\p{L}\p{N}]/u.test(s));
}

const standsAlone = (s) => (/[？?]$/.test(s) || /^(千万|记得|注意|别)/.test(s)) && length(s) >= 6 && length(s) <= 40;
const noEnd = (s) => s.replace(/[。；;]+$/, '');
function shortTitle(s, max) {
  const clauses = s.split(/[，。！!？?；;：]|(?<!\d)[,:]|[,:](?!\d|\/\/)/)
    .map((x) => x.replace(/["“”『』「」]/g, '').trim())
    .filter((x) => !/^(我是|大家好|https?)/.test(x));
  return clauses.find((c) => length(c) >= 4 && length(c) <= max) || '';
}

const XHS_MARKS = [['📌', '✅', '💡', '📝'], ['🌿', '👉', '✨', '🔖'], ['🔹', '🔸', '▫️', '▪️']];
const XHS_END = ['你平时是怎么做的？评论区聊聊～', '觉得有用就先收藏，用的时候好找。', '还有想了解的，留言告诉我。'];
const DY_END = ['有用的话点个收藏，别到时候找不到。', '你遇到过这种情况吗？评论区说说。', '关注我，后面接着聊。'];
const SPH_END = ['觉得有用，可以转给需要的朋友。', '你怎么看？欢迎留言交流。', '点个赞，让更多人看到。'];
const BILI_END = ['如果对你有帮助，欢迎点赞、投币、收藏。', '有问题可以发在评论区或弹幕。', '想看哪方面的内容，评论区告诉我。'];

export function rewrite({ source, title, tags, platform }, round = 0) {
  const list = sentences(source);
  if (!list.length) return [];
  const seed = hash(source);
  const pick = (arr, offset) => batch(arr, seed + offset, round, 1)[0];
  const sourceChars = length(String(source).replace(/\s/g, ''));

  // 带引号或含指代词时不调序，避免指代错乱。
  const quoted = /["“”『』「」]/.test(source);
  const referential = /(刚才|上面|这个方法|他说|她说|所以|因此|后来)/.test(source);
  const found = quoted || referential ? -1 : list.findIndex(standsAlone);
  const chosen = found > 0 ? found : 0;
  const hook = list[chosen];
  const rest = list.filter((_, i) => i !== chosen);
  const theme = title || list.map((s) => shortTitle(s, 20)).find(Boolean) || '';
  const words = String(tags || '').split(/[\s,，、#]+/).filter(Boolean).slice(0, 8);
  const hashtags = words.map((w) => `#${w}`).join(' ');
  const join = (parts) => parts.filter(Boolean).join('\n\n');
  // 长文精简版：保持原文顺序提取关键句，不按长度排序、不打乱叙事。
  // 选取依据：首句、末句必留；中间句按信号打分（结论词/数字/含主题或标签词/问句），
  // 取分高的至多3句，最后按原文下标排序输出。重复句不去重。
  let slim = '';
  if (sourceChars > 300 && list.length > 2) {
    const keys = [title, ...words].filter(Boolean);
    const scored = list.slice(1, -1).map((s, i) => {
      let score = 0;
      if (/(所以|因此|结论|最后|总之|记住|建议|关键|重点|其实)/.test(s)) score += 3;
      if (/\d/.test(s)) score += 2;
      if (keys.some((k) => k && s.includes(k))) score += 2;
      if (/[？?]$/.test(s)) score += 1;
      return { s, idx: i + 1, score };
    });
    const picked = scored.filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || a.idx - b.idx).slice(0, 3)
      .sort((a, b) => a.idx - b.idx);
    slim = join([theme, list[0], ...picked.map((x) => x.s), list[list.length - 1]]);
  }

  const builders = {
    小红书笔记() {
      const marks = pick(XHS_MARKS, 1);
      const groups = [];
      for (let i = 0; i < rest.length; i += 2) groups.push(rest.slice(i, i + 2).join('\n'));
      // 标题不与正文首句重复：标题已是首句分句时正文不再重复整句开头由 hook 承担。
      return join([theme ? `${marks[0]}${theme}` : '', hook, groups.map((g, i) => `${marks[(i + 1) % marks.length]} ${g}`).join('\n\n'), pick(XHS_END, 2), hashtags]);
    },
    抖音口播() {
      const lines = rest.flatMap((x) => (length(x) > 22 ? x.split(/(?<=[，：])/) : [x])).map((x) => noEnd(x.replace(/[，,]$/, '')));
      return join([`【开头】${noEnd(hook)}`, lines.length ? `【口播】\n${lines.join('\n')}` : '', `【结尾】${pick(DY_END, 3)}`, hashtags]);
    },
    视频号文案() {
      const short = shortTitle(theme, 16);
      return join([short ? `【短标题】${short}` : '', `【正文】\n${[hook, ...rest].join('\n')}`, pick(SPH_END, 4), hashtags]);
    },
    B站简介() {
      const items = rest.map(noEnd);
      return join([theme ? `本期内容：${theme}` : '', hook, items.length ? `你会看到：\n${items.map((s, i) => `${i + 1}. ${s}`).join('\n')}` : '', pick(BILI_END, 5), words.length ? `标签：${words.join('、')}` : '']);
    },
  };

  return (platform || []).filter((p) => builders[p]).map((p) => {
    const text = builders[p]();
    const chars = length(text.replace(/\s/g, ''));
    let advice = `原文 ${sourceChars} 字，适配后 ${chars} 字。规则整理不换说法，发布前改成自己的话。`;
    if (sourceChars > 300) advice += '原文较长，已附按原文顺序提取的精简版（首句+关键句+结尾句），建议删到平台适合的长度再发。';
    if (p === '抖音口播') advice += `口播约 ${Math.round(chars / 4.5)} 秒。`;
    return { platform: p, text, length: chars, sourceChars, advice, slim };
  });
}
