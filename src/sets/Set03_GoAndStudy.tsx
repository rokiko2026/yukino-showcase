import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line, Text } from '@react-three/drei';
import * as THREE from 'three';
import { SlideData } from '../data/data60';
import { DioramaBase } from '../components/DioramaBase';
import { useSlideStore } from '../store/useSlideStore';

export const Set03_GoAndStudy: React.FC<{ slide: SlideData }> = ({ slide }) => {
  const temperature = useSlideStore((s) => s.temperature);
  const ringRef = useRef<THREE.Mesh>(null);
  const latentRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ringRef.current) {
      const s = 1 + Math.sin(t * 2.5) * 0.14;
      ringRef.current.scale.set(s, s, 1);
    }
    if (latentRef.current) {
      latentRef.current.rotation.y = t * 0.25;
    }
  });

  // Sample realistic Go stone placement around Move 37
  const stones = useMemo(
    () => [
      { pos: [-0.7, -0.6], black: true },
      { pos: [-0.55, -0.45], black: false },
      { pos: [0.45, -0.6], black: true },
      { pos: [0.6, -0.45], black: false },
      { pos: [0.3, 0.55], black: true },
      { pos: [0.15, 0.4], black: false },
      { pos: [-0.45, 0.45], black: false },
      { pos: [-0.25, 0.2], black: true },
      { pos: [0.55, 0.15], black: false },
    ],
    []
  );

  const predictedWord =
    temperature < 0.4
      ? '管家 (91%)'
      : temperature < 1.2
      ? '私人医生 (44%)'
      : '窗外的黑乌鸦 (12%)';

  return (
    <group>
      <DioramaBase
        width={7.8}
        depth={5.0}
        surfaceColor="#1f1b18"
        trimColor="#5c4028"
        plaque="SET 03 · SEOUL GO TABLE · STUDY & LATENT VITRINE"
      />

      {/* s09: Authentic Kaya Wood Goban (Go Board) + Move 37 */}
      <group position={[-1.6, 0, 0.4]}>
        <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.3, 0.48, 2.3]} />
          <meshStandardMaterial color="#c89d66" roughness={0.55} metalness={0.05} />
        </mesh>
        {/* Grid lines */}
        {Array.from({ length: 13 }, (_, i) => {
          const offset = -0.96 + i * 0.16;
          return (
            <React.Fragment key={i}>
              <mesh position={[offset, 0.485, 0]}>
                <boxGeometry args={[0.008, 0.002, 1.92]} />
                <meshStandardMaterial color="#2a1f15" />
              </mesh>
              <mesh position={[0, 0.485, offset]}>
                <boxGeometry args={[1.92, 0.002, 0.008]} />
                <meshStandardMaterial color="#2a1f15" />
              </mesh>
            </React.Fragment>
          );
        })}
        {/* Stones */}
        {stones.map((st, idx) => (
          <mesh key={idx} position={[st.pos[0], 0.51, st.pos[1]]} castShadow>
            <cylinderGeometry args={[0.068, 0.068, 0.04, 20]} />
            <meshStandardMaterial
              color={st.black ? '#14161a' : '#f5f2eb'}
              roughness={0.28}
              metalness={0.08}
            />
          </mesh>
        ))}
        {/* Move 37: 5th-line shoulder hit */}
        <group position={[0.42, 0.52, -0.18]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.074, 0.074, 0.045, 24]} />
            <meshStandardMaterial color="#111318" roughness={0.2} metalness={0.15} />
          </mesh>
          <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
            <ringGeometry args={[0.1, 0.14, 32]} />
            <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={1.6} />
          </mesh>
        </group>

        {/* Match Clock beside board */}
        <group position={[-1.4, 0.14, 0.5]} rotation={[0, 0.35, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.55, 0.28, 0.25]} />
            <meshStandardMaterial color="#292524" roughness={0.6} />
          </mesh>
          <Text position={[0, 0.02, 0.13]} fontSize={0.08} color="#f59e0b">
            15:00
          </Text>
        </group>
      </group>

      {/* s11: Study Desk with Detective Novel & Mechanical Split-Flap Token Predictor */}
      <group position={[1.1, 0, 0.7]}>
        {/* Open Detective Book */}
        <mesh position={[0, 0.08, 0.4]} rotation={[0, -0.15, 0]} castShadow>
          <boxGeometry args={[1.1, 0.12, 0.78]} />
          <meshStandardMaterial color="#f2eadb" roughness={0.9} />
        </mesh>
        {/* Split-flap display unit */}
        <mesh position={[0, 0.56, -0.25]} castShadow>
          <boxGeometry args={[1.5, 0.72, 0.32]} />
          <meshStandardMaterial color="#22262e" roughness={0.5} metalness={0.4} />
        </mesh>
        <Html position={[0, 0.58, -0.07]} transform distanceFactor={3.5}>
          <div className="diegetic-screen" style={{ width: 210, fontSize: 10 }}>
            <div style={{ color: '#94a3b8', marginBottom: 4 }}>
              “真正的凶手其实是 ——”
            </div>
            <div style={{ color: '#fbbf24', fontSize: 13, fontWeight: 700 }}>
              {predictedWord}
            </div>
            <div style={{ color: '#64748b', marginTop: 4 }}>
              TEMP = {temperature.toFixed(2)}
            </div>
          </div>
        </Html>
      </group>

      {/* s12: Glass Vitrine containing 3D Semantic Vector Coordinate Frame */}
      <group position={[2.0, 0, -1.1]}>
        {/* Pedestal */}
        <mesh position={[0, 0.35, 0]} castShadow>
          <boxGeometry args={[1.7, 0.7, 1.5]} />
          <meshStandardMaterial color="#272c36" roughness={0.7} />
        </mesh>
        {/* Glass display box */}
        <mesh position={[0, 1.35, 0]}>
          <boxGeometry args={[1.55, 1.3, 1.35]} />
          <meshPhysicalMaterial
            color="#dbeafe"
            transmission={0.86}
            roughness={0.08}
            thickness={0.1}
            transparent
            opacity={0.4}
          />
        </mesh>
        {/* Vector math inside vitrine */}
        <group ref={latentRef} position={[0, 1.35, 0]}>
          <Line
            points={[
              [-0.45, -0.25, 0],
              [0.45, -0.25, 0],
              [0.45, 0.35, 0.25],
              [-0.45, 0.35, 0.25],
              [-0.45, -0.25, 0],
            ]}
            color="#f59e0b"
            lineWidth={1.6}
          />
          {[
            { pos: [-0.45, -0.25, 0], label: 'Man', color: '#60a5fa' },
            { pos: [0.45, -0.25, 0], label: 'Woman', color: '#f472b6' },
            { pos: [-0.45, 0.35, 0.25], label: 'King', color: '#fbbf24' },
            { pos: [0.45, 0.35, 0.25], label: 'Queen', color: '#34d399' },
          ].map((pt) => (
            <group key={pt.label} position={pt.pos as [number, number, number]}>
              <mesh>
                <sphereGeometry args={[0.06, 16, 16]} />
                <meshStandardMaterial color={pt.color} emissive={pt.color} emissiveIntensity={0.8} />
              </mesh>
              <Text position={[0, 0.13, 0]} fontSize={0.09} color="#f8fafc">
                {pt.label}
              </Text>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
};
