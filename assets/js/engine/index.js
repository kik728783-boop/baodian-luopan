// 生成接口。页面只调用 generate()，以后接入 AI 模型时，
// 用 setProvider() 换成同样形状的实现即可（每个方法接收 params、round，返回相同结构的数据）。
import { topics } from './topics.js';
import { titles } from './titles.js';
import { script } from './script.js';
import { rewrite } from './rewrite.js';

const local = { topics, titles, script, rewrite };
let provider = local;
export function setProvider(next) { provider = { ...local, ...next }; }
export async function generate(tool, params, round = 0) {
  if (!provider[tool]) throw new Error(`unknown tool: ${tool}`);
  return provider[tool](params, round);
}
