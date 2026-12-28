# 柴佳丽 BAILU · AI 产品经理 · 深圳

[打开作品集](https://bailu-04.github.io/) · [GitHub 主页](https://github.com/BAILU-04)

作品集收录六个项目、四个工具和六篇[设计笔记](https://bailu-04.github.io/#notes)。首页可切换四个交互案例，打开详情后可以继续刚才的操作，也能切换到实机截图。

| 案例 | 体验方式 |
| --- | --- |
| [CinePilot](https://bailu-04.github.io/#case-cinepilot) | 跟着《海岸列车》的逐镜提示试改字幕、预览和恢复原句。打开[《午后的窗边》](https://bailu-04.github.io/#case-cinepilot/window)，定位到字幕出现和消失的时刻。 |
| [MioBot](https://bailu-04.github.io/#case-miobot) | 从桌面端的记忆卡片切到手机，查看同一位助手的偏好、提醒和重连后的对话。 |
| [AIPM Workbench](https://bailu-04.github.io/#case-aipm) | 从产品开发入口查看「访谈纪要助手」的六个阶段，或进入 Blueprint 浏览组件和使用引导。 |
| [暮钟食堂](https://bailu-04.github.io/#case-duskbell) | 对照第 2 夜和第 4 夜的顾客评价与打烊账本。也可以[在线试玩](https://bailu-04.github.io/duskbell-tavern/)。 |

《海岸列车》的字幕改动仅在本页预览。其余三个项目使用各自仓库的实机截图。点击画面中的标记或下方按钮即可继续，选择「完整截图」可以查看当前界面的无标记版本。导览不会调用模型、发送提醒或修改游戏存档。

每篇设计笔记都有图解、验证方法和对应的案例入口。快捷搜索可查找项目、工具和笔记正文。

## 键盘操作

| 按键 | 操作 |
| --- | --- |
| 1 至 5 | 前往概览、项目案例、工具箱、设计笔记或联系我 |
| D | 切换浅色和深色 |
| / 或 ⌘ K、Ctrl K | 打开快捷搜索 |
| ↑ ↓、回车 | 在搜索结果中选择并打开。焦点在笔记目录时，用上下键切换笔记 |
| ← → | 在当前筛选结果或工具中切换预览，聚焦时间轴时切换分镜 |
| Esc | 关闭预览、搜索、导航菜单或取消改字幕 |

## 本地预览

在仓库根目录运行以下命令，然后打开 [本地页面](http://127.0.0.1:4211/)。

```sh
python3 -m http.server 4211 --bind 127.0.0.1
```

GitHub Pages 直接发布静态文件，无需构建。项目与文档链接在 `index.html` 中，截图及其[来源说明](assets/README.md)在 `assets/` 下。调整作品时请同步更新筛选计数。

`styles.css` 负责响应式布局、主题和减少动态效果设置。导航、预览、筛选和搜索使用 `app.js`，禁用 JavaScript 时仍可访问所有项目、截图和设计文档。
