'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Monument, MonumentForm, MonumentMaterial, MonumentCrown } from '@/lib/contract';
import { MATERIAL_COLOR, MATERIAL_METALNESS, MATERIAL_ROUGHNESS } from '@/lib/format';

// Deterministic small PRNG seeded from the monument id, so a given monument
// always assembles with the same subtle stone jitter.
function seeded(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

interface Block {
  args: [number, number, number, number?, number?]; // cyl/box-ish
  kind: 'box' | 'cyl' | 'rock' | 'cone';
  pos: [number, number, number];
  rot?: [number, number, number];
}

const FORM_FALLBACK: MonumentForm = 'OBELISK';
const MAT_FALLBACK: MonumentMaterial = 'GRANITE';
const CROWN_FALLBACK: MonumentCrown = 'NONE';

// Map a real height in meters to a normalized world height that fits the stage
// while still letting taller monuments visibly stand taller.
function worldHeight(height_m: number): number {
  const h = Math.max(3, Math.min(120, height_m || 12));
  return 2.4 + (h - 3) * (5.4 / 117); // 2.4 .. 7.8
}

function buildBlocks(
  form: MonumentForm,
  tiers: number,
  height_m: number,
  rnd: () => number,
): { blocks: Block[]; topY: number; radius: number } {
  const H = worldHeight(height_m);
  const t = Math.max(1, Math.min(7, tiers || 1));
  const blocks: Block[] = [];
  let topY = H;
  let radius = 0.6;

  if (form === 'ZIGGURAT') {
    const stepH = H / t;
    let y = 0;
    const baseW = 1.5 + t * 0.18;
    for (let i = 0; i < t; i++) {
      const w = baseW * (1 - i / (t + 0.6));
      blocks.push({ kind: 'box', args: [w, stepH * 0.92, w], pos: [0, y + stepH / 2, 0] });
      y += stepH;
    }
    topY = y;
    radius = baseW / 2;
  } else if (form === 'CAIRN') {
    // Stack of rough rocks, decreasing in size.
    const stepH = H / (t + 0.5);
    let y = 0;
    const baseR = 0.55 + t * 0.05;
    for (let i = 0; i < t + 1; i++) {
      const r = baseR * (1 - i / (t + 1.8));
      const jitterX = (rnd() - 0.5) * r * 0.4;
      const jitterZ = (rnd() - 0.5) * r * 0.4;
      blocks.push({
        kind: 'rock',
        args: [r, 1, 0],
        pos: [jitterX, y + r * 0.85, jitterZ],
        rot: [rnd() * Math.PI, rnd() * Math.PI, rnd() * Math.PI],
      });
      y += r * 1.5;
    }
    topY = y;
    radius = baseR;
  } else if (form === 'COLUMN') {
    const baseH = H * 0.08;
    const capH = H * 0.1;
    const shaftH = H - baseH - capH;
    const r = 0.42;
    blocks.push({ kind: 'box', args: [r * 2.7, baseH, r * 2.7], pos: [0, baseH / 2, 0] });
    const seg = shaftH / t;
    for (let i = 0; i < t; i++) {
      blocks.push({
        kind: 'cyl',
        args: [r, r, seg * 0.97, 28],
        pos: [0, baseH + seg * i + seg / 2, 0],
      });
    }
    blocks.push({ kind: 'box', args: [r * 2.9, capH, r * 2.9], pos: [0, baseH + shaftH + capH / 2, 0] });
    topY = baseH + shaftH + capH;
    radius = r * 1.45;
  } else if (form === 'ARCH') {
    const legW = 0.42;
    const legH = H * 0.74;
    const beamH = H - legH;
    const span = 1.5;
    const seg = legH / t;
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < t; i++) {
        blocks.push({
          kind: 'box',
          args: [legW, seg * 0.97, legW],
          pos: [(side * span) / 2, seg * i + seg / 2, 0],
        });
      }
    }
    blocks.push({ kind: 'box', args: [span + legW, beamH, legW], pos: [0, legH + beamH / 2, 0] });
    topY = legH + beamH;
    radius = (span + legW) / 2;
  } else if (form === 'STELE') {
    // A flat upright slab, faintly tapered, segmented into tiers.
    const w = 1.25;
    const d = 0.34;
    const seg = H / t;
    for (let i = 0; i < t; i++) {
      const taper = 1 - (i / t) * 0.18;
      blocks.push({
        kind: 'box',
        args: [w * taper, seg * 0.98, d * taper],
        pos: [0, seg * i + seg / 2, 0],
      });
    }
    topY = H;
    radius = w / 2;
  } else {
    // OBELISK: tapered four-sided shaft + pyramidion, segmented by tiers.
    const pyrH = H * 0.12;
    const shaftH = H - pyrH;
    const seg = shaftH / t;
    const baseW = 0.95;
    for (let i = 0; i < t; i++) {
      const wBottom = baseW * (1 - (i / t) * 0.55);
      blocks.push({
        kind: 'box',
        args: [wBottom, seg * 0.99, wBottom],
        pos: [0, seg * i + seg / 2, 0],
      });
    }
    const topW = baseW * (1 - 0.55) * 0.85;
    blocks.push({ kind: 'cone', args: [topW * 0.78, pyrH, 4], pos: [0, shaftH + pyrH / 2, 0] });
    topY = shaftH + pyrH;
    radius = baseW / 2;
  }

  return { blocks, topY, radius };
}

function Crown({ crown, y }: { crown: MonumentCrown; y: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current && (crown === 'FLAME' || crown === 'BEACON' || crown === 'STAR')) {
      ref.current.rotation.y += dt * 0.6;
    }
  });

  if (crown === 'NONE') return null;

  return (
    <group ref={ref} position={[0, y, 0]}>
      {crown === 'FLAME' && (
        <mesh position={[0, 0.28, 0]}>
          <coneGeometry args={[0.16, 0.6, 16]} />
          <meshStandardMaterial
            color="#f0c189"
            emissive="#e0a86a"
            emissiveIntensity={2.4}
            roughness={0.3}
          />
        </mesh>
      )}
      {crown === 'ORB' && (
        <mesh position={[0, 0.26, 0]}>
          <sphereGeometry args={[0.22, 32, 32]} />
          <meshStandardMaterial
            color="#f0c189"
            emissive="#e0a86a"
            emissiveIntensity={1.8}
            roughness={0.15}
            metalness={0.4}
          />
        </mesh>
      )}
      {crown === 'STAR' && (
        <mesh position={[0, 0.3, 0]} rotation={[0, 0, Math.PI / 4]}>
          <octahedronGeometry args={[0.26, 0]} />
          <meshStandardMaterial
            color="#f0c189"
            emissive="#e0a86a"
            emissiveIntensity={2}
            roughness={0.2}
            metalness={0.5}
          />
        </mesh>
      )}
      {crown === 'BEACON' && (
        <mesh position={[0, 0.42, 0]}>
          <cylinderGeometry args={[0.07, 0.1, 0.85, 16]} />
          <meshStandardMaterial
            color="#f0c189"
            emissive="#e0a86a"
            emissiveIntensity={2.6}
            roughness={0.25}
          />
        </mesh>
      )}
      {crown === 'LAUREL' && (
        <mesh position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.26, 0.05, 16, 40]} />
          <meshStandardMaterial
            color="#c0814a"
            emissive="#7a4f28"
            emissiveIntensity={0.6}
            roughness={0.4}
            metalness={0.7}
          />
        </mesh>
      )}
    </group>
  );
}

interface MonumentMeshProps {
  monument: Monument;
  spin?: boolean;
  spinPaused?: boolean;
  assemble?: number; // 0..1 fraction of tiers raised (for the consensus reveal)
}

export default function MonumentMesh({
  monument,
  spin = true,
  spinPaused = false,
  assemble = 1,
}: MonumentMeshProps) {
  const group = useRef<THREE.Group>(null);

  const form = (monument.form || FORM_FALLBACK) as MonumentForm;
  const material = (monument.material || MAT_FALLBACK) as MonumentMaterial;
  const crown = (monument.crown || CROWN_FALLBACK) as MonumentCrown;
  const tiers = monument.tiers || 3;
  const height_m = monument.height_m || 12;

  const rnd = useMemo(() => seeded(monument.id || 'mon'), [monument.id]);
  const { blocks, topY, radius } = useMemo(
    () => buildBlocks(form, tiers, height_m, rnd),
    [form, tiers, height_m, rnd],
  );

  const matColor = MATERIAL_COLOR[material] ?? '#8d96a3';
  const matRough = MATERIAL_ROUGHNESS[material] ?? 0.75;
  const matMetal = MATERIAL_METALNESS[material] ?? 0.08;

  useFrame((_, dt) => {
    if (group.current && spin && !spinPaused) {
      group.current.rotation.y += dt * 0.28;
    }
  });

  const visibleCount = Math.max(1, Math.round(blocks.length * Math.max(0, Math.min(1, assemble))));

  return (
    <group ref={group} position={[0, -topY / 2, 0]}>
      {blocks.map((b, i) => {
        if (i >= visibleCount) return null;
        return (
          <mesh key={i} position={b.pos} rotation={b.rot ?? [0, 0, 0]} castShadow receiveShadow>
            {b.kind === 'box' && <boxGeometry args={[b.args[0], b.args[1], b.args[2]]} />}
            {b.kind === 'cyl' && (
              <cylinderGeometry args={[b.args[0], b.args[1], b.args[2], b.args[3] ?? 24]} />
            )}
            {b.kind === 'cone' && (
              <coneGeometry args={[b.args[0], b.args[1], b.args[2] ?? 4]} />
            )}
            {b.kind === 'rock' && <icosahedronGeometry args={[b.args[0], 0]} />}
            <meshStandardMaterial
              color={matColor}
              roughness={matRough}
              metalness={matMetal}
              flatShading={form === 'CAIRN'}
            />
          </mesh>
        );
      })}
      {assemble >= 0.999 && <Crown crown={crown} y={topY} />}
      {/* base plinth */}
      <mesh position={[0, -0.18, 0]} receiveShadow>
        <cylinderGeometry args={[radius + 0.5, radius + 0.65, 0.36, 40]} />
        <meshStandardMaterial color="#171c24" roughness={0.95} metalness={0.05} />
      </mesh>
    </group>
  );
}
