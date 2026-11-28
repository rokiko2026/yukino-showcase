import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { SlideData } from '../data/data60';

export const World05_RiemannWave: React.FC<{ slide: SlideData }> = () => {
  const groupRef = useRef<THREE.Group>(null);
  const pulseRef = useRef<THREE.Mesh>(null);

  const spiralPts = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 500; i++) {
      const t = (i / 500) * Math.PI * 16;
      const r = Math.abs(Math.sin(t * 0.5)) * (1.85 + 0.55 * Math.cos(t * 0.25));
      pts.push([r * Math.cos(t), r * Math.sin(t), (i / 500 - 0.5) * 4.8]);
    }
    return pts;
  }, []);

  useFrame(({ clock, pointer }) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y = t * 0.18 + pointer.x * 0.35;
      groupRef.current.rotation.x = Math.sin(t * 0.3) * 0.15 + pointer.y * 0.2;
    }
    if (pulseRef.current) {
      const s = 1 + ((t * 1.2) % 2.4);
      pulseRef.current.scale.set(s, s, 1);
      (pulseRef.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.7 - (s - 1) * 0.28);
    }
  });

  return (
    <group ref={groupRef} position={[1.1, 0, 0]}>
      <Line points={spiralPts} color="#34d399" lineWidth={2.0} transparent opacity={0.9} />
      {/* Origin Zero Singularity */}
      <mesh>
        <sphereGeometry args={[0.14, 32, 32]} />
        <meshBasicMaterial color="#fde047" />
      </mesh>
      {/* Expanding Harmonic Shockwave */}
      <mesh ref={pulseRef}>
        <ringGeometry args={[0.25, 0.29, 64]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};
