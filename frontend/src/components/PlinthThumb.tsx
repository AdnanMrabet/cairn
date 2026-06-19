'use client';

import { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import MonumentMesh from './MonumentMesh';
import type { Monument } from '@/lib/contract';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function PlinthThumb({
  monument,
  orbit = false,
}: {
  monument: Monument;
  orbit?: boolean;
}) {
  const [reduced, setReduced] = useState(false);
  useEffect(() => setReduced(prefersReducedMotion()), []);

  return (
    <Canvas
      dpr={[1, 1.8]}
      camera={{ position: [2.6, 1.1, 4.4], fov: 40 }}
      gl={{ antialias: true }}
      style={{ width: '100%', height: '100%' }}
    >
      <color attach="background" args={['#0c0f14']} />
      <hemisphereLight args={['#2a3340', '#05070a', 0.55]} />
      <directionalLight position={[4, 7, 3]} intensity={1.1} color="#b8c4d0" />
      <pointLight position={[-2, 0.8, 1.8]} intensity={5} distance={9} decay={2} color="#e0a86a" />
      <ambientLight intensity={0.16} color="#3a4452" />
      <Suspense fallback={null}>
        <MonumentMesh monument={monument} spin={!reduced} spinPaused={reduced} assemble={1} />
      </Suspense>
      {orbit && (
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          minPolarAngle={Math.PI / 5}
          maxPolarAngle={Math.PI / 2.1}
        />
      )}
    </Canvas>
  );
}
