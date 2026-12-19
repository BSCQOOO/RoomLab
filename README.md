# RoomLab · 筑间

筑间是一款在浏览器里运行的住宅布局工具。先生成或绘制平面图，再放置门窗和家具；同一份方案既能用二维画布编辑，也能在三维预览、空间分析和方案对比中查看。应用使用 Vue 3、TypeScript、Vite 和 Three.js，不需要后端服务或数据库。

## 本地运行

准备 Node.js **22.12 或以上版本**和 npm。解压源码后，在同时含有 `package.json` 和 `package-lock.json` 的目录打开终端：

```bash
npm ci
npm run dev
```

第一次安装依赖需要联网。浏览器打开终端显示的 **Local** 地址（通常是 `http://localhost:5173`），不要直接双击 `index.html`。停止开发服务按 `Ctrl+C`。日常打开同一份源码直接运行 `npm run dev` 即可。

想用手机测试时，让手机和电脑连到同一可信网络，改用 `npm run dev -- --host 0.0.0.0` 启动，然后在手机打开终端显示的 **Network** 地址。

## 体验一个完整方案

1. **生成户型。** 从首页打开「我的方案 → 新增方案 → 整屋快速生成」。例如把最小面积设为 100、最大面积设为 150 m²，勾选「自动布置家具」，从三张候选平面图中选一张，点「生成整屋方案」。面积区间支持 38–220 m²，「换一批」会重新生成。也可以从空白方案或单间快速设计开始。
2. **编辑并查看三维效果。** 在设计工作台画墙、设门窗、拖动家具，用撤销或重做比较改动。点「3D 渲染」可旋转场景、切换正俯视或导出 PNG。仓库已包含六类轻量材质，默认不需要额外下载；高清材质的可选准备步骤见[材质说明](public/render-assets/README.md)。
3. **从家具库回到方案。** 在家具库搜索「沙发」，打开某一款的详情，选中已有方案并点「前往放置」，再在画布上点击落位。家具目录来自独立的 [JSON 文件](public/data/furniture.json)，换一件家具会打开对应详情，而不是另建页面。
4. **分析与对比。** 打开「空间分析」检查家具占用和可能的碰撞。在「我的方案」复制一份并调整布局后，可以在「方案对比」用相同比例并排查看。需要操作说明时，打开「设计指南」。

方案保存在当前浏览器的 `localStorage`，刷新后可以继续编辑，但不会同步到另一台设备。清理站点数据、换浏览器或换访问地址前，请在「我的方案」导出 JSON；导入会创建一份新方案。图纸面积按墙体中心线估算，含图中阳台、不含公摊；家具占用按网格采样估算。两者都是布局参考，不是施工或测绘依据。

## 源码从哪里看

| 位置 | 内容 |
| --- | --- |
| `src/views/`、[路由表](src/router/index.ts) | 首页、我的方案、工作台、家具库、家具详情、空间分析、方案对比、设计指南，共八个页面。 |
| `src/components/` | 平面画布、方案预览、家具资源卡、加载及空状态等复用组件。 |
| `src/editor/`、`src/render3d/` | 墙体几何、房间识别、整屋生成与空间分析；三维场景、材质、相机和渲染器。 |
| `src/models/`、`src/services/`、`src/stores/` | 方案数据结构、资源异步加载与持久化、页面共享的响应式状态。 |
| `public/data/`、`public/render-assets/` | 家具、套装和户型模块 JSON，以及三维预览所需的内置材质。 |
| `src/styles/`、`scripts/`、`tests/e2e/` | 界面样式、可选开发脚本，以及 Playwright 回归测试。 |

三条代码线索：[家具目录的异步加载](src/services/resources.ts) → [家具详情中的路由传参](src/views/FurnitureDetailView.vue)；[整屋参数和候选预览](src/components/WholeHomeDesign.vue)；[保存与重开方案](src/services/projectStorage.ts)。

## 构建和测试

- **生产构建：** `npm run build` 先做 TypeScript 类型检查，再生成 `dist/`。构建后运行 `npm run preview` 可以预览成品。
- **浏览器回归：** 首次测试先安装 Chromium。下面的测试会自行启动预览服务，需要 4173 端口空闲；若开着手动预览，请先停止。

```bash
npm run build
npx playwright install chromium
npm run test:e2e
```

HTML 测试报告位于 `playwright-report/`。分发源码时保留 `package-lock.json`、`src/`、`public/` 和项目配置；不用附带 `node_modules/`、`dist/`、测试报告或测试缓存。未改动的 Git 检出可在根目录执行 `git archive --format=zip --prefix=RoomLab/ -o ../RoomLab-source.zip HEAD`，只导出当前提交的跟踪文件；课程报告与演示视频另放入最终提交包。

## 项目记录

[产品需求](docs/REQUIREMENTS.md) · [工程设计记录](docs/ARCHITECTURE.md) · [课程验收清单](docs/COURSE_CHECKLIST.md) · [开发记录](docs/DEVELOPMENT_LOG.md) · [版本变更](CHANGELOG.md)

[大户型与性能对照](docs/RC28-residential-performance.md) · [测试记录](docs/TEST_REPORT.md) · [发布验收](docs/RELEASE_CHECKLIST.md) · [阶段截图索引](docs/screenshots/README.md) · [GitHub Actions](https://github.com/BSCQOOO/RoomLab/actions/workflows/verify.yml)
