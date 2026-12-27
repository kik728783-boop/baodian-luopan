import { batch, hash, length } from './util.js';

// 问候语和口头禅后面必须跟标点才删，避免误删“大家好评”这类正文
const FILLER = /^(?:(?:大家好|哈喽[啊呀]?)(?:[，,!！。~～\s]+|$)|(?:嗯+|呃+|那个|就是说|然后呢)[，,])+/;

/** 按中英文句末标点和换行分句，不改动句子本身。 */
export function sentences(text) {
  return (String(text).match(/[^。！？!?；;\n]+[。！？!?；;]*[”"』」）)]*/g) || [])
    .map((s) => s.trim().replace(FILLER, '').trim())
    .filter((s) => /[\p{L}\p{N}]/u.test(s));
}

// 只有能独立成立的提问或提醒句才提到开头；其余情况保持原文顺序。
const standsAlone = (s) => (/[？?]$/.test(s) || /^(千万|记得|注意|别)/.test(s)) && length(s) >= 6 && length(s) <= 40;

const noEnd = (s) => s.replace(/[。；;]+$/, '');
/** 取一个完整的短分句做标题；找不到就返回空，不从中间硬切。 */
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

  // 原文带引号时不调整顺序，以免引语和说话人分开
  const quoted = /["“”『』「」]/.test(source);
  const found = quoted ? -1 : list.findIndex(standsAlone);
  const chosen = found > 0 ? found : 0;
  const hook = list[chosen];
  const rest = list.filter((_, i) => i !== chosen);
  const theme = title || list.map((s) => shortTitle(s, 20)).find(Boolean) || '';
  const words = String(tags || '').split(/[\s,，、#]+/).filter(Boolean).slice(0, 8);
  const hashtags = words.map((w) => `#${w}`).join(' ');
  const join = (parts) => parts.filter(Boolean).join('\n\n');

  const builders = {
    小红书笔记() {
      const marks = pick(XHS_MARKS, 1);
      const groups = [];
      for (let i = 0; i < rest.length; i += 2) groups.push(rest.slice(i, i + 2).join('\n'));
      return join([theme ? `${marks[0]}${theme}` : '', hook, groups.map((g, i) => `${marks[(i + 1) % marks.length]} ${g}`).join('\n\n'), pick(XHS_END, 2), hashtags]);
    },
    抖音口播() {
      // 开头句单独列出，口播部分按停顿拆成短行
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
    return { platform: p, text, length: length(text.replace(/\s/g, '')) };
  });
}
