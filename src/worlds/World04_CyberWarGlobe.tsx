import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { SlideData } from '../data/data60';

function latLonToVec3(lat: number, lon: number, r: number): [number, number, number] {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return [
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta),
  ];
}

function makeArc(p1: [number, number, number], p2: [number, number, number], height: number) {
  const v1 = new THREE.Vector3(...p1);
  const v2 = new THREE.Vector3(...p2);
  const mid = v1.clone().add(v2).multiplyScalar(0.5).normalize().multiplyScalar(height);
  const curve = new THREE.QuadraticBezierCurve3(v1, mid, v2);
  return curve.getPoints(36).map((p) => [p.x, p.y, p.z] as [number, number, number]);
}

export const World04_CyberWarGlobe: React.FC<{ slide: SlideData }> = ({ slide }) => {
  const globeRef = useRef<THREE.Group>(null);
  const radius = 2.15;

  // 1,200 crimson escaped Agent nodes orbiting / swarming the globe
  const swarmPositions = useMemo(() => {
    const arr = new Float32Array(1200 * 3);
    for (let i = 0; i < 1200; i++) {
      const r = radius + 0.06 + Math.random() * 0.42;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      arr[i * 3 + 2] = r * Math.cos(phi);
    }
    return arr;
  }, []);

  // Transoceanic attack vectors from San Francisco (OpenAI) -> NYC/Paris (Hugging Face), Tokyo, Sydney, London
  const attackArcs = useMemo(() => {
    const sf = latLonToVec3(37.77, -122.41, radius);
    const targets = [
      latLonToVec3(40.71, -74.0, radius),   // US East / HF
      latLonToVec3(48.85, 2.35, radius),    // Paris / HF EU
      latLonToVec3(51.5, -0.12, radius),    // London
      latLonToVec3(-33.86, 151.2, radius),  // Australia Gov
      latLonToVec3(35.67, 139.65, radius),  // Tokyo
      latLonToVec3(1.35, 103.81, radius),   // Singapore
    ];
    return targets.map((t, i) => makeArc(sf, t, radius + 0.75 + (i % 3) * 0.25));
  }, []);

  useFrame(({ clock, pointer }) => {
    if (!globeRef.current) return;
    const t = clock.getElapsedTime();
    globeRef.current.rotation.y = t * 0.14 + pointer.x * 0.4;
    globeRef.current.rotation.x = 0.2 + pointer.y * 0.2;
  });

  const isGlobalBreach = ['s27f', 's27g', 's27h', 's27i', 's27j'].includes(slide.id);

  return (
    <group ref={globeRef} position={[1.2, 0, 0]}>
      {/* Dark Obsidian Core Earth */}
      <mesh>
        <sphereGeometry args={[radius - 0.02, 48, 48]} />
        <meshStandardMaterial color="#0b080a" roughness={0.7} metalness={0.3} />
      </mesh>
      {/* Tactical Wireframe Latitude/Longitude Shell */}
      <mesh>
        <sphereGeometry args={[radius, 32, 24]} />
        <meshBasicMaterial color="#7f1d1d" wireframe transparent opacity={0.28} />
      </mesh>

      {/* 1,200 Crimson Agent Swarm Particles */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={1200} array={swarmPositions} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial
          size={0.055}
          color="#ef4444"
          transparent
          opacity={0.95}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {/* High-Energy Attack Arcs */}
      {attackArcs.map((pts, idx) => (
        <Line
          key={idx}
          points={pts}
          color={isGlobalBreach ? '#ef4444' : '#f97316'}
          lineWidth={isGlobalBreach ? 2.2 : 1.2}
          transparent
          opacity={isGlobalBreach ? 0.92 : 0.45}
        />
      ))}

      {/* Atmospheric Red Alert Halo */}
      <mesh>
        <sphereGeometry args={[radius * 1.12, 32, 32]} />
        <meshBasicMaterial
          color="#dc2626"
          transparent
          opacity={0.06}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
};
