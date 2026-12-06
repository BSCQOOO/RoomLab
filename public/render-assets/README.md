# 本地真实材质包（RC21）
执行 `npm run assets:prepare` 获取 Poly Haven CC0 颜色、OpenGL 法线、粗糙度贴图。优先 1K JPG，兼容 PNG 和 2K；下载校验后才写入本地文件，渲染不访问外站。每张贴图单独回退，下载成功的部分仍可使用。
- floor: wood_floor
- wood: oak_veneer_01 / oak_veneer_03（真实连续木饰面）
- tile: floor_tiles_08
- fabric: rough_linen
- paint: white_plaster_02
- stone: marble_01 / marble_tiles_02
许可：https://polyhaven.com/license
仓库包含准备脚本与离线回退，不包含下载后的原始贴图。更新 RC21 后重新执行一次准备命令。
