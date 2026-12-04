# RoomLab · 筑间

交互式房屋空间设计与家具布局平台。面向自由户型绘制、门窗设置、家具布置、空间分析及方案对比。

## 当前进度
0.1.0 基础工程：入口、主题、首页、方案列表与本地基础管理、家具资源与详情、工作台框架、基础统计与对比。绘制引擎、家具布置及高级分析尚待实现。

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

当前版本尚未完成实际运行验证，见测试记录。
