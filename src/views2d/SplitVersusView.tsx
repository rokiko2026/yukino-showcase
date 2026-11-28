import React from 'react';
import { SlideData } from '../data/data60';

export const SplitVersusView: React.FC<{ slide: SlideData }> = ({ slide }) => {
  return (
    <div className="v2d-panel">
      <div className="v2d-label">IDEOLOGICAL & STRATEGIC MATRIX · {slide.kicker}</div>
      <div className="v2d-timeline-grid">
        {slide.blocks.map((b, i) => (
          <div key={i} className="v2d-card" style={{ borderTopColor: slide.accent }}>
            {b.title && <div className="v2d-card-title">{b.title}</div>}
            <div className="v2d-card-body">{b.body}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
