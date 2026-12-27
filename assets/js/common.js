// 全站公共部分：导航、页脚、复制、表单和结果渲染。
export const WECHAT = 'yishijiedejianshang7';
const page = typeof document !== 'undefined' ? document.body.dataset.page : '';
const NAV = [['index', '首页', '首页'], ['topics', '选题', '选题灵感'], ['titles', '标题', '标题封面'], ['script', '脚本', '视频脚本'], ['rewrite', '改写', '内容改写']];
const href = (p) => (p === 'index' ? 'index.html' : `${p}.html`);

/** 创建元素。文字一律走 textContent，用户输入不会被当成 HTML。 */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'onclick') node.addEventListener('click', v);
    else if (k === 'class') node.className = v;
    else node.setAttribute(k, v);
  }
  node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

function link(p, label, cls = '') {
  const a = el('a', { href: href(p), class: cls }, label);
  if (p === page) a.setAttribute('aria-current', 'page');
  return a;
}

let toastTimer;
function toast(text) {
  document.querySelector('.toast')?.remove();
  const t = el('div', { class: 'toast', role: 'status' }, text);
  document.body.append(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.remove(), 1800);
}

export async function copyText(text) {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch {
    // 部分手机内置浏览器不支持 clipboard API
    const box = el('textarea', { readonly: '', class: 'offscreen' });
    box.value = text;
    document.body.append(box);
    box.select();
    box.setSelectionRange(0, text.length);
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    box.remove();
  }
  toast(ok ? '已复制' : '复制失败，请长按文字复制');
  return ok;
}

export const copyButton = (text, label = '复制') => el('button', { type: 'button', class: 'btn small', onclick: () => copyText(text) }, label);

export function resultCard(title, text, ...body) {
  return el('article', { class: 'card' }, el('div', { class: 'result-head' }, el('h3', {}, title), copyButton(text)), ...body);
}

/**
 * 工具页通用流程：读表单 → 校验 → 生成 → 渲染。
 * build(params, round) 返回 { nodes, text }。
 */
export function setupTool({ validate, build }) {
  const $ = (id) => document.getElementById(id);
  const form = $('form');
  let params = null, round = 0, allText = '';
  const read = () => {
    const data = new FormData(form), out = {};
    for (const key of new Set([...form.elements].map((e) => e.name).filter(Boolean))) {
      const many = form.querySelector(`[name="${key}"]`).type === 'checkbox';
      out[key] = many ? data.getAll(key) : String(data.get(key) ?? '').trim();
    }
    return out;
  };
  const run = async () => {
    try {
      const { nodes, text } = await build(params, round);
      $('output').replaceChildren(...nodes);
      $('toolbar').hidden = false;
      allText = text;
    } catch (err) {
      console.error(err);
      toast('生成失败，请刷新页面再试');
    }
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const next = read();
    const problem = validate(next);
    $('error').hidden = !problem;
    $('error').textContent = problem || '';
    if (problem) return;
    round = JSON.stringify(next) === JSON.stringify(params) ? round + 1 : 0;
    params = next;
    await run();
    $('toolbar').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('again').addEventListener('click', async () => { round += 1; await run(); toast('已换一批'); });
  $('copy-all').addEventListener('click', () => copyText(allText));
}

// 百度统计：只在正式网址上加载，本地预览和测试不计数。换域名时同步修改这里。
const STATS_HOST = 'kik728783-boop.github.io';
if (page && location.hostname === STATS_HOST) {
  window._hmt = window._hmt || [];
  document.head.append(el('script', { src: 'https://hm.baidu.com/hm.js?70d7baf9646f255f902cda7cd3f8430b', async: '' }));
}

if (page) {
  document.getElementById('site-header').append(
    el('div', { class: 'top' }, el('div', { class: 'wrap' },
      el('a', { class: 'brand', href: 'index.html' }, el('img', { src: page === '404' ? '/assets/favicon.svg' : 'assets/favicon.svg', alt: '' }), '爆点罗盘'),
      el('nav', { 'aria-label': '主导航' }, NAV.slice(1).map(([p, , long]) => link(p, long, 't')), link('guide', '创作指南'), link('about', '关于我们')))));
  // 首页和关于页显示联系方式
  for (const box of document.querySelectorAll('[data-contact]')) {
    box.append(el('h3', {}, '联系我'), el('p', {}, '有问题或建议，欢迎加微信：', el('strong', {}, WECHAT)), copyButton(WECHAT, '复制微信号'));
  }
  document.getElementById('site-footer').append(
    el('p', { class: 'foot' }, '爆点罗盘 · 内容由模板生成，发布前请核对 · ', el('a', { href: 'about.html' }, '隐私与开源说明')));
  document.body.append(el('nav', { class: 'tabs', 'aria-label': '工具导航' }, NAV.map(([p, short]) => link(p, short))));
}
