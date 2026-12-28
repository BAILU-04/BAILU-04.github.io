# 柴佳丽 BAILU · AI 产品经理 · 深圳

[打开作品集](https://bailu-04.github.io/) · [GitHub 主页](https://github.com/BAILU-04)

作品集收录六个项目、四个工具和六篇[设计笔记](https://bailu-04.github.io/#notes)。首页可切换四个交互案例，打开详情后可以继续刚才的操作，也能切换到实机截图。

| 案例 | 体验方式 |
| --- | --- |
| [CinePilot](https://bailu-04.github.io/#case-cinepilot) | 选择《海岸列车》的一张分镜，试改字幕并单独恢复。对照两段项目原片，检查字幕时间和分镜节奏。 |
| [MioBot](https://bailu-04.github.io/#case-miobot) | 修改出发时间，授权或撤回共享，观察两位助手的回答。 |
| [AIPM Workbench](https://bailu-04.github.io/#case-aipm) | 对照民宿访谈原话，在 V1 和 V2 之间切换，分别退回或通过纪要。 |
| [暮钟食堂](https://bailu-04.github.io/#case-duskbell) | 为两桌客人排单，比对等待时间和示例收益。也可以[在线试玩](https://bailu-04.github.io/duskbell-tavern/)。 |

CinePilot 的两段项目原片可以直接分享。[《午后的窗边》](https://bailu-04.github.io/#case-cinepilot/window)可定位到字幕出现和消失的时间点。[《清晨第一杯》](https://bailu-04.github.io/#case-cinepilot/coffee)可以从四个镜头分别开始播放。字幕编辑只作用于本页的列车分镜练习。

页面中的交互练习使用示例数据，刷新后重置，不调用模型、日历或实际项目。每篇设计笔记都有图解、验证方法和对应的案例入口。快捷搜索可查找项目、工具和笔记正文。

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
