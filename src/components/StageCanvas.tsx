import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { CHAPTERS_60 } from '../data/data60';
import { useSlideStore } from '../store/useSlideStore';
import { CameraRig } from './CameraRig';

import { Set01_Desk } from '../sets/Set01_Desk';
import { Set02_HistoryLab } from '../sets/Set02_HistoryLab';
import { Set03_GoAndStudy } from '../sets/Set03_GoAndStudy';
import { Set04_ComputeFactory } from '../sets/Set04_ComputeFactory';
import { Set05_RedTeamRoom } from '../sets/Set05_RedTeamRoom';
import { Set06_RebellionRoom } from '../sets/Set06_RebellionRoom';
import { Set07_DebateHall } from '../sets/Set07_DebateHall';
import { Set08_ScienceLab } from '../sets/Set08_ScienceLab';
import { Set09_TimeDilation } from '../sets/Set09_TimeDilation';
import { Set10_CosmosAndDesk } from '../sets/Set10_CosmosAndDesk';

const ActiveSet: React.FC = () => {
  const currentIndex = useSlideStore((s) => s.currentIndex);
  const slide = CHAPTERS_60[currentIndex];

  switch (slide.setId) {
    case 'set01':
      return <Set01_Desk slide={slide} />;
    case 'set02':
      return <Set02_HistoryLab slide={slide} />;
    case 'set03':
      return <Set03_GoAndStudy slide={slide} />;
    case 'set04':
      return <Set04_ComputeFactory slide={slide} />;
    case 'set05':
      return <Set05_RedTeamRoom slide={slide} />;
    case 'set06':
      return <Set06_RebellionRoom slide={slide} />;
    case 'set07':
      return <Set07_DebateHall slide={slide} />;
    case 'set08':
      return <Set08_ScienceLab slide={slide} />;
    case 'set09':
      return <Set09_TimeDilation slide={slide} />;
    case 'set10':
      return <Set10_CosmosAndDesk slide={slide} />;
  }
};

export const StageCanvas: React.FC = () => {
  const currentIndex = useSlideStore((s) => s.currentIndex);
  const slide = CHAPTERS_60[currentIndex];

  return (
    <div className="canvas-layer">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [5.2, 3.6, 6.2], fov: 38, near: 0.1, far: 100 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
      >
        <color attach="background" args={[slide.bgColor]} />
        <fog attach="fog" args={[slide.bgColor, 12, 28]} />

        {/* Documentary studio softbox lighting (100% procedural, zero external HDRI fetch) */}
        <ambientLight intensity={0.32} />
        <directionalLight
          position={[6, 9, 5]}
          intensity={1.55}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          color="#fff4e4"
        />
        <directionalLight position={[-6, 4, -5]} intensity={0.45} color="#9bc4ff" />

        <Environment resolution={256}>
          <Lightformer
            form="rect"
            intensity={2.0}
            position={[0, 6, 2]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[10, 6, 1]}
            color="#fff7ed"
          />
          <Lightformer
            form="rect"
            intensity={1.1}
            position={[-6, 2, -2]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[8, 4, 1]}
            color="#93c5fd"
          />
          <Lightformer
            form="rect"
            intensity={0.9}
            position={[6, 2, 2]}
            rotation={[0, -Math.PI / 2, 0]}
            scale={[8, 4, 1]}
            color="#fde68a"
          />
        </Environment>

        <Suspense fallback={null}>
          {/* Shift entire diorama slightly right so left editorial HUD never overlaps focal subject */}
          <group position={[1.15, 0, 0]}>
            <ActiveSet />
            <ContactShadows
              position={[0, -0.32, 0]}
              opacity={0.48}
              scale={16}
              blur={2.2}
              far={6}
            />
          </group>
        </Suspense>

        <CameraRig />

        {/* Restrained cinematic postprocessing */}
        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur luminanceThreshold={1.15} intensity={0.45} />
          <Vignette eskil={false} offset={0.22} darkness={0.55} />
        </EffectComposer>
      </Canvas>
    </div>
  );
};
