import { batch, fill, hash, length } from './util.js';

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
const SLOTS = ['最重要的一点是什么？为什么？', '具体怎么做？说出步骤、用量或时间', '容易做错的地方和正确做法', '一个你亲身遇到的例子', '效果怎么判断？展示结果', '什么情况下不适用', '需要准备的东西和花费', '给新手的一条建议'];
const SHOTS = ['中景：人物正对镜头讲这一点', '特写：手部操作或关键物品', '俯拍：完整步骤过程', '对比画面：左右或前后', '屏幕录制或图示，配大字关键词', '近景：展示细节，停留 2 秒', '跟拍：在实际场景里走一遍', '结果展示：成品或数据截图'];
const OPEN_SHOTS = ['先放结果画面 1 秒，再切人物近景', '人物近景开口，屏幕打出主题大字', '拍问题现场，镜头快速推近'];

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function parsePoints(text) {
  return String(text || '').split('\n').map((s) => s.replace(/^\s*(?:\d+(?:[、)）]|\.(?!\d))|[-•·*])\s*/, '').trim()).filter(Boolean);
}

export function script({ theme, points, duration, style, platform }, round = 0) {
  const { sec, parts, max } = DURATIONS[duration] || DURATIONS['60秒'];
  const s = STYLES[style] || STYLES.干货讲解;
  const all = parsePoints(points);
  const own = all.slice(0, max);
  const count = own.length || parts;
  const seed = hash([theme, duration, style, platform].join('|'));
  const pick = (list, offset) => batch(list, seed + offset, round, 1)[0];
  const shots = batch(SHOTS, seed + 3, round, SHOTS.length);
  // 短视频没有时间念长结束语
  const end = sec < 60 ? '' : platform === 'B站' ? '觉得有帮助可以投币收藏。' : platform === '小红书' ? '记得收藏，方便下次翻。' : '';
  const close = sec < 30 ? fill(pick(['就讲到这。', '先收藏再试。', '有问题评论区见。'], 4), {}) : fill(pick(s.close, 4), { t: theme }) + end;

  const sections = [{ name: '开场', say: fill(pick(s.open, 1), { t: theme }), shot: pick(OPEN_SHOTS, 2) }];
  for (let i = 0; i < count; i++) {
    const lead = count === 1 ? '' : s.lead[i];
    let body = `【要点${i + 1}：${SLOTS[i]}】`;
    if (own[i]) {
      body = own[i].replace(/[，,、；;：:。.\s]+$/, '');
      if (!/[！？!?]$/.test(body)) body += '。';
    }
    sections.push({ name: `正文 ${i + 1}`, say: lead + body, shot: shots[i % shots.length] });
  }
  sections.push({ name: '结尾', say: close, shot: '人物近景收尾，屏幕保留要点清单' });

  // 按每段字数分配时间，每段至少 1 秒
  const weights = sections.map((x) => Math.max(length(x.say), 8));
  const total = weights.reduce((a, b) => a + b, 0);
  let used = 0, from = 0;
  sections.forEach((x, i) => {
    used += weights[i];
    const to = Math.min(Math.max(Math.round((used / total) * sec), from + 1), sec - (sections.length - 1 - i));
    x.from = from;
    x.to = to;
    from = to;
  });

  const voice = sections.map((x) => x.say).join('\n');
  const spoken = length(voice.replace(/【[^】]*】/g, '').replace(/\s/g, ''));
  const room = Math.round(sec * CHARS_PER_SECOND);
  const blanks = own.length ? 0 : count;
  let advice = `按每秒约 ${CHARS_PER_SECOND} 个字估算，${duration}大约能讲 ${room} 字，现有口播 ${spoken} 字。`;
  if (spoken > room) advice += '内容偏长，建议删减要点或换更长的时长。';
  else if (blanks) advice += `请把 ${blanks} 处【】换成你的内容。`;
  else if (spoken < room * 0.7) advice += `还可以补充约 ${room - spoken} 字的例子或细节。`;
  if (all.length > own.length) advice = `${duration}最多放 ${max} 个要点，后面的 ${all.length - own.length} 个没有放进脚本。${advice}`;
  return { sections: sections.map((x) => ({ ...x, time: `${clock(x.from)} - ${clock(x.to)}` })), voice, advice };
}
