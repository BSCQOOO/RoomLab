# 测试记录

## 2026-12-04 / 0.1.0
- 检查环境：Node.js v22.16.0、npm 10.9.2。
- npm registry 访问预检：DNS 解析失败（curl: Could not resolve host: registry.npmjs.org）。
- 依赖安装、TypeScript 类型检查、Vite 构建、浏览器运行、移动端及 Windows 实测：未执行。
- 首页、路由、动画等代码已编写，但未经运行验证，不标记为通过。
- 初版截图：未生成；须使用真实运行页面。

## 后续用例
斜墙与凹多边形闭合、自由拼接、吸附、门窗关联、家具旋转与碰撞、JSON 加载失败及空状态、方案保存后重新打开、快照恢复、桌面与移动布局、无死链及分享导出。

## 业务页面框架补记
新增的资源加载、动态详情、路由、本地存储、方案计数及移动菜单均待运行验证；未标记通过。

## 自动验证配置
已编写 Ubuntu/Windows 构建检查和 Chromium 浏览器测试（首页、方案重开、动态资源详情、错误重试、空状态、390px 移动端）。配置提交时尚无执行结果；等待 Actions 实际运行后补记。浏览器测试截图为运行产物，尚未归档到 docs/screenshots/。

## 2026-12-04：首次 CI 实测
- [运行记录 47305247069](https://github.com/BSCQOOO/RoomLab/actions/runs/47305247069)，对应 f7f49d8。
- Windows 与 Ubuntu：npm install、vue-tsc --noEmit、vite build 均通过。
- Ubuntu Chromium 安装失败：ubuntu-latest 实际为 Ubuntu 26.04，Playwright 1.51.1 不支持该环境；浏览器测试跳过，未生成截图。
- 修复：将 Linux runner 固定为 ubuntu-24.04，保留原浏览器测试与失败判定，待新 CI 验证。

## 2026-12-04：基础工程复测
- [运行 47305617056](https://github.com/BSCQOOO/RoomLab/actions/runs/47305617056)：Windows 与 Ubuntu 24.04 构建成功，Chromium 安装及 Browser tests 步骤通过。
- [真实浏览器测试产物](https://github.com/BSCQOOO/RoomLab/actions/runs/47305617056/artifacts/15826107225)，含截图及测试报告；尚未复制至 docs/screenshots/。
- 新增几何算法测试，待本次 CI 执行，不提前记为通过。

## 0.2.0 工作台验证计划
新增浏览器用例：凹多边形面积、撤销重做、缩放、重开持久化、T 形分隔。尚未执行，未记录通过；移动绘图、复杂孔洞、门窗关联尚待后续测试。

## 几何模块与工作台验证
- [运行 47309717344](https://github.com/BSCQOOO/RoomLab/actions/runs/47309717344)，81d9570：Windows/Ubuntu 构建和 Linux 浏览器/几何测试通过。
- [运行 47310024513](https://github.com/BSCQOOO/RoomLab/actions/runs/47310024513)，7447169：双平台构建、Chromium 安装、Browser tests 均通过，包含凹多边形、房间分隔、撤销重做、缩放及持久化用例。
- 新增模板旋转面积、共墙拼接、放置并跨页面查看面积用例，待 CI。

## 2026-12-04：阶段二复测
- [运行 47310463325](https://github.com/BSCQOOO/RoomLab/actions/runs/47310463325)：双平台构建及 Chromium 测试通过，包括模板拼接与分析联动。
- 新增门窗几何边界、重叠、分割迁移、放置开合、撤销与重开测试，待本提交 CI。

## 家具编辑验证计划
新增旋转命中检测、放置、拖动、旋转、尺寸及重开持久化测试；待 CI。自定义家具及移动端交互需进一步实测。

## 门窗首次构建失败
- [运行 47321771555](https://github.com/BSCQOOO/RoomLab/actions/runs/47321771555)：Windows、Ubuntu 均在 vue-tsc 失败，OpeningSymbol.vue 第 19 行 SVG 路径字符串缺少闭合引号（TS1005）。浏览器用例未运行。
- 修复飘窗路径表达式，等待新提交 CI 复测。

## 0.3.0 首轮联调
- [运行 47322178695](https://github.com/BSCQOOO/RoomLab/actions/runs/47322178695)：Windows/Ubuntu 构建通过；浏览器测试 13 通过、2 失败。门窗用例通过；房间面积 12.01 与预期 12.00 不符，家具拖动位置未更新。
- 修复：辅助线吸附时另一坐标也可独立吸附网格；固定画布视口高度避免属性栏出现导致坐标漂移；测试拖动前重新读取实际屏幕坐标。待复测，未标记通过。

## 0.3.0 回归复测
- [运行 47322484792](https://github.com/BSCQOOO/RoomLab/actions/runs/47322484792)：864bbc0 双平台构建成功，15 项测试全部通过（13.4 秒）。
- 新增套装旋转、整体撤销及自定义资源重开、跨页读取测试，待本提交 CI。

## 0.4.0 方案管理用例
- 增加导入导出往返、无效数据拒绝、复制、快照创建与恢复、浏览器文件下载和导入测试，待 CI。

## 0.4.0 首轮联调
- [套装模块运行 47323759665](https://github.com/BSCQOOO/RoomLab/actions/runs/47323759665)：双平台构建通过，17 项测试通过（12.6 秒）。
- [方案管理运行 47323999580](https://github.com/BSCQOOO/RoomLab/actions/runs/47323999580)：Ubuntu 类型检查失败（TS2345、TS2322），只读方案与可变数组类型不兼容，浏览器测试未执行。
- 修正页面及快照组件的深只读类型声明，导出使用校验后的独立数据，待复测。

## 0.4.0 验证及 0.5.0 计划
- [运行 47324148121](https://github.com/BSCQOOO/RoomLab/actions/runs/47324148121)：双平台构建通过，19 项测试全部通过（14.8 秒），含快照与文件导入导出。
- 新增碰撞、重叠并集面积、提醒开关及分析联动测试，待 CI。

## 对比及海报测试计划
- 新增共用 viewBox、独立比例尺切换及浏览器 PNG 下载测试，待 CI。

## 自动布局测试计划
- 新增快速方案几何/碰撞测试、真实编辑页与重开验证，待 CI。

## 0.5.0 已验证模块及新增计划
- [运行 47324922505](https://github.com/BSCQOOO/RoomLab/actions/runs/47324922505)：碰撞及面积分析双平台构建、浏览器测试通过。
- [运行 47325115488](https://github.com/BSCQOOO/RoomLab/actions/runs/47325115488)：对比及海报双平台构建、浏览器测试通过。
- 新增背景样式、重开持久化及恢复默认测试，待 CI。

## 快速设计首次回归
- [运行 47325334030](https://github.com/BSCQOOO/RoomLab/actions/runs/47325334030)：双平台构建通过，17 项测试通过，7 项失败均为普通「方案名称」与新增「快速方案名称」的 Playwright 模糊匹配冲突，未进入原用例后续断言。
- 将普通创建方案的标签选择器设置为 exact:true，保留全部原功能操作和断言；待最新 CI。

## V0.5.0 回归结果与 V0.6.0 UI 验证
- [运行 47325578743](https://github.com/BSCQOOO/RoomLab/actions/runs/47325578743)：3590563 双平台构建成功，25 项全部通过（20.3 秒）。
- 新增工具分组、移动视口绘制、折叠面板、横向溢出检查；家具测试进入对应工具分类后执行原断言，待 CI。

## 房间命名与窗户测试计划
- 新增房间名称撤销、重做、持久化及窗户开合测试，待 CI。

## 工作台验证与触屏测试
- [运行 47326142870](https://github.com/BSCQOOO/RoomLab/actions/runs/47326142870)：工作台分组双平台构建、浏览器测试通过。
- 新增 Chromium 触摸模拟双指缩放、无误绘和单指绘制测试，待 CI；真实 iOS/Android 设备仍需人工测试。

## 房间命名 CI 与资源联动
- [运行 47326413350](https://github.com/BSCQOOO/RoomLab/actions/runs/47326413350)：房间命名与窗户开合双平台构建及浏览器测试通过。
- 新增家具详情直接放置测试，待 CI。

## 计算优化验证计划
- 新增 180 组旋转矩形与原分离轴算法结果对照、350 件分散家具及重复位置检查，待 CI。未记录性能倍数。

## V0.6.0 验证与候选版本几何测试
- [运行 47326976002](https://github.com/BSCQOOO/RoomLab/actions/runs/47326976002)：Windows、Ubuntu 构建通过，32 项测试通过（25.8 秒）。
- 新增独立三层嵌套房间面积、占用分析、标签以及无 randomUUID 环境模拟测试，待 CI。真实局域网与 iOS 尚待人工验证。

## 1.0.0-rc.1 发布验收计划
- 新增真实快速方案→建议预览→应用与撤销重做→复制→分析→对比→海报→资源详情→指南闭环；检查 390px 全站溢出及运行异常，生成 7 份真实截图/海报证据。
- 异常存储保护用例；保留旧版所有测试。实际结果待 CI。

## 候选版首次几何回归
- [运行 47328151092](https://github.com/BSCQOOO/RoomLab/actions/runs/47328151092)：双平台构建通过，33 项通过、1 项失败；无 randomUUID 的局域网兼容模拟通过。三层嵌套测试实际面积为 [4,16,36]，预期 [4,12,20]。
- 发现 detectRooms 未调用已实现的内环分配函数；修正最终返回，保留全部原断言。待 CI。

## RC1 及人工反馈优化
- [运行 47328516586](https://github.com/BSCQOOO/RoomLab/actions/runs/47328516586)：双平台构建成功，36 项通过（34.5 秒），含嵌套面积及 HTTP 兼容。
- 新增首次访问引导、重新打开、导航定位稳定性测试；旧测试预置已读标记，单独用例检查真实首次引导。待 CI。

## 家具资源重绘
- 新增 58 件资源及材质 SVG、厨房类别与动态详情测试；旧资源 ID 保持，导入旧方案仍兼容。待 CI。

## RC2 图卡联调
- [运行 47335434279](https://github.com/BSCQOOO/RoomLab/actions/runs/47335434279)：首次引导的相对 Logo 路径被 Vite 静态解析，双平台构建失败；改为运行时静态资源路径。
- 新增真实图卡拖放、旋转、撤销及重开用例；原家具测试迁移到图卡交互，不删减原业务断言。待 CI。

## Skill 驱动 UI 重构
- RC2 [运行 47336235714](https://github.com/BSCQOOO/RoomLab/actions/runs/47336235714) 双平台及浏览器测试通过。
- [运行 47337812556](https://github.com/BSCQOOO/RoomLab/actions/runs/47337812556) 实际安装项目级 UI/UX Pro Max，并生成设计系统；生成产物 15841884263。
- 全站样式及组件重构，需复核页面溢出、导航稳定、图卡拖放及导出路径，待最新 CI。

## RC3 UI 专项
- [运行 47338293343](https://github.com/BSCQOOO/RoomLab/actions/runs/47338293343) 依赖安装因 Rollup 4.70.0 tarball 404 失败，未执行构建；后续 47338682767 Windows、Ubuntu 安装及生产构建已通过，浏览器回归尚待结果。未固定未验证版本。
- 新增核心色对比度、375px 与横屏页面宽度、减少动态效果及键盘焦点专项；截图仍由 CI 生成。
