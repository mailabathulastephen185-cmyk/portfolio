'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useDeviceCapabilities } from '@/hooks/useDeviceCapabilities';
import { useReducedMotion } from '@/hooks/useReducedMotion';

function createGoldStudioEnvMap(gl: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(gl);
  pmrem.compileEquirectangularShader();

  const studioScene = new THREE.Scene();
  studioScene.background = new THREE.Color('#050505');

  // Soft warm ivory overhead key light
  const topKey = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#F5F3EE').multiplyScalar(2.1),
      side: THREE.DoubleSide,
    })
  );
  topKey.position.set(-2.5, 6, 3.5);
  topKey.lookAt(0, 0, 0);
  studioScene.add(topKey);

  // Champagne gold rim light
  const goldRim = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 10),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#D6B878').multiplyScalar(2.4),
      side: THREE.DoubleSide,
    })
  );
  goldRim.position.set(6, 2.2, -2);
  goldRim.lookAt(0, 0, 0);
  studioScene.add(goldRim);

  // Warm antique gold lower reflection strip
  const warmStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 3.5),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#A88A50').multiplyScalar(1.6),
      side: THREE.DoubleSide,
    })
  );
  warmStrip.position.set(-5.5, -3.5, 2.5);
  warmStrip.lookAt(0, 0, 0);
  studioScene.add(warmStrip);

  const renderTarget = pmrem.fromScene(studioScene, 0.04);

  topKey.geometry.dispose();
  (topKey.material as THREE.Material).dispose();
  goldRim.geometry.dispose();
  (goldRim.material as THREE.Material).dispose();
  warmStrip.geometry.dispose();
  (warmStrip.material as THREE.Material).dispose();
  pmrem.dispose();

  return renderTarget.texture;
}

function StudioObjects({
  segments,
  isMobile,
  reducedMotion,
}: {
  segments: number;
  isMobile: boolean;
  reducedMotion: boolean;
}) {
  const { gl } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const sphereRefs = useRef<(THREE.Mesh | null)[]>([]);
  const waveRef = useRef<THREE.Mesh>(null);
  const mouseTarget = useRef(new THREE.Vector2(0, 0));
  const mouseCurrent = useRef(new THREE.Vector2(0, 0));
  const elapsedRef = useRef(0);

  const envMap = useMemo(() => createGoldStudioEnvMap(gl), [gl]);
  const sphereGeo = useMemo(() => new THREE.SphereGeometry(1, segments, segments), [segments]);
  const waveGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(16, 6, 48, 20);
    geo.rotateX(-Math.PI / 2.25);
    return geo;
  }, []);

  const materials = useMemo(() => {
    const blackChrome = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0b0b0d'),
      metalness: 0.94,
      roughness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMap,
      envMapIntensity: 1.75,
    });

    const champagneGold = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#C5A46D'),
      metalness: 0.9,
      roughness: 0.22,
      clearcoat: 0.75,
      clearcoatRoughness: 0.14,
      envMap,
      envMapIntensity: 1.5,
    });

    const waveMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0a0a0c'),
      metalness: 0.85,
      roughness: 0.28,
      clearcoat: 0.5,
      clearcoatRoughness: 0.25,
      envMap,
      envMapIntensity: 1.25,
    });

    return { blackChrome, champagneGold, waveMat };
  }, [envMap]);

  useEffect(() => {
    return () => {
      sphereGeo.dispose();
      waveGeo.dispose();
      materials.blackChrome.dispose();
      materials.champagneGold.dispose();
      materials.waveMat.dispose();
      envMap.dispose();
    };
  }, [envMap, materials, sphereGeo, waveGeo]);

  useEffect(() => {
    if (isMobile || reducedMotion) return;
    const onPointerMove = (e: PointerEvent) => {
      mouseTarget.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseTarget.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [isMobile, reducedMotion]);

  const spheres = isMobile
    ? [
        { pos: [-1.85, 1.95, -1.2] as const, r: 1.05, gold: false, speed: 0.45, phase: 0 },
        { pos: [1.75, -1.55, -0.8] as const, r: 0.85, gold: true, speed: 0.55, phase: 1.8 },
      ]
    : [
        // Large corner metallic spheres
        { pos: [-3.55, 2.2, -1.4] as const, r: 1.72, gold: false, speed: 0.36, phase: 0 },
        { pos: [3.8, -1.8, -1.2] as const, r: 1.42, gold: false, speed: 0.4, phase: 1.5 },
        // Small floating chrome & brushed champagne gold spheres
        { pos: [-2.7, 0.78, 0.15] as const, r: 0.22, gold: true, speed: 0.62, phase: 0.9 },
        { pos: [2.98, 0.88, 0.25] as const, r: 0.27, gold: false, speed: 0.56, phase: 2.4 },
        { pos: [2.3, 1.58, -1.55] as const, r: 0.16, gold: true, speed: 0.7, phase: 3.7 },
        { pos: [-2.2, -1.35, -1.1] as const, r: 0.18, gold: true, speed: 0.5, phase: 4.5 },
      ];

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!reducedMotion) {
      elapsedRef.current += dt;
    }
    const t = elapsedRef.current;

    mouseCurrent.current.lerp(mouseTarget.current, 0.04);

    if (groupRef.current && !isMobile && !reducedMotion) {
      groupRef.current.rotation.y = mouseCurrent.current.x * 0.04;
      groupRef.current.rotation.x = mouseCurrent.current.y * 0.025;
    }

    spheres.forEach((spec, idx) => {
      const mesh = sphereRefs.current[idx];
      if (!mesh) return;
      const driftY = reducedMotion ? 0 : Math.sin(t * spec.speed + spec.phase) * 0.12;
      const driftX = reducedMotion ? 0 : Math.cos(t * spec.speed * 0.7 + spec.phase) * 0.06;
      mesh.position.set(spec.pos[0] + driftX, spec.pos[1] + driftY, spec.pos[2]);
    });

    // Subtle curved 3D wave surface near the bottom
    if (waveRef.current && !reducedMotion) {
      const posAttr = waveGeo.attributes.position;
      if (posAttr) {
        for (let i = 0; i < posAttr.count; i++) {
          const x = posAttr.getX(i);
          const y = posAttr.getY(i);
          const z =
            Math.sin(x * 0.42 + t * 0.45) * 0.26 +
            Math.cos(y * 0.6 + t * 0.35) * 0.16;
          posAttr.setZ(i, z);
        }
        posAttr.needsUpdate = true;
        waveGeo.computeVertexNormals();
      }
    }
  });

  return (
    <group ref={groupRef}>
      <ambientLight intensity={0.25} color="#F5F3EE" />
      <directionalLight position={[4, 5, 3]} intensity={1.8} color="#F2DFAD" />
      <pointLight position={[-4, 2, 2]} intensity={1.1} color="#D6B878" />
      <pointLight position={[3, -2, 1.5]} intensity={0.9} color="#A88A50" />

      {spheres.map((spec, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            sphereRefs.current[idx] = el;
          }}
          geometry={sphereGeo}
          material={spec.gold ? materials.champagneGold : materials.blackChrome}
          scale={spec.r}
          position={[spec.pos[0], spec.pos[1], spec.pos[2]]}
        />
      ))}

      <mesh
        ref={waveRef}
        geometry={waveGeo}
        material={materials.waveMat}
        position={[0, -2.15, -1.6]}
      />
    </group>
  );
}

export function AiVideosBg3D() {
  const caps = useDeviceCapabilities();
  const reducedMotion = useReducedMotion();

  if (!caps.ready || !caps.supportsWebGL) {
    return null;
  }

  const dpr: [number, number] = caps.isMobile || caps.isLowPower ? [1, 1] : [1, 1.75];
  const segments = caps.isMobile || caps.isLowPower ? 24 : 40;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
      }}
      aria-hidden="true"
    >
      <Canvas
        dpr={dpr}
        camera={{ position: [0, 0, 5.8], fov: 42 }}
        gl={{
          antialias: !caps.isMobile,
          alpha: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.1,
          powerPreference: caps.isLowPower ? 'low-power' : 'high-performance',
        }}
        frameloop={reducedMotion ? 'demand' : 'always'}
      >
        <StudioObjects
          segments={segments}
          isMobile={caps.isMobile}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </div>
  );
}
