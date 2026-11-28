import React from 'react';
import { CinemaCanvas } from './components/CinemaCanvas';
import { StoryOverlay } from './components/StoryOverlay';

export const App: React.FC = () => (
  <div className="app-root">
    <CinemaCanvas />
    <StoryOverlay />
  </div>
);

export default App;
