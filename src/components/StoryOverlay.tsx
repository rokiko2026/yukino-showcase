import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, List, Sparkles, Layers, X } from 'lucide-react';
import { CHAPTERS_60, WORLD_LABELS } from '../data/data60';
import { useSlideStore } from '../store/useSlideStore';

import { InteractiveLabView } from '../views2d/InteractiveLabView';
import { ChartMotionView } from '../views2d/ChartMotionView';
import { ChatMockupView } from '../views2d/ChatMockupView';
import { TerminalView } from '../views2d/TerminalView';
import { SplitVersusView } from '../views2d/SplitVersusView';

const ACTS = [
  { act: 0, label: '序章' },
  { act: 1, label: '一 · 机械黎明' },
  { act: 2, label: '二 · 寒武纪' },
  { act: 3, label: '三 · 暗面与越狱' },
  { act: 4, label: '四 · 科学圣杯' },
  { act: 5, label: '五 · 递归起飞' },
  { act: 6, label: '六 · 宇宙觉醒' },
];

export const StoryOverlay: React.FC = () => {
  const { currentIndex, drawerOpen, forkSplit, next, prev, goTo, goToAct, setDrawerOpen, setForkSplit } =
    useSlideStore();
  const slide = CHAPTERS_60[currentIndex];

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

  const render2DStage = () => {
    if (slide.mode !== '2d') return null;
    switch (slide.view2d) {
      case 'lab':
        return <InteractiveLabView slide={slide} />;
      case 'chart':
        return <ChartMotionView slide={slide} />;
      case 'chat':
        return <ChatMockupView slide={slide} />;
      case 'terminal':
        return <TerminalView slide={slide} />;
      case 'versus':
        return <SplitVersusView slide={slide} />;
      default:
        return null;
    }
  };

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

        <button className="icon-btn" onClick={() => setDrawerOpen(true)}>
          <List size={14} />
          60 页目录
        </button>
      </div>

      {/* Main Content Area: Left Editorial Narrative + Right 2D Stage (when in 2D mode) */}
      <div className={`hud-main ${slide.mode === '2d' ? 'mode-2d' : 'mode-world'}`}>
        <article className="story-card">
          <div className="meta-row">
            <span className="mode-badge" style={{ borderColor: slide.accent, color: slide.accent }}>
              {slide.mode === 'world' && slide.worldId ? (
                <>
                  <Sparkles size={12} /> {WORLD_LABELS[slide.worldId]}
                </>
              ) : (
                <>
                  <Layers size={12} /> 2D 纪录片交互
                </>
              )}
            </span>
            <span className="slide-counter">
              {String(slide.num).padStart(2, '0')} / {CHAPTERS_60.length}
            </span>
          </div>

          <div className="kicker">{slide.kicker}</div>
          <h1 className="headline">{slide.headline}</h1>
          {slide.lead && <p className="lead">{slide.lead}</p>}

          {slide.id === 's46' && (
            <div className="fork-control">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                <span style={{ color: '#fbbf24' }}>丰饶与星海</span>
                <span style={{ color: '#60a5fa' }}>失控与沉寂</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.9}
                step={0.01}
                value={forkSplit}
                onChange={(e) => setForkSplit(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#f59e0b' }}
              />
            </div>
          )}

          {slide.mode === 'world' && slide.blocks.length > 0 && (
            <div className="blocks-list">
              {slide.blocks.map((b, i) => (
                <div key={i} className="block-item" style={{ borderLeftColor: slide.accent }}>
                  {b.tag && <div className="block-tag">{b.tag}</div>}
                  {b.title && <div className="block-title">{b.title}</div>}
                  {b.body && <div className="block-body">{b.body}</div>}
                </div>
              ))}
            </div>
          )}

          {slide.plain && <div className="plain-box">{slide.plain}</div>}
        </article>

        {slide.mode === '2d' && <div className="stage-2d-slot">{render2DStage()}</div>}
      </div>

      {/* Bottom Bar */}
      <div className="hud-bottom">
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progress}%`, background: slide.accent }} />
        </div>
        <div className="nav-controls">
          <button className="nav-btn" onClick={prev} disabled={currentIndex === 0}>
            <ChevronLeft size={16} /> 上一页
          </button>
          <button className="nav-btn" onClick={next} disabled={currentIndex === CHAPTERS_60.length - 1}>
            下一页 <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {drawerOpen && (
        <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)}>
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <strong>60 页全景目录</strong>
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
                <span style={{ opacity: 0.45, fontFamily: 'monospace' }}>{String(ch.num).padStart(2, '0')}</span>
                <span style={{ flex: 1 }}>{ch.navTitle}</span>
                <span style={{ fontSize: 10, opacity: 0.6 }}>{ch.mode === 'world' ? '3A' : '2D'}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
