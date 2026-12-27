# 爆点罗盘

面向抖音、小红书、视频号、B站创作者的内容创作助手。纯静态网站，打开即用：
选题灵感、标题与封面文案、短视频脚本、多平台内容改写。

当前版本用本地模板和规则生成内容，不接入 AI、不读取平台热点、不上传用户输入。

## 目录

| 路径 | 内容 |
| --- | --- |
| `site/*.html` | 页面 |
| `site/assets/style.css` | 全站样式 |
| `site/assets/js/common.js` | 导航、复制、表单流程 |
| `site/assets/js/engine/` | 生成逻辑和模板；`index.js` 是以后接 AI 的接口 |
| `site/assets/js/pages/` | 各工具页面 |
| `tests/` | 逻辑测试 |
| `legacy/` | 原项目的接口转发代码，不部署 |
| `wrangler.jsonc` | Cloudflare 部署配置 |

## 本地运行和测试

```bash
python3 -m http.server 8766 -d site   # 打开 http://127.0.0.1:8766
npm test                              # 需要 Node.js，无需安装依赖
```

## 增加内容

改模板直接编辑 `engine/` 下对应文件。接入 AI 时实现同样返回结构的方法，
再调用 `setProvider()`；密钥只能放在服务器端，并同步更新页面上的隐私说明。

## 来源与许可证

基于 [viral-topic-distill](https://github.com/lonely-dance-lab/viral-topic-distill) 改造。
原版权归 lonely-dance-lab，按 MIT 许可证使用，见 `LICENSE`。
