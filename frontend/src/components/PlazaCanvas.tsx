'use client';

import { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, OrbitControls, ContactShadows } from '@react-three/drei';
import MonumentMesh from './MonumentMesh';
import type { Monument } from '@/lib/contract';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface PlazaCanvasProps {
  monument: Monument | null;
  assemble?: number;
  interactive?: boolean;
  paused?: boolean;
}

export default function PlazaCanvas({
  monument,
  assemble = 1,
  interactive = true,
  paused = false,
}: PlazaCanvasProps) {
  const [reduced, setReduced] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    setReduced(prefersReducedMotion());
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const spinPaused = paused || reduced || hidden;

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [3.4, 1.4, 6.2], fov: 42 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      frameloop={hidden ? 'demand' : 'always'}
    >
      <color attach="background" args={['#0a0c10']} />
      <fog attach="fog" args={['#0a0c10', 9, 22]} />

      {/* moonlight key + cool fill */}
      <hemisphereLight args={['#2a3340', '#05070a', 0.5]} />
      <directionalLight
        position={[5, 9, 4]}
        intensity={1.15}
        color="#b8c4d0"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={0.5}
        shadow-camera-far={30}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0002}
      />
      {/* warm torchlight from the plaza floor */}
      <pointLight position={[-2.6, 1.1, 2.4]} intensity={9} distance={12} decay={2} color="#e0a86a" />
      <pointLight position={[2.8, 0.6, -2]} intensity={5} distance={11} decay={2} color="#c0814a" />
      <ambientLight intensity={0.12} color="#3a4452" />

      <Suspense fallback={null}>
        {monument ? (
          <MonumentMesh monument={monument} spin={interactive} spinPaused={spinPaused} assemble={assemble} />
        ) : null}
        <Environment preset="night" />
      </Suspense>

      {/* plaza floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.4, 0]} receiveShadow>
        <circleGeometry args={[26, 64]} />
        <meshStandardMaterial color="#0c0f14" roughness={0.92} metalness={0.04} />
      </mesh>
      <ContactShadows
        position={[0, -3.38, 0]}
        opacity={0.55}
        scale={16}
        blur={2.6}
        far={6}
        color="#000000"
      />

      {interactive && (
        <OrbitControls
          enablePan={false}
          enableZoom
          minDistance={4}
          maxDistance={11}
          minPolarAngle={Math.PI / 6}
          maxPolarAngle={Math.PI / 2.05}
          autoRotate={false}
          target={[0, 0, 0]}
        />
      )}
    </Canvas>
  );
}
