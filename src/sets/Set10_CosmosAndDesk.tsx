import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Text } from '@react-three/drei';
import * as THREE from 'three';
import { SlideData } from '../data/data60';
import { DioramaBase } from '../components/DioramaBase';

export const Set10_CosmosAndDesk: React.FC<{ slide: SlideData }> = ({ slide }) => {
  const ring1 = useRef<THREE.Mesh>(null);
  const ring2 = useRef<THREE.Mesh>(null);
  const flameRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ring1.current) ring1.current.rotation.z = t * 0.28;
    if (ring2.current) ring2.current.rotation.x = t * 0.22;
    if (flameRef.current) {
      const f = 1 + Math.sin(t * 14) * 0.08 + Math.cos(t * 23) * 0.06;
      flameRef.current.scale.set(f, 1.35 * f, f);
    }
  });

  const showDesk = slide.id === 's49';
  const showMatch = slide.id === 's50';

  return (
    <group>
      <DioramaBase
        width={7.6}
        depth={5.2}
        surfaceColor={showMatch ? '#0b0a0a' : '#141720'}
        trimColor="#3b332b"
        plaque={
          showMatch
            ? 'SET 10 · WE ARE THE MATCHSTICK OF THE COSMOS'
            : showDesk
            ? 'SET 10 · META PLOT TWIST · DEVELOPER DESK'
            : 'SET 10 · KARDASHEV SCALE & DYSON SWARM'
        }
      />

      {/* s47 & s48: Metallic Dyson Swarm Collector Rings around a Star */}
      {!showDesk && !showMatch && (
        <group position={[0, 1.55, 0]}>
          <mesh>
            <sphereGeometry args={[0.52, 32, 32]} />
            <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={2.2} />
          </mesh>
          <pointLight intensity={3.2} distance={8} color="#fde68a" />
          <mesh ref={ring1} rotation={[Math.PI / 2.6, 0.3, 0]}>
            <torusGeometry args={[1.15, 0.045, 12, 48]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh ref={ring2} rotation={[Math.PI / 3.2, -0.5, 0.4]}>
            <torusGeometry args={[1.55, 0.04, 12, 48]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
          </mesh>
          <Text position={[0, -1.35, 0]} fontSize={0.12} color="#fcd34d">
            TYPE II · DYSON SWARM (10²⁶ W)
          </Text>
        </group>
      )}

      {/* s49: Meta Plot Twist — Real Developer's Desk with Laptop running this project */}
      {showDesk && (
        <group position={[0, 0, 0.3]}>
          {/* Laptop Base */}
          <mesh position={[0, 0.04, 0.35]} castShadow>
            <boxGeometry args={[1.65, 0.07, 1.1]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
          </mesh>
          {/* Laptop Screen */}
          <group position={[0, 0.56, -0.22]} rotation={[-0.18, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[1.65, 1.05, 0.05]} />
              <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.25} />
            </mesh>
            <Html position={[0, 0, 0.035]} transform distanceFactor={3.2}>
              <div className="diegetic-screen" style={{ width: 235, fontSize: 9.5, lineHeight: 1.5 }}>
                <div style={{ color: '#4ade80' }}>$ git push origin main</div>
                <div>✓ Built 60 slides · 10 3D Diorama Sets</div>
                <div style={{ color: '#fbbf24' }}>
                  Today is the weakest AI will ever be.
                </div>
              </div>
            </Html>
          </group>
        </group>
      )}

      {/* s50: Epilogue — A Single Lit Wooden Matchstick in the Dark */}
      {showMatch && (
        <group position={[0, 0.5, 0.2]} rotation={[0, 0, -0.18]}>
          {/* Wooden Stick */}
          <mesh position={[0, 0.35, 0]} castShadow>
            <boxGeometry args={[0.06, 1.2, 0.06]} />
            <meshStandardMaterial color="#c89d66" roughness={0.85} />
          </mesh>
          {/* Match Head */}
          <mesh position={[0, 0.96, 0]}>
            <sphereGeometry args={[0.065, 16, 16]} />
            <meshStandardMaterial color="#7f1d1d" roughness={0.7} />
          </mesh>
          {/* Warm Flickering Flame */}
          <mesh ref={flameRef} position={[0, 1.18, 0]}>
            <coneGeometry args={[0.085, 0.28, 16]} />
            <meshStandardMaterial color="#fef08a" emissive="#f97316" emissiveIntensity={2.8} />
          </mesh>
          <pointLight position={[0, 1.25, 0.1]} intensity={3.5} distance={7} color="#ffaa44" />
        </group>
      )}
    </group>
  );
};
