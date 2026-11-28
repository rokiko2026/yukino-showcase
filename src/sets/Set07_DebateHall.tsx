import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { SlideData } from '../data/data60';
import { DioramaBase } from '../components/DioramaBase';

export const Set07_DebateHall: React.FC<{ slide: SlideData }> = () => {
  const paperRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (paperRef.current) {
      const cycle = (t * 0.7) % 1;
      paperRef.current.position.x = 0.55 + cycle * 0.5;
    }
  });

  return (
    <group>
      <DioramaBase
        width={8.0}
        depth={5.0}
        surfaceColor="#1d1b1e"
        trimColor="#4a3e35"
        plaque="SET 07 · COFFEE CONVERGENCE · DOOMERS vs E/ACC · MODEL COLLAPSE"
      />

      {/* s28: Diplomacy Board + Ceramic Coffee Cup */}
      <group position={[-2.2, 0, 0.6]}>
        <mesh position={[0, 0.06, 0]} receiveShadow>
          <boxGeometry args={[1.7, 0.12, 1.3]} />
          <meshStandardMaterial color="#59412c" roughness={0.7} />
        </mesh>
        {/* Ceramic Coffee Cup */}
        <group position={[0.45, 0.28, 0.25]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.16, 0.13, 0.34, 24]} />
            <meshStandardMaterial color="#f5f0e6" roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.02, 24]} />
            <meshStandardMaterial color="#3b2314" roughness={0.2} />
          </mesh>
        </group>
        <Text position={[0, 0.08, 0.85]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.1} color="#d4a373">
          “FETCH COFFEE” → SELF-PRESERVATION
        </Text>
      </group>

      {/* s30: Two Facing Debate Podiums (Doomers vs e/acc) */}
      <group position={[0, 0, -0.3]}>
        {/* Doomers Podium (Crimson Light) */}
        <group position={[-0.95, 0, 0]} rotation={[0, 0.4, 0]}>
          <mesh position={[0, 0.65, 0]} castShadow>
            <boxGeometry args={[0.68, 1.3, 0.52]} />
            <meshStandardMaterial color="#3f1d24" roughness={0.55} />
          </mesh>
          <Text position={[0, 1.48, 0]} fontSize={0.13} color="#fca5a5">
            DOOMERS
          </Text>
          <pointLight position={[0, 1.6, 0.3]} intensity={1.4} distance={3.5} color="#ef4444" />
        </group>

        {/* e/acc Podium (Amber/Cobalt Light) */}
        <group position={[0.95, 0, 0]} rotation={[0, -0.4, 0]}>
          <mesh position={[0, 0.65, 0]} castShadow>
            <boxGeometry args={[0.68, 1.3, 0.52]} />
            <meshStandardMaterial color="#1d324a" roughness={0.55} />
          </mesh>
          <Text position={[0, 1.48, 0]} fontSize={0.13} color="#93c5fd">
            e / acc
          </Text>
          <pointLight position={[0, 1.6, 0.3]} intensity={1.4} distance={3.5} color="#3b82f6" />
        </group>
      </group>

      {/* s31: Office Photocopier spitting increasingly grey/noisy copies (Model Collapse) */}
      <group position={[2.4, 0, 0.5]}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[1.1, 1.1, 0.95]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.55} />
        </mesh>
        <mesh position={[0, 1.14, 0]} castShadow>
          <boxGeometry args={[1.05, 0.08, 0.9]} />
          <meshStandardMaterial color="#475569" roughness={0.4} />
        </mesh>
        {/* Outputting sheet */}
        <mesh ref={paperRef} position={[0.7, 0.85, 0]} castShadow>
          <boxGeometry args={[0.45, 0.015, 0.36]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.9} />
        </mesh>
        {/* Stack of degraded grey copies */}
        {[0, 1, 2, 3, 4].map((k) => (
          <mesh key={k} position={[0.85, 0.04 + k * 0.03, 0]} rotation={[0, k * 0.08, 0]}>
            <boxGeometry args={[0.45, 0.02, 0.36]} />
            <meshStandardMaterial color={`rgb(${230 - k * 35},${230 - k * 35},${230 - k * 35})`} />
          </mesh>
        ))}
        <Text position={[0.1, 0.06, 0.72]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.1} color="#94a3b8">
          GEN 100 · MODEL COLLAPSE
        </Text>
      </group>
    </group>
  );
};
