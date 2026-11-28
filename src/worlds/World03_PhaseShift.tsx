import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SlideData } from '../data/data60';

export const World03_PhaseShift: React.FC<{ slide: SlideData }> = ({ slide }) => {
  const pointsRef = useRef<THREE.Points>(null);
  const count = 9000;

  const { fluidPos, crystalPos, currentPos, colors } = useMemo(() => {
    const fPos = new Float32Array(count * 3);
    const cPos = new Float32Array(count * 3);
    const cur = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);

    const gridSide = 21; // 21^3 = 9261
    const cWarm = new THREE.Color('#38bdf8');
    const cIce = new THREE.Color('#e0f2fe');

    for (let i = 0; i < count; i++) {
      // Chaotic fluid sphere
      const r = 2.8 * Math.cbrt(Math.random());
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      fPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      fPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      fPos[i * 3 + 2] = r * Math.cos(phi);

      // Sharp crystalline cubic lattice
      const gx = (i % gridSide) - gridSide / 2;
      const gy = (Math.floor(i / gridSide) % gridSide) - gridSide / 2;
      const gz = (Math.floor(i / (gridSide * gridSide)) % gridSide) - gridSide / 2;
      cPos[i * 3] = gx * 0.22;
      cPos[i * 3 + 1] = gy * 0.22;
      cPos[i * 3 + 2] = gz * 0.22;

      cur[i * 3] = fPos[i * 3];
      cur[i * 3 + 1] = fPos[i * 3 + 1];
      cur[i * 3 + 2] = fPos[i * 3 + 2];

      const mix = i % 3 === 0 ? cIce : cWarm;
      col[i * 3] = mix.r;
      col[i * 3 + 1] = mix.g;
      col[i * 3 + 2] = mix.b;
    }
    return { fluidPos: fPos, crystalPos: cPos, currentPos: cur, colors: col };
  }, []);

  const morphRef = useRef(0);

  useFrame(({ clock, pointer }, delta) => {
    if (!pointsRef.current) return;
    const t = clock.getElapsedTime();
    const targetMorph = slide.id === 's15' || slide.id === 's17' ? 1.0 : 0.25 + 0.25 * Math.sin(t * 0.6);
    morphRef.current = THREE.MathUtils.lerp(morphRef.current, targetMorph, 1 - Math.exp(-2.8 * delta));

    const attr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const m = morphRef.current;

    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      const jitter = (1 - m) * 0.14 * Math.sin(t * 2.2 + i * 0.05);
      arr[ix] = THREE.MathUtils.lerp(fluidPos[ix], crystalPos[ix], m) + jitter;
      arr[ix + 1] = THREE.MathUtils.lerp(fluidPos[ix + 1], crystalPos[ix + 1], m) + jitter;
      arr[ix + 2] = THREE.MathUtils.lerp(fluidPos[ix + 2], crystalPos[ix + 2], m);
    }
    attr.needsUpdate = true;

    pointsRef.current.rotation.y = t * 0.16 + pointer.x * 0.35;
    pointsRef.current.rotation.x = t * 0.07 + pointer.y * 0.2;
  });

  return (
    <group position={[1.1, 0, 0]}>
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={count} array={currentPos} itemSize={3} />
          <bufferAttribute attach="attributes-color" count={count} array={colors} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial
          size={0.036}
          vertexColors
          transparent
          opacity={0.9}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
};
