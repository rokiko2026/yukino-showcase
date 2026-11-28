import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SlideData } from '../data/data60';
import { useSlideStore } from '../store/useSlideStore';

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uSplit;
  uniform vec2 uResolution;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(41.1, 289.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    vec2 uv = vUv;
    float wave = sin(uv.y * 8.0 + uTime * 1.4) * 0.015;
    float edge = uSplit + wave;

    // Left: Warm Golden Aligned Cosmos
    float n1 = noise(uv * 7.0 + vec2(uTime * 0.25, -uTime * 0.15));
    float n2 = noise(uv * 16.0 - vec2(uTime * 0.4, uTime * 0.2));
    vec3 warmCol = mix(vec3(0.14, 0.08, 0.03), vec3(0.95, 0.62, 0.22), n1 * 0.7 + n2 * 0.3);

    // Right: Cold Obsidian Unaligned Abyss with hyper-speed vertical data streaks
    float streak = pow(noise(vec2(uv.x * 45.0, uv.y * 3.0 - uTime * 3.5)), 4.0);
    vec3 coldCol = vec3(0.02, 0.03, 0.06) + vec3(0.18, 0.45, 0.85) * streak * 1.3;

    float mask = smoothstep(edge - 0.012, edge + 0.012, uv.x);
    vec3 col = mix(warmCol, coldCol, mask);

    // Razor-sharp glowing tear line
    float seam = exp(-abs(uv.x - edge) * 90.0);
    col += vec3(1.0, 0.96, 0.85) * seam * 1.6;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const World06_RealityTear: React.FC<{ slide: SlideData }> = () => {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const forkSplit = useSlideStore((s) => s.forkSplit);
  const { size } = useThree();

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSplit: { value: 0.5 },
      uResolution: { value: new THREE.Vector2(size.width, size.height) },
    }),
    []
  );

  useFrame(({ clock }, delta) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value = clock.getElapsedTime();
    matRef.current.uniforms.uSplit.value = THREE.MathUtils.lerp(
      matRef.current.uniforms.uSplit.value,
      forkSplit,
      1 - Math.exp(-6 * delta)
    );
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial ref={matRef} vertexShader={VERT} fragmentShader={FRAG} uniforms={uniforms} depthWrite={false} />
    </mesh>
  );
};
