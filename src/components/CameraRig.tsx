import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { CHAPTERS_60 } from '../data/data60';
import { useSlideStore } from '../store/useSlideStore';

export const CameraRig: React.FC = () => {
  const currentIndex = useSlideStore((s) => s.currentIndex);
  const freeOrbit = useSlideStore((s) => s.freeOrbit);
  const slide = CHAPTERS_60[currentIndex];

  const { camera, pointer } = useThree();
  const targetVec = useRef(new THREE.Vector3(...slide.cameraTarget));
  const desiredPos = useRef(new THREE.Vector3(...slide.cameraPos));
  const desiredTarget = useRef(new THREE.Vector3(...slide.cameraTarget));

  useFrame((_, delta) => {
    if (freeOrbit) return;

    const dt = Math.min(delta, 0.05);
    const damp = 1 - Math.exp(-3.4 * dt);

    // Subtle documentary handheld/parallax micro-shift
    desiredPos.current.set(
      slide.cameraPos[0] + pointer.x * 0.28,
      slide.cameraPos[1] + pointer.y * 0.18,
      slide.cameraPos[2]
    );
    desiredTarget.current.set(...slide.cameraTarget);

    camera.position.lerp(desiredPos.current, damp);
    targetVec.current.lerp(desiredTarget.current, damp);
    camera.lookAt(targetVec.current);
  });

  return freeOrbit ? (
    <OrbitControls
      makeDefault
      enableDamping
      dampingFactor={0.08}
      target={slide.cameraTarget}
      minDistance={1.8}
      maxDistance={16}
    />
  ) : null;
};
