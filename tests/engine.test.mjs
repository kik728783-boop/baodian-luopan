import test from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../site/assets/js/engine/index.js';
import { sentences } from '../site/assets/js/engine/rewrite.js';

const domains = ['美食', '数码', '职场', '知识科普', '生活', '教育', '其他'];
const platforms = ['抖音', '小红书', '视频号', 'B站'];
const styles = ['干货实用', '提问好奇', '避坑提醒', '经历分享', '清单合集', '轻松口语'];
const clean = (v) => assert.doesNotMatch(JSON.stringify(v), /undefined|NaN|\{[a-z]\}|\[object/);

test('选题：所有领域和平台都给出 6 个不重复的选题，换一批会变', async () => {
  for (const domain of domains) for (const platform of platforms) {
    const p = { domain, keyword: '收纳', platform, audience: '不限', custom: '' };
    const a = await generate('topics', p, 0), b = await generate('topics', p, 1);
    assert.equal(a.length, 6);
    assert.equal(new Set(a.map((t) => t.title)).size, 6);
    assert.notDeepEqual(a.map((t) => t.title), b.map((t) => t.title));
    assert.deepEqual(a, await generate('topics', p, 0));
    clean([a, b]);
  }
});

test('标题：所有平台和风格', async () => {
  for (const platform of platforms) for (const style of styles) {
    const r = await generate('titles', { theme: '空气炸锅做鸡翅', platform, style }, 0);
    assert.equal(r.titles.length, 5); assert.equal(r.covers.length, 4); assert.equal(r.hooks.length, 5);
    assert.equal(new Set(r.titles.map((t) => t.text)).size, 5);
    for (const t of r.titles) assert.equal(t.over, platform === '小红书' && t.length > 20);
    assert.notDeepEqual(r, await generate('titles', { theme: '空气炸锅做鸡翅', platform, style }, 1));
    clean(r);
  }
});

test('脚本：时间连续、总长正确、要点全部保留', async () => {
  for (const [duration, sec] of [['15秒', 15], ['30秒', 30], ['60秒', 60], ['3分钟', 180]])
    for (const style of ['干货讲解', '经历分享', '测评体验', '轻松幽默'])
      for (const points of ['', '1. 先分区\n- 装挂杆', Array.from({ length: 10 }, (_, i) => `要点内容${i}`).join('\n')]) {
        const r = await generate('script', { theme: '厨房收纳', points, duration, style, platform: '抖音' }, 0);
        assert.equal(r.sections[0].from, 0);
        assert.equal(r.sections.at(-1).to, sec);
        r.sections.forEach((s, i) => { assert.ok(s.to > s.from); if (i) assert.equal(s.from, r.sections[i - 1].to); });
        if (points.startsWith('1.')) { assert.match(r.voice, /先分区。/); assert.match(r.voice, /装挂杆。/); }
        clean(r);
      }
});

const source = '大家好，今天聊聊出租屋厨房收纳。台面小的话，先把不常用的电器收起来。墙面可以装免打孔挂杆，锅铲和勺子都能挂上去。千万别买一堆收纳盒再想怎么用，先量尺寸！水槽下面放两层架子，清洁用品就不乱了。';

test('改写：四个平台都保留原文信息', async () => {
  const list = await generate('rewrite', { source, title: '', tags: '收纳 租房', platform: ['小红书笔记', '抖音口播', '视频号文案', 'B站简介'] }, 0);
  assert.equal(list.length, 4);
  for (const r of list) for (const word of ['电器', '挂杆', '量尺寸', '架子']) assert.ok(r.text.includes(word), `${r.platform} 缺少 ${word}`);
  assert.ok(!list[0].text.includes('大家好'));
  clean(list);
});

test('改写：边界输入', async () => {
  assert.deepEqual(sentences('。。。！！'), []);
  const [one] = await generate('rewrite', { source: '这是一段没有任何标点符号但是超过二十个字的原始内容测试', platform: ['抖音口播'] }, 0);
  assert.ok(one.text.includes('原始内容测试'));
  assert.match((await generate('rewrite', { source: '价格是3.5元一个，适合学生党使用，推荐给大家试试看。', platform: ['视频号文案'] }, 0))[0].text, /3\.5元/);
});

test('回归：要点里的小数、时间、网址和问候语不被改坏', async () => {
  const s = await generate('script', { theme: '挂钩', points: '6.5元的挂钩很好用，\n1. 打开设置\n2.4G和5G要分开', duration: '60秒', style: '干货讲解', platform: '抖音' }, 0);
  for (const w of ['6.5元的挂钩很好用。', '打开设置。', '2.4G和5G要分开。']) assert.ok(s.voice.includes(w), w);
  const src = '大家好评不断的这款锅，每天早上9:00上架，价格1,200元，详情看 https://example.com/a 页面。';
  const out = await generate('rewrite', { source: src, platform: ['小红书笔记', '抖音口播', '视频号文案', 'B站简介'] }, 0);
  for (const r of out) { assert.ok(r.text.includes('大家好评')); assert.ok(r.text.includes('9:00')); assert.ok(r.text.includes('https://example.com/a')); }
  const lines = await generate('rewrite', { source: '温度180度\n时间15分钟\n中途翻面\n其实火候最关键', platform: ['小红书笔记'] }, 0);
  assert.ok(!lines[0].text.includes('温度180度时间'));
});

test('脚本：要点超过时长上限时明确提示', async () => {
  const r = await generate('script', { theme: '收纳', points: 'a\nb\nc\nd', duration: '15秒', style: '轻松幽默', platform: 'B站' }, 0);
  assert.match(r.advice, /最多放 2 个要点/);
});
