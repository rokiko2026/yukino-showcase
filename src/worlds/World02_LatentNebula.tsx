import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { SlideData } from '../data/data60';

export const World02_LatentNebula: React.FC<{ slide: SlideData }> = ({ slide }) => {
  const groupRef = useRef<THREE.Group>(null);
  const count = 16000;

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c1 = new THREE.Color('#38bdf8');
    const c2 = new THREE.Color('#f59e0b');
    const c3 = new THREE.Color('#818cf8');

    for (let i = 0; i < count; i++) {
      // Spiral galaxy / semantic manifold clusters
      const arm = i % 4;
      const radius = Math.pow(Math.random(), 0.7) * 5.2;
      const angle = radius * 1.45 + (arm * Math.PI) / 2 + (Math.random() - 0.5) * 0.65;
      const y = (Math.random() - 0.5) * (1.8 / (1 + radius * 0.35));

      pos[i * 3] = Math.cos(angle) * radius;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(angle) * radius;

      const mixCol = radius < 1.5 ? c2 : arm % 2 === 0 ? c1 : c3;
      col[i * 3] = mixCol.r;
      col[i * 3 + 1] = mixCol.g;
      col[i * 3 + 2] = mixCol.b;
    }
    return { positions: pos, colors: col };
  }, []);

  // Attention arcs linking distant semantic clusters
  const attentionArcs = useMemo(() => {
    const arcs: [number, number, number][][] = [];
    for (let i = 0; i < 18; i++) {
      const a1 = (i / 18) * Math.PI * 2;
      const a2 = a1 + 2.1;
      const r1 = 1.4 + (i % 3) * 0.9;
      const r2 = 1.8 + ((i + 1) % 3) * 0.8;
      arcs.push([
        [Math.cos(a1) * r1, Math.sin(i) * 0.4, Math.sin(a1) * r1],
        [0, 0.9 * (i % 2 === 0 ? 1 : -1), 0],
        [Math.cos(a2) * r2, -Math.sin(i) * 0.4, Math.sin(a2) * r2],
      ]);
    }
    return arcs;
  }, []);

  useFrame(({ clock, pointer }, delta) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.rotation.y = t * 0.08 + pointer.x * 0.35;
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      0.32 + pointer.y * 0.25,
      1 - Math.exp(-3 * delta)
    );
  });

  const isMove37 = slide.id === 's09';

  return (
    <group ref={groupRef} position={[1.1, 0, 0]}>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
          <bufferAttribute attach="attributes-color" count={count} array={colors} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial
          size={0.032}
          vertexColors
          transparent
          opacity={0.85}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {/* Luminous Attention Filaments */}
      {attentionArcs.map((pts, idx) => (
        <Line
          key={idx}
          points={pts}
          color={isMove37 ? '#fbbf24' : '#38bdf8'}
          lineWidth={0.9}
          transparent
          opacity={0.35}
        />
      ))}

      {/* Core singularity glow (Move 37 golden spark) */}
      <mesh>
        <sphereGeometry args={[isMove37 ? 0.28 : 0.16, 32, 32]} />
        <meshBasicMaterial color={isMove37 ? '#fde047' : '#bae6fd'} />
      </mesh>
    </group>
  );
};
