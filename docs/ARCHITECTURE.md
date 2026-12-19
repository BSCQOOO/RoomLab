# 工程设计（拟定）

- Vue 3 / Vite / TypeScript，SVG 作为二维矢量画布候选；具体性能及交互需实测。
- src/views：核心页面；src/components：复用业务组件；src/editor：几何与编辑逻辑；src/stores：方案状态；src/services：异步资源及持久化；public/data：独立 JSON 家具和模板数据。
- 几何模型采用顶点、墙段和房间多边形；允许斜边与凹多边形。考虑线段相交、端点吸附、闭合路径识别与面积计算。自由拼接不能仅用矩形堆叠代替。
- 家具采用资源 ID、位置、角度和尺寸；门窗关联墙段；碰撞为提示而非强制阻止。
- 方案持久化需包含 schemaVersion；历史快照与撤销/重做分别设计。
- 复用组件候选：资源卡片、分类筛选、属性面板、通用弹窗、加载及空状态。
- 桌面支持完整编辑，移动端采用适配工具栏及可折叠面板；避免页面横向溢出。
- 所有设计为待验证方案，尚无实现或测试结果。

## 基础工程落地
- 使用 Hash 路由和按路由懒加载，避免静态部署刷新路径问题。
- models/project.ts 定义墙段、家具、方案类型；services 负责 JSON fetch 和 localStorage，stores 提供响应式方案 CRUD。
- 家具 SVG 图形独立组件，资源卡片与加载反馈组件复用。
- SVG 编辑引擎及房间拓扑尚未实现，待阶段二完成。

## 二维几何模块
- src/editor/geometry.ts 独立于 Vue 和 SVG，统一厘米坐标，0.001cm 精度；线段交点及共线端点产生分割参数，重叠段按无向端点去重。
- 平面图剔除桥边后按出射角遍历半边，正向闭合面生成房间，面积使用鞋带公式。当前不支持独立内环孔洞；大规模墙段的 O(n²) 分割需要后续性能评估。

- PlanCanvas 负责指针坐标映射（SVG getScreenCTM 逆矩阵）、相机视口与绘制反馈；history.ts 管理最多 100 次墙体快照，保存成功后更新历史；stores/projects.ts 提供 updateWalls 持久化入口。房间从墙段实时推导，不重复存储。

- templates.ts 负责模板旋转、平移与吸附；public/data/templates.json 独立管理资源；放置复用 normalizeWalls，分析与对比直接推导几何指标。

- openings.ts 管理墙局部坐标、合法性与墙分割迁移；OpeningSymbol 使用 SVG 局部变换；history.ts 将墙、门窗、家具作为统一快照保存。房间识别仍基于连续中心线，视觉门洞不会切断拓扑。

- furniture.ts 负责家具实例、旋转命中检测与校验；FurnitureSymbol 在统一 100×100 局部坐标中绘制，资源卡与工作台按实际长宽变换复用。

- 早期版本提供过独立自定义家具库。当前不再新建自定义资源；旧方案中已经放置的家具仍随方案保留资源快照，按 projectValidation.ts 校验。furnitureSets.ts 负责套装局部坐标转换；套装放置使用一次历史事务。

- projectValidation.ts 管理方案格式与深层校验；快照与撤销历史分离，快照持久化，恢复通过 updatePlan。单方案交换格式为 roomlab-project / schemaVersion 1，导入重新分配项目 ID。

- spatialAnalysis.ts 使用 SAT 检测旋转矩形重叠；门洞从墙体实体区间扣除。房间中心线面积乘网格内家具并集比例得到估算占用，不重复累计重叠；网格步长至少 5cm，按范围限制采样量。地毯不计阻挡。复杂独立内环仍待处理。

- PlanPreview 复用家具与门窗 SVG 组件；planBounds 统一预览范围；poster.ts 将 SVG 序列化后通过 Canvas 绘制海报。

- layoutSuggestions.ts 以矩形占用和有限网格候选搜索生成可放置家具；保留墙边及家具间余量，门洞使用近似保护区。快速设计生成新方案，建议通过单次历史事务应用。

- CanvasBackground 为可选方案属性，经过校验并独立持久化。背景不改变几何数据，快照仅记录布局。

- roomNames.ts 处理房间名称与几何身份关联；roomNames 可选字段兼容旧方案，纳入 PlanState、快照与校验。窗户渲染复用 Opening.open 字段。

- 触屏手势复用 SVG CTM，双指缩放以初始中点世界坐标为锚，抬指前不提交放置操作；桌面指针逻辑保持独立。

- 空间检测复用预计算 OBB 参数与 AABB；家具候选按 X 轴排序提前终止，最坏情况仍为 O(n²)。网格采样复用家具局部变换参数。

- Room.holes 表示被直接包含的独立闭合房间边界。外房间扣除直接子面中心线面积，子面仍独立统计；pointInRoom 与 SVG evenodd 统一处理。相切、非标准拓扑和施工净面积仍不在保证范围。
