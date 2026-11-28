import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { SlideData } from '../data/data60';
import { DioramaBase } from '../components/DioramaBase';
import { useSlideStore } from '../store/useSlideStore';

export const Set09_TimeDilation: React.FC<{ slide: SlideData }> = ({ slide }) => {
  const forkBalance = useSlideStore((s) => s.forkBalance);
  const slowHandRef = useRef<THREE.Mesh>(null);
  const fastHandRef = useRef<THREE.Mesh>(null);
  const dividerRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (slowHandRef.current) slowHandRef.current.rotation.z = -t * 0.25;
    if (fastHandRef.current) fastHandRef.current.rotation.z = -t * 18.0;
    if (dividerRef.current) {
      const targetX = slide.id === 's46' ? forkBalance * 2.2 : 0;
      dividerRef.current.position.x = THREE.MathUtils.lerp(
        dividerRef.current.position.x,
        targetX,
        1 - Math.exp(-5 * delta)
      );
    }
  });

  return (
    <group>
      <DioramaBase
        width={8.4}
        depth={5.2}
        surfaceColor="#191b22"
        trimColor="#475569"
        plaque="SET 09 · SUBJECTIVE TIME DILATION & THE GREAT FORK"
      />

      {/* LEFT HALF: Warm Human Cafe (Slow Time / Aligned Abundance) */}
      <group position={[-2.1, 0, 0]}>
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <boxGeometry args={[3.9, 0.04, 4.8]} />
          <meshStandardMaterial color="#3b2f26" roughness={0.75} />
        </mesh>
        {/* Round Cafe Table + Coffee Cup */}
        <mesh position={[0, 0.45, 0.4]} castShadow>
          <cylinderGeometry args={[0.72, 0.72, 0.06, 28]} />
          <meshStandardMaterial color="#8c6239" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.22, 0.4]} castShadow>
          <cylinderGeometry args={[0.07, 0.28, 0.44, 16]} />
          <meshStandardMaterial color="#292524" roughness={0.5} />
        </mesh>
        <mesh position={[0.1, 0.62, 0.4]} castShadow>
          <cylinderGeometry args={[0.13, 0.1, 0.26, 20]} />
          <meshStandardMaterial color="#f5f0e6" roughness={0.25} />
        </mesh>
        {/* Slow Human Analog Clock */}
        <group position={[-0.2, 1.55, -1.4]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.52, 0.52, 0.08, 32]} />
            <meshStandardMaterial color="#f5f0e6" roughness={0.4} />
          </mesh>
          <mesh ref={slowHandRef} position={[0, 0, 0.06]}>
            <boxGeometry args={[0.04, 0.38, 0.02]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
          <Text position={[0, -0.72, 0]} fontSize={0.11} color="#fde68a">
            HUMAN: 5 MIN
          </Text>
        </group>
        <pointLight position={[0, 2.2, 0.5]} intensity={1.8} distance={5} color="#ffd8a8" />
      </group>

      {/* RIGHT HALF: Cold Liquid-Cooled Datacenter Corridor (Hyper-Speed Subjective Century) */}
      <group position={[2.1, 0, 0]}>
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <boxGeometry args={[3.9, 0.04, 4.8]} />
          <meshStandardMaterial color="#111827" roughness={0.35} metalness={0.5} />
        </mesh>
        {/* Server Racks */}
        {[-1.1, 0, 1.1].map((z, idx) => (
          <group key={idx} position={[0.85, 0.9, z]}>
            <mesh castShadow>
              <boxGeometry args={[0.85, 1.8, 0.72]} />
              <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.3} />
            </mesh>
            <mesh position={[-0.43, 0.2, 0]}>
              <boxGeometry args={[0.02, 1.4, 0.08]} />
              <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.4} />
            </mesh>
          </group>
        ))}
        {/* Hyper-speed AI Clock */}
        <group position={[-0.35, 1.55, -1.4]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.52, 0.52, 0.08, 32]} />
            <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.5} />
          </mesh>
          <mesh ref={fastHandRef} position={[0, 0, 0.06]}>
            <boxGeometry args={[0.04, 0.4, 0.02]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.5} />
          </mesh>
          <Text position={[0, -0.72, 0]} fontSize={0.11} color="#7dd3fc">
            DATACENTER: 100 YEARS
          </Text>
        </group>
      </group>

      {/* Interactive Physical Reality Divider Wall (Slides on s46) */}
      <mesh ref={dividerRef} position={[0, 1.15, 0]} castShadow>
        <boxGeometry args={[0.08, 2.3, 4.9]} />
        <meshPhysicalMaterial
          color="#f8fafc"
          transmission={0.65}
          roughness={0.1}
          metalness={0.2}
          transparent
          opacity={0.55}
        />
      </mesh>
    </group>
  );
};
