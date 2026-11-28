import React from 'react';
import { StageCanvas } from './components/StageCanvas';
import { HUD } from './components/HUD';

export const App: React.FC = () => {
  return (
    <div className="app-root">
      <StageCanvas />
      <HUD />
    </div>
  );
};

export default App;
