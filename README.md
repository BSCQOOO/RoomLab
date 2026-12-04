# RoomLab · 筑间

交互式房屋空间设计与家具布局平台。面向自由户型绘制、门窗设置、家具布置、空间分析及方案对比。

## 当前进度
0.2.0 开发中：基础工程已通过 CI；接入任意角度墙体编辑、房间识别、吸附、缩放平移和撤销重做。新增功能待 CI 验证，门窗、家具布置及高级分析尚待实现。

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
