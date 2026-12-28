# 柴佳丽 BAILU · AI 产品经理 · 深圳

[打开作品集](https://bailu-04.github.io/) · [GitHub 主页](https://github.com/BAILU-04)

首页展示七个项目、四个工具和六篇设计笔记。先看 [CinePilot](https://bailu-04.github.io/#case-cinepilot) 的字幕改稿、[MioBot](https://bailu-04.github.io/#case-miobot) 的偏好管理和 [Mosslume](https://bailu-04.github.io/#case-mosslume) 的营地协作，也可以直接试玩[暮钟食堂](https://bailu-04.github.io/duskbell-tavern/)。

首屏用四张预置分镜演示字幕编辑。播放或拖动时间轴，选择「改字幕」，输入新文字并点击「完成」。字幕只在当前页面生效，支持逐条恢复。这个演示不会发起生成任务或导出视频。实际的 5 秒样片测试见 [CinePilot 验证记录](https://github.com/BAILU-04/CinePilot/blob/main/docs/verification.md)。

点击项目截图可阅读案例，CinePilot 支持切换剪辑时间轴与节点画布。切换项目时地址同步更新，点击「复制链接」即可分享当前案例。快捷搜索支持查找作品、工具和笔记正文。

## 键盘操作

| 按键 | 操作 |
| --- | --- |
| 1 至 5 | 前往概览、项目案例、工具箱、设计笔记或联系我 |
| D | 切换浅色和深色 |
| / 或 ⌘ K、Ctrl K | 打开快捷搜索 |
| ↑ ↓、回车 | 在搜索结果中选择并打开 |
| ← → | 在当前筛选结果或工具中切换预览，聚焦时间轴时切换分镜 |
| Esc | 关闭预览、搜索、导航菜单或取消改字幕 |

## 本地预览

在仓库根目录运行以下命令，然后打开 [本地页面](http://127.0.0.1:4211/)。

```sh
python3 -m http.server 4211 --bind 127.0.0.1
```

GitHub Pages 直接发布静态文件，无需构建。项目与文档链接在 `index.html` 中，截图及其[来源说明](assets/README.md)在 `assets/` 下。调整作品时请同步更新筛选计数。

`styles.css` 负责响应式布局、主题和减少动态效果设置。导航、预览、筛选和搜索使用 `app.js`，禁用 JavaScript 时仍可访问所有项目、截图和设计文档。
