import { el, resultCard, setupTool } from '../common.js';
import { generate } from '../engine/index.js';

setupTool({
  validate: (p) => (p.theme ? '' : '请先填写视频主题。'),
  async build(params, round) {
    const r = await generate('script', params, round);
    const full = r.sections.map((s) => s.missing
      ? `[待填] ${s.name}\n提示：${s.hint}\n镜头：${s.shot}`
      : `[${s.time}] ${s.name}\n口播：${s.say}\n镜头：${s.shot}`).join('\n\n');
    return {
      nodes: [
        el('p', { class: 'note' }, r.advice),
        ...r.sections.map((s) => resultCard(`${s.name} · ${s.time}`,
          s.missing ? `（待填，不可直接复制念）${s.hint}` : `口播：${s.say}\n镜头：${s.shot}`,
          el('p', { class: 'pre' }, s.missing ? `待填：${s.hint}` : s.say),
          el('div', { class: 'shot' }, `镜头建议：${s.shot}`))),
        resultCard(r.complete ? '完整口播稿' : '口播稿（不完整，待填段已省略）', r.voice, el('p', { class: 'pre' }, r.voice)),
      ],
      text: `${full}\n\n【口播稿${r.complete ? '' : '（不完整）'}】\n${r.voice}`,
    };
  },
});
