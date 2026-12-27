import { copyButton, el, resultCard, setupTool } from '../common.js';
import { generate } from '../engine/index.js';

const line = (text, extra) => el('div', { class: 'line' }, el('div', {}, el('div', { class: 'pre' }, text), extra), copyButton(text));

setupTool({
  validate: (p) => (p.theme ? '' : '请先填写内容主题。'),
  async build(params, round) {
    const r = await generate('titles', params, round);
    const titles = r.titles.map((t) => t.text);
    const count = (t) => el('span', { class: t.over ? 'count over' : 'count' }, t.over ? `${t.length} 字，超过小红书 20 字上限` : `${t.length} 字`);
    return {
      nodes: [
        ...(r.note ? [el('p', { class: 'note' }, r.note)] : []),
        resultCard('标题', titles.join('\n'), r.titles.map((t) => line(t.text, count(t)))),
        resultCard('封面短句', r.covers.join('\n\n'), r.covers.map((c) => line(c))),
        resultCard('开头吸引语', r.hooks.join('\n'), r.hooks.map((h) => line(h))),
      ],
      text: `【标题】\n${titles.join('\n')}\n\n【封面短句】\n${r.covers.join('\n\n')}\n\n【开头吸引语】\n${r.hooks.join('\n')}`,
    };
  },
});
