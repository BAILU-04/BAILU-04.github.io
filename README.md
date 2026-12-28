# 柴佳丽 BAILU · AI 产品经理 · 深圳

[打开作品集](https://bailu-04.github.io/) · [GitHub 主页](https://github.com/BAILU-04)

作品集收录六个项目、四个工具和六篇[设计笔记](https://bailu-04.github.io/#notes)。首页可切换四个交互案例，打开详情后可以继续刚才的操作，也能切换到实机截图。

| 案例 | 体验方式 |
| --- | --- |
| [CinePilot](https://bailu-04.github.io/#case-cinepilot) | 在《海岸列车》的四镜分镜上逐句改稿，预览整段，也能单独恢复某一句。 |
| [MioBot](https://bailu-04.github.io/#case-miobot) | 用对话设一次性提醒，补充时间、改期、暂停，模拟到点收消息。 |
| [AIPM Workbench](https://bailu-04.github.io/#case-aipm) | 处理访谈里的信息缺口，核对待办、改写验收标准，下载自己的 PRD。 |
| [暮钟食堂](https://bailu-04.github.io/#case-duskbell) | 调节肋排两面的火候，选择上菜时间，比较评分与净收益。也可以[试玩完整游戏](https://bailu-04.github.io/duskbell-tavern/)。 |

四个练习都在浏览器中运行。输入和选择只保留到刷新前，不发送系统提醒、不调用模型，也不改写游戏存档。AIPM 提供 Markdown 文档下载。后三个项目的详情页中还可切到「实机导览」，核对真实界面。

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
