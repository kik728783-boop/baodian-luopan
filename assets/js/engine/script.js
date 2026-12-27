import { batch, fill, hash, length, trimEnd } from './util.js';

const DURATIONS = { '15秒': { sec: 15, parts: 1, max: 2 }, '30秒': { sec: 30, parts: 2, max: 3 }, '60秒': { sec: 60, parts: 3, max: 5 }, '3分钟': { sec: 180, parts: 5, max: 8 } };
export const CHARS_PER_SECOND = 4.5;

const STYLES = {
  干货讲解: {
    open: ['{t}，这几步讲清楚。', '想做好{t}？直接看方法。', '关于{t}，今天只讲有用的。'],
    lead: ['第一步，', '接着，', '然后，', '再来，', '另外，', '还有，', '接下来，', '最后一点，'],
    close: ['以上就是{t}的要点，先收藏，用到时翻出来。', '{t}就讲到这，有问题评论区问我。', '挑一条今天就试试，试完回来说说结果。'],
  },
  经历分享: {
    open: ['聊聊我在{t}上的一段经历。', '{t}这件事，我也绕过弯路。', '以前提到{t}，我也没什么头绪。'],
    lead: ['一开始，', '后来，', '再后来，', '接着，', '然后，', '还有，', '到现在，', '回头看，'],
    close: ['这就是我的经历，你呢？评论区聊聊。', '我的做法不一定适合所有人，你可以挑着参考。', '如果你也在做{t}，欢迎说说你的情况。'],
  },
  测评体验: {
    open: ['{t}到底怎么样？看实际情况。', '今天认真看一看{t}。', '{t}值不值得试？边看边说。'],
    lead: ['先看第一项，', '第二项，', '第三项，', '再看细节，', '使用场景上，', '需要注意的是，', '对比来说，', '最后看一项，'],
    close: ['适不适合你，取决于你的需求。想看哪方面对比，留言告诉我。', '以上是{t}的体验要点，做决定前再对照自己的情况。', '{t}先测到这里，你最在意哪一点？'],
  },
  轻松幽默: {
    open: ['{t}，听起来简单，做起来嘛……', '来了来了，今天跟{t}过过招。', '谁还没被{t}难住过呢？'],
    lead: ['先来个开胃的，', '重头戏来了，', '别眨眼，', '敲黑板，', '顺手再送一招，', '你以为完了？', '压箱底的，', '收官这条，'],
    close: ['学会了没？没学会就再看一遍，不收费。', '{t}搞定，奖励自己一下。', '觉得有用就点个赞，让我知道你还醒着。'],
  },
};
// 没填要点时的待填提示：只出现在分段提纲区，绝不进入可复制口播稿。
const SLOTS = ['最重要的一点是什么？为什么？', '具体怎么做？说出步骤、用量或时间', '容易做错的地方和正确做法', '一个你亲身遇到的例子', '效果怎么判断？展示结果', '什么情况下不适用', '需要准备的东西和花费', '给新手的一条建议'];
const SHOTS = ['中景：人物正对镜头讲这一点', '特写：手部操作或关键物品', '俯拍：完整步骤过程', '对比画面：左右或前后', '屏幕录制或图示，配大字关键词', '近景：展示细节，停留 2 秒', '跟拍：在实际场景里走一遍', '结果展示：成品或数据截图'];
const OPEN_SHOTS = ['先放结果画面 1 秒，再切人物近景', '人物近景开口，屏幕打出主题大字', '拍问题现场，镜头快速推近'];
// 要点展开句式：把用户一句话要点组织成“观点+为什么/怎么做”的口播段，不编造事实。
const EXPAND = [
  (p, t) => `${p}。这一步别跳过，${t}成不成都看这里。`,
  (p) => `${p}。照着做的时候慢一点，先确认对了再往下走。`,
  (p) => `${p}。很多人卡就卡在这一步，提前知道能少返工。`,
  (p, t) => `${p}。记住这个顺序，${t}就不会越做越乱。`,
  (p) => `${p}。做完检查一遍，没问题再继续。`,
  (p) => `${p}。这条记不住没关系，先收藏，动手时翻出来对照。`,
];

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function parsePoints(text) {
  return String(text || '').split('\n').map((s) => s.replace(/^\s*(?:\d+(?:[、)）]|\.(?!\d))|[-•·*])\s*/, '').trim()).filter(Boolean);
}

export function script({ theme, points, duration, style, platform }, round = 0) {
  const { sec, parts, max } = DURATIONS[duration] || DURATIONS['60秒'];
  const s = STYLES[style] || STYLES.干货讲解;
  const all = parsePoints(points);
  // 不静默删除：超量要点全部保留进脚本并明确提示偏长，由用户决定删减或加时长。
  const own = all;
  const overflow = Math.max(0, all.length - max);
  const count = own.length || parts;
  const seed = hash([theme, duration, style, platform].join('|'));
  const pick = (list, offset) => batch(list, seed + offset, round, 1)[0];
  const shots = batch(SHOTS, seed + 3, round, SHOTS.length);
  const end = sec < 60 ? '' : platform === 'B站' ? '觉得有帮助可以投币收藏。' : platform === '小红书' ? '记得收藏，方便下次翻。' : '';
  const close = sec < 30 ? pick(['就讲到这。', '先收藏再试。', '有问题评论区见。'], 4) : fill(pick(s.close, 4), { t: theme }) + end;

  const sections = [{ name: '开场', say: fill(pick(s.open, 1), { t: theme }), shot: pick(OPEN_SHOTS, 2), missing: false }];
  const missing = [];
  for (let i = 0; i < count; i++) {
    const lead = count === 1 ? '' : (s.lead[i] || `第${i + 1}点，`);
    if (own[i]) {
      const core = trimEnd(own[i].replace(/^(第一步|接着|然后|最后|首先|其次)[，,、]?\s*/, ''));
      const expanded = length(core) >= 28 ? `${core}。` : EXPAND[i % EXPAND.length](core, theme);
      sections.push({ name: `正文 ${i + 1}`, say: lead + expanded, shot: shots[i % shots.length], missing: false });
    } else {
      // 待填段：say 为空，提示单独放 hint，口播稿和复制文本都不带占位符。
      const hint = `待填要点${i + 1}：${SLOTS[i % SLOTS.length]}`;
      missing.push(hint);
      sections.push({ name: `正文 ${i + 1}（待填）`, say: '', hint, shot: shots[i % shots.length], missing: true });
    }
  }
  sections.push({ name: '结尾', say: close, shot: '人物近景收尾，屏幕保留要点清单', missing: false });

  // 时间轴基于累计字数分配：每段边界=累计字数/语速取整，
  // 各段首尾相接连续，分段时间总和恒等于估算总时长 estSec。
  const spokenOf = (x) => length(x.say.replace(/\s/g, ''));
  const totalChars = sections.reduce((a, x) => a + spokenOf(x), 0);
  const estSec = Math.max(1, Math.round(totalChars / CHARS_PER_SECOND));
  let cumChars = 0;
  let from = 0;
  sections.forEach((x, i) => {
    cumChars += spokenOf(x);
    const to = i === sections.length - 1 ? estSec : Math.round((cumChars / Math.max(1, totalChars)) * estSec);
    x.from = from;
    x.to = Math.max(from, to);
    from = x.to;
  });

  const voice = sections.filter((x) => x.say).map((x) => x.say).join('\n');
  const room = Math.round(sec * CHARS_PER_SECOND);
  const complete = missing.length === 0;
  let advice = `按每秒约 ${CHARS_PER_SECOND} 个字估算，现有口播 ${totalChars} 字，约 ${estSec} 秒；${duration}大约能讲 ${room} 字。`;
  if (!complete) advice += `脚本还不完整：有 ${missing.length} 处要点没填，口播稿里已省略待填段，补上要点后重新生成。`;
  if (overflow) advice += `你填了 ${all.length} 个要点，超过${duration}建议的 ${max} 个，已全部保留没有删除；建议删减要点或换更长时长。`;
  if (totalChars > room) advice += '内容偏长，照着念会超时。';
  else if (complete && totalChars < room * 0.7) advice += `还可以补充约 ${room - totalChars} 字的例子或细节。`;
  return {
    sections: sections.map((x) => ({ ...x, time: x.missing ? '待填，不计时' : `${clock(x.from)} - ${clock(x.to)}` })),
    voice, advice, complete, missing, overflow, totalChars, estSec, room,
  };
}
