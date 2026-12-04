# RoomLab UI 设计系统（实施版）

依据 UI/UX Pro Max 固定上游版本 16ee3db4d23d249c57e95f25f0517ab1d80ffd1d 的实际生成结果：
https://github.com/BSCQOOO/RoomLab/actions/runs/47337812556/artifacts/15841884263

生成器分类 Productivity Tool；Minimalism & Swiss Style；App Shell；Variance 3、Motion 2、Density 7；4/8/16/24/32/48/64px 间距；默认 Plus Jakarta Sans 和青色/橙色。
实施适配：遵循用户已确认的暖白、原木与鼠尾草绿，不直接使用生成器青色/橙色。中文优先系统无衬线，不使用联网字体。保留用户要求的顶部圆角导航；工作台为工具、画布、属性的专业编辑器布局，而非营销页。交互反馈不使用导致位移的动画。所有可交互元素保留键盘焦点；触屏点击是拖放的替代。仅在确有信息时显示文字，不以英文标签装饰。画布家具材质与 UI 色彩分离。

实际 tokens: theme.css。原始生成系统可通过脚本重建或下载 CI 产物。

验收：真实浏览器 375px、812×375 横屏、reduce motion、键盘导航与主要色对比度；保留原有完整业务回归测试。当前设计为浅色主题，未声明深色模式或完整 WCAG 合规。

## 用户反馈：新版视觉
灰白中性与克制蓝色替代绿色主题，使用系统字体（macOS/iOS 原生、Windows Segoe UI/微软雅黑回退，不分发 SF Pro）。工作台桌面固定视口：左资源、中画布、右属性及项目；移动端保留可访问折叠布局。家具材质颜色不受主题影响。
