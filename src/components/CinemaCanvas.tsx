import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette, ChromaticAberration } from '@react-three/postprocessing';
import * as THREE from 'three';
import { CHAPTERS_60 } from '../data/data60';
import { useSlideStore } from '../store/useSlideStore';

import { World01_Singularity } from '../worlds/World01_Singularity';
import { World02_LatentNebula } from '../worlds/World02_LatentNebula';
import { World03_PhaseShift } from '../worlds/World03_PhaseShift';
import { World04_CyberWarGlobe } from '../worlds/World04_CyberWarGlobe';
import { World05_RiemannWave } from '../worlds/World05_RiemannWave';
import { World06_RealityTear } from '../worlds/World06_RealityTear';
import { World07_DysonCosmos } from '../worlds/World07_DysonCosmos';

const ActiveWorld: React.FC = () => {
  const currentIndex = useSlideStore((s) => s.currentIndex);
  const slide = CHAPTERS_60[currentIndex];

  switch (slide.worldId) {
    case 'world01':
      return <World01_Singularity slide={slide} />;
    case 'world02':
      return <World02_LatentNebula slide={slide} />;
    case 'world03':
      return <World03_PhaseShift slide={slide} />;
    case 'world04':
      return <World04_CyberWarGlobe slide={slide} />;
    case 'world05':
      return <World05_RiemannWave slide={slide} />;
    case 'world06':
      return <World06_RealityTear slide={slide} />;
    case 'world07':
      return <World07_DysonCosmos slide={slide} />;
    default:
      return null;
  }
};

export const CinemaCanvas: React.FC = () => {
  const currentIndex = useSlideStore((s) => s.currentIndex);
  const slide = CHAPTERS_60[currentIndex];

  if (slide.mode !== 'world') {
    return <div className="ambient-2d-bg" />;
  }

  return (
    <div className="canvas-layer">
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0, 6.2], fov: 42, near: 0.1, far: 100 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.12,
        }}
      >
        <color attach="background" args={['#04060a']} />
        <ambientLight intensity={0.45} />
        <pointLight position={[5, 5, 5]} intensity={1.8} />

        <Suspense fallback={null}>
          <ActiveWorld />
        </Suspense>

        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur luminanceThreshold={0.75} intensity={0.85} />
          <ChromaticAberration
            offset={new THREE.Vector2(0.0008, 0.0008)}
            radialModulation={false}
            modulationOffset={0.15}
          />
          <Vignette eskil={false} offset={0.2} darkness={0.62} />
        </EffectComposer>
      </Canvas>
    </div>
  );
};
