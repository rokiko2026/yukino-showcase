import React from 'react';
import { SlideData } from '../data/data60';
import { useSlideStore } from '../store/useSlideStore';

function formatPaper(folds: number): string {
  const mm = 0.1 * Math.pow(2, folds);
  if (mm < 1000) return `${mm.toFixed(1)} mm`;
  const m = mm / 1000;
  if (m < 1000) return `${m.toFixed(1)} m`;
  const km = m / 1000;
  if (km < 384400) return `${km.toLocaleString('zh-CN', { maximumFractionDigits: 1 })} km`;
  return `${(km / 384400).toFixed(2)} × 地月距离`;
}

export const InteractiveLabView: React.FC<{ slide: SlideData }> = ({ slide }) => {
  const { paperFolds, setPaperFolds, temperature, setTemperature } = useSlideStore();

  if (slide.id === 's02') {
    const pct = Math.min(100, Math.pow(paperFolds / 42, 3) * 100);
    return (
      <div className="v2d-panel">
        <div className="v2d-label">INTERACTIVE EXPERIMENT · EXPONENTIAL FOLDING</div>
        <div className="v2d-big-stat">{formatPaper(paperFolds)}</div>
        <div className="v2d-bar-track">
          <div className="v2d-bar-fill" style={{ width: `${Math.max(2, pct)}%`, background: '#f59e0b' }} />
        </div>
        <div className="v2d-slider-row">
          <span>对折次数：{paperFolds} / 42</span>
          <input
            type="range"
            min={0}
            max={42}
            value={paperFolds}
            onChange={(e) => setPaperFolds(Number(e.target.value))}
          />
        </div>
      </div>
    );
  }

  if (slide.id === 's11') {
    const candidates =
      temperature < 0.4
        ? [
            { word: '管家', prob: 92 },
            { word: '私人医生', prob: 6 },
            { word: '女继承人', prob: 2 },
          ]
        : temperature < 1.2
        ? [
            { word: '管家', prob: 48 },
            { word: '私人医生', prob: 34 },
            { word: '神秘访客', prob: 18 },
          ]
        : [
            { word: '窗外的黑乌鸦', prob: 36 },
            { word: '时间旅行者', prob: 33 },
            { word: '书房里的挂钟', prob: 31 },
          ];
    return (
      <div className="v2d-panel">
        <div className="v2d-label">NEXT-TOKEN SAMPLING · TEMPERATURE = {temperature.toFixed(2)}</div>
        <div className="v2d-quote">“侦探合上笔记本，缓缓说道：真正的凶手其实是 ——”</div>
        <div className="v2d-bars">
          {candidates.map((c) => (
            <div key={c.word} className="v2d-bar-row">
              <span className="v2d-bar-name">{c.word}</span>
              <div className="v2d-bar-track">
                <div className="v2d-bar-fill" style={{ width: `${c.prob}%`, background: '#f59e0b' }} />
              </div>
              <span className="v2d-bar-val">{c.prob}%</span>
            </div>
          ))}
        </div>
        <div className="v2d-slider-row">
          <span>严谨工程师 (0.0) ↔ 疯狂诗人 (2.0)</span>
          <input
            type="range"
            min={0}
            max={2}
            step={0.05}
            value={temperature}
            onChange={(e) => setTemperature(Number(e.target.value))}
          />
        </div>
      </div>
    );
  }

  // Default: Documentary Timeline / Architecture Cards (s06, s07, s08)
  return (
    <div className="v2d-panel">
      <div className="v2d-label">DOCUMENTARY ARCHIVE · {slide.kicker}</div>
      <div className="v2d-timeline-grid">
        {slide.blocks.map((b, i) => (
          <div key={i} className="v2d-card">
            {b.tag && <div className="v2d-tag">{b.tag}</div>}
            {b.title && <div className="v2d-card-title">{b.title}</div>}
            <div className="v2d-card-body">{b.body}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
