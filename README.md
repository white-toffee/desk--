# 拾灯客栈

一间本地运行的像素客栈。放灯记下今天的幸福，进门后翻账簿、收集灵感、上台讲愿景、参加挑战或许愿。

## 运行

```sh
npm ci
npm run dev
```

打开终端输出的网址。构建时运行 `npm run build`，随后可以用 `npm run preview` 检查生产包。在同一设备上换端口或换浏览器也会换存档，迁移前请从界面导出 JSON。

## 目录

| 目录 | 内容 |
| --- | --- |
| `src/` | React 界面、模型、IndexedDB 持久化和样式 |
| `server/` | 对话与分镜的本地模型代理 |
| `public/art/` | 客栈场景和图标 PNG |
| `public/music/` | 独立的原创循环音乐，默认静音 |
| `scripts/` | 美术和音乐的生成源文件 |
| `process/` | 设计说明与验收流程 |
| `dist/` | 构建输出，由构建命令生成 |

运行 `python scripts/make_festival.py` 重新生成年节场景与房间插画，运行 `python scripts/make_hostess.py` 重新生成老板娘立绘，运行 `python scripts/make_art.py` 重新生成图标（均需要 Pillow）。重新生成音乐使用 `python scripts/make_music.py`。

## 配置对话和漫画分镜

将 `.env.example` 复制为 `.env.local`，填写兼容 OpenAI Chat Completions 的模型服务地址、模型名称及服务所需的密钥，再重启开发或预览服务。密钥由本地服务端读取。`.env.local` 已加入 Git 忽略规则。
