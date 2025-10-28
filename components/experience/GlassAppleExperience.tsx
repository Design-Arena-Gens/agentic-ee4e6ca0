"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Float,
  Lightformer,
  MeshTransmissionMaterial,
} from "@react-three/drei";
import { EffectComposer, DepthOfField, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";
import { keyframes, computeTimeline, DURATION } from "@/lib/timeline";

interface GlassAppleExperienceProps {
  onTimeUpdate?: (time: number) => void;
}

export function GlassAppleExperience({ onTimeUpdate }: GlassAppleExperienceProps) {
  const [time, setTime] = useState(0);

  const handleUpdate = (value: number) => {
    setTime((prev) => {
      if (Math.abs(prev - value) < 0.001) {
        return prev;
      }
      onTimeUpdate?.(value);
      return value;
    });
  };

  return (
    <Canvas
      className="canvas-container"
      camera={{ fov: 32, position: [0.3, 0.36, 2.4] }}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
      onCreated={({ gl, camera }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.1;
        gl.setClearColor(new THREE.Color("#f5f9ff"), 0);
        gl.localClippingEnabled = true;
        camera.position.set(0.3, 0.36, 2.4);
      }}
    >
      <color attach="background" args={["#f5f9ff"]} />
      <Suspense fallback={null}>
        <TimelineDriver duration={DURATION} onUpdate={handleUpdate} />
        <Scene time={time} />
      </Suspense>
    </Canvas>
  );
}

function TimelineDriver({
  duration,
  onUpdate,
}: {
  duration: number;
  onUpdate: (time: number) => void;
}) {
  const elapsedRef = useRef(0);
  useFrame((state, delta) => {
    const next = Math.min(elapsedRef.current + delta, duration);
    elapsedRef.current = next;
    onUpdate(next);
  });
  return null;
}

function Scene({ time }: { time: number }) {
  const timeline = useMemo(() => computeTimeline(time), [time]);
  return (
    <group>
      <AnimatedCamera timeline={timeline} />
      <SoftLighting />
      <FocusVignette timeline={timeline} />
      <Float speed={0.4} rotationIntensity={0.1} floatIntensity={0.2}>
        <GlassApple timeline={timeline} />
      </Float>
      <Knife timeline={timeline} />
      <GlassShards timeline={timeline} />
      <GlassTable timeline={timeline} />
    </group>
  );
}

function AnimatedCamera({ timeline }: { timeline: ReturnType<typeof computeTimeline> }) {
  const { camera } = useThree();
  const timelineRef = useRef(timeline);

  useEffect(() => {
    timelineRef.current = timeline;
  }, [timeline]);

  useFrame(() => {
    const { time } = timelineRef.current;
    const ease = (t: number) => t * t * (3 - 2 * t);
    const introBlend = ease(Math.min(time / keyframes.sliceStart, 1));
    const macroZoom = ease(Math.min(Math.max(time - keyframes.sliceStart * 0.6, 0) / 4, 1));
    const separation = ease(timelineRef.current.fractureProgress);
    const arrangement = ease(timelineRef.current.arrangeProgress);

    const basePosition = new THREE.Vector3(0.32, 0.34, 2.5);
    const pushIn = new THREE.Vector3(0.18, 0.24, 1.58);
    const sliceTrackStart = new THREE.Vector3(0.12, 0.22, 1.48);
    const sliceTrackEnd = new THREE.Vector3(0.08, 0.18, 1.32);
    const finalGallery = new THREE.Vector3(0.04, 0.16, 1.48);

    const position = new THREE.Vector3().copy(basePosition);
    position.lerp(pushIn, introBlend * 0.65 + macroZoom * 0.25);
    position.lerp(sliceTrackStart, timelineRef.current.sliceProgress * 0.5);
    position.lerp(sliceTrackEnd, timelineRef.current.sliceProgress * 0.3 + separation * 0.4);
    position.lerp(finalGallery, arrangement * 0.6);

    camera.position.lerp(position, 0.08);

    const target = new THREE.Vector3(0, 0.05, 0);
    target.x += THREE.MathUtils.lerp(0, 0.045, timelineRef.current.sliceProgress);
    target.y += THREE.MathUtils.lerp(0.02, -0.04, separation * 0.6);
    target.z += THREE.MathUtils.lerp(0, -0.12, arrangement * 0.5);

    camera.lookAt(target);
    camera.updateProjectionMatrix();
  });
  return null;
}

function SoftLighting() {
  return (
    <>
      <ambientLight intensity={0.38} />
      <directionalLight
        position={[4, 6, 5]}
        intensity={0.6}
        color={0xffffff}
        castShadow
      />
      <rectAreaLight
        width={6}
        height={3}
        position={[-2.4, 3.5, 4.6]}
        intensity={8}
        color={0xf6f9ff}
      />
      <Environment frames={60} resolution={1024}> 
        <group rotation={[0, 0, 0]}>
          <Lightformer
            form="ring"
            intensity={2.8}
            position={[0, 5, -8]}
            scale={[12, 12, 1]}
            color="#f7fbff"
          />
          <Lightformer
            form="rect"
            intensity={1.4}
            position={[3, 3, 3]}
            scale={[6, 6, 1]}
            color="#ffffff"
          />
          <Lightformer
            form="cylinder"
            intensity={0.4}
            position={[-4, 2, -2]}
            scale={[4, 6, 1]}
            color="#dbeafe"
          />
        </group>
      </Environment>
    </>
  );
}

function FocusVignette({
  timeline,
}: {
  timeline: ReturnType<typeof computeTimeline>;
}) {
  const focus = THREE.MathUtils.lerp(0.38, 0.16, timeline.sliceProgress * 0.6 + timeline.arrangeProgress * 0.4);
  const bokehScale = THREE.MathUtils.lerp(4.5, 3.2, timeline.arrangeProgress);
  return (
    <EffectComposer multisampling={0}> 
      <DepthOfField focusDistance={focus} focalLength={0.032} bokehScale={bokehScale} height={700} />
      <Bloom
        intensity={0.36}
        mipmapBlur
        luminanceThreshold={0.4}
        luminanceSmoothing={0.2}
        radius={0.8}
      />
    </EffectComposer>
  );
}

interface GlassAppleProps {
  timeline: ReturnType<typeof computeTimeline>;
}

function GlassApple({ timeline }: GlassAppleProps) {
  const geometry = useMemo(() => {
    const profile: THREE.Vector2[] = [];
    const total = 28;
    for (let i = 0; i < total; i++) {
      const t = i / (total - 1);
      const y = THREE.MathUtils.lerp(-1.3, 1.15, t);
      const radius =
        0.74 +
        Math.sin(t * Math.PI) * 0.42 +
        Math.pow(Math.sin(t * Math.PI * 1.2), 6) * 0.12 -
        Math.pow(t - 0.5, 2) * 0.18;
      profile.push(new THREE.Vector2(Math.max(radius, 0.05), y));
    }
    const lathe = new THREE.LatheGeometry(profile, 240);
    lathe.computeVertexNormals();
    return lathe;
  }, []);

  const stemGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.02, 0.12, 0.02),
      new THREE.Vector3(-0.04, 0.26, -0.02),
    ]);
    const tubular = new THREE.TubeGeometry(curve, 32, 0.035, 12, false);
    return tubular;
  }, []);

  const leafGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(0.2, 0.05, 0.34, 0.32, 0.02, 0.44);
    shape.bezierCurveTo(-0.18, 0.32, -0.08, 0.08, 0, 0);
    const geo = new THREE.ShapeGeometry(shape, 32);
    geo.rotateX(Math.PI / 2);
    geo.scale(0.7, 0.7, 0.7);
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      stemGeometry.dispose();
      leafGeometry.dispose();
    };
  }, [geometry, stemGeometry, leafGeometry]);

  const sliceBlend = timeline.sliceProgress;
  const fractureBlend = timeline.fractureProgress;
  const arrangeBlend = timeline.arrangeProgress;

  const slicedOpacity = THREE.MathUtils.lerp(0, 1, sliceBlend * 1.1);
  const intactOpacity = 1 - THREE.MathUtils.smoothstep(sliceBlend * 1.05, 0, 1);

  const leftOffset = new THREE.Vector3(-0.02, 0, 0);
  const rightOffset = new THREE.Vector3(0.02, 0, 0);
  const separationAmount = THREE.MathUtils.lerp(0, 0.42, fractureBlend * 0.9);
  leftOffset.x -= separationAmount;
  rightOffset.x += separationAmount;
  leftOffset.y += THREE.MathUtils.lerp(0, -0.06, fractureBlend * 0.8);
  rightOffset.y += THREE.MathUtils.lerp(0, 0.05, fractureBlend * 0.6);

  if (arrangeBlend > 0) {
    leftOffset.set(
      THREE.MathUtils.lerp(leftOffset.x, -0.48, arrangeBlend),
      THREE.MathUtils.lerp(leftOffset.y, 0.02, arrangeBlend),
      THREE.MathUtils.lerp(0, -0.12, arrangeBlend)
    );
    rightOffset.set(
      THREE.MathUtils.lerp(rightOffset.x, 0.52, arrangeBlend),
      THREE.MathUtils.lerp(rightOffset.y, 0.04, arrangeBlend),
      THREE.MathUtils.lerp(0, 0.06, arrangeBlend)
    );
  }

  const leftPlaneRef = useRef(new THREE.Plane(new THREE.Vector3(1, 0, 0), 1.8));
  const rightPlaneRef = useRef(new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1.8));
  leftPlaneRef.current.constant = THREE.MathUtils.lerp(1.8, 0.02, sliceBlend);
  rightPlaneRef.current.constant = THREE.MathUtils.lerp(1.8, 0.02, sliceBlend);

  const glassMaterial = useMemo(
    () => (
      <MeshTransmissionMaterial
        samples={12}
        thickness={1.1}
        roughness={0.08}
        chromaticAberration={0.02}
        anisotropy={0.1}
        ior={1.52}
        transmission={1}
        envMapIntensity={1.4}
        distortion={0.03}
        distortionScale={0.5}
        temporalDistortion={0.15}
      />
    ),
    []
  );

  return (
    <group position={[0, 0.02, 0]}>
      <group rotation={[0, THREE.MathUtils.degToRad(24), 0]} position={[0, 0.08, 0]}>
        <mesh geometry={geometry} scale={[1, 1, 1]} renderOrder={0}>
          <meshPhysicalMaterial
            transparent
            opacity={intactOpacity}
            transmission={1}
            roughness={0.08}
            thickness={0.85}
            metalness={0.02}
            envMapIntensity={1.4}
            clearcoat={0.6}
            clearcoatRoughness={0.05}
            color={new THREE.Color("#f8fbff")}
          />
        </mesh>
        <group visible={slicedOpacity > 0.01}>
          <mesh
            geometry={geometry}
            position={[leftOffset.x, leftOffset.y, leftOffset.z]}
            renderOrder={1}
          >
            <meshPhysicalMaterial
              transparent
              opacity={slicedOpacity}
              transmission={1}
              roughness={0.07}
              thickness={0.95}
              metalness={0.1}
              envMapIntensity={1.6}
              clearcoat={0.8}
              clearcoatRoughness={0.04}
              color={new THREE.Color("#f7fbff")}
              side={THREE.DoubleSide}
              clippingPlanes={[leftPlaneRef.current]}
            />
          </mesh>
          <mesh
            geometry={geometry}
            position={[rightOffset.x, rightOffset.y, rightOffset.z]}
            renderOrder={1}
          >
            <meshPhysicalMaterial
              transparent
              opacity={slicedOpacity}
              transmission={1}
              roughness={0.07}
              thickness={0.95}
              metalness={0.1}
              envMapIntensity={1.6}
              clearcoat={0.8}
              clearcoatRoughness={0.04}
              color={new THREE.Color("#f7fbff")}
              side={THREE.DoubleSide}
              clippingPlanes={[rightPlaneRef.current]}
            />
          </mesh>
        </group>
      </group>

      <group position={[0.16, 1.24, 0.02]} rotation={[THREE.MathUtils.degToRad(-84), THREE.MathUtils.degToRad(18), THREE.MathUtils.degToRad(32)]}>
        <mesh geometry={stemGeometry}>
          <meshStandardMaterial
            color="#5a4a3a"
            metalness={0.1}
            roughness={0.6}
          />
        </mesh>
        <mesh
          geometry={leafGeometry}
          position={[0.16, 0.12, 0]}
          rotation={[0.2, 0.8, -0.5]}
        >
          <meshStandardMaterial
            color="#bfe7d6"
            metalness={0.2}
            roughness={0.3}
            transparent
            opacity={0.65}
          />
        </mesh>
      </group>

      <mesh
        position={[0, 0.08, 0]}
        geometry={geometry}
        renderOrder={-1}
        visible={intactOpacity > 0.05}
      >
        {glassMaterial}
      </mesh>

      <mesh position={[0, -1.25, 0]}>
        <cylinderGeometry args={[0.06, 0.4, 0.3, 48, 1]} />
        <meshStandardMaterial
          color="#e2e8f0"
          roughness={0.2}
          metalness={0.4}
          transparent
          opacity={0.4}
        />
      </mesh>
    </group>
  );
}

function Knife({ timeline }: { timeline: ReturnType<typeof computeTimeline> }) {
  const group = useRef<THREE.Group>(null);
  const blade = useMemo(() => new THREE.BoxGeometry(0.02, 0.32, 1.5), []);
  const handle = useMemo(() => new THREE.CylinderGeometry(0.06, 0.08, 0.6, 32), []);
  const timelineRef = useRef(timeline);

  useEffect(() => {
    timelineRef.current = timeline;
  }, [timeline]);

  useEffect(() => {
    return () => {
      blade.dispose();
      handle.dispose();
    };
  }, [blade, handle]);

  useFrame(() => {
    const { sliceProgress, fractureProgress, arrangeProgress } = timelineRef.current;
    const hover = THREE.MathUtils.lerp(-1.8, 0.6, sliceProgress);
    const depth = THREE.MathUtils.lerp(1.6, -0.2, sliceProgress * 1.12);
    const lift = THREE.MathUtils.lerp(0.48, 0.1, sliceProgress) + THREE.MathUtils.lerp(0, 0.3, fractureProgress);
    const retract = THREE.MathUtils.lerp(0, 0.9, arrangeProgress);

    if (group.current) {
      group.current.position.set(hover + retract, lift + 0.25, depth);
      group.current.rotation.set(
        THREE.MathUtils.degToRad(-32 + sliceProgress * 16),
        THREE.MathUtils.degToRad(-12 + sliceProgress * 6),
        THREE.MathUtils.degToRad(8 - sliceProgress * 18)
      );
    }
  });

  return (
    <group ref={group}>
      <mesh geometry={blade} castShadow>
        <meshStandardMaterial
          color="#d4d7db"
          metalness={0.9}
          roughness={0.08}
          envMapIntensity={1.3}
        />
      </mesh>
      <mesh geometry={handle} position={[0, -0.55, 0]}>
        <meshStandardMaterial
          color="#111827"
          metalness={0.25}
          roughness={0.45}
        />
      </mesh>
    </group>
  );
}

function GlassShards({ timeline }: { timeline: ReturnType<typeof computeTimeline> }) {
  const count = 36;
  const shards = useMemo(() => {
    const geometry = new THREE.IcosahedronGeometry(0.04, 0);
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f9fbff"),
      roughness: 0.12,
      metalness: 0.5,
      transparent: true,
      opacity: 0.0,
    });
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    return mesh;
  }, [count]);

  const offsets = useMemo(() => {
    const data = Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2;
      const radius = 0.4 + Math.random() * 0.22;
      return {
        position: new THREE.Vector3(
          Math.cos(angle) * radius,
          -0.02 + Math.random() * 0.12,
          Math.sin(angle) * radius
        ),
        axis: new THREE.Vector3(Math.random(), Math.random(), Math.random()).normalize(),
        speed: 0.8 + Math.random() * 0.6,
        scale: 0.35 + Math.random() * 0.7,
        delay: Math.random() * 0.18,
      };
    });
    return data;
  }, [count]);

  const matrix = useMemo(() => new THREE.Matrix4(), []);
  const timelineRef = useRef(timeline);

  useEffect(() => {
    timelineRef.current = timeline;
  }, [timeline]);

  useFrame(() => {
    const { fractureProgress, arrangeProgress } = timelineRef.current;
    const reveal = THREE.MathUtils.smoothstep(fractureProgress - 0.1, 0.05, 1);
    const settle = THREE.MathUtils.smoothstep(arrangeProgress - 0.2, 0, 1);

    if (fractureProgress <= 0.01 && arrangeProgress <= 0.01) {
      if (shards.material instanceof THREE.MeshStandardMaterial) {
        shards.material.opacity = 0;
      }
      return;
    }

    offsets.forEach((offset, idx) => {
      const active = Math.max(reveal - offset.delay, 0);
      const intensity = THREE.MathUtils.clamp(active * 1.4, 0, 1);
      const settleBlend = THREE.MathUtils.clamp(settle * 1.2, 0, 1);
      const pos = offset.position.clone();
      pos.multiplyScalar(intensity);
      pos.lerp(new THREE.Vector3(pos.x * 0.6, pos.y * -0.2, pos.z * 0.6), settleBlend);

      const rotation = new THREE.Quaternion().setFromAxisAngle(
        offset.axis,
        active * Math.PI * offset.speed * 1.6
      );

      const scale = THREE.MathUtils.lerp(0, offset.scale, intensity * (1 - settleBlend * 0.3));
      matrix.compose(pos, rotation, new THREE.Vector3(scale, scale, scale));
      shards.setMatrixAt(idx, matrix);
    });
    shards.instanceMatrix.needsUpdate = true;

    if (shards.material instanceof THREE.MeshStandardMaterial) {
      shards.material.opacity = THREE.MathUtils.lerp(0, 0.58, reveal * (1 - settle * 0.45));
    }
  });

  useEffect(() => {
    return () => {
      shards.geometry.dispose();
      if (Array.isArray(shards.material)) {
        shards.material.forEach((mat) => mat.dispose());
      } else {
        shards.material.dispose();
      }
    };
  }, [shards]);

  return <primitive object={shards} />;
}

function GlassTable({ timeline }: { timeline: ReturnType<typeof computeTimeline> }) {
  const shimmer = THREE.MathUtils.lerp(0.32, 0.62, timeline.arrangeProgress * 0.6);
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.82, 0]} receiveShadow>
        <circleGeometry args={[6, 96]} />
        <meshStandardMaterial
          color="#f3f8ff"
          metalness={0.1}
          roughness={0.34}
          envMapIntensity={0.5}
        />
      </mesh>
      <ContactShadows
        position={[0, -0.82, 0]}
        opacity={0.32 + shimmer * 0.2}
        scale={6.4}
        blur={2.2}
        far={4.8}
      />
    </>
  );
}
