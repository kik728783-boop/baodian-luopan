import { el, resultCard, setupTool } from '../common.js';
import { generate } from '../engine/index.js';

setupTool({
  validate(p) {
    if ([...p.source].length < 20) return '原始内容至少需要 20 个字。';
    if (!p.platform.length) return '请至少选择一个目标平台。';
    return '';
  },
  async build(params, round) {
    const list = await generate('rewrite', params, round);
    if (!list.length) return { nodes: [el('p', { class: 'empty' }, '原文里没有可处理的文字，请换一段内容。')], text: '' };
    return {
      nodes: [
        el('p', { class: 'note' }, '这是规则整理（分段、排序、补引导语），不是 AI 语义改写，不会换说法。'),
        ...list.map((r) => resultCard(r.platform, r.text,
          el('span', { class: 'tag' }, `${r.length} 字`),
          el('p', { class: 'note' }, r.advice),
          el('p', { class: 'pre' }, r.text),
          ...(r.slim ? [el('div', { class: 'shot' }, `精简版结构：\n${r.slim}`)] : []))),
      ],
      text: list.map((r) => `===== ${r.platform}（${r.length}字） =====\n${r.text}${r.slim ? `\n\n【精简版结构】\n${r.slim}` : ''}`).join('\n\n'),
    };
  },
});
