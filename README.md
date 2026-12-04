# RoomLab · 筑间

交互式房屋空间设计与家具布局平台。面向自由户型绘制、门窗设置、家具布置、空间分析及方案对比。

## 当前进度
0.5.0 开发中：方案管理已通过 CI；新增非强制碰撞提示及估算空间占用，待本版测试。

## 本地运行
需要 Node.js 22.12 或更高版本及 npm。在 Windows PowerShell 或命令提示符中执行：

```bash
git clone https://github.com/BSCQOOO/RoomLab.git
cd RoomLab
npm install
npm run dev
```

访问终端输出的地址（默认 http://localhost:5173）。构建：`npm run build`；预览构建：`npm run preview`。私有仓库需具备读取权限。

## 技术及目录
- Vue 3 / Vite / TypeScript / Vue Router（Hash 路由，适合静态部署）
- `src/views` 页面、`src/components` 复用组件、`src/router` 路由、`src/styles` 主题
- `public` 静态资源；`public/data` 管理 JSON 资源
- `src/models` 数据类型、`src/services` 异步资源与存储、`src/stores` 方案状态
- `docs` 需求、架构、开发和测试记录

## 项目文档
- [产品需求](docs/REQUIREMENTS.md)
- [工程设计](docs/ARCHITECTURE.md)
- [课程验收清单](docs/COURSE_CHECKLIST.md)
- [开发记录](docs/DEVELOPMENT_LOG.md)
- [测试记录](docs/TEST_REPORT.md)
- [变更记录](CHANGELOG.md)

基础版本已通过 CI；最新版本的验证情况见测试记录。

## 绘制操作
进入我的方案并新建方案，点击画布连续绘制任意角度墙体。结束绘制后可新建墙体或连接现有边；选择墙体修改端点或删除；通过 Ctrl+Z / Ctrl+Shift+Z 撤销重做，滚轮缩放，平移工具拖动。墙体编辑实时保存至浏览器。

户型模块：工作台选择标准、斜墙、L 形或凹角模板，设置旋转角度并点击放置。与已有墙体连接时自动吸附并去重。空间分析可查看中心线面积及墙体长度。

门窗：选择类型与宽度，点击已有墙体放置；选择门窗可调整尺寸、偏移、开合及方向。切断门窗的墙体修改会被拒绝。

家具：工作台选择家具后点击画布放置，选择工具拖动家具，属性栏编辑尺寸与角度。自定义家具可填写名称、尺寸、颜色和外形。

家具套装：选择客厅、卧室、书房或卫浴套装，设置角度后点击放置，支持整体撤销及单件编辑。自定义资源独立保存，可跨方案复用。

方案管理：在我的方案复制、导出 JSON、导入文件和管理历史版本；工作台可快速保存快照。恢复前请确认或保存当前快照。每个方案最多 20 个快照，导入生成新方案而不覆盖现有记录。

空间分析基于中心线面积及家具旋转矩形网格并集估算；地毯不计阻挡，碰撞不阻止编辑。

方案对比支持同坐标比例预览、指标差异及 1600×1200 PNG 分享海报导出。
