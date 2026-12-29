# 项目展示图片来源

项目图片来自公开仓库的实际界面、演示素材或流程示意。

| 本站文件 | 原始来源 | 内容 |
| --- | --- | --- |
| aipm-workbench.webp | [AIPM Workbench](https://github.com/BAILU-04/AIPM-Workbench/blob/main/docs/assets/overview.png) | 实际主界面，独立演示工作区 |
| cinepilot.webp | [CinePilot](https://github.com/BAILU-04/CinePilot/blob/main/docs/images/editor.png) | 剪辑与字幕工作台，使用既有视频 |
| miobot.webp | [MioBot](https://github.com/BAILU-04/MioBot/blob/main/docs/images/overview.png) | 实际 Web 前端的隔离演示；提醒、偏好和模型连接为离线模拟数据 |
| duskbell.png | [暮钟食堂](https://github.com/BAILU-04/duskbell-tavern/blob/main/docs/screenshots/live-praise.png) | 餐厅营业、顾客反馈与经营菜单的实机画面 |
| baiyao.webp | [百妖牌馆](https://github.com/BAILU-04/baiyao-card-house/blob/main/docs/images/table.png) | 十三张实机牌桌 |
| mcd-challenge.webp | [麦麦点餐挑战](https://github.com/BAILU-04/mcd-order-challenge/blob/main/docs/images/mobile-question.png) | 手机答题实际界面 |
| mcd-migrate.svg | [麦麦老样子迁移助手](https://github.com/BAILU-04/mcd-usual-migrate/blob/main/assets/overview.svg) | 跨店比较流程示意，原文件 |

保留的 Glass UI、Pop、Wild Talker 图片来自相应公开项目。第三方素材与上游代码的权利和来源见各项目仓库。

- [六阶段开发界面](https://github.com/BAILU-04/AIPM-Workbench/blob/main/docs/assets/development-project.png)用于 AIPM Workbench 的案例预览。
- [节点画布](https://github.com/BAILU-04/CinePilot/blob/main/docs/images/canvas.png)与剪辑界面都来自 CinePilot。
- 本站的品牌标记由内嵌矢量路径绘制。
- [Mosslume 对话界面](https://github.com/BAILU-04/Mosslume/blob/main/docs/media/mosslume-conversation-0.6.2.webp)来自本地原型，示例对白为离线展示。

## 互动练习

- [海岸列车](film/coast.webp)沿用四幅 AI 分镜原画。[动态预览](film/coast.js)按时间轴绘制列车、车门和车窗外的景物。支持暂停、拖动、逐镜改字幕、撤销及导出 SRT 和 WebVTT。开启减少动态效果后，点击播放才会开始。
- [MioBot 图标](https://github.com/BAILU-04/MioBot/blob/main/public/app-icon.png)缩小为 `mio-icon.webp`。本地提醒练习依据[一次性提醒的规则](https://github.com/BAILU-04/MioBot/blob/main/docs/FEATURES.md)编写，支持部分时间表达。
- [工作台标记](https://github.com/BAILU-04/AIPM-Workbench/blob/main/docs/assets/mark.svg)保存在 `workbench.svg`。练习使用示例访谈，选取第 0 阶段的范围决策和人工检查，参考[开发流程说明](https://github.com/BAILU-04/AIPM-Workbench/blob/main/docs/EVIDENCE.md)。
- `grill/` 中的炉台、肋排三种火候和装盘素材直接来自[暮钟食堂游戏美术目录](https://github.com/BAILU-04/duskbell-tavern/tree/main/game/art)。炉火、烤网和热气取自[烹饪界面](https://github.com/BAILU-04/duskbell-tavern/blob/main/game/cooking.js)，结算徽章取自[打烊界面](https://github.com/BAILU-04/duskbell-tavern/blob/main/game/service-results.js)。[评价与结算模块](https://github.com/BAILU-04/duskbell-tavern/blob/main/game/service-verdict.js)沿用原版，见[项目许可](grill/LICENSE.txt)。本页练习以第 2 夜的一桌客人为例，固定备菜质量和 60 秒耐心值，用滑块控制火候，保留两面判定、小费与结算规则。

## 实机导览

下列截图保留原有构图，转为 WebP 存放在 `tours/`。界面中的标记和局部放大由网页叠加，切到「完整截图」即可查看未加标记的画面。

| 仓库截图目录 | 本站对应文件名（不含扩展名） |
| --- | --- |
| [MioBot 手机端](https://github.com/BAILU-04/MioBot/tree/main/docs/images) | `mobile-memory`、`mobile-tasks`、`mobile-chat`。桌面端沿用 `miobot.webp`。 |
| [AIPM Workbench](https://github.com/BAILU-04/AIPM-Workbench/tree/main/docs/assets) | `overview`、`development`、`development-project`、`blueprint`、`blueprint-library` |
| 留档 · [Mosslume 营地事务](https://github.com/BAILU-04/Mosslume/tree/main/docs/media) | `camp-panel` 展示派工界面，`camp-receipt` 和 `camp-world` 展示面粉搬运回执和营地。交谈时使用原有的 `mosslume.webp`。 |
| [暮钟食堂](https://github.com/BAILU-04/duskbell-tavern/tree/main/docs/screenshots) | 第 2 夜使用 `live-praise` 和 `perfect-result`，第 4 夜使用 `live-complaint` 和 `failed-result`。 |

## 互动案例实现

`cases/caseTools.js` 将四项练习用到的模块打包为本地脚本，无需向外部服务发送输入。

- [CinePilot 字幕时间轴](https://github.com/BAILU-04/CinePilot/blob/main/apps/web/src/pages/workspace/panels/director/subtitleTrack.ts)按同一份时间轴计算读速并导出 SRT 和 [WebVTT](https://www.w3.org/TR/webvtt1/)。
- [MioBot 称呼筛选](https://github.com/BAILU-04/MioBot/blob/main/shared/preferred-name.mjs)优先使用当前助手的最新明确偏好。[日历文件](https://github.com/BAILU-04/MioBot/blob/main/shared/calendar-file.mjs)按 UTC 时刻导出一次性提醒。
- [AIPM Workbench 验收对比](https://github.com/BAILU-04/AIPM-Workbench/blob/main/app/criteria-review.mjs)使用 [jsdiff](https://github.com/kpdecker/jsdiff) 9.0.0 显示文字变化，并提取数字和约束差异，保留 [BSD 许可](cases/LICENSE.jsdiff)。
- 留档 · [Mosslume 营地练习](https://github.com/BAILU-04/Mosslume/tree/main/docs/camp)使用 [Robot](https://github.com/matthewp/robot) 1.4.0 处理任务状态，保留 [BSD 许可](cases/LICENSE.robot3)。制作数量来自原型实测，搬运现货是对照推演。

### Mosslume · 第一间木屋

- [网页试玩](https://bailu-04.github.io/#case-mosslume)使用[项目原有素材](https://github.com/BAILU-04/Mosslume/tree/main/mosslume/runtime-art)。`island/sprites.png` 合并角色动作帧、场景和工具。脚本内置该图的 255 色索引 PNG，避免首屏额外等待网络请求，原图保留用于回退。`island/island.js` 根据用户点击或自动演示驱动同一段玩法。场景会在离开视口后暂停。
- `island/loop.mp4` 和 GitHub 动图均录自网页试玩，动图另展示暂停和读档。网页简化清理地基、预备材料、进屋和天色变化，加快了施工。它不调用在线模型，不读写原型的存档。
- `tours/house-site.webp` 与 `tours/house-home.webp` 来自 0.6.0 本地原型的[施工验证](https://github.com/BAILU-04/Mosslume/tree/main/docs/cottage)。`island/weapons.mp4` 仅留档，是原型 0.5.2 的武器动作测试录像，从 `mosslume/validation/combat-style-bosses-r8/weapon-matrix.mp4` 中裁取角色所在区域，静音转码。

- [网页存档](https://github.com/BAILU-04/Mosslume/blob/main/docs/cottage/checkpoint.mjs)通过 [idb-keyval](https://github.com/jakearchibald/idb-keyval) 6.3.0 读写 IndexedDB。依赖打包到本地，保留 [Apache 2.0 许可](cases/LICENSE.idb-keyval)。只记录清场、领料、施工步数和是否已进屋，自动演示不写入。
