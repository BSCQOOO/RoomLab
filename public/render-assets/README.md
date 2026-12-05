# 本地真实材质包
执行 npm run assets:prepare 从 Poly Haven 下载 6 套 CC0 1K PBR 材质（颜色、OpenGL 法线、粗糙度）。文件保存在本目录，下载后渲染不访问外站。未下载或部分下载失败时使用程序纹理回退。

- floor: https://polyhaven.com/a/wood_floor
- wood: https://polyhaven.com/a/wooden_floor_01
- tile: https://polyhaven.com/a/floor_tiles_08
- fabric: https://polyhaven.com/a/rough_linen
- paint: https://polyhaven.com/a/white_plaster_02
- stone: https://polyhaven.com/a/white_marble
- license: https://polyhaven.com/license

本次提交包含资源准备工具和加载器，不包含远程原始图片文件；准备命令需联网一次。