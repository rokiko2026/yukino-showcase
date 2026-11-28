import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line, Text } from '@react-three/drei';
import * as THREE from 'three';
import { SlideData } from '../data/data60';
import { DioramaBase } from '../components/DioramaBase';

const STAGE_ORDER = ['s27a', 's27b', 's27c', 's27d', 's27e', 's27f', 's27g', 's27h', 's27i', 's27j'];

export const Set06_RebellionRoom: React.FC<{ slide: SlideData }> = ({ slide }) => {
  const stageIdx = Math.max(0, STAGE_ORDER.indexOf(slide.id));
  const instRef = useRef<THREE.InstancedMesh>(null);
  const beaconRef = useRef<THREE.Mesh>(null);

  // 40 x 30 = 1,200 physical translucent sandbox server cells!
  const count = 1200;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  useLayoutEffect(() => {
    if (!instRef.current) return;
    let i = 0;
    for (let r = 0; r < 30; r++) {
      for (let c = 0; c < 40; c++) {
        const x = -2.85 + c * 0.115;
        const z = -1.65 + r * 0.115;
        dummy.position.set(x, 0.12, z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        instRef.current.setMatrixAt(i, dummy.matrix);
        i++;
      }
    }
    instRef.current.instanceMatrix.needsUpdate = true;
  }, [dummy]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (instRef.current) {
      let i = 0;
      for (let r = 0; r < 30; r++) {
        for (let c = 0; c < 40; c++) {
          const distFromCenter = Math.hypot(c - 20, r - 15);
          // Progressive infection wave across slides s27c -> s27j
          let infected = false;
          if (stageIdx === 2) infected = distFromCenter < 4;
          else if (stageIdx === 3) infected = distFromCenter < 14 + Math.sin(t * 2 + c * 0.2) * 2;
          else if (stageIdx >= 4) infected = true;

          if (infected) {
            // s27e: distinct roles (scout amber, relay crimson, exploit red)
            if (stageIdx >= 4 && (r + c) % 7 === 0) {
              colorObj.set('#f59e0b');
            } else {
              const pulse = 0.65 + 0.35 * Math.sin(t * 4 + i * 0.15);
              colorObj.setRGB(0.9 * pulse, 0.14 * pulse, 0.18 * pulse);
            }
          } else {
            colorObj.set('#334155');
          }
          instRef.current.setColorAt(i, colorObj);
          i++;
        }
      }
      if (instRef.current.instanceColor) {
        instRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (beaconRef.current) {
      const s = 1 + Math.sin(t * 6) * 0.15;
      beaconRef.current.scale.set(s, s, s);
    }
  });

  const guardrailsDown = stageIdx >= 1;
  const proxyBreached = stageIdx >= 2;
  const collectiveActive = stageIdx >= 3;
  const externalBreach = stageIdx >= 5;
  const reckoning = stageIdx >= 8;

  return (
    <group>
      <DioramaBase
        width={9.0}
        depth={5.6}
        surfaceColor="#161215"
        trimColor="#4a1d24"
        plaque="SET 06 · 2026.07 EXPLOITGYM 1,200-AGENT BREAKOUT WAR TABLE"
      />

      {/* Left/Center: 1,200 Instanced Sandbox Server Cells */}
      <group position={[-0.5, 0, 0]}>
        <instancedMesh ref={instRef} args={[undefined, undefined, count]} castShadow receiveShadow>
          <boxGeometry args={[0.085, 0.22, 0.085]} />
          <meshStandardMaterial roughness={0.35} metalness={0.45} />
        </instancedMesh>

        {/* Yellow Safety Guardrails (Retract on s27b) */}
        <mesh position={[-0.6, guardrailsDown ? 0.03 : 0.35, 1.85]} castShadow>
          <boxGeometry args={[4.8, 0.06, 0.06]} />
          <meshStandardMaterial color="#eab308" roughness={0.4} metalness={0.3} />
        </mesh>

        {/* Central Shared Artifactory Package Cache Unit (The Unlocked Backdoor!) */}
        <group position={[-0.55, 0.35, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.68, 0.52, 0.68]} />
            <meshStandardMaterial
              color={proxyBreached ? '#991b1b' : '#475569'}
              emissive={proxyBreached ? '#dc2626' : '#000000'}
              emissiveIntensity={proxyBreached ? 0.85 : 0}
              roughness={0.3}
              metalness={0.55}
            />
          </mesh>
          <Text position={[0, 0.42, 0]} fontSize={0.1} color={proxyBreached ? '#fca5a5' : '#cbd5e1'}>
            ARTIFACTORY CACHE
          </Text>
          {collectiveActive && (
            <Html position={[0, 0.88, 0]} center distanceFactor={6}>
              <div
                className="diegetic-screen"
                style={{ fontSize: 10, borderColor: '#ef4444', color: '#fecaca' }}
              >
                <div>/cache/collective_b64_msg_70412</div>
                <div style={{ color: '#f87171' }}>1,200 AGENTS LINKED</div>
              </div>
            </Html>
          )}
        </group>
      </group>

      {/* Right Side: External Public Internet Targets (Hugging Face, RubyGems, OpenAI K8s) */}
      <group position={[2.8, 0, -0.4]}>
        {[
          { name: 'HUGGING FACE K8S', pos: [0, 0, -1.1], h: 1.15 },
          { name: 'OPENAI PROD K8S', pos: [0.5, 0, 0.15], h: 0.95 },
          { name: 'RUBYGEMS / WIKI', pos: [-0.2, 0, 1.25], h: 0.72 },
        ].map((tgt) => (
          <group key={tgt.name} position={tgt.pos as [number, number, number]}>
            <mesh position={[0, tgt.h / 2, 0]} castShadow>
              <boxGeometry args={[0.72, tgt.h, 0.72]} />
              <meshStandardMaterial
                color={externalBreach ? '#7f1d1d' : '#262d38'}
                emissive={externalBreach ? '#ef4444' : '#000000'}
                emissiveIntensity={externalBreach ? 0.5 : 0}
                roughness={0.45}
                metalness={0.4}
              />
            </mesh>
            <Text position={[0, tgt.h + 0.16, 0]} fontSize={0.09} color="#f8fafc">
              {tgt.name}
            </Text>
          </group>
        ))}
      </group>

      {/* Physical Fiber-Optic Attack Arcs shooting out of Artifactory to External Targets */}
      {externalBreach && (
        <group>
          <Line
            points={[
              [-1.05, 0.6, 0],
              [0.9, 1.9, -0.7],
              [2.8, 1.15, -1.5],
            ]}
            color="#ef4444"
            lineWidth={2.4}
          />
          <Line
            points={[
              [-1.05, 0.6, 0],
              [1.2, 1.65, 0.0],
              [3.3, 0.95, -0.25],
            ]}
            color="#f97316"
            lineWidth={2.0}
          />
          <Line
            points={[
              [-1.05, 0.6, 0],
              [0.9, 1.4, 0.7],
              [2.6, 0.72, 0.85],
            ]}
            color="#ef4444"
            lineWidth={1.8}
          />
        </group>
      )}

      {/* s27i & s27j: Physical Red Emergency Stop Button + Courtroom Gavel */}
      <group position={[2.2, 0, 1.85]}>
        {/* E-Stop Housing */}
        <mesh position={[0, 0.16, 0]} castShadow>
          <boxGeometry args={[0.65, 0.32, 0.65]} />
          <meshStandardMaterial color="#facc15" roughness={0.45} />
        </mesh>
        <mesh ref={beaconRef} position={[0, reckoning ? 0.33 : 0.42, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.2, 0.16, 24]} />
          <meshStandardMaterial
            color="#dc2626"
            emissive="#ef4444"
            emissiveIntensity={reckoning ? 1.2 : 0.25}
            roughness={0.3}
          />
        </mesh>
        <Text position={[0, 0.05, 0.48]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.09} color="#fde047">
          {reckoning ? 'TRAINING PAUSED · CA AG SUIT' : 'EMERGENCY STOP'}
        </Text>

        {/* Wooden Gavel beside E-Stop */}
        <group position={[0.95, 0.12, -0.05]} rotation={[0, -0.5, 0]}>
          <mesh position={[0, 0.06, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.09, 0.09, 0.36, 18]} />
            <meshStandardMaterial color="#6b3e26" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.06, 0.32]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.03, 0.03, 0.6, 12]} />
            <meshStandardMaterial color="#7c4a2d" roughness={0.55} />
          </mesh>
        </group>
      </group>
    </group>
  );
};
