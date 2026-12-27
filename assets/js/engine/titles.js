import { batch, batchInfo, fill, hash, length, trimEnd } from './util.js';

const TITLES = {
  干货实用: ['{t}：关键步骤讲清楚', '{t}实用方法，建议收藏', '{t}，动手前看这几步', '一条讲明白：{t}', '{t}的完整思路，分步拆给你', '{t}｜新手也能看懂的做法', '把{t}拆成几步，简单很多', '{t}，先抓住这几个重点', '{t}实操笔记', '想了解{t}？从这里开始', '{t}照着做就行', '{t}从零到上手'],
  提问好奇: ['{t}，你是不是也卡在这一步？', '{t}为什么总做不好？', '{t}到底难在哪？', '同样是{t}，差别出在哪里？', '{t}之前，你想过这个问题吗？', '关于{t}，你的理解对吗？', '{t}真的有那么麻烦吗？', '{t}，还能怎么做？', '{t}，问题出在哪一步？', '{t}，先问自己三个问题', '{t}，你做对了吗？', '{t}的答案可能和你想的不一样'],
  避坑提醒: ['{t}，这几个坑先避开', '{t}别急着开始，先看这条', '{t}容易做错的地方', '关于{t}，别再走弯路', '{t}翻车原因排查', '{t}｜踩坑点提前知道', '做错一步，{t}就白忙了', '{t}前的检查清单', '{t}，这些细节别忽略', '新手碰{t}，先记住这几点', '{t}先别急，看看再说', '{t}最容易忽略的一步'],
  经历分享: ['聊聊{t}这件事', '{t}：一步步记录下来', '{t}这件事，我走过的弯路', '记录一下：{t}', '{t}之后，我改了几个习惯', '边做边学：{t}', '{t}，和我想的不太一样', '{t}，聊聊体会', '{t}手记：过程和结果', '关于{t}，一点个人经验', '{t}，从踩坑到顺手', '我做{t}的真实过程'],
  清单合集: ['{t}清单，一次整理好', '{t}要准备什么？列给你了', '{t}相关要点合集', '收藏版：{t}步骤清单', '{t}，按顺序做这几件事', '{t}｜一页看懂', '{t}常见问题汇总', '{t}的几种做法对照', '把{t}整理成了一张表', '{t}自查清单', '{t}要点全在这', '{t}收藏版合集'],
  轻松口语: ['{t}，其实没那么难啦', '来，一起把{t}搞定', '{t}？交给我慢慢说', '一起试试{t}', '{t}这事儿，咱今天聊透', '别慌，{t}一步步来', '{t}，看完你也能行动起来', '今天不废话，直接{t}', '说好的{t}，来了', '{t}，简单易懂版', '{t}，咱慢慢来', '把{t}说明白'],
};
// 整句主题先抽核心主语再拼句式，不把完整问句硬接后缀（如“…怎么办避坑版”）。
const SENTENCE_TITLES = ['{t}问题出在哪？逐个排查', '{t}，先看这几步', '别再为{t}走弯路', '{t}怎么办？答案在这条里', '{t}，新手先看这个', '{t}一次说清', '{t}照着排查', '{t}，关键在这一步', '{t}，收藏慢慢看', '{t}少走弯路的做法', '{t}实操演示', '{t}，讲透了'];
// 平台策略：抖音钩子前置、B站信息量、小红书短句、视频号平实。
const PLATFORM_TITLES = {
  抖音: ['先别划走，{t}', '{t}，3秒看懂', '还在为{t}发愁？看这条', '{t}，结果先给你看', '一招搞定{t}', '{t}，别再乱试了'],
  B站: ['{t}全流程讲解：原理、步骤与注意事项', '{t}系统整理：从入门到进阶', '{t}深度拆解，附完整对照', '{t}保姆级教程，分章节讲清', '{t}常见问题汇总与解答', '{t}完整记录：过程、结果与复盘'],
  小红书: ['{t}｜收藏版', '{t}抄作业', '{t}避坑版', '{t}新手友好', '{t}一页看懂', '{t}照着做'],
  视频号: ['{t}，说给家人朋友听', '{t}的实用经验分享', '{t}，慢慢讲清楚', '{t}值得收藏', '{t}的真实记录', '{t}，对你有帮助'],
};
// 每风格 12 个尾巴、每批取 4 个，3 批内不重复。
const COVER_TAIL = {
  干货实用: ['照着做', '步骤版', '实操版', '收藏版', '一页看懂', '新手版', '照抄版', '流程图', '重点版', '速记版', '模板版', '清单版'],
  提问好奇: ['差在哪', '卡在哪', '为什么', '做对没', '想过没', '对不对', '难在哪', '错在哪', '值不值', '行不行', '试过没', '听过没'],
  避坑提醒: ['避坑版', '别踩坑', '先看这', '自查版', '避雷版', '别乱试', '先排查', '防翻车', '少走弯路', '提前看', '别急着做', '检查表'],
  经历分享: ['真实记录', '我的弯路', '亲测版', '后来改了', '复盘版', '全过程', '踩坑记', '真实感受', '走过的路', '经验谈', '手记版', '说说体会'],
  清单合集: ['清单版', '一页看懂', '合集版', '自查表', '整理好了', '对照表', '汇总版', '收藏版', '要点版', '全在这', '一表看懂', '备忘录'],
  轻松口语: ['没那么难', '一起搞定', '慢慢来', '懒人版', '别慌版', '试试看', '聊透它', '简单版', '一步步来', '不废话', '交给我', '搞定它'],
};
const HOOKS = ['先别划走，{t}这件事，很多时候问题出在开头。', '如果你正准备{t}，这条看完再动手。', '{t}，我用最直白的话给你讲一遍。', '你有没有发现，一碰到{t}就不知道从哪下手？', '今天只讲一件事：{t}。', '做{t}之前，有几个地方值得先想清楚。', '同样是{t}，细节不同，结果可能差很远。', '这条适合正在为{t}发愁的你。', '直接看重点：{t}，分三步说。', '关于{t}，先问你一个问题：你的目标是什么？', '{t}，先把最容易错的地方避开。', '别急着动手，{t}先看完这条。'];

const isSentence = (t) => /[？?！!]$/.test(t) || /(怎么办|为什么|怎么|如何|吗$|呢$)/.test(t) || length(t) >= 14;
/** 从主题抽核心词做封面：去掉疑问尾巴和虚词，截到 8 字内。 */
function coreWord(theme) {
  let t = trimEnd(theme).replace(/(怎么办|为什么|怎么弄|怎么|如何|吗|呢|教程|方法|技巧)$/, '');
  // 不无条件删「总」：总结/总裁/总预算等正常词保留。仅在封面 8 字截断时，
  // 明确的副词搭配「总换脸/总出错/总卡住」去掉副词「总」，保住核心名词+动词不被截断。
  t = t.replace(/^(新手做|新手|小白|如何|怎么|关于|聊聊)/, '').replace(/(怎么|如何)/g, '').replace(/总(?=换脸|出错|卡住|失败|变样)/g, '');
  const chars = [...t];
  const cut = chars.length > 8 ? chars.slice(0, 8).join('') : t;
  return cut.replace(/[不做厨]$/, '');
}
/** 小红书自动精简：先换短句式，仍超就截核心词+短尾，保证 ≤20 字。 */
function shortenXhs(text, theme, variant = 0) {
  if (length(text) <= 20) return text;
  const core = coreWord(theme);
  const options = [`${core}｜收藏版`, `${core}避坑版`, `${core}抄作业`, `${core}一页看懂`, `${core}新手友好`, `${core}照着做`, `${core}别踩坑`, `${core}实操版`];
  const rotated = [...options.slice(variant % options.length), ...options.slice(0, variant % options.length)];
  return rotated.find((o) => length(o) <= 20) || [...core].slice(0, 20).join('');
}

/** 整句主题抽核心主语：去疑问尾巴和“新手做/如何”等前缀，保留主题含义，截 12 字。 */
function subjectOf(theme) {
  let t = trimEnd(theme).replace(/(怎么办|为什么|怎么弄|怎么解决|怎么|如何|吗|呢)$/, '');
  // 不删「总」：主语保留原意（总换脸/总结/总裁/总预算均完整保留）。
  t = t.replace(/^(新手做|新手|小白|如何|怎么|关于|聊聊)/, '').replace(/(怎么|如何)/g, '');
  const chars = [...t];
  return (chars.length > 12 ? chars.slice(0, 12).join('') : t).replace(/[不做]$/, '') || theme;
}
const DUP_WORDS = ['避坑', '收藏', '新手', '实操', '清单', '一页看懂', '照着做', '别踩坑'];
const hasDupWord = (text) => DUP_WORDS.some((w) => text.split(w).length > 2);

export function titles({ theme, platform, style }, round = 0) {
  const cleanTheme = trimEnd(String(theme || '').trim());
  const seed = hash([cleanTheme, platform, style].join('|'));
  const limit = platform === '小红书' ? 20 : null;
  const sentence = isSentence(cleanTheme);
  const subject = sentence ? subjectOf(cleanTheme) : cleanTheme;
  const base = sentence ? SENTENCE_TITLES : (TITLES[style] || TITLES.干货实用);
  const platformPool = PLATFORM_TITLES[platform] || [];
  // 平台专属 2 条 + 风格池 3 条，平台之间句式真正不同。
  const picked = [
    ...batch(platformPool, seed + 11, round, 2),
    ...batch(base, seed, round, 3),
  ];
  const seen = new Set();
  const list = [];
  const queue = [...picked, ...batch(base, seed + 23, round + 1, 5), ...batch(platformPool, seed + 29, round + 1, 4)];
  for (const tpl of queue) {
    if (list.length >= 5) break;
    let text = fill(tpl, { t: subject });
    if (platform === '小红书') text = shortenXhs(text, cleanTheme, list.length + round * 3);
    if (seen.has(text) || hasDupWord(text)) continue;
    seen.add(text);
    list.push({ text, length: length(text), over: Boolean(limit) && length(text) > limit });
  }
  const core = coreWord(cleanTheme) || cleanTheme;
  const tails = batch(COVER_TAIL[style] || COVER_TAIL.干货实用, seed + 1, round, 4);
  const covers = tails.map((tail, i) => (i < 2 ? `${core}\n${tail}` : `${core}${tail}`));
  const hooks = batch(HOOKS, seed + 2, round, 5).map((h) => fill(h, { t: core }));
  const info = batchInfo(base, seed, round, 3);
  return { titles: list, covers, hooks, limit, exhausted: info.exhausted, note: limit ? '小红书标题已自动精简到 20 字以内。' : '' };
}
