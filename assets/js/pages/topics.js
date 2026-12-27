import { el, resultCard, setupTool } from '../common.js';
import { generate } from '../engine/index.js';

setupTool({
  validate: (p) => (p.keyword ? '' : '请先填写关键词。'),
  async build(params, round) {
    const list = await generate('topics', params, round);
    const asText = (t) => [`选题：${t.title}`, `切入角度：${t.angle}，${t.why}`, '内容提纲：', ...t.outline.map((s, i) => `${i + 1}. ${s}`), ...t.tips].join('\n');
    const note = list.find((t) => t.batchNote)?.batchNote;
    return {
      nodes: [
        ...(note ? [el('p', { class: 'note' }, note)] : []),
        ...list.map((t) => resultCard(t.title, asText(t),
          el('span', { class: 'tag' }, t.angle),
          el('p', {}, t.why),
          el('ol', {}, t.outline.map((s) => el('li', {}, s))),
          el('div', { class: 'shot' }, t.tips.map((s) => el('div', {}, s))))),
      ],
      text: list.map(asText).join('\n\n'),
    };
  },
});
