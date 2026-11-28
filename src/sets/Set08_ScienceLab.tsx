import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line, Text } from '@react-three/drei';
import * as THREE from 'three';
import { SlideData } from '../data/data60';
import { DioramaBase } from '../components/DioramaBase';

export const Set08_ScienceLab: React.FC<{ slide: SlideData }> = ({ slide }) => {
  const proteinRef = useRef<THREE.Group>(null);
  const armRef = useRef<THREE.Group>(null);

  // Parametric Riemann Zeta-inspired critical-line spiral passing through origin at zeros
  const zetaPoints = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 260; i++) {
      const t = (i / 260) * Math.PI * 10;
      const r = Math.abs(Math.sin(t * 0.5)) * (0.45 + 0.15 * Math.cos(t * 0.25));
      const x = r * Math.cos(t);
      const y = r * Math.sin(t);
      const z = (i / 260 - 0.5) * 0.35;
      pts.push([x, y, z]);
    }
    return pts;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (proteinRef.current) {
      proteinRef.current.rotation.y = t * 0.45;
      proteinRef.current.rotation.x = Math.sin(t * 0.6) * 0.2;
    }
    if (armRef.current) {
      armRef.current.rotation.y = Math.sin(t * 0.8) * 0.35;
    }
  });

  const isLeanVerified = slide.id === 's37';

  return (
    <group>
      <DioramaBase
        width={8.4}
        depth={5.4}
        surfaceColor="#121b1a"
        trimColor="#2b453e"
        plaque="SET 08 · WET LAB · RIEMANN BLACKBOARD & LEAN 4 TERMINAL"
      />

      {/* s33 & s34: Wet Lab Bench + Robotic Arm + Folding Protein Sculpture */}
      <group position={[-2.2, 0, 0.8]}>
        {/* Lab Bench */}
        <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.72, 1.3]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
        </mesh>
        {/* Articulated Robotic Pipette Arm */}
        <group ref={armRef} position={[-0.65, 0.72, -0.25]}>
          <mesh position={[0, 0.25, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.14, 0.5, 16]} />
            <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0.35, 0.55, 0.15]} rotation={[0, 0, -0.9]} castShadow>
            <boxGeometry args={[0.1, 0.85, 0.1]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
        {/* Folding Protein Ribbon (TorusKnot in Emerald/Teal) */}
        <group ref={proteinRef} position={[0.35, 1.25, 0.1]}>
          <mesh castShadow>
            <torusKnotGeometry args={[0.32, 0.085, 100, 16, 2, 3]} />
            <meshPhysicalMaterial color="#10b981" roughness={0.22} metalness={0.15} clearcoat={0.8} />
          </mesh>
        </group>
        <Text position={[0, 0.75, 0.55]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.095} color="#0f172a">
          ALPHAFOLD · AI SCIENTIST
        </Text>
      </group>

      {/* s36: Giant Lecture Hall Glass Blackboard with Live 3D Riemann Critical Line */}
      <group position={[0.8, 1.45, -1.3]}>
        <mesh castShadow>
          <boxGeometry args={[3.4, 2.0, 0.08]} />
          <meshStandardMaterial color="#0c1c18" roughness={0.4} metalness={0.2} />
        </mesh>
        <group position={[0, 0, 0.12]}>
          <Line points={zetaPoints} color="#34d399" lineWidth={2.0} />
          {/* Origin Golden Zero Marker */}
          <mesh>
            <sphereGeometry args={[0.065, 16, 16]} />
            <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={1.6} />
          </mesh>
          <Text position={[0, 0.78, 0]} fontSize={0.12} color="#a7f3d0">
            ζ(1/2 + it) = 0 · CRITICAL LINE
          </Text>
        </group>
      </group>

      {/* s37: Mathematician's Desk & Lean 4 Verification Terminal */}
      <group position={[2.2, 0, 0.9]} rotation={[0, -0.35, 0]}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[1.55, 0.9, 0.14]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.35} />
        </mesh>
        <Html position={[0, 0.48, 0.09]} transform distanceFactor={3.4}>
          <div
            className="diegetic-screen"
            style={{
              width: 220,
              fontSize: 9.5,
              borderColor: isLeanVerified ? '#10b981' : '#334155',
              background: isLeanVerified ? 'rgba(6, 36, 24, 0.95)' : 'rgba(10, 14, 18, 0.92)',
            }}
          >
            <div style={{ color: '#34d399', fontWeight: 700 }}>LEAN 4 FORMAL KERNEL</div>
            <div style={{ marginTop: 4 }}>theorem riemann_hypothesis : ...</div>
            <div style={{ color: '#6ee7b7', marginTop: 4 }}>
              ✓ 0 errors · 0 sorry · 0 custom axioms
            </div>
          </div>
        </Html>
        {isLeanVerified && (
          <pointLight position={[0, 0.8, 0.6]} intensity={2.4} distance={5} color="#10b981" />
        )}
      </group>
    </group>
  );
};
