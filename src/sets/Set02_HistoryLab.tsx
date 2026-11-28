import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Text } from '@react-three/drei';
import * as THREE from 'three';
import { SlideData } from '../data/data60';
import { DioramaBase } from '../components/DioramaBase';

export const Set02_HistoryLab: React.FC<{ slide: SlideData }> = ({ slide }) => {
  const fanRef1 = useRef<THREE.Mesh>(null);
  const fanRef2 = useRef<THREE.Mesh>(null);
  const shakeyRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (fanRef1.current) fanRef1.current.rotation.z = t * 9;
    if (fanRef2.current) fanRef2.current.rotation.z = t * 9;
    if (shakeyRef.current) {
      shakeyRef.current.position.z = 0.65 + Math.sin(t * 0.9) * 0.22;
    }
  });

  const isWinter = slide.id === 's08';

  return (
    <group>
      <DioramaBase
        width={8.4}
        depth={4.8}
        surfaceColor={isWinter ? '#19222d' : '#24211d'}
        trimColor="#4a3c2c"
        plaque="SET 02 · HISTORICAL LAB CORRIDOR (1950–2012)"
      />

      {/* 1956 Dartmouth Chalkboard & Seminar Table */}
      <group position={[-2.9, 0, -0.7]}>
        {/* Chalkboard stand */}
        <mesh position={[0, 1.05, -0.6]} castShadow>
          <boxGeometry args={[1.8, 1.1, 0.08]} />
          <meshStandardMaterial color="#1f3328" roughness={0.92} />
        </mesh>
        <mesh position={[0, 1.05, -0.65]}>
          <boxGeometry args={[1.92, 1.22, 0.05]} />
          <meshStandardMaterial color="#6b4c30" roughness={0.7} />
        </mesh>
        <Text position={[0, 1.15, -0.55]} fontSize={0.11} color="#e2e8f0" maxWidth={1.6} textAlign="center">
          1956 DARTMOUTH{"\n"}“10 scientists, 1 summer”
        </Text>
        {/* Wooden seminar table + stylized wooden scientist busts */}
        <mesh position={[0, 0.42, 0.35]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 0.07, 0.85]} />
          <meshStandardMaterial color="#705136" roughness={0.65} />
        </mesh>
        {[-0.45, 0, 0.45].map((x, idx) => (
          <group key={idx} position={[x, 0.46, 0.45]}>
            <mesh position={[0, 0.22, 0]} castShadow>
              <cylinderGeometry args={[0.09, 0.14, 0.42, 16]} />
              <meshStandardMaterial color="#d6cfc2" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.53, 0]} castShadow>
              <sphereGeometry args={[0.1, 16, 16]} />
              <meshStandardMaterial color="#e7e0d3" roughness={0.7} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 1966 ELIZA Vintage CRT Terminal */}
      <group position={[-0.9, 0, 0.4]}>
        <mesh position={[0, 0.38, 0]} castShadow>
          <boxGeometry args={[1.05, 0.76, 0.85]} />
          <meshStandardMaterial color="#c8bea8" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.42, 0.43]}>
          <planeGeometry args={[0.78, 0.52]} />
          <meshStandardMaterial color="#0b1f12" emissive="#10b981" emissiveIntensity={0.28} />
        </mesh>
        <Html position={[0, 0.42, 0.45]} transform distanceFactor={3.4}>
          <div
            style={{
              width: 170,
              fontFamily: 'monospace',
              fontSize: 9,
              color: '#4ade80',
              background: '#07140b',
              padding: 6,
              borderRadius: 4,
              lineHeight: 1.45,
            }}
          >
            <div>ELIZA (1966)</div>
            <div>&gt; I feel lonely.</div>
            <div>&gt; WHY DO YOU FEEL LONELY?</div>
          </div>
        </Html>
      </group>

      {/* 1969 Shakey Robot & Colored Wooden Blocks */}
      <group position={[0.7, 0, 0.1]}>
        {/* Colored blocks */}
        <mesh position={[0.35, 0.16, 1.15]} castShadow>
          <boxGeometry args={[0.32, 0.32, 0.32]} />
          <meshStandardMaterial color="#c2410c" roughness={0.6} />
        </mesh>
        <mesh position={[-0.1, 0.14, 1.3]} castShadow>
          <boxGeometry args={[0.28, 0.28, 0.28]} />
          <meshStandardMaterial color="#2563eb" roughness={0.6} />
        </mesh>
        {/* Shakey wheeled chassis */}
        <group ref={shakeyRef} position={[0, 0, 0.65]}>
          <mesh position={[0, 0.2, 0]} castShadow>
            <boxGeometry args={[0.52, 0.3, 0.52]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.55} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.72, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 0.75, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, 1.12, 0.05]} castShadow>
            <boxGeometry args={[0.34, 0.22, 0.28]} />
            <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.4} />
          </mesh>
        </group>
      </group>

      {/* 1980s Frosted LISP Rack (AI Winter) + 2012 AlexNet GPU */}
      <group position={[2.6, 0, -0.2]}>
        {/* LISP Server Rack */}
        <mesh position={[0, 0.9, -0.3]} castShadow>
          <boxGeometry args={[1.0, 1.8, 0.9]} />
          <meshStandardMaterial
            color={isWinter ? '#8fb8d8' : '#334155'}
            roughness={isWinter ? 0.25 : 0.65}
            metalness={0.35}
          />
        </mesh>
        {/* Frost ice crystals during AI Winter */}
        {isWinter &&
          [
            [-0.45, 1.6, 0.2],
            [0.38, 1.2, 0.22],
            [0.0, 1.88, -0.1],
            [-0.2, 0.5, 0.24],
          ].map((pos, idx) => (
            <mesh key={idx} position={pos as [number, number, number]} rotation={[0.4, idx, 0.3]} castShadow>
              <octahedronGeometry args={[0.22, 0]} />
              <meshPhysicalMaterial
                color="#dbeafe"
                transmission={0.75}
                roughness={0.12}
                thickness={0.4}
              />
            </mesh>
          ))}

        {/* 2012 AlexNet Dual-Fan GPU Card on stand */}
        <group position={[0.1, 0.35, 1.05]} rotation={[-0.25, -0.35, 0]}>
          <mesh castShadow>
            <boxGeometry args={[1.35, 0.55, 0.16]} />
            <meshStandardMaterial color="#18181b" metalness={0.65} roughness={0.35} />
          </mesh>
          <mesh ref={fanRef1} position={[-0.32, 0, 0.09]}>
            <cylinderGeometry args={[0.2, 0.2, 0.03, 8]} />
            <meshStandardMaterial color="#4ade80" emissive="#22c55e" emissiveIntensity={0.6} />
          </mesh>
          <mesh ref={fanRef2} position={[0.32, 0, 0.09]}>
            <cylinderGeometry args={[0.2, 0.2, 0.03, 8]} />
            <meshStandardMaterial color="#4ade80" emissive="#22c55e" emissiveIntensity={0.6} />
          </mesh>
          <Text position={[0, -0.4, 0]} fontSize={0.11} color="#86efac">
            2012 · ALEXNET GPU
          </Text>
        </group>
      </group>
    </group>
  );
};
