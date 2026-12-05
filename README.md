# huawan · personal site

**https://huawanrr.github.io/**

个人主页 + 技术笔记。Hugo 自写模板，没有主题依赖。推送到 `main` 后由 GitHub Actions 构建并发布。

- 深色 / 浅色两套配色，单一强调色，等宽字体做点缀
- 首屏是可交互的点阵：鼠标附近的点会被推开、点亮，点击会发出冲击波
- 名字解码动画、本地时钟、滚动渐显、代码一键复制
- 开启“减少动态效果”的系统会自动关掉所有动画
- 无外部字体、无第三方脚本，JS 约 5 KB

## 改内容

所有文字都在 [`hugo.yaml`](hugo.yaml) 的 `params` 里。

| 区块 | 字段 |
| --- | --- |
| 首屏 | `params.hero`（名字、一句话介绍、所在地、时区、学校） |
| 关于 | `params.about`（支持 Markdown）、`params.now` |
| 项目 | `params.projects`（`name / desc / lang / url`） |
| 联系 | `params.contact`（`email` 留空时显示 `link`）、`params.social` |

## 写笔记

在 `content/notes/` 下新建 `文件夹名/index.md`：

```markdown
---
title: "标题"
date: 2026-12-04T20:00:00+08:00
description: "一句话概括。"
tags: ["Python"]
---

正文……
```

图片放在同一文件夹，正文写 `![说明](figure.png)`。超过 400 字的文章自动显示目录，可用 `toc: false` 关闭。

## 本地预览

```bash
hugo server        # http://localhost:1313
hugo --gc --minify # 输出到 public/
```

工作流固定使用 Hugo 0.168.0（extended）。

## 文件结构

```
layouts/
  baseof.html        页面骨架
  home.html          首页
  list.html          笔记列表 / 标签页
  single.html        笔记正文
  404.html
  _partials/         head / header / footer / note-row
assets/css/main.css  全部样式（颜色变量在文件开头）
assets/js/main.js    全部交互
```

改强调色：修改 `main.css` 里的 `--accent` 和 `--dot-accent`。
