import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Text } from '@react-three/drei';
import * as THREE from 'three';
import { SlideData } from '../data/data60';
import { DioramaBase } from '../components/DioramaBase';
import { useSlideStore } from '../store/useSlideStore';

const TOTAL_PAPER_LAYERS = 42;
const CLIFF_STEPS = 15;

const ACT_PINS: Array<{
  act: number;
  code: string;
  label: string;
  pos: [number, number, number];
  color: string;
}> = [
  { act: 1, code: 'ACT I', label: '机械黎明', pos: [-2.15, 0, -1.55], color: '#d4a373' },
  { act: 2, code: 'ACT II', label: '寒武纪', pos: [-1.25, 0, -1.32], color: '#e2a45c' },
  { act: 3, code: 'ACT III', label: '暗面与越狱', pos: [-0.35, 0, -1.58], color: '#c94038' },
  { act: 4, code: 'ACT IV', label: '科学圣杯', pos: [0.55, 0, -1.3], color: '#d99a4e' },
  { act: 5, code: 'ACT V', label: '递归起飞', pos: [1.45, 0, -1.52], color: '#e69b38' },
  { act: 6, code: 'ACT VI', label: '宇宙觉醒', pos: [2.35, 0, -1.26], color: '#c9a66b' },
];

function formatFoldMetric(folds: number): { thickness: string; milestone: string } {
  const mm = 0.1 * Math.pow(2, folds);
  let thickness: string;
  if (mm < 1000) {
    thickness = `${mm.toFixed(1)} mm`;
  } else {
    const m = mm / 1000;
    if (m < 1000) {
      thickness = `${m.toFixed(1)} m`;
    } else {
      const km = m / 1000;
      if (km < 384400) {
        thickness = `${km.toLocaleString('en-US', { maximumFractionDigits: 0 })} km`;
      } else {
        thickness = `${(km / 384400).toFixed(2)}× EARTH-MOON`;
      }
    }
  }

  let milestone = 'SHEET';
  if (folds >= 42) milestone = 'PAST THE MOON';
  else if (folds >= 38) milestone = 'LUNAR APPROACH';
  else if (folds >= 30) milestone = 'KARMAN LINE';
  else if (folds >= 26) milestone = 'MT. EVEREST';
  else if (folds >= 15) milestone = 'STUDIO CEILING';
  else if (folds >= 8) milestone = 'THICK VOLUME';

  return { thickness, milestone };
}

export const Set01_Desk: React.FC<{ slide: SlideData }> = ({ slide }) => {
  const paperFolds = useSlideStore((s) => s.paperFolds);
  const goToAct = useSlideStore((s) => s.goToAct);

  // Refs for animated/instanced physical elements
  const paperLayersRef = useRef<THREE.InstancedMesh>(null);
  const paperCapRef = useRef<THREE.Group>(null);
  const gaugePointerRef = useRef<THREE.Group>(null);
  const matGridRef = useRef<THREE.InstancedMesh>(null);
  const rulerTicksRef = useRef<THREE.InstancedMesh>(null);
  const cliffGroupRef = useRef<THREE.Group>(null);
  const actPinsGroupRef = useRef<THREE.Group>(null);
  const lampLightRef = useRef<THREE.PointLight>(null);

  const currentStackHeightRef = useRef(0.18);
  const currentPinLiftRef = useRef(slide.id === 's04' ? 1 : 0);
  const currentCliffScaleRef = useRef(1);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Precompute cliff bar heights and curve geometries
  const cliffData = useMemo(() => {
    const steps = Array.from({ length: CLIFF_STEPS }, (_, i) => {
      const x = -1.55 + i * 0.22;
      const linH = 0.08 + i * 0.032;
      const expH = Math.min(3.55, 0.06 + Math.pow(1.365, i) * 0.042);
      return { i, x, linH, expH };
    });

    const expPts = steps.map((s) => new THREE.Vector3(s.x, s.expH + 0.03, -0.34));
    const linPts = steps.map((s) => new THREE.Vector3(s.x, s.linH + 0.025, 0.46));

    const expCurve = new THREE.CatmullRomCurve3(expPts);
    const linCurve = new THREE.CatmullRomCurve3(linPts);

    return {
      steps,
      expTube: new THREE.TubeGeometry(expCurve, 48, 0.014, 8, false),
      linTube: new THREE.TubeGeometry(linCurve, 24, 0.011, 8, false),
    };
  }, []);

  // Lamp braided fabric power cord geometry
  const lampCordGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.28, 0.05, -0.18),
      new THREE.Vector3(-0.52, 0.02, -0.45),
      new THREE.Vector3(-0.46, 0.018, -0.78),
      new THREE.Vector3(-0.62, 0.015, -1.04),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.014, 8, false);
  }, []);

  // Act pin tension cord geometry connecting the 6 tabletop expedition pins
  const actCordGeometry = useMemo(() => {
    const pts = ACT_PINS.map((p) => new THREE.Vector3(p.pos[0], 0.46, p.pos[2]));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.25);
    return new THREE.TubeGeometry(curve, 64, 0.011, 8, false);
  }, []);

  // Dispose procedurally created geometries on unmount
  useEffect(() => {
    return () => {
      cliffData.expTube.dispose();
      cliffData.linTube.dispose();
      lampCordGeometry.dispose();
      actCordGeometry.dispose();
    };
  }, [cliffData, lampCordGeometry, actCordGeometry]);

  // Populate drafting mat grid lines (15 vertical + 11 horizontal = 26 thin inlaid strips)
  useEffect(() => {
    const mesh = matGridRef.current;
    if (!mesh) return;
    let idx = 0;
    // Vertical grid lines across 6.4m width
    for (let x = -3.0; x <= 3.001; x += 0.4) {
      dummy.position.set(x, 0.014, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.008, 0.002, 4.18);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx++, dummy.matrix);
    }
    // Horizontal grid lines across 4.2m depth
    for (let z = -2.0; z <= 2.001; z += 0.4) {
      dummy.position.set(0, 0.014, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(6.38, 0.002, 0.008);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx++, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [dummy]);

  // Populate precision ruler tick marks (61 ticks along 5.4m span)
  useEffect(() => {
    const mesh = rulerTicksRef.current;
    if (!mesh) return;
    for (let i = 0; i <= 60; i++) {
      const x = -2.7 + (i / 60) * 5.4;
      const isMajor = i % 10 === 0;
      const isMid = i % 5 === 0 && !isMajor;
      const tickDepth = isMajor ? 0.11 : isMid ? 0.075 : 0.045;
      dummy.position.set(x, 0.046, -0.125 + tickDepth / 2);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(isMajor ? 0.014 : 0.008, 0.004, tickDepth);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [dummy]);

  // Initialize alternating archival rag-paper colors for the 42 folding layers
  useEffect(() => {
    const mesh = paperLayersRef.current;
    if (!mesh) return;
    const palette = [
      new THREE.Color('#f3eee3'),
      new THREE.Color('#e8e0cf'),
      new THREE.Color('#efe8da'),
      new THREE.Color('#dfd5c3'),
    ];
    for (let i = 0; i < TOTAL_PAPER_LAYERS; i++) {
      mesh.setColorAt(i, palette[i % palette.length]);
    }
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  }, []);

  const targetStackHeight = Math.min(4.65, 0.045 + Math.pow(paperFolds / 42, 3.1) * 4.55);
  const foldMetric = useMemo(() => formatFoldMetric(paperFolds), [paperFolds]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const smooth = 1 - Math.exp(-6.5 * dt);

    // 1. Update layered physical paper stack + top fold crease + height gauge pointer
    currentStackHeightRef.current = THREE.MathUtils.lerp(
      currentStackHeightRef.current,
      targetStackHeight,
      smooth
    );
    const totalH = currentStackHeightRef.current;
    const activeLayers = Math.max(2, Math.min(TOTAL_PAPER_LAYERS, Math.max(2, paperFolds)));

    const mesh = paperLayersRef.current;
    if (mesh) {
      const layerH = totalH / activeLayers;
      for (let i = 0; i < TOTAL_PAPER_LAYERS; i++) {
        if (i < activeLayers) {
          // Subtle human-folded paper sheet micro-jitter so edges catch raking studio light
          const jitterX = Math.sin(i * 1.7) * 0.012;
          const jitterZ = Math.cos(i * 2.3) * 0.012;
          const rotY = Math.sin(i * 0.9) * 0.012;
          dummy.position.set(jitterX, 0.04 + (i + 0.5) * layerH, jitterZ);
          dummy.rotation.set(0, rotY, 0);
          dummy.scale.set(0.98, Math.max(0.004, layerH * 0.92), 1.32);
        } else {
          dummy.position.set(0, -10, 0);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0.0001, 0.0001, 0.0001);
        }
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }

    if (paperCapRef.current) {
      paperCapRef.current.position.y = 0.04 + totalH + 0.006;
    }
    if (gaugePointerRef.current) {
      gaugePointerRef.current.position.y = Math.min(3.55, 0.04 + totalH);
    }

    // 2. Subtle emphasis scale for s03 exponential cliff
    const targetCliff = slide.id === 's03' ? 1.03 : 0.96;
    currentCliffScaleRef.current = THREE.MathUtils.lerp(
      currentCliffScaleRef.current,
      targetCliff,
      1 - Math.exp(-4.5 * dt)
    );
    if (cliffGroupRef.current) {
      cliffGroupRef.current.scale.y = currentCliffScaleRef.current;
    }

    // 3. Smooth vertical deployment of s04 6-act pins
    const pinTarget = slide.id === 's04' ? 1 : 0;
    currentPinLiftRef.current = THREE.MathUtils.lerp(
      currentPinLiftRef.current,
      pinTarget,
      1 - Math.exp(-5.5 * dt)
    );
    if (actPinsGroupRef.current) {
      const lift = currentPinLiftRef.current;
      actPinsGroupRef.current.visible = lift > 0.01;
      actPinsGroupRef.current.position.y = -0.35 * (1 - lift);
      actPinsGroupRef.current.scale.setScalar(0.82 + 0.18 * lift);
    }

    // 4. Gentle warm lamp focus shift on s02
    if (lampLightRef.current) {
      const targetIntensity = slide.id === 's02' ? 2.7 : 2.15;
      lampLightRef.current.intensity = THREE.MathUtils.lerp(
        lampLightRef.current.intensity,
        targetIntensity,
        1 - Math.exp(-3.5 * dt)
      );
    }
  });

  const isLunarMilestone = paperFolds >= 38;

  return (
    <group>
      <DioramaBase
        width={7.4}
        depth={5.2}
        surfaceColor="#1d2129"
        trimColor="#5c4732"
        plaque="SET 01 · ARCHITECT DESK & EXPONENTIAL CLIFF"
      />

      {/* ==================== ARCHITECT CUTTING MAT & BRASS CORNERS ==================== */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.006, 0]} receiveShadow>
          <boxGeometry args={[6.6, 0.012, 4.4]} />
          <meshStandardMaterial color="#1f2928" roughness={0.82} metalness={0.06} />
        </mesh>
        {/* Instanced inlaid drafting grid lines */}
        <instancedMesh ref={matGridRef} args={[undefined, undefined, 27]} receiveShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#31413f" roughness={0.78} metalness={0.08} />
        </instancedMesh>
        {/* 4 Brass corner trim caps */}
        {[
          [-3.28, -2.18],
          [3.28, -2.18],
          [-3.28, 2.18],
          [3.28, 2.18],
        ].map(([cx, cz], idx) => (
          <mesh key={idx} position={[cx, 0.016, cz]} castShadow receiveShadow>
            <boxGeometry args={[0.14, 0.012, 0.14]} />
            <meshStandardMaterial color="#9f7d4b" roughness={0.34} metalness={0.78} />
          </mesh>
        ))}
      </group>

      {/* ==================== ARTICULATED MID-CENTURY ARCHITECT LAMP ==================== */}
      <group position={[-2.75, 0, -1.55]}>
        {/* Weighted two-tier brass & walnut base */}
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.4, 0.45, 0.08, 28]} />
          <meshStandardMaterial color="#4a3726" roughness={0.62} metalness={0.12} />
        </mesh>
        <mesh position={[0, 0.105, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.31, 0.36, 0.055, 28]} />
          <meshStandardMaterial color="#8f7046" metalness={0.78} roughness={0.32} />
        </mesh>
        {/* Brass toggle switch */}
        <mesh position={[0.2, 0.145, 0.12]} rotation={[0.2, 0, -0.3]} castShadow>
          <cylinderGeometry args={[0.022, 0.026, 0.05, 12]} />
          <meshStandardMaterial color="#c9a56b" metalness={0.85} roughness={0.28} />
        </mesh>
        {/* Braided cloth power cord */}
        <mesh geometry={lampCordGeometry} castShadow receiveShadow>
          <meshStandardMaterial color="#2b2724" roughness={0.84} metalness={0.05} />
        </mesh>

        {/* Lower twin-bar pantograph arm */}
        <mesh position={[-0.08, 0.56, -0.05]} rotation={[0.08, 0, 0.2]} castShadow>
          <cylinderGeometry args={[0.024, 0.024, 0.96, 12]} />
          <meshStandardMaterial color="#b48f5a" metalness={0.82} roughness={0.3} />
        </mesh>
        <mesh position={[0.02, 0.56, 0.02]} rotation={[0.08, 0, 0.2]} castShadow>
          <cylinderGeometry args={[0.018, 0.018, 0.94, 12]} />
          <meshStandardMaterial color="#8d6e42" metalness={0.78} roughness={0.35} />
        </mesh>

        {/* Knurled brass elbow joint */}
        <mesh position={[-0.14, 1.02, -0.08]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.068, 0.068, 0.11, 20]} />
          <meshStandardMaterial color="#a6814c" metalness={0.84} roughness={0.32} />
        </mesh>

        {/* Upper cantilevered arm */}
        <mesh position={[0.22, 1.42, 0.08]} rotation={[0.18, 0, -0.62]} castShadow>
          <cylinderGeometry args={[0.024, 0.024, 1.08, 12]} />
          <meshStandardMaterial color="#b48f5a" metalness={0.82} roughness={0.28} />
        </mesh>

        {/* Shade swivel knuckle & brass cap */}
        <mesh position={[0.58, 1.74, 0.22]} castShadow>
          <sphereGeometry args={[0.055, 16, 16]} />
          <meshStandardMaterial color="#b48f5a" metalness={0.84} roughness={0.28} />
        </mesh>
        <mesh position={[0.64, 1.69, 0.24]} rotation={[0.2, 0, -0.68]} castShadow>
          <cylinderGeometry args={[0.075, 0.095, 0.14, 18]} />
          <meshStandardMaterial color="#9e7a48" metalness={0.8} roughness={0.32} />
        </mesh>

        {/* Heritage enamel outer bell shade + warm cream inner liner */}
        <group position={[0.76, 1.54, 0.28]} rotation={[0.2, 0, -0.68]}>
          <mesh castShadow>
            <coneGeometry args={[0.34, 0.42, 28, 1, true]} />
            <meshStandardMaterial color="#23332c" roughness={0.38} metalness={0.36} />
          </mesh>
          <mesh scale={[0.96, 0.96, 0.96]}>
            <coneGeometry args={[0.34, 0.42, 28, 1, true]} />
            <meshStandardMaterial
              color="#f2e6ce"
              roughness={0.55}
              metalness={0.05}
              side={THREE.BackSide}
            />
          </mesh>
          {/* Frosted warm tungsten bulb */}
          <mesh position={[0, -0.06, 0]}>
            <sphereGeometry args={[0.085, 16, 16]} />
            <meshStandardMaterial
              color="#fff4d6"
              emissive="#ffcf80"
              emissiveIntensity={1.45}
              roughness={0.35}
            />
          </mesh>
        </group>

        <pointLight
          ref={lampLightRef}
          position={[0.88, 1.38, 0.34]}
          intensity={2.2}
          distance={6.8}
          decay={1.8}
          color="#ffe0ad"
        />
      </group>

      {/* ==================== LEATHER NOTEBOOK & STUDIO COFFEE MUG ==================== */}
      {/* Archival leather field notebook */}
      <group position={[-2.42, 0, -0.58]} rotation={[0, 0.22, 0]}>
        <mesh position={[0, 0.045, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.78, 0.075, 1.02]} />
          <meshStandardMaterial color="#3c2b20" roughness={0.76} metalness={0.06} />
        </mesh>
        <mesh position={[0.015, 0.045, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.73, 0.06, 0.96]} />
          <meshStandardMaterial color="#ebe2d0" roughness={0.84} metalness={0.02} />
        </mesh>
        {/* Burgundy silk bookmark ribbon */}
        <mesh position={[0.14, 0.014, 0.56]} castShadow>
          <boxGeometry args={[0.045, 0.008, 0.22]} />
          <meshStandardMaterial color="#7f2328" roughness={0.78} />
        </mesh>
      </group>

      {/* Matte ceramic coffee mug on walnut coaster */}
      <group position={[-2.68, 0, 0.58]}>
        <mesh position={[0, 0.018, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.28, 0.29, 0.024, 24]} />
          <meshStandardMaterial color="#59402c" roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.2, 0.185, 0.31, 24]} />
          <meshStandardMaterial color="#323943" roughness={0.48} metalness={0.08} />
        </mesh>
        {/* Dark espresso surface */}
        <mesh position={[0, 0.315, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.178, 20]} />
          <meshStandardMaterial color="#23150d" roughness={0.28} metalness={0.08} />
        </mesh>
        {/* Ceramic handle */}
        <mesh position={[0.2, 0.18, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
          <torusGeometry args={[0.095, 0.024, 10, 18, Math.PI]} />
          <meshStandardMaterial color="#323943" roughness={0.48} metalness={0.08} />
        </mesh>
      </group>

      {/* ==================== PRECISION BRASS SCALE RULER & DRAFTING TOOLS ==================== */}
      <group position={[0, 0, 1.98]}>
        {/* Main brass ruler body */}
        <mesh position={[0, 0.022, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.76, 0.044, 0.25]} />
          <meshStandardMaterial color="#b8945e" metalness={0.8} roughness={0.32} />
        </mesh>
        {/* Recessed darker matte center strip */}
        <mesh position={[0, 0.045, 0.03]} receiveShadow>
          <boxGeometry args={[5.52, 0.004, 0.075]} />
          <meshStandardMaterial color="#876a40" metalness={0.68} roughness={0.42} />
        </mesh>
        {/* 61 engraved tick marks */}
        <instancedMesh ref={rulerTicksRef} args={[undefined, undefined, 61]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#241c13" roughness={0.65} metalness={0.2} />
        </instancedMesh>
        {['0', '10', '20', '30 cm'].map((mark, idx) => (
          <Text
            key={mark}
            position={[-2.7 + idx * 1.8, 0.048, 0.055]}
            rotation={[-Math.PI / 2, 0, 0]}
            fontSize={0.068}
            color="#261d12"
            anchorX="center"
            anchorY="middle"
          >
            {mark}
          </Text>
        ))}
      </group>

      {/* Walnut drafting pencil & brass divider compass resting near front-right */}
      <group position={[2.22, 0.028, 1.48]} rotation={[0, -0.28, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.024, 0.024, 1.15, 6]} />
          <meshStandardMaterial color="#704d31" roughness={0.68} />
        </mesh>
        <mesh position={[0.64, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
          <coneGeometry args={[0.024, 0.14, 12]} />
          <meshStandardMaterial color="#d8c3a5" roughness={0.78} />
        </mesh>
        <mesh position={[0.72, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.008, 0.04, 10]} />
          <meshStandardMaterial color="#26292e" roughness={0.55} />
        </mesh>
        <mesh position={[-0.6, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 0.09, 12]} />
          <meshStandardMaterial color="#c49d62" metalness={0.82} roughness={0.3} />
        </mesh>
        <mesh position={[-0.67, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.024, 0.024, 0.06, 12]} />
          <meshStandardMaterial color="#c27a72" roughness={0.8} />
        </mesh>
      </group>

      {/* Folded brass drafting compass */}
      <group position={[1.42, 0.026, 1.56]} rotation={[0, 0.55, 0]}>
        <mesh position={[-0.36, 0.015, 0]} castShadow>
          <cylinderGeometry args={[0.036, 0.036, 0.03, 16]} />
          <meshStandardMaterial color="#b48e57" metalness={0.84} roughness={0.28} />
        </mesh>
        <mesh position={[0.05, 0.012, -0.055]} rotation={[0, 0.12, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.013, 0.006, 0.82, 10]} />
          <meshStandardMaterial color="#c09b63" metalness={0.82} roughness={0.3} />
        </mesh>
        <mesh position={[0.05, 0.012, 0.055]} rotation={[0, -0.12, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.013, 0.006, 0.82, 10]} />
          <meshStandardMaterial color="#c09b63" metalness={0.82} roughness={0.3} />
        </mesh>
      </group>

      {/* ==================== 1965 I. J. GOOD ARCHIVAL MANUSCRIPT & MAGNIFIER ==================== */}
      <group position={[0.38, 0, 1.08]} rotation={[0, 0.14, 0]}>
        {/* Manila archival folder */}
        <mesh position={[0, 0.018, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.16, 0.014, 1.46]} />
          <meshStandardMaterial color="#bfa474" roughness={0.82} metalness={0.04} />
        </mesh>
        {/* Under-sheet */}
        <mesh position={[-0.02, 0.028, 0.01]} rotation={[0, -0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.02, 0.01, 1.32]} />
          <meshStandardMaterial color="#e8e0cf" roughness={0.84} />
        </mesh>
        {/* Top typewritten manuscript sheet */}
        <mesh position={[0.01, 0.036, -0.01]} castShadow receiveShadow>
          <boxGeometry args={[1.02, 0.01, 1.32]} />
          <meshStandardMaterial color="#f2ece0" roughness={0.84} />
        </mesh>
        {/* Brass binder clip at top-left */}
        <mesh position={[-0.36, 0.048, -0.62]} castShadow>
          <boxGeometry args={[0.14, 0.022, 0.06]} />
          <meshStandardMaterial color="#b48f5a" metalness={0.82} roughness={0.3} />
        </mesh>
        {/* Diegetic 1965 archival typescript overlay */}
        <Html
          position={[0.01, 0.044, -0.02]}
          rotation={[-Math.PI / 2, 0, 0]}
          transform
          distanceFactor={2.6}
        >
          <div
            style={{
              width: 175,
              padding: '8px 10px',
              background: 'rgba(244, 238, 224, 0.96)',
              color: '#1e1b16',
              border: '1px solid rgba(110, 88, 56, 0.35)',
              fontFamily: 'Georgia, "Times New Roman", serif',
              fontSize: 8.5,
              lineHeight: 1.4,
              userSelect: 'none',
              pointerEvents: 'none',
              boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
            }}
          >
            <div
              style={{
                fontFamily: 'monospace',
                fontSize: 7,
                letterSpacing: '0.08em',
                color: '#7c5c34',
                borderBottom: '1px solid rgba(124, 92, 52, 0.25)',
                paddingBottom: 3,
                marginBottom: 4,
              }}
            >
              ARCHIVE 1965 · I. J. GOOD
            </div>
            <div style={{ fontWeight: 700, fontSize: 9, marginBottom: 4 }}>
              Speculations Concerning the First Ultraintelligent Machine
            </div>
            <div style={{ fontStyle: 'italic', color: '#3b3226' }}>
              “...the last invention that man need ever make.”
            </div>
          </div>
        </Html>

        {/* Brass pocket magnifier resting across lower-right corner */}
        <group position={[0.42, 0.062, 0.42]} rotation={[0, -0.58, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.18, 0.022, 12, 28]} />
            <meshStandardMaterial color="#b9935a" metalness={0.85} roughness={0.28} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.165, 24]} />
            <meshStandardMaterial
              color="#d7e4e8"
              roughness={0.26}
              metalness={0.1}
              transparent
              opacity={0.34}
            />
          </mesh>
          <mesh position={[0, 0, 0.34]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.024, 0.032, 0.34, 14]} />
            <meshStandardMaterial color="#583c26" roughness={0.62} />
          </mesh>
        </group>
      </group>

      {/* ==================== s02: LAYERED FOLDING PAPER STACK & HEIGHT GAUGE ==================== */}
      <group position={[-1.08, 0, 0.3]}>
        {/* Heavy machined slate calibration tray */}
        <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.48, 0.04, 1.84]} />
          <meshStandardMaterial color="#272d37" roughness={0.74} metalness={0.14} />
        </mesh>
        {/* Brass alignment rails around tray */}
        {[
          [-0.71, 0, 0.04, 1.8],
          [0.71, 0, 0.04, 1.8],
          [0, -0.89, 1.46, 0.04],
          [0, 0.89, 1.46, 0.04],
        ].map(([rx, rz, rw, rd], idx) => (
          <mesh key={idx} position={[rx, 0.048, rz]} castShadow receiveShadow>
            <boxGeometry args={[rw, 0.02, rd]} />
            <meshStandardMaterial color="#9e7c4c" metalness={0.76} roughness={0.35} />
          </mesh>
        ))}

        {/* 42 physical interleaved paper layers */}
        <instancedMesh
          ref={paperLayersRef}
          args={[undefined, undefined, TOTAL_PAPER_LAYERS]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#ffffff" roughness={0.84} metalness={0.02} />
        </instancedMesh>

        {/* Top folded paper crease detail (two slight angled flaps meeting at center spine) */}
        <group ref={paperCapRef} position={[0, 0.2, 0]}>
          <mesh position={[-0.245, 0.012, 0]} rotation={[0, 0, 0.05]} castShadow receiveShadow>
            <boxGeometry args={[0.49, 0.008, 1.32]} />
            <meshStandardMaterial color="#f6f1e6" roughness={0.84} />
          </mesh>
          <mesh position={[0.245, 0.012, 0]} rotation={[0, 0, -0.05]} castShadow receiveShadow>
            <boxGeometry args={[0.49, 0.008, 1.32]} />
            <meshStandardMaterial color="#ece5d5" roughness={0.84} />
          </mesh>
          <mesh position={[0, 0.022, 0]}>
            <boxGeometry args={[0.014, 0.008, 1.32]} />
            <meshStandardMaterial color="#cfc4ae" roughness={0.82} />
          </mesh>
        </group>

        {/* Vertical Brass Height-Gauge Column behind stack */}
        <group position={[-0.62, 0, -0.78]}>
          <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.26, 0.06, 0.26]} />
            <meshStandardMaterial color="#42362a" roughness={0.6} metalness={0.3} />
          </mesh>
          <mesh position={[0, 1.84, 0]} castShadow>
            <cylinderGeometry args={[0.024, 0.028, 3.6, 16]} />
            <meshStandardMaterial color="#b38e59" metalness={0.82} roughness={0.3} />
          </mesh>
          {/* Graduated brass rings along the height gauge */}
          {[0.6, 1.2, 1.8, 2.4, 3.0, 3.55].map((y, idx) => (
            <mesh key={idx} position={[0, y, 0]} castShadow>
              <cylinderGeometry args={[0.044, 0.044, 0.022, 16]} />
              <meshStandardMaterial color="#7d6038" metalness={0.78} roughness={0.36} />
            </mesh>
          ))}
          {/* Miniature Earth-Moon brass orrery milestone cap at top of gauge */}
          <group position={[0, 3.68, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.075, 18, 18]} />
              <meshStandardMaterial color="#4a6d8c" roughness={0.52} metalness={0.25} />
            </mesh>
            <mesh position={[0.17, 0.04, 0]} castShadow>
              <sphereGeometry args={[0.036, 16, 16]} />
              <meshStandardMaterial
                color={isLunarMilestone ? '#f6d58e' : '#c9c4b8'}
                emissive={isLunarMilestone ? '#d97706' : '#000000'}
                emissiveIntensity={isLunarMilestone ? 0.55 : 0}
                roughness={0.42}
                metalness={0.35}
              />
            </mesh>
            <mesh position={[0.085, 0.02, 0]} rotation={[0, 0, Math.PI / 2 - 0.22]}>
              <cylinderGeometry args={[0.006, 0.006, 0.16, 8]} />
              <meshStandardMaterial color="#b48f5a" metalness={0.8} roughness={0.3} />
            </mesh>
          </group>

          {/* Sliding brass vernier pointer tracking the top of the paper stack */}
          <group ref={gaugePointerRef} position={[0, 0.2, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.1, 0.07, 0.1]} />
              <meshStandardMaterial color="#c49d62" metalness={0.84} roughness={0.28} />
            </mesh>
            <mesh position={[0.24, 0, 0.22]} rotation={[0, -0.74, 0]} castShadow>
              <boxGeometry args={[0.62, 0.016, 0.03]} />
              <meshStandardMaterial color="#d4a373" metalness={0.82} roughness={0.3} />
            </mesh>
          </group>
        </group>

        {/* Angled brass readout lectern mounted at front edge of calibration tray */}
        <group position={[0, 0.08, 1.05]} rotation={[-0.48, 0, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.18, 0.34, 0.04]} />
            <meshStandardMaterial color="#2a241d" roughness={0.58} metalness={0.35} />
          </mesh>
          <Html position={[0, 0, 0.026]} transform distanceFactor={3.1}>
            <div
              className="diegetic-screen"
              style={{
                width: 184,
                padding: '6px 9px',
                fontSize: 9,
                borderColor: isLunarMilestone ? '#f59e0b' : 'rgba(212, 163, 115, 0.45)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#d4a373' }}>
                <span>FOLD × {paperFolds}</span>
                <span>{foldMetric.milestone}</span>
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#f8fafc', marginTop: 2 }}>
                {foldMetric.thickness}
              </div>
              <div style={{ fontSize: 8, color: '#94a3b8', marginTop: 1 }}>
                2^{paperFolds} LAYERS · 0.1 mm BASE
              </div>
            </div>
          </Html>
        </group>
      </group>

      {/* ==================== s03: LINEAR (30m) VS EXPONENTIAL CLIFF (26× EARTH) ==================== */}
      <group position={[1.55, 0, -0.18]}>
        {/* Stepped museum plinth for comparison tracks */}
        <mesh position={[0, 0.04, 0.06]} castShadow receiveShadow>
          <boxGeometry args={[3.56, 0.08, 1.72]} />
          <meshStandardMaterial color="#252b34" roughness={0.74} metalness={0.14} />
        </mesh>
        {/* Parallel inlaid track guide rails */}
        <mesh position={[0, 0.084, 0.46]} receiveShadow>
          <boxGeometry args={[3.32, 0.008, 0.28]} />
          <meshStandardMaterial color="#343d4b" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.084, -0.34]} receiveShadow>
          <boxGeometry args={[3.32, 0.008, 0.34]} />
          <meshStandardMaterial color="#3d3326" roughness={0.68} />
        </mesh>

        {/* Animated comparison bars + trajectory wire curves */}
        <group ref={cliffGroupRef} position={[0, 0.08, 0]}>
          {cliffData.steps.map(({ i, x, linH, expH }) => {
            const isKnee = i === 8;
            const isCliffPeak = i >= 12;
            const expColor = isCliffPeak ? '#e6942a' : i >= 9 ? '#cc8838' : '#a87d4b';
            return (
              <group key={i}>
                {/* Linear step (matte slate steel) */}
                <mesh position={[x, linH / 2, 0.46]} castShadow receiveShadow>
                  <boxGeometry args={[0.16, linH, 0.22]} />
                  <meshStandardMaterial color="#6b7687" roughness={0.62} metalness={0.22} />
                </mesh>
                {/* Exponential step (brushed bronze to warm amber) */}
                <mesh position={[x, expH / 2, -0.34]} castShadow receiveShadow>
                  <boxGeometry args={[0.17, expH, 0.28]} />
                  <meshStandardMaterial
                    color={expColor}
                    emissive={isCliffPeak ? '#9a4a0a' : '#000000'}
                    emissiveIntensity={isCliffPeak ? 0.32 : 0}
                    roughness={0.38}
                    metalness={0.54}
                  />
                </mesh>
                {/* Physical brass inflection caliper marker at the "Knee" (step 8) */}
                {isKnee && (
                  <group position={[x, expH, -0.34]}>
                    <mesh position={[0, 0.22, 0]} castShadow>
                      <cylinderGeometry args={[0.01, 0.01, 0.44, 10]} />
                      <meshStandardMaterial color="#d4a373" metalness={0.82} roughness={0.3} />
                    </mesh>
                    <mesh position={[0, 0.44, 0]} castShadow>
                      <sphereGeometry args={[0.035, 14, 14]} />
                      <meshStandardMaterial color="#d97706" roughness={0.35} metalness={0.4} />
                    </mesh>
                    {slide.id === 's03' && (
                      <Html position={[0, 0.62, 0]} transform distanceFactor={4.2}>
                        <div
                          className="diegetic-screen"
                          style={{ fontSize: 9, padding: '3px 6px', color: '#fcd34d', whiteSpace: 'nowrap' }}
                        >
                          KNEE · 拐点
                        </div>
                      </Html>
                    )}
                  </group>
                )}
              </group>
            );
          })}

          {/* Continuous metallic curve wires tracing both progressions */}
          <mesh geometry={cliffData.expTube} castShadow>
            <meshStandardMaterial color="#e0a958" metalness={0.82} roughness={0.28} />
          </mesh>
          <mesh geometry={cliffData.linTube} castShadow>
            <meshStandardMaterial color="#94a3b8" metalness={0.65} roughness={0.38} />
          </mesh>
        </group>

        {/* Miniature Brass Earth-Orbit Ring Gauge beside the peak cliff */}
        <group position={[1.56, 0.08, 0.36]}>
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.016, 0.022, 0.44, 12]} />
            <meshStandardMaterial color="#a6814c" metalness={0.82} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.56, 0]} castShadow>
            <sphereGeometry args={[0.11, 20, 20]} />
            <meshStandardMaterial color="#3c6080" roughness={0.55} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.56, 0]} rotation={[1.25, 0.3, 0]} castShadow>
            <torusGeometry args={[0.17, 0.012, 10, 32]} />
            <meshStandardMaterial color="#d4a373" metalness={0.85} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.56, 0]} rotation={[1.52, -0.35, 0]} castShadow>
            <torusGeometry args={[0.205, 0.009, 10, 32]} />
            <meshStandardMaterial color="#e6942a" metalness={0.82} roughness={0.3} />
          </mesh>
        </group>

        {/* Track engraved titles on the plinth */}
        <Text
          position={[-0.15, 0.088, 0.78]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.11}
          color="#94a3b8"
        >
          LINEAR · 30 STEPS = 30 m
        </Text>
        <Text
          position={[-0.15, 0.088, -0.68]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.11}
          color="#d4a373"
        >
          EXPONENTIAL (×2) · 26.8× EARTH
        </Text>

        {/* Angled Diegetic Museum Placard on s03 comparison */}
        <group position={[0.45, 0.14, 1.02]} rotation={[-0.5, 0, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.56, 0.36, 0.04]} />
            <meshStandardMaterial color="#27221c" roughness={0.58} metalness={0.32} />
          </mesh>
          <Html position={[0, 0, 0.026]} transform distanceFactor={3.4}>
            <div
              className="diegetic-screen"
              style={{ width: 220, padding: '6px 9px', fontSize: 9, lineHeight: 1.45 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8' }}>
                <span>30 STEPS (+1m)</span>
                <strong style={{ color: '#e2e8f0' }}>30 m</strong>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  color: '#fbbf24',
                  marginTop: 2,
                }}
              >
                <span>30 STEPS (×2)</span>
                <strong>1.07×10⁹ m · 26.8× 绕地球</strong>
              </div>
            </div>
          </Html>
        </group>
      </group>

      {/* ==================== s04: 6-ACT INTERACTIVE TABLETOP EXPEDITION PINS ==================== */}
      <group ref={actPinsGroupRef}>
        {/* Archival brass route plinth along rear desk edge */}
        <mesh position={[0.1, 0.025, -1.44]} castShadow receiveShadow>
          <boxGeometry args={[5.1, 0.03, 0.72]} />
          <meshStandardMaterial color="#25221e" roughness={0.72} metalness={0.18} />
        </mesh>
        {/* Brass tension cord connecting all 6 Act pins */}
        <mesh geometry={actCordGeometry} castShadow>
          <meshStandardMaterial color="#cfa060" metalness={0.82} roughness={0.3} />
        </mesh>

        {ACT_PINS.map((pin) => (
          <group key={pin.code} position={pin.pos}>
            {/* Pin socket base */}
            <mesh position={[0, 0.05, 0]} castShadow>
              <cylinderGeometry args={[0.075, 0.09, 0.03, 18]} />
              <meshStandardMaterial color="#8f7046" metalness={0.8} roughness={0.34} />
            </mesh>
            {/* Steel/brass needle */}
            <mesh position={[0, 0.24, 0]} castShadow>
              <cylinderGeometry args={[0.018, 0.014, 0.4, 12]} />
              <meshStandardMaterial color="#d4a373" metalness={0.84} roughness={0.28} />
            </mesh>
            {/* Turned brass collar */}
            <mesh position={[0, 0.41, 0]} castShadow>
              <cylinderGeometry args={[0.042, 0.032, 0.045, 16]} />
              <meshStandardMaterial color="#b48f5a" metalness={0.84} roughness={0.28} />
            </mesh>
            {/* Enameled ceramic pin head (clickable -> jumps directly to Act) */}
            <mesh
              position={[0, 0.49, 0]}
              castShadow
              onClick={(e) => {
                e.stopPropagation();
                goToAct(pin.act);
              }}
            >
              <sphereGeometry args={[0.095, 20, 20]} />
              <meshStandardMaterial color={pin.color} roughness={0.34} metalness={0.18} />
            </mesh>

            {/* Diegetic clickable tabletop flag (mounted only on s04 so DOM overlay never bleeds into s01-s03) */}
            {slide.id === 's04' && (
              <Html
                position={[0, 0.76, 0]}
                rotation={[-0.45, 0, 0]}
                transform
                distanceFactor={5.2}
              >
                <button
                  type="button"
                  onClick={() => goToAct(pin.act)}
                  className="diegetic-screen"
                  style={{
                    pointerEvents: 'auto',
                    cursor: 'pointer',
                    fontSize: 10,
                    padding: '4px 8px',
                    textAlign: 'center',
                    whiteSpace: 'nowrap',
                    borderColor: pin.act === 3 ? '#ef4444' : 'rgba(212, 163, 115, 0.55)',
                  }}
                >
                  <div style={{ color: pin.act === 3 ? '#f87171' : '#fcd34d', fontWeight: 700 }}>
                    {pin.code}
                  </div>
                  <div style={{ fontSize: 9, color: '#e2e8f0', marginTop: 1 }}>{pin.label}</div>
                </button>
              </Html>
            )}
          </group>
        ))}
      </group>
    </group>
  );
};
