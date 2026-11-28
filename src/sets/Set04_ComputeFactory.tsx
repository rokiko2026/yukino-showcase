import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { SlideData } from '../data/data60';
import { DioramaBase } from '../components/DioramaBase';

export const Set04_ComputeFactory: React.FC<{ slide: SlideData }> = ({ slide }) => {
  const dropRef = useRef<THREE.Group>(null);
  const latticeRef = useRef<THREE.Group>(null);

  const metrBars = useMemo(
    () => [
      { year: '2022', h: 0.15, label: '2m' },
      { year: '2023', h: 0.38, label: '15m' },
      { year: '2024', h: 0.9, label: '1h' },
      { year: '2025', h: 1.85, label: '8h' },
      { year: '2026', h: 3.3, label: '40h+' },
    ],
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (latticeRef.current) {
      latticeRef.current.rotation.y = t * 0.35;
    }
    if (dropRef.current) {
      dropRef.current.children.forEach((child, idx) => {
        const phase = ((t * 1.8 + idx * 0.22) % 1);
        child.position.y = 1.45 - phase * 1.15;
      });
    }
  });

  const isEmergence = slide.id === 's15';

  return (
    <group>
      <DioramaBase
        width={8.4}
        depth={5.4}
        surfaceColor="#171d26"
        trimColor="#334155"
        plaque="SET 04 · COMPUTE FACTORY · BENCHMARKS & METR"
      />

      {/* s15: Glass Phase-Transition Water Tank (0°C Crystallization / Emergence) */}
      <group position={[-2.6, 0, 0.9]}>
        <mesh position={[0, 0.8, 0]}>
          <boxGeometry args={[1.4, 1.5, 1.4]} />
          <meshPhysicalMaterial
            color="#bae6fd"
            transmission={0.82}
            roughness={0.08}
            thickness={0.2}
            transparent
            opacity={0.45}
          />
        </mesh>
        <group ref={latticeRef} position={[0, 0.8, 0]}>
          <mesh castShadow>
            <icosahedronGeometry args={[0.42, isEmergence ? 0 : 2]} />
            <meshPhysicalMaterial
              color={isEmergence ? '#7dd3fc' : '#38bdf8'}
              roughness={isEmergence ? 0.1 : 0.4}
              metalness={0.15}
              wireframe={!isEmergence}
            />
          </mesh>
        </group>
        <Text position={[0, 1.72, 0]} fontSize={0.11} color="#7dd3fc">
          {isEmergence ? '0°C PHASE TRANSITION' : 'EMERGENCE TANK'}
        </Text>
      </group>

      {/* s16 & s17: 5-Level Agent Pedestal & MCP USB-C Hub */}
      <group position={[-0.6, 0, 0.6]}>
        {[0, 1, 2, 3, 4].map((lv) => {
          const h = 0.25 + lv * 0.24;
          return (
            <mesh key={lv} position={[-0.8 + lv * 0.38, h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.3, h, 0.55]} />
              <meshStandardMaterial
                color={lv === 4 ? '#f59e0b' : '#475569'}
                roughness={0.45}
                metalness={0.45}
              />
            </mesh>
          );
        })}
        <Text position={[0, 0.05, 0.6]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.11} color="#cbd5e1">
          L1 CHAT → L5 SWARM + MCP
        </Text>
      </group>

      {/* s18: Graveyard of Saturated Benchmarks (Fractured Glass Monoliths) */}
      <group position={[0.4, 0, -1.2]}>
        {['MMLU', 'GSM8K', 'GPQA', 'SWE-V'].map((name, idx) => (
          <group key={name} position={[-1.05 + idx * 0.72, 0, 0]} rotation={[0, 0, idx % 2 === 0 ? 0.08 : -0.1]}>
            <mesh position={[0, 0.45, 0]} castShadow>
              <boxGeometry args={[0.48, 0.9, 0.14]} />
              <meshStandardMaterial color="#334155" roughness={0.75} />
            </mesh>
            <Text position={[0, 0.52, 0.08]} fontSize={0.095} color="#cbd5e1">
              {name}
            </Text>
            <Text position={[0, 0.34, 0.08]} fontSize={0.075} color="#ef4444">
              SATURATED
            </Text>
          </group>
        ))}
      </group>

      {/* s19: METR 50% Task Time Horizon Physical Steel Columns */}
      <group position={[2.2, 0, -0.7]}>
        {metrBars.map((b, idx) => (
          <group key={b.year} position={[-0.9 + idx * 0.45, 0, 0]}>
            <mesh position={[0, b.h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.3, b.h, 0.34]} />
              <meshStandardMaterial
                color={idx === 4 ? '#f59e0b' : '#64748b'}
                emissive={idx === 4 ? '#d97706' : '#000000'}
                emissiveIntensity={idx === 4 ? 0.55 : 0}
                metalness={0.6}
                roughness={0.32}
              />
            </mesh>
            <Text position={[0, b.h + 0.16, 0]} fontSize={0.1} color="#f8fafc">
              {b.label}
            </Text>
          </group>
        ))}
        <Text position={[0, 0.05, 0.5]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.11} color="#fbbf24">
          METR HORIZON (40h+)
        </Text>
      </group>

      {/* s21: LLMflation Industrial Tap Water Faucet */}
      <group position={[2.6, 0, 1.2]}>
        {/* Pipe & Faucet */}
        <mesh position={[0, 0.9, -0.35]} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 1.8, 16]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0, 1.65, -0.05]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 0.65, 16]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
        </mesh>
        {/* Flowing token droplets */}
        <group ref={dropRef} position={[0, 0, 0.25]}>
          {[0, 1, 2, 3, 4].map((d) => (
            <mesh key={d}>
              <sphereGeometry args={[0.07, 14, 14]} />
              <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.1} />
            </mesh>
          ))}
        </group>
        {/* Basin */}
        <mesh position={[0, 0.18, 0.25]} receiveShadow>
          <cylinderGeometry args={[0.45, 0.36, 0.36, 24]} />
          <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.4} />
        </mesh>
        <Text position={[0, 0.06, 0.85]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.1} color="#7dd3fc">
          10× CHEAPER / YEAR
        </Text>
      </group>
    </group>
  );
};
