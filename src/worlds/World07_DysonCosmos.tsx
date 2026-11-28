import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SlideData } from '../data/data60';

const STAR_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const STAR_FRAG = /* glsl */ `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vPos;
  uniform float uTime;

  float hash(vec3 p) {
    return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
  }

  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  void main() {
    float n = noise(vPos * 3.5 + vec3(uTime * 0.4, -uTime * 0.3, uTime * 0.2));
    float n2 = noise(vPos * 8.0 - vec3(uTime * 0.8));
    float plasma = n * 0.65 + n2 * 0.35;
    float fresnel = pow(1.0 - max(0.0, dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.5);
    vec3 col = mix(vec3(0.95, 0.28, 0.04), vec3(1.0, 0.92, 0.55), plasma);
    col += vec3(1.0, 0.72, 0.25) * fresnel * 1.5;
    gl_FragColor = vec4(col * 1.35, 1.0);
  }
`;

export const World07_DysonCosmos: React.FC<{ slide: SlideData }> = ({ slide }) => {
  const starMat = useRef<THREE.ShaderMaterial>(null);
  const ring1 = useRef<THREE.Mesh>(null);
  const ring2 = useRef<THREE.Mesh>(null);
  const ring3 = useRef<THREE.Mesh>(null);
  const flameRef = useRef<THREE.Mesh>(null);

  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const isMatch = slide.id === 's50';

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (starMat.current) starMat.current.uniforms.uTime.value = t;
    if (ring1.current) ring1.current.rotation.z = t * 0.22;
    if (ring2.current) ring2.current.rotation.x = t * 0.18;
    if (ring3.current) ring3.current.rotation.y = t * 0.15;
    if (flameRef.current) {
      const f = 1 + Math.sin(t * 16) * 0.08 + Math.cos(t * 25) * 0.05;
      flameRef.current.scale.set(f, 1.5 * f, f);
    }
  });

  if (isMatch) {
    return (
      <group position={[1.0, -0.4, 0]}>
        <mesh position={[0, -0.5, 0]} rotation={[0, 0, -0.1]}>
          <boxGeometry args={[0.07, 1.6, 0.07]} />
          <meshStandardMaterial color="#b0895a" roughness={0.85} />
        </mesh>
        <mesh ref={flameRef} position={[0.08, 0.48, 0]}>
          <coneGeometry args={[0.14, 0.45, 24]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>
        <pointLight position={[0.08, 0.55, 0.2]} intensity={4} distance={9} color="#fb923c" />
      </group>
    );
  }

  return (
    <group position={[1.15, 0, 0]}>
      {/* Roiling GLSL Plasma Star */}
      <mesh>
        <sphereGeometry args={[1.15, 64, 64]} />
        <shaderMaterial ref={starMat} vertexShader={STAR_VERT} fragmentShader={STAR_FRAG} uniforms={uniforms} />
      </mesh>

      {/* Dyson Swarm Collector Megastructure Rings */}
      <mesh ref={ring1} rotation={[Math.PI / 2.5, 0.3, 0]}>
        <torusGeometry args={[2.0, 0.045, 12, 96]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh ref={ring2} rotation={[Math.PI / 3.4, -0.5, 0.4]}>
        <torusGeometry args={[2.55, 0.038, 12, 96]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh ref={ring3} rotation={[0.4, 0.6, Math.PI / 2.2]}>
        <torusGeometry args={[3.05, 0.03, 12, 96]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.22} />
      </mesh>
    </group>
  );
};
