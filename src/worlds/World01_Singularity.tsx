import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SlideData } from '../data/data60';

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
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uCliff;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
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

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = p * 2.03 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution.xy) / uResolution.y;
    // Offset singularity slightly right for editorial HUD composition
    vec2 center = vec2(0.22 + uMouse.x * 0.04, 0.02 + uMouse.y * 0.03);
    vec2 p = uv - center;

    float r = length(p);
    float angle = atan(p.y, p.x);

    // Gravitational lensing swirl
    float warp = 0.16 / (r + 0.06);
    float swirlAngle = angle + warp * 1.8 - uTime * 0.35;

    // Accretion disk band (tilted ellipse)
    vec2 diskP = vec2(p.x, p.y * (2.6 - uCliff * 0.6));
    float dr = length(diskP);
    float ring = exp(-pow((dr - 0.34) * 6.5, 2.0));
    float plasma = fbm(vec2(swirlAngle * 3.0, dr * 12.0 - uTime * 0.8));

    // Photon ring around event horizon
    float photonRing = exp(-pow((r - 0.185) * 32.0, 2.0)) * 2.4;
    float horizon = smoothstep(0.175, 0.188, r);

    // Subtle warped spacetime grid
    vec2 gUv = p * (1.0 + warp * 0.55);
    vec2 grid = abs(fract(gUv * 9.0 - 0.5) - 0.5) / fwidth(gUv * 9.0);
    float line = 1.0 - min(min(grid.x, grid.y), 1.0);
    float gridGlow = line * 0.16 * smoothstep(0.95, 0.2, r);

    vec3 col = vec3(0.015, 0.018, 0.028);
    // Distant star dust
    float stars = pow(hash(floor(uv * 260.0)), 22.0) * 1.4;
    col += vec3(0.75, 0.85, 1.0) * stars * smoothstep(0.22, 0.45, r);

    // Warm Interstellar gold/amber accretion disk
    vec3 diskCol = mix(vec3(0.95, 0.38, 0.08), vec3(1.0, 0.86, 0.55), plasma);
    col += diskCol * ring * (0.65 + 1.35 * plasma);
    col += vec3(1.0, 0.92, 0.72) * photonRing;
    col += vec3(0.45, 0.65, 0.95) * gridGlow;

    // Event horizon pure darkness
    col *= horizon;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const World01_Singularity: React.FC<{ slide: SlideData }> = ({ slide }) => {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const { size, pointer } = useThree();

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(size.width, size.height) },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uCliff: { value: 0 },
    }),
    []
  );

  useFrame(({ clock }, delta) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value = clock.getElapsedTime();
    matRef.current.uniforms.uResolution.value.set(size.width, size.height);
    matRef.current.uniforms.uMouse.value.lerp(pointer, 1 - Math.exp(-4 * delta));
    const targetCliff = slide.id === 's03' ? 1.0 : 0.0;
    matRef.current.uniforms.uCliff.value = THREE.MathUtils.lerp(
      matRef.current.uniforms.uCliff.value,
      targetCliff,
      1 - Math.exp(-3 * delta)
    );
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial ref={matRef} vertexShader={VERT} fragmentShader={FRAG} uniforms={uniforms} depthWrite={false} />
    </mesh>
  );
};
