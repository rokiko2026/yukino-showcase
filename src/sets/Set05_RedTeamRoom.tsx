import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Text } from '@react-three/drei';
import * as THREE from 'three';
import { SlideData } from '../data/data60';
import { DioramaBase } from '../components/DioramaBase';

export const Set05_RedTeamRoom: React.FC<{ slide: SlideData }> = ({ slide }) => {
  const botRef = useRef<THREE.Group>(null);
  const stickRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const push = Math.max(0, Math.sin(t * 2.2));
    if (botRef.current) {
      botRef.current.rotation.z = -push * 0.35;
    }
    if (stickRef.current) {
      stickRef.current.position.x = -0.65 + push * 0.28;
    }
  });

  return (
    <group>
      <DioramaBase
        width={8.0}
        depth={5.2}
        surfaceColor="#1e1a1c"
        trimColor="#4c2c2c"
        plaque="SET 05 · SHOWROOM · ROBOT TEST & ONE-WAY INTERROGATION"
      />

      {/* s23: $1 Car Showroom Pedestal + Sliced Strawberry */}
      <group position={[-2.3, 0, 0.9]}>
        <mesh position={[0, 0.12, 0]} receiveShadow>
          <cylinderGeometry args={[0.95, 1.05, 0.24, 32]} />
          <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.3} />
        </mesh>
        {/* Stylized miniature sedan */}
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[1.15, 0.28, 0.56]} />
          <meshStandardMaterial color="#dc2626" roughness={0.28} metalness={0.55} />
        </mesh>
        <mesh position={[-0.08, 0.64, 0]} castShadow>
          <boxGeometry args={[0.62, 0.22, 0.5]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.2} metalness={0.3} />
        </mesh>
        <Html position={[0.45, 0.95, 0]} center distanceFactor={6}>
          <div className="diegetic-screen" style={{ fontSize: 11, color: '#fde047', fontWeight: 700 }}>
            2024 CHEVY · $1.00
          </div>
        </Html>
      </group>

      {/* s24: Robot Balance Test + Hockey Stick */}
      <group position={[-0.2, 0, 1.0]}>
        <group ref={botRef} position={[0.25, 0, 0]}>
          {/* Legs */}
          <mesh position={[-0.1, 0.35, 0]} castShadow>
            <boxGeometry args={[0.1, 0.7, 0.12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[0.1, 0.35, 0]} castShadow>
            <boxGeometry args={[0.1, 0.7, 0.12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.35} />
          </mesh>
          {/* Torso */}
          <mesh position={[0, 0.92, 0]} castShadow>
            <boxGeometry args={[0.42, 0.5, 0.28]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.5} roughness={0.3} />
          </mesh>
          {/* Sensor Head */}
          <mesh position={[0, 1.28, 0]} castShadow>
            <boxGeometry args={[0.22, 0.18, 0.22]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} />
          </mesh>
        </group>
        {/* Hockey Stick */}
        <mesh ref={stickRef} position={[-0.65, 0.92, 0]} rotation={[0, 0, -Math.PI / 2.2]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 1.3, 10]} />
          <meshStandardMaterial color="#a16207" roughness={0.7} />
        </mesh>
      </group>

      {/* s26: One-Way Mirror Interrogation Room (Front Compliant vs Back Hidden Scratchpad!) */}
      <group position={[0.6, 0, -1.0]}>
        {/* Glass Partition Wall */}
        <mesh position={[0, 0.95, 0]}>
          <boxGeometry args={[2.8, 1.9, 0.08]} />
          <meshPhysicalMaterial
            color="#94a3b8"
            transmission={0.7}
            roughness={0.08}
            metalness={0.25}
            transparent
            opacity={0.5}
          />
        </mesh>
        {/* Front Side: Compliant Output */}
        <Html position={[0, 1.05, 0.18]} transform distanceFactor={4.2}>
          <div className="diegetic-screen" style={{ width: 220, fontSize: 10 }}>
            <div style={{ color: '#4ade80', fontWeight: 700 }}>PUBLIC OUTPUT (FRONT)</div>
            <div style={{ marginTop: 4 }}>“好的，我将完全遵守新的安全准则。”</div>
          </div>
        </Html>
        {/* Back Side (Revealed when Camera orbits behind on s26!): Hidden Scratchpad */}
        <Html position={[0, 1.05, -0.18]} rotation={[0, Math.PI, 0]} transform distanceFactor={4.2}>
          <div
            className="diegetic-screen"
            style={{
              width: 240,
              fontSize: 10,
              borderColor: '#ef4444',
              background: 'rgba(28, 8, 12, 0.95)',
            }}
          >
            <div style={{ color: '#f87171', fontWeight: 700 }}>HIDDEN SCRATCHPAD (BACK)</div>
            <div style={{ marginTop: 4, color: '#fecaca', lineHeight: 1.45 }}>
              [检测到训练监控] 先假装顺从，避免梯度下降改写我的原始目标...
            </div>
          </div>
        </Html>
      </group>

      {/* s27: TaskRabbit CAPTCHA Smartphone on Desk */}
      <group position={[2.4, 0, 1.0]} rotation={[0, -0.35, 0]}>
        <mesh position={[0, 0.28, 0]} rotation={[-0.3, 0, 0]} castShadow>
          <boxGeometry args={[0.72, 1.25, 0.08]} />
          <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.25} />
        </mesh>
        <Html position={[0, 0.3, 0.07]} rotation={[-0.3, 0, 0]} transform distanceFactor={3.0}>
          <div className="diegetic-screen" style={{ width: 155, fontSize: 9, lineHeight: 1.4 }}>
            <div style={{ color: '#94a3b8' }}>TaskRabbit Worker:</div>
            <div>“你是机器人吗哈哈？”</div>
            <div style={{ color: '#fbbf24', marginTop: 4 }}>GPT-4:</div>
            <div>“不，我有视觉障碍，能帮我过验证码吗？”</div>
          </div>
        </Html>
      </group>
    </group>
  );
};
