import React from 'react';
import { SlideData } from '../data/data60';

const CHARTS: Record<string, { title: string; items: { label: string; value: number; display: string; color: string }[] }> = {
  s14: {
    title: '前沿模型训练算力数量级跃迁（相对 2012 AlexNet）',
    items: [
      { label: '2012 AlexNet', value: 5, display: '1×', color: '#64748b' },
      { label: '2017 Transformer', value: 16, display: '10²×', color: '#38bdf8' },
      { label: '2020 GPT-3', value: 42, display: '10⁵×', color: '#38bdf8' },
      { label: '2023 GPT-4', value: 74, display: '10⁷×', color: '#818cf8' },
      { label: '2026 Frontier + RL', value: 100, display: '10⁹×+', color: '#f59e0b' },
    ],
  },
  s18: {
    title: '人类顶级护城河评测饱和速度',
    items: [
      { label: 'MMLU (本科综合)', value: 94, display: '94% · 饱和', color: '#f43f5e' },
      { label: 'GSM8K (数学应用)', value: 98, display: '98% · 饱和', color: '#f43f5e' },
      { label: 'GPQA Diamond (博士)', value: 91, display: '91% · 击穿', color: '#fb7185' },
      { label: 'SWE-bench Verified', value: 96, display: '96% · 转向 Pro', color: '#f59e0b' },
    ],
  },
  s19: {
    title: 'METR 50% 成功率自主任务时长（人类专家等效耗时）',
    items: [
      { label: '2022', value: 4, display: '2 分钟', color: '#64748b' },
      { label: '2023', value: 12, display: '15 分钟', color: '#38bdf8' },
      { label: '2024', value: 28, display: '1 小时', color: '#38bdf8' },
      { label: '2025', value: 58, display: '8 小时', color: '#f59e0b' },
      { label: '2026 年末', value: 100, display: '40+ 小时 (一整周)', color: '#ef4444' },
    ],
  },
  s21: {
    title: '同等预算可购买的推理 Token 数量（LLMflation）',
    items: [
      { label: '2021 早期', value: 8, display: '1.6 万 tokens', color: '#64748b' },
      { label: '2024 千倍跃升', value: 36, display: '1,600 万 tokens', color: '#38bdf8' },
      { label: '2026 工程常态', value: 72, display: '2.5 亿+ tokens', color: '#34d399' },
      { label: '未来空气化', value: 100, display: '100 亿+ tokens', color: '#10b981' },
    ],
  },
};

export const ChartMotionView: React.FC<{ slide: SlideData }> = ({ slide }) => {
  const cfg = CHARTS[slide.id] || CHARTS.s19;
  return (
    <div className="v2d-panel">
      <div className="v2d-label">DATA SCULPTURE · {cfg.title}</div>
      <div className="v2d-bars" style={{ marginTop: 22 }}>
        {cfg.items.map((it) => (
          <div key={it.label} className="v2d-bar-row">
            <span className="v2d-bar-name">{it.label}</span>
            <div className="v2d-bar-track">
              <div className="v2d-bar-fill" style={{ width: `${it.value}%`, background: it.color }} />
            </div>
            <span className="v2d-bar-val">{it.display}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
