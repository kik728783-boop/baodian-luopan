import { el, resultCard, setupTool } from '../common.js';
import { generate } from '../engine/index.js';

setupTool({
  validate: (p) => (p.theme ? '' : '请先填写视频主题。'),
  async build(params, round) {
    const r = await generate('script', params, round);
    const full = r.sections.map((s) => `[${s.time}] ${s.name}\n口播：${s.say}\n镜头：${s.shot}`).join('\n\n');
    return {
      nodes: [
        el('p', { class: 'note' }, r.advice),
        ...r.sections.map((s) => resultCard(`${s.name} · ${s.time}`, `口播：${s.say}\n镜头：${s.shot}`,
          el('p', { class: 'pre' }, s.say), el('div', { class: 'shot' }, `镜头建议：${s.shot}`))),
        resultCard('完整口播稿', r.voice, el('p', { class: 'pre' }, r.voice)),
      ],
      text: `${full}\n\n【完整口播稿】\n${r.voice}`,
    };
  },
});
