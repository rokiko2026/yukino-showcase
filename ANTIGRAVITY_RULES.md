# 反重力（Antigravity）防幻觉开发指导书 (v2.0 · 2D + 3A GLSL 架构)

1. **禁止回退到“积木沙盘”**：严禁用 `boxGeometry` / `cylinderGeometry` 去硬拼桌子、房子或火柴人。3D 宇宙只允许使用 **GLSL 自定义着色器、GPU 粒子 (`Points`)、发光曲线 (`Line`) 和太空/物理巨构**。
2. **禁止伪造外部 URL**：严禁硬编码外部 `.hdr` / `.glb` / 图片链接，所有渲染必须 100% 纯代码自包含。
3. **禁止擅自装包**：只使用 `package.json` 现有依赖。
4. **单文件隔离精修**：每次只修改用户指定的单个 `src/worlds/WorldXX_*.tsx` 或 `src/views2d/*.tsx`，严禁顺手重构其他文件。
5. **锁定文案**：严禁篡改 `src/data/data60.ts` 中的 60 页原始文案。
6. **编译自检**：每次修改后必须运行 `npm run build` 确认 0 报错。
