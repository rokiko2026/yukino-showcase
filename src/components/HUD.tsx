import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Eye, List, X } from 'lucide-react';
import { CHAPTERS_60, SET_META } from '../data/data60';
import { useSlideStore } from '../store/useSlideStore';

const ACTS = [
  { act: 0, label: '序章' },
  { act: 1, label: '一 · 机械黎明' },
  { act: 2, label: '二 · 寒武纪' },
  { act: 3, label: '三 · 暗面与越狱' },
  { act: 4, label: '四 · 科学圣杯' },
  { act: 5, label: '五 · 递归起飞' },
  { act: 6, label: '六 · 宇宙觉醒' },
];

function formatPaperThickness(folds: number): string {
  const mm = 0.1 * Math.pow(2, folds);
  if (mm < 1000) return `${mm.toFixed(1)} mm`;
  const m = mm / 1000;
  if (m < 1000) return `${m.toFixed(1)} 米`;
  const km = m / 1000;
  if (km < 384400) return `${km.toLocaleString('zh-CN', { maximumFractionDigits: 1 })} 公里`;
  return `${(km / 384400).toFixed(2)} 倍地月距离！`;
}

export const HUD: React.FC = () => {
  const {
    currentIndex,
    freeOrbit,
    drawerOpen,
    paperFolds,
    temperature,
    forkBalance,
    next,
    prev,
    goTo,
    goToAct,
    toggleFreeOrbit,
    setDrawerOpen,
    setPaperFolds,
    setTemperature,
    setForkBalance,
  } = useSlideStore();

  const slide = CHAPTERS_60[currentIndex];
  const setMeta = SET_META[slide.setId];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prev();
      } else if (e.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, setDrawerOpen]);

  const progress = ((currentIndex + 1) / CHAPTERS_60.length) * 100;

  return (
    <div className="hud-layer">
      {/* Top Bar */}
      <div className="hud-top">
        <div className="act-bar">
          {ACTS.map((item) => (
            <button
              key={item.act}
              className={`act-pill ${slide.act === item.act ? 'active' : ''}`}
              onClick={() => goToAct(item.act)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="top-actions">
          <button
            className={`icon-btn ${freeOrbit ? 'active' : ''}`}
            onClick={toggleFreeOrbit}
            title="开启后可用鼠标自由拖拽缩放审视当前 3D 沙盘"
          >
            <Eye size={14} />
            {freeOrbit ? '自由观察中 (可拖拽)' : '自由观察'}
          </button>
          <button className="icon-btn" onClick={() => setDrawerOpen(true)}>
            <List size={14} />
            60 页目录
          </button>
        </div>
      </div>

      {/* Left Editorial Card */}
      <div className="hud-main">
        <article className="story-card">
          <div className="meta-row">
            <span className="set-badge">{setMeta.name}</span>
            <span className="slide-counter">
              {String(slide.num).padStart(2, '0')} / {CHAPTERS_60.length}
            </span>
          </div>

          <div className="kicker">{slide.kicker}</div>
          <h1 className="headline">{slide.headline}</h1>
          {slide.lead && <p className="lead">{slide.lead}</p>}

          {/* Slide-specific interactive controls bound to the 3D scene */}
          {slide.id === 's02' && (
            <div className="interactive-widget">
              <div className="widget-header">
                <span>拖动对折次数（实时驱动 3D 纸塔）</span>
                <strong>{paperFolds} 次</strong>
              </div>
              <input
                type="range"
                min={0}
                max={42}
                value={paperFolds}
                onChange={(e) => setPaperFolds(Number(e.target.value))}
                className="widget-slider"
              />
              <div className="widget-readout">当前厚度：{formatPaperThickness(paperFolds)}</div>
            </div>
          )}

          {slide.id === 's11' && (
            <div className="interactive-widget">
              <div className="widget-header">
                <span>采样温度 Temperature（驱动右侧翻牌器）</span>
                <strong>{temperature.toFixed(2)}</strong>
              </div>
              <input
                type="range"
                min={0}
                max={2}
                step={0.05}
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="widget-slider"
              />
              <div className="widget-readout">
                模式：
                {temperature < 0.4
                  ? '严谨工程师（锁定最高概率“管家”）'
                  : temperature < 1.2
                  ? '平衡推理（在“管家 / 医生”间权衡）'
                  : '疯狂诗人（发散到“时间旅行者 / 窗外乌鸦”）'}
              </div>
            </div>
          )}

          {slide.id === 's46' && (
            <div className="interactive-widget">
              <div className="widget-header">
                <span>拉扯现实分割墙</span>
                <strong>{forkBalance >= 0 ? '丰饶与星海' : '失控与沉寂'}</strong>
              </div>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={forkBalance}
                onChange={(e) => setForkBalance(Number(e.target.value))}
                className="widget-slider"
              />
            </div>
          )}

          {slide.blocks.length > 0 && (
            <div className="blocks-list">
              {slide.blocks.map((b, i) => (
                <div key={i} className="block-item">
                  {b.tag && <div className="block-tag">{b.tag}</div>}
                  {b.title && <div className="block-title">{b.title}</div>}
                  {b.body && <div className="block-body">{b.body}</div>}
                </div>
              ))}
            </div>
          )}

          {slide.plain && <div className="plain-box">{slide.plain}</div>}
        </article>
      </div>

      {/* Bottom Navigation */}
      <div className="hud-bottom">
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="nav-controls">
          <button className="nav-btn" onClick={prev} disabled={currentIndex === 0}>
            <ChevronLeft size={16} />
            上一页
          </button>
          <button
            className="nav-btn"
            onClick={next}
            disabled={currentIndex === CHAPTERS_60.length - 1}
          >
            下一页
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* 60-Slide Navigator Drawer */}
      {drawerOpen && (
        <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)}>
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 14,
              }}
            >
              <strong style={{ fontSize: 15 }}>60 页全景目录</strong>
              <button className="icon-btn" onClick={() => setDrawerOpen(false)}>
                <X size={14} />
              </button>
            </div>
            {CHAPTERS_60.map((ch, idx) => (
              <button
                key={ch.id}
                className={`drawer-item ${idx === currentIndex ? 'active' : ''}`}
                onClick={() => goTo(idx)}
              >
                <span style={{ opacity: 0.5, fontFamily: 'monospace' }}>
                  {String(ch.num).padStart(2, '0')}
                </span>
                <span>{ch.navTitle}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
