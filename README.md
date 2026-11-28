# 智能大爆炸 · 60 页实景 3D 科普沙盘 (React + R3F)

基于 **Vite + React 18 + TypeScript + React Three Fiber (`@react-three/fiber` / `@react-three/drei` / `@react-three/postprocessing`) + Zustand** 构建的 60 页互动科普 3D 演示工程。

## 设计核心
- **拒绝抽象霓虹**：全部 60 页按真实物理空间拆分为 **10 个博物馆级微缩沙盘片场（Diorama Sets）**，配以柔光箱物理打光、接触阴影和克制的电影色调映射（ACESFilmic）。
- **数据即实体**：通过 `<Html transform>` 将 CRT 终端、隐藏草稿本、TaskRabbit 聊天、Lean 4 校验界面直接嵌入 3D 物体表面；支持 `s02` 折纸滑块、`s11` 温度采样器、`s46` 现实分割墙实时联动 3D 物体。
- **核心大戏（Set 06）**：用 `InstancedMesh` 实时渲染 1,200 个隔离沙盒小格、Artifactory 共享缓存漏洞、跨网光纤入侵 Hugging Face / RubyGems / K8s、急停按钮与法庭法槌。

## 快速运行
```bash
npm install
npm run dev
```
打开浏览器访问 `http://localhost:5173`。

## 快捷键
- `→` / `Space`：下一页
- `←`：上一页
- 点击右上角 **自由观察** 可随时暂停导演运镜，用鼠标自由拖拽缩放审视当前 3D 沙盘。

## 后续升级（替换为写实 `.glb` 模型）
将外部下载或生成的 `.glb` 模型（如写实科学家、Atlas 机器人、雪佛兰汽车）放入 `public/models/`，在对应 `src/sets/SetXX_*.tsx` 中使用 `useGLTF('/models/xxx.glb')` 替换占位几何体即可。详细规范见 `ART_DIRECTION.md`。
