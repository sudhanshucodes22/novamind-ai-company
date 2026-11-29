import React, { useRef, useMemo, useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface PointerPhysics {
  targetX: number;
  targetY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  influence: number;
  targetInfluence: number;
  isNear: boolean;
  lastMoveTime: number;
  isDragging: boolean;
  lastDragX: number;
  lastDragY: number;
  dragRotY: number;
  dragRotX: number;
  dragVelY: number;
  dragVelX: number;
}

/**
 * Generates a rich multi-stop radial glow texture for the central intelligence core.
 */
function createCoreGlowTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.5);
  grad.addColorStop(0, 'rgba(255, 248, 238, 0.55)');
  grad.addColorStop(0.14, 'rgba(244, 198, 152, 0.28)');
  grad.addColorStop(0.32, 'rgba(228, 126, 54, 0.13)');
  grad.addColorStop(0.56, 'rgba(148, 163, 184, 0.035)');
  grad.addColorStop(0.78, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return new THREE.CanvasTexture(canvas);
}

/**
 * Builds deterministic 4-strata Fibonacci sphere particle attributes:
 * - Layer 0: Luminous inner neural nucleus
 * - Layer 1: Dense primary Fibonacci spherical intelligence shell
 * - Layer 2: Flowing curved great-circle synaptic streams around the sphere
 * - Layer 3: Drifting outer atmospheric halo motes
 */
function createSphereParticleGeometry(count: number): THREE.BufferGeometry {
  const positions = new Float32Array(count * 3);
  const randoms = new Float32Array(count * 3); // [phase, speed, radiusNoise]
  const sizes = new Float32Array(count);
  const colorMix = new Float32Array(count); // silver/white -> warm amber accent
  const layers = new Float32Array(count);

  let seed = 7919;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const outerShellCount = Math.floor(count * 0.58);
  const innerCoreCount = Math.floor(count * 0.18);
  const streamCount = Math.floor(count * 0.15);

  for (let i = 0; i < count; i++) {
    let radius = 1.72;
    let theta = 0;
    let phi = 0;
    let layer = 1;

    if (i < outerShellCount) {
      // Layer 1: Dense crisp spherical intelligence shell
      const t = (i + 0.5) / outerShellCount;
      const y = 1 - 2 * t;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      theta = goldenAngle * i + (rand() - 0.5) * 0.12;
      const jitterR = (rand() - 0.5) * 0.12;
      radius = 1.72 + jitterR;
      positions[i * 3] = Math.cos(theta) * rAtY * radius;
      positions[i * 3 + 1] = y * radius;
      positions[i * 3 + 2] = Math.sin(theta) * rAtY * radius;
      layer = 1;
      sizes[i] = 1.05 + Math.pow(rand(), 2.15) * 2.35;
    } else if (i < outerShellCount + innerCoreCount) {
      // Layer 0: Radiant inner intelligence nebula
      const u = rand();
      const v = rand();
      theta = u * Math.PI * 2;
      phi = Math.acos(2 * v - 1);
      radius = 0.2 + Math.pow(rand(), 0.72) * 1.24;
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi);
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
      layer = 0;
      sizes[i] = 0.95 + Math.pow(rand(), 1.9) * 2.0;
    } else if (i < outerShellCount + innerCoreCount + streamCount) {
      // Layer 2: Flowing tilted synaptic orbital particle currents
      const streamIdx = i % 5;
      const angle = rand() * Math.PI * 2;
      const spread = (rand() - 0.5) * 0.075;
      radius = 1.76 + (rand() - 0.5) * 0.08;

      const x0 = Math.cos(angle) * radius;
      const y0 = spread;
      const z0 = Math.sin(angle) * radius;

      const tiltX = (streamIdx - 2) * 0.36;
      const tiltZ = (streamIdx % 2 === 0 ? 1 : -1) * (0.28 + streamIdx * 0.11);

      const y1 = y0 * Math.cos(tiltX) - z0 * Math.sin(tiltX);
      const z1 = y0 * Math.sin(tiltX) + z0 * Math.cos(tiltX);
      const x2 = x0 * Math.cos(tiltZ) - y1 * Math.sin(tiltZ);
      const y2 = x0 * Math.sin(tiltZ) + y1 * Math.cos(tiltZ);

      positions[i * 3] = x2;
      positions[i * 3 + 1] = y2;
      positions[i * 3 + 2] = z1;
      layer = 2;
      sizes[i] = 1.2 + Math.pow(rand(), 1.7) * 2.1;
    } else {
      // Layer 3: Expansive outer atmospheric stardust field
      const u = rand();
      const v = rand();
      theta = u * Math.PI * 2;
      phi = Math.acos(2 * v - 1);
      radius = 1.9 + Math.pow(rand(), 1.25) * 0.85;
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi);
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
      layer = 3;
      sizes[i] = 0.72 + rand() * 1.45;
    }

    randoms[i * 3] = rand() * Math.PI * 2; // phase
    randoms[i * 3 + 1] = 0.6 + rand() * 1.0; // speed
    randoms[i * 3 + 2] = rand(); // variance
    colorMix[i] = layer === 2 ? 0.62 + rand() * 0.38 : rand();
    layers[i] = layer;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aColorMix', new THREE.BufferAttribute(colorMix, 1));
  geometry.setAttribute('aLayer', new THREE.BufferAttribute(layers, 1));
  return geometry;
}

const PARTICLE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec3 uCursorLocal;
  uniform float uCursorInfluence;
  uniform float uCursorSpeed;
  uniform float uCommandPulse;
  uniform float uReducedMotion;

  attribute vec3 aRandom;
  attribute float aSize;
  attribute float aColorMix;
  attribute float aLayer;

  varying float vAlpha;
  varying float vAmber;
  varying float vDepth;

  void main() {
    vec3 basePos = position;
    vec3 normDir = normalize(basePos);
    float phase = aRandom.x;
    float speed = aRandom.y;
    float amp = aRandom.z;

    float motionScale = 1.0 - uReducedMotion;
    float t = uTime * motionScale;

    // 1. Dynamic organic breathing & multi-frequency harmonic surface waves
    float wave1 = sin(basePos.x * 2.15 + t * 0.85 + phase * 0.16) *
                  cos(basePos.y * 2.05 - t * 0.68);
    float wave2 = sin(basePos.z * 2.35 + t * 0.76) *
                  cos(basePos.x * 1.75 + basePos.y * 1.65 - t * 0.58);
    float wave3 = sin((basePos.x + basePos.y + basePos.z) * 1.45 - t * 1.02);
    float harmonic = (wave1 * 0.5 + wave2 * 0.34 + wave3 * 0.16) * (0.095 + amp * 0.06) * motionScale;

    // 2. Living tangential particle currents along the sphere
    vec3 tangentA = normalize(cross(normDir, vec3(0.0, 1.0, 0.001)));
    vec3 tangentB = cross(normDir, tangentA);
    float streamBoost = aLayer > 1.5 && aLayer < 2.5 ? 2.2 : 1.15;
    float driftA = sin(t * speed * 0.88 + phase) * (0.036 + aLayer * 0.012) * streamBoost * motionScale;
    float driftB = cos(t * speed * 0.72 + phase * 1.3) * (0.03 + aLayer * 0.011) * streamBoost * motionScale;

    vec3 displaced = basePos + normDir * harmonic + tangentA * driftA + tangentB * driftB;

    // 3. Executive command delegation pulse wave
    float pulseWave = sin(length(basePos) * 5.0 - uCommandPulse * 7.5) * exp(-uCommandPulse * 1.5);
    float activePulse = step(0.001, uCommandPulse) * pulseWave * 0.15 * motionScale;
    displaced += normDir * activePulse;

    // 4. Expressive magnetic cursor parting, vortex swirl & concentric ripple wave
    float cursorDist = length(displaced - uCursorLocal);
    float influenceZone = exp(-cursorDist * cursorDist * 0.76) * uCursorInfluence * motionScale;

    vec3 awayDir = normalize(displaced - uCursorLocal + normDir * 0.24);
    vec3 swirlDir = normalize(cross(normDir, awayDir + vec3(0.001)));
    float ripple = sin(cursorDist * 7.8 - uTime * 5.6) * 0.145 * influenceZone;
    float push = (0.48 + uCursorSpeed * 0.34) * influenceZone;
    float swirl = (0.28 + uCursorSpeed * 0.26) * influenceZone;

    displaced += awayDir * push + swirlDir * swirl + normDir * ripple;

    vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Depth-attenuated point size with responsive cursor bloom
    float shimmer = 0.86 + 0.14 * sin(t * (1.6 + speed) + phase);
    float depthFactor = clamp(1.0 / max(-mvPosition.z, 1.4), 0.13, 0.58);
    gl_PointSize = aSize * uPixelRatio * (12.8 * depthFactor) * (1.0 + influenceZone * 0.72) * shimmer;

    // Convincing 3D volumetric luminance falloff
    float zNorm = clamp((displaced.z + 1.95) / 3.9, 0.0, 1.0);
    float layerAlpha = aLayer < 0.5
      ? 0.58
      : (aLayer < 1.5 ? 0.94 : (aLayer < 2.5 ? 0.9 : 0.38));
    vAlpha = layerAlpha * (0.26 + 0.74 * zNorm) * shimmer;
    vDepth = zNorm;

    // Warm golden-amber streams + luminous amber wake wherever the cursor moves
    float naturalAmber = smoothstep(0.84, 0.96, aColorMix);
    float pulseAmber = step(0.001, uCommandPulse) * exp(-uCommandPulse * 1.8) * 0.5;
    vAmber = clamp(naturalAmber + influenceZone * 0.88 + pulseAmber, 0.0, 1.0);
  }
`;

const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  varying float vAlpha;
  varying float vAmber;
  varying float vDepth;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float dist = length(centered);
    if (dist > 0.5) discard;

    float core = exp(-dist * dist * 25.0);
    float halo = exp(-dist * dist * 6.5) * 0.56;
    float strength = clamp(core + halo, 0.0, 1.0);

    vec3 deepSilver = vec3(0.54, 0.62, 0.75);
    vec3 pureChalk = vec3(0.98, 0.99, 1.0);
    vec3 silverColor = mix(deepSilver, pureChalk, vDepth);
    vec3 amberColor = vec3(0.98, 0.64, 0.25);
    vec3 finalColor = mix(silverColor, amberColor, vAmber);

    gl_FragColor = vec4(finalColor, strength * vAlpha);
  }
`;

function ParticleIntelligenceCore({
  pointer,
  reducedMotion,
  pulseTrigger,
}: {
  pointer: React.MutableRefObject<PointerPhysics>;
  reducedMotion: boolean;
  pulseTrigger: number;
}) {
  const { size, viewport, gl } = useThree();
  const isMobile = size.width < 1024;
  const particleCount = isMobile ? 3600 : 10200;

  const groupRef = useRef<THREE.Group>(null);
  const coreSpriteRef = useRef<THREE.Mesh>(null);
  const pulseProgressRef = useRef(0);
  const lastPulseTriggerRef = useRef(pulseTrigger);

  useEffect(() => {
    if (pulseTrigger !== lastPulseTriggerRef.current) {
      lastPulseTriggerRef.current = pulseTrigger;
      pulseProgressRef.current = 0.01;
    }
  }, [pulseTrigger]);

  const geometry = useMemo(
    () => createSphereParticleGeometry(particleCount),
    [particleCount]
  );
  const coreGlowTex = useMemo(() => createCoreGlowTexture(), []);

  const shaderMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: PARTICLE_VERTEX_SHADER,
        fragmentShader: PARTICLE_FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
          uCursorLocal: { value: new THREE.Vector3(0, 0, 1.75) },
          uCursorInfluence: { value: 0 },
          uCursorSpeed: { value: 0 },
          uCommandPulse: { value: 0 },
          uReducedMotion: { value: reducedMotion ? 1 : 0 },
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [gl]
  );

  useEffect(() => {
    shaderMaterial.uniforms.uReducedMotion.value = reducedMotion ? 1 : 0;
  }, [reducedMotion, shaderMaterial]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      shaderMaterial.dispose();
      coreGlowTex.dispose();
    };
  }, [geometry, shaderMaterial, coreGlowTex]);

  const tempVec = useMemo(() => new THREE.Vector3(), []);
  const invQuat = useMemo(() => new THREE.Quaternion(), []);

  const anchorX = isMobile ? 0 : viewport.width * 0.11;
  const anchorY = isMobile ? 0.06 : 0.05;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = pointer.current;
    const elapsed = state.clock.getElapsedTime();

    // Responsive spring-damped pointer physics across the full hero width
    const stiffness = 34;
    const damping = 6.8;
    const ax = (p.targetX - p.x) * stiffness - p.vx * damping;
    const ay = (p.targetY - p.y) * stiffness - p.vy * damping;
    p.vx += ax * dt;
    p.vy += ay * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.speed = THREE.MathUtils.clamp(Math.hypot(p.vx, p.vy), 0, 2.8);

    // Smooth inertial drag spin decay
    if (!p.isDragging) {
      p.dragRotY += p.dragVelY * dt;
      p.dragRotX += p.dragVelX * dt;
      const decay = Math.exp(-dt * 2.4);
      p.dragVelY *= decay;
      p.dragVelX *= decay;
    }

    const timeSinceMove = performance.now() - p.lastMoveTime;
    const activeTarget =
      p.isNear || timeSinceMove < 2200 ? p.targetInfluence : 0;
    p.influence += (activeTarget - p.influence) * Math.min(1, dt * 5.2);

    if (pulseProgressRef.current > 0) {
      pulseProgressRef.current += dt * 1.35;
      if (pulseProgressRef.current > 3.2) {
        pulseProgressRef.current = 0;
      }
    }

    shaderMaterial.uniforms.uTime.value = elapsed;
    shaderMaterial.uniforms.uCursorInfluence.value = reducedMotion
      ? 0
      : p.influence;
    shaderMaterial.uniforms.uCursorSpeed.value = reducedMotion ? 0 : p.speed;
    shaderMaterial.uniforms.uCommandPulse.value = reducedMotion
      ? 0
      : pulseProgressRef.current;

    if (groupRef.current) {
      if (!reducedMotion) {
        // Glides smoothly across the full hero background (including right behind the text!)
        groupRef.current.rotation.y =
          elapsed * 0.13 + p.x * 0.82 + p.dragRotY;
        groupRef.current.rotation.x =
          Math.sin(elapsed * 0.32) * 0.1 - p.y * 0.6 + p.dragRotX;
        groupRef.current.position.x = THREE.MathUtils.lerp(
          groupRef.current.position.x,
          anchorX + p.x * 0.95,
          Math.min(1, dt * 4.8)
        );
        groupRef.current.position.y = THREE.MathUtils.lerp(
          groupRef.current.position.y,
          anchorY + Math.sin(elapsed * 0.72) * 0.08 + p.y * 0.42,
          Math.min(1, dt * 4.8)
        );
      } else {
        groupRef.current.position.x = anchorX;
        groupRef.current.position.y = anchorY;
      }

      const worldX = p.x * viewport.width * 0.5;
      const worldY = p.y * viewport.height * 0.5;
      const localDeltaX =
        (worldX - groupRef.current.position.x) / groupRef.current.scale.x;
      const localDeltaY =
        (worldY - groupRef.current.position.y) / groupRef.current.scale.y;

      const clampedR2 = localDeltaX * localDeltaX + localDeltaY * localDeltaY;
      const zProj =
        clampedR2 < 2.95 ? Math.sqrt(Math.max(0.14, 2.95 - clampedR2)) : 0.44;
      tempVec.set(
        THREE.MathUtils.clamp(localDeltaX, -2.35, 2.35),
        THREE.MathUtils.clamp(localDeltaY, -2.35, 2.35),
        zProj
      );
      invQuat.copy(groupRef.current.quaternion).invert();
      tempVec.applyQuaternion(invQuat);
      shaderMaterial.uniforms.uCursorLocal.value.lerp(
        tempVec,
        Math.min(1, dt * 13)
      );
    }

    if (coreSpriteRef.current && !reducedMotion) {
      const pulseScale =
        pulseProgressRef.current > 0
          ? Math.exp(-pulseProgressRef.current * 1.5) * 0.25
          : 0;
      const breathe =
        1 + Math.sin(elapsed * 1.05) * 0.06 + p.influence * 0.08 + pulseScale;
      coreSpriteRef.current.scale.set(3.4 * breathe, 3.4 * breathe, 1);
    }
  });

  const scale = isMobile ? 0.88 : 1.0;

  return (
    <group ref={groupRef} position={[anchorX, anchorY, 0]} scale={[scale, scale, scale]}>
      {/* Soft seamless luminous central intelligence core (zero visible disc edge) */}
      <mesh ref={coreSpriteRef} position={[0, 0, -0.05]} scale={[3.4, 3.4, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={coreGlowTex}
          transparent
          opacity={0.62}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Thousands of individually animated cursor-responsive particles */}
      <points geometry={geometry} material={shaderMaterial} />
    </group>
  );
}

/**
 * Primary Signature 3D Interactive Particle Intelligence Sphere for the homepage hero.
 * Supports magnetic cursor movement, local particle parting/swirl, and drag-to-spin inertia.
 */
export default function Scene3D({ pulseTrigger = 0 }: { pulseTrigger?: number }) {
  const pointer = useRef<PointerPhysics>({
    targetX: 0,
    targetY: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    speed: 0,
    influence: 0,
    targetInfluence: 0,
    isNear: false,
    lastMoveTime: 0,
    isDragging: false,
    lastDragX: 0,
    lastDragY: 0,
    dragRotY: 0,
    dragRotX: 0,
    dragVelY: 0,
    dragVelX: 0,
  });
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    const listener = (event: MediaQueryListEvent) =>
      setPrefersReducedMotion(event.matches);
    mediaQuery.addEventListener('change', listener);
    return () => mediaQuery.removeEventListener('change', listener);
  }, []);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1);

      pointer.current.targetX = THREE.MathUtils.clamp(nx, -1.05, 1.05);
      pointer.current.targetY = THREE.MathUtils.clamp(ny, -1.05, 1.05);

      const nearSphere = Math.abs(nx) <= 1.05 && Math.abs(ny) <= 1.05;
      pointer.current.isNear = nearSphere;
      pointer.current.targetInfluence = nearSphere ? 1.15 : 0;
      pointer.current.lastMoveTime = performance.now();

      if (pointer.current.isDragging) {
        const dx = e.clientX - pointer.current.lastDragX;
        const dy = e.clientY - pointer.current.lastDragY;
        pointer.current.dragRotY += dx * 0.0085;
        pointer.current.dragRotX += dy * 0.0085;
        pointer.current.dragVelY = dx * 0.24;
        pointer.current.dragVelX = dy * 0.24;
        pointer.current.lastDragX = e.clientX;
        pointer.current.lastDragY = e.clientY;
      }
    };

    const handlePointerUp = () => {
      pointer.current.isDragging = false;
    };

    const handlePointerLeave = () => {
      pointer.current.isDragging = false;
      pointer.current.isNear = false;
      pointer.current.targetX = 0;
      pointer.current.targetY = 0;
      pointer.current.targetInfluence = 0;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    document.addEventListener('mouseleave', handlePointerLeave);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      document.removeEventListener('mouseleave', handlePointerLeave);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      onPointerDown={(e) => {
        pointer.current.isDragging = true;
        pointer.current.lastDragX = e.clientX;
        pointer.current.lastDragY = e.clientY;
      }}
      className="w-full h-full select-none cursor-grab active:cursor-grabbing"
      aria-hidden="true"
    >
      <Canvas
        camera={{ position: [0, 0, 5.65], fov: 40 }}
        dpr={[1, 2]}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        }}
      >
        <ParticleIntelligenceCore
          pointer={pointer}
          reducedMotion={prefersReducedMotion}
          pulseTrigger={pulseTrigger}
        />
      </Canvas>
    </div>
  );
}

/**
 * Lightweight, serene particle formation for the About page editorial visual accent.
 */
function AmbientVeilParticles({ reducedMotion }: { reducedMotion: boolean }) {
  const { gl } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const geometry = useMemo(() => createSphereParticleGeometry(1400), []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: PARTICLE_VERTEX_SHADER,
        fragmentShader: PARTICLE_FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
          uCursorLocal: { value: new THREE.Vector3(0, 0, 5) },
          uCursorInfluence: { value: 0 },
          uCursorSpeed: { value: 0 },
          uCommandPulse: { value: 0 },
          uReducedMotion: { value: reducedMotion ? 1 : 0 },
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [gl]
  );

  useEffect(() => {
    material.uniforms.uReducedMotion.value = reducedMotion ? 1 : 0;
  }, [reducedMotion, material]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    material.uniforms.uTime.value = t * 0.6;
    if (groupRef.current && !reducedMotion) {
      groupRef.current.rotation.y = t * 0.042;
      groupRef.current.rotation.x = Math.sin(t * 0.16) * 0.08;
    }
  });

  return (
    <group ref={groupRef} scale={[0.92, 0.92, 0.92]}>
      <points geometry={geometry} material={material} />
    </group>
  );
}

export function AmbientParticleField() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const listener = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  return (
    <div className="w-full h-full select-none" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 5.2], fov: 36 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
      >
        <AmbientVeilParticles reducedMotion={prefersReducedMotion} />
      </Canvas>
    </div>
  );
}
