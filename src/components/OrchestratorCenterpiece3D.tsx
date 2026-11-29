import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Check } from 'lucide-react';
import {
  AGENTS_BY_ID,
  type AgentExecutionStatus,
  type AgentId,
} from '../data/agents';
import { useCompany } from '../context/CompanyContext';
import DimensionalAgentIcon from './DimensionalAgentIcon';
import { useWorkspaceTransition } from './WorkspaceTransition';

interface PointerState {
  targetX: number;
  targetY: number;
  x: number;
  y: number;
}

function createAmberCoreGlowTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.5);
  grad.addColorStop(0, 'rgba(255, 250, 238, 0.92)');
  grad.addColorStop(0.14, 'rgba(255, 196, 128, 0.56)');
  grad.addColorStop(0.36, 'rgba(228, 124, 48, 0.28)');
  grad.addColorStop(0.68, 'rgba(180, 88, 30, 0.08)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Generates the Orchestrator's multi-layered 3D particle intelligence sphere
 * PLUS tilted luminous orbital particle meridians matching the reference artwork.
 */
function createOrchestratorSphereGeometry(count: number): THREE.BufferGeometry {
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const amberMix = new Float32Array(count);
  const phases = new Float32Array(count * 2); // [phase, speed]

  let seed = 104729;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const shellCount = Math.floor(count * 0.64);
  const ringCount = Math.floor(count * 0.22);

  for (let i = 0; i < count; i++) {
    if (i < shellCount) {
      // Crisp spherical Fibonacci shell
      const t = (i + 0.5) / shellCount;
      const y = 1 - 2 * t;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i + (rand() - 0.5) * 0.12;
      const radius = 1.56 + (rand() - 0.5) * 0.09;
      positions[i * 3] = Math.cos(theta) * rAtY * radius;
      positions[i * 3 + 1] = y * radius;
      positions[i * 3 + 2] = Math.sin(theta) * rAtY * radius;
      sizes[i] = 0.68 + Math.pow(rand(), 2.4) * 1.45;
      // ~42% warm amber/gold + ~58% crisp silver/white matching reference sphere
      amberMix[i] = rand() < 0.42 ? 0.65 + rand() * 0.35 : rand() * 0.22;
    } else if (i < shellCount + ringCount) {
      // Three tilted luminous great-circle orbital meridian bands around the sphere
      const band = i % 3;
      const angle = rand() * Math.PI * 2;
      const radius = 1.62 + (rand() - 0.5) * 0.032;
      const spread = (rand() - 0.5) * 0.026;

      let x = Math.cos(angle) * radius;
      let y = spread;
      let z = Math.sin(angle) * radius;

      // Tilt each orbital band differently like the reference sphere's glowing arcs
      const tiltX = band === 0 ? 0.32 : band === 1 ? -0.48 : 0.72;
      const tiltZ = band === 0 ? -0.22 : band === 1 ? 0.36 : -0.52;

      const y1 = y * Math.cos(tiltX) - z * Math.sin(tiltX);
      const z1 = y * Math.sin(tiltX) + z * Math.cos(tiltX);
      const x2 = x * Math.cos(tiltZ) - y1 * Math.sin(tiltZ);
      const y2 = x * Math.sin(tiltZ) + y1 * Math.cos(tiltZ);

      positions[i * 3] = x2;
      positions[i * 3 + 1] = y2;
      positions[i * 3 + 2] = z1;
      sizes[i] = 0.85 + Math.pow(rand(), 1.9) * 1.55;
      amberMix[i] = band === 1 ? 0.15 + rand() * 0.2 : 0.75 + rand() * 0.25;
    } else {
      // Warm inner core nebula motes
      const u = rand();
      const v = rand();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const radius = 0.28 + Math.pow(rand(), 0.85) * 1.12;
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi);
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
      sizes[i] = 0.62 + rand() * 1.2;
      amberMix[i] = 0.7 + rand() * 0.3;
    }

    phases[i * 2] = rand() * Math.PI * 2;
    phases[i * 2 + 1] = 0.55 + rand() * 0.85;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aAmber', new THREE.BufferAttribute(amberMix, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 2));
  return geo;
}

const ORCH_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uPulse;
  uniform float uReducedMotion;

  attribute float aSize;
  attribute float aAmber;
  attribute vec2 aPhase;

  varying float vAlpha;
  varying float vAmber;
  varying float vDepth;

  void main() {
    vec3 pos = position;
    vec3 dir = normalize(pos);
    float motion = 1.0 - uReducedMotion;
    float t = uTime * motion;

    float wave = sin(pos.x * 2.3 + t * 0.7 + aPhase.x) *
                 cos(pos.y * 2.1 - t * 0.55) * 0.048 * motion;
    float execPulse = step(0.001, uPulse) *
                      sin(length(pos) * 5.2 - uPulse * 8.0) *
                      exp(-uPulse * 1.5) * 0.095 * motion;

    vec3 displaced = pos + dir * (wave + execPulse);
    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float shimmer = 0.86 + 0.14 * sin(t * (1.4 + aPhase.y) + aPhase.x);
    float depthScale = clamp(1.0 / max(-mvPos.z, 1.4), 0.14, 0.56);
    gl_PointSize = aSize * uPixelRatio * (9.2 * depthScale) * shimmer;

    float zNorm = clamp((displaced.z + 1.75) / 3.5, 0.0, 1.0);
    vAlpha = (0.22 + 0.72 * zNorm) * shimmer;
    vDepth = zNorm;
    vAmber = clamp(aAmber + step(0.001, uPulse) * exp(-uPulse * 1.8) * 0.28, 0.0, 1.0);
  }
`;

const ORCH_FRAGMENT_SHADER = /* glsl */ `
  varying float vAlpha;
  varying float vAmber;
  varying float vDepth;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d = length(c);
    if (d > 0.5) discard;

    float core = exp(-d * d * 26.0);
    float halo = exp(-d * d * 6.8) * 0.54;
    float strength = clamp(core + halo, 0.0, 1.0);

    vec3 silver = mix(vec3(0.62, 0.67, 0.78), vec3(1.0, 0.99, 0.98), vDepth);
    vec3 warmGold = mix(vec3(0.86, 0.44, 0.16), vec3(1.0, 0.78, 0.44), vDepth);
    vec3 col = mix(silver, warmGold, vAmber);

    gl_FragColor = vec4(col, strength * vAlpha);
  }
`;

function OrchestratorSphereMesh({
  pointer,
  reducedMotion,
  pulseCount,
}: {
  pointer: React.MutableRefObject<PointerState>;
  reducedMotion: boolean;
  pulseCount: number;
}) {
  const { size, gl } = useThree();
  const isCompact = size.width < 680;
  const particleCount = isCompact ? 2600 : 6200;

  const groupRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const pulseValRef = useRef(0);
  const prevPulseRef = useRef(pulseCount);

  useEffect(() => {
    if (pulseCount !== prevPulseRef.current) {
      prevPulseRef.current = pulseCount;
      pulseValRef.current = 0.01;
    }
  }, [pulseCount]);

  const geometry = useMemo(
    () => createOrchestratorSphereGeometry(particleCount),
    [particleCount]
  );
  const glowTexture = useMemo(() => createAmberCoreGlowTexture(), []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: ORCH_VERTEX_SHADER,
        fragmentShader: ORCH_FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
          uPulse: { value: 0 },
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
      glowTexture.dispose();
    };
  }, [geometry, material, glowTexture]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const p = pointer.current;

    p.x += (p.targetX - p.x) * Math.min(1, dt * 6);
    p.y += (p.targetY - p.y) * Math.min(1, dt * 6);

    if (pulseValRef.current > 0) {
      pulseValRef.current += dt * 1.4;
      if (pulseValRef.current > 3.2) pulseValRef.current = 0;
    }

    material.uniforms.uTime.value = t;
    material.uniforms.uPulse.value = reducedMotion ? 0 : pulseValRef.current;

    if (groupRef.current && !reducedMotion) {
      groupRef.current.rotation.y = t * 0.095 + p.x * 0.28;
      groupRef.current.rotation.x = Math.sin(t * 0.3) * 0.07 - p.y * 0.2;
      groupRef.current.position.y = Math.sin(t * 0.7) * 0.045;
    }

    if (coreRef.current && !reducedMotion) {
      const breathe = 1 + Math.sin(t * 1.1) * 0.055;
      coreRef.current.scale.set(2.35 * breathe, 2.35 * breathe, 1);
    }
  });

  const scale = isCompact ? 0.86 : 0.98;

  return (
    <group ref={groupRef} scale={[scale, scale, scale]}>
      <mesh ref={coreRef} position={[0, 0, -0.05]} scale={[2.35, 2.35, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={glowTexture}
          transparent
          opacity={0.9}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <points geometry={geometry} material={material} />
    </group>
  );
}

interface OrbitalNodeSpec {
  agentId: Exclude<AgentId, 'orchestrator'>;
  displayLabel: string;
  /** Desktop percentage coordinates inside the 640x500 centerpiece stage */
  leftPct: number;
  topPct: number;
  /** SVG path in 0..640 x 0..500 viewBox from sphere center (320, 238) to node */
  curvePath: string;
}

const ORBITAL_SPECIALISTS: OrbitalNodeSpec[] = [
  {
    agentId: 'researcher',
    displayLabel: 'Research',
    leftPct: 24,
    topPct: 16,
    curvePath: 'M 320 238 Q 248 162 154 84',
  },
  {
    agentId: 'engineer',
    displayLabel: 'Engineer',
    leftPct: 76,
    topPct: 16,
    curvePath: 'M 320 238 Q 392 162 486 84',
  },
  {
    agentId: 'marketing',
    displayLabel: 'Marketing',
    leftPct: 87,
    topPct: 48,
    curvePath: 'M 320 238 Q 445 226 554 240',
  },
  {
    agentId: 'finance',
    displayLabel: 'Finance',
    leftPct: 76,
    topPct: 77,
    curvePath: 'M 320 238 Q 402 315 486 382',
  },
  {
    agentId: 'hr',
    displayLabel: 'HR',
    leftPct: 24,
    topPct: 77,
    curvePath: 'M 320 238 Q 238 315 154 382',
  },
  {
    agentId: 'operations',
    displayLabel: 'Operations',
    leftPct: 13,
    topPct: 48,
    curvePath: 'M 320 238 Q 195 226 86 240',
  },
];

export function getReferenceStatusDisplay(status: AgentExecutionStatus) {
  switch (status) {
    case 'working':
      return {
        label: 'Working',
        colorClass: 'text-emerald-400',
        dotClass: 'bg-emerald-400 shadow-[0_0_8px_#34d399]',
        isCheck: false,
      };
    case 'assigned':
      return {
        label: 'In Progress',
        colorClass: 'text-amber-bright',
        dotClass: 'bg-amber-bright shadow-[0_0_8px_#F29C50]',
        isCheck: false,
      };
    case 'completed':
      return {
        label: 'Completed',
        colorClass: 'text-emerald-400',
        dotClass: 'bg-emerald-400',
        isCheck: true,
      };
    case 'failed':
      return {
        label: 'Attention',
        colorClass: 'text-rose-400',
        dotClass: 'bg-rose-400',
        isCheck: false,
      };
    default:
      return {
        label: 'Idle',
        colorClass: 'text-chalk-400',
        dotClass: 'bg-chalk-400/75',
        isCheck: false,
      };
  }
}

export default function OrchestratorCenterpiece3D() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pointer = useRef<PointerState>({ targetX: 0, targetY: 0, x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  const {
    agentStates,
    activeConnections,
    pulsingConnections,
    hoveredAgent,
    setHoveredAgent,
    spherePulseCount,
  } = useCompany();
  const { openAgentWorkspace } = useWorkspaceTransition();

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    const handleMove = (e: PointerEvent) => {
      const el = stageRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / Math.max(r.width, 1)) * 2 - 1;
      const ny = -(((e.clientY - r.top) / Math.max(r.height, 1)) * 2 - 1);
      pointer.current.targetX = THREE.MathUtils.clamp(nx, -1.2, 1.2);
      pointer.current.targetY = THREE.MathUtils.clamp(ny, -1.2, 1.2);
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, []);

  return (
    <div className="w-full flex flex-col items-center">
      {/* DESKTOP & TABLET SPATIAL 3D STAGE */}
      <div
        ref={stageRef}
        className="relative w-full max-w-[660px] h-[360px] sm:h-[490px] flex items-center justify-center select-none"
      >
        {/* Warm ambient studio glow behind the central intelligence sphere */}
        <div
          className="pointer-events-none absolute w-[260px] h-[260px] sm:w-[340px] sm:h-[340px] rounded-full bg-gradient-to-tr from-amber-glow/22 via-amber-bright/10 to-transparent blur-[70px]"
          aria-hidden="true"
        />

        {/* SVG Luminous Orbital Ring & Animated Radial Synaptic Connection Paths */}
        <svg
          viewBox="0 0 640 500"
          className="hidden sm:block pointer-events-none absolute inset-0 w-full h-full z-0"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="orchRadialActive" x1="50%" y1="50%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFF3DC" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#F5A251" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#C86D2D" stopOpacity="0.35" />
            </linearGradient>
            <filter id="amberSignalGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle golden outer orbital halo connecting the 6 specialist positions */}
          <ellipse
            cx="320"
            cy="238"
            rx="232"
            ry="178"
            fill="none"
            stroke="rgba(242, 156, 80, 0.22)"
            strokeWidth="1.1"
          />
          <ellipse
            cx="320"
            cy="238"
            rx="168"
            ry="132"
            fill="none"
            stroke="rgba(255, 255, 255, 0.06)"
            strokeWidth="0.9"
            strokeDasharray="3 6"
          />

          {/* 6 Radial Connection Filaments from Central Sphere to Specialists */}
          {ORBITAL_SPECIALISTS.map((spec) => {
            const st = agentStates[spec.agentId];
            const isHighlighted =
              hoveredAgent === spec.agentId ||
              activeConnections.includes(spec.agentId) ||
              st.status === 'working' ||
              st.status === 'assigned';
            const isSendingPulse =
              !reducedMotion &&
              (pulsingConnections.includes(spec.agentId) ||
                hoveredAgent === spec.agentId ||
                st.status === 'working');

            return (
              <g key={spec.agentId}>
                <path
                  id={`radial-path-${spec.agentId}`}
                  d={spec.curvePath}
                  fill="none"
                  stroke={
                    isHighlighted
                      ? 'rgba(242, 156, 80, 0.52)'
                      : 'rgba(255, 255, 255, 0.13)'
                  }
                  strokeWidth={isHighlighted ? '1.6' : '1.05'}
                />

                {isHighlighted && (
                  <path
                    d={spec.curvePath}
                    fill="none"
                    stroke="url(#orchRadialActive)"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    className="synapse-signal-active"
                  />
                )}

                {/* Traveling light signal comet toward assigned specialist */}
                {isSendingPulse && (
                  <circle
                    r="3.4"
                    fill="#FFF7ED"
                    filter="url(#amberSignalGlow)"
                  >
                    <animateMotion
                      dur="2.3s"
                      repeatCount="indefinite"
                      path={spec.curvePath}
                    />
                  </circle>
                )}
              </g>
            );
          })}
        </svg>

        {/* GENUINE 3D PARTICLE INTELLIGENCE SPHERE (Three.js / R3F) */}
        <div className="relative z-10 w-[250px] h-[250px] sm:w-[310px] sm:h-[310px] -mt-4 sm:-mt-5 flex items-center justify-center">
          <Canvas
            camera={{ position: [0, 0, 4.85], fov: 38 }}
            dpr={[1, 2]}
            gl={{
              antialias: true,
              alpha: true,
              powerPreference: 'high-performance',
            }}
          >
            <OrchestratorSphereMesh
              pointer={pointer}
              reducedMotion={reducedMotion}
              pulseCount={spherePulseCount}
            />
          </Canvas>

          {/* Center Star Flare & Orchestrator Identity Overlay inside the 3D Sphere */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-2">
            <div className="absolute w-36 h-36 rounded-full bg-[radial-gradient(circle,rgba(12,10,12,0.58)_0%,rgba(12,10,12,0.22)_52%,transparent_76%)]" />
            <svg
              width="46"
              height="46"
              viewBox="0 0 48 48"
              fill="none"
              className="relative z-10 drop-shadow-[0_0_22px_rgba(255,200,130,0.98)]"
              aria-hidden="true"
            >
              <path
                d="M24 2C25.4 17.5 30.5 22.6 46 24C30.5 25.4 25.4 30.5 24 46C22.6 30.5 17.5 25.4 2 24C17.5 22.6 22.6 17.5 24 2Z"
                fill="#FFFDF9"
              />
            </svg>
            <span className="relative z-10 mt-1.5 font-display text-[22px] sm:text-[25px] font-semibold text-white tracking-[-0.02em] drop-shadow-[0_2px_14px_rgba(0,0,0,1)]">
              Orchestrator
            </span>
            <span className="relative z-10 font-mono text-[11.5px] font-semibold uppercase tracking-[0.26em] text-amber-bright drop-shadow-[0_2px_10px_rgba(0,0,0,1)]">
              AI CEO
            </span>
          </div>
        </div>

        {/* SCULPTED DARK METALLIC PEDESTAL / DAIS WITH WARM AMBER RIM LIGHT */}
        <div
          className="pointer-events-none absolute bottom-0.5 sm:bottom-1.5 left-1/2 -translate-x-1/2 w-[250px] sm:w-[350px] h-[58px] z-0 flex flex-col items-center justify-end"
          aria-hidden="true"
        >
          {/* Upward warm amber spotlight reflection pool */}
          <div className="w-[180px] sm:w-[240px] h-[26px] rounded-full bg-amber-bright/60 blur-[20px] -mb-3.5" />
          {/* Top elliptical beveled metallic surface */}
          <div className="w-[210px] sm:w-[292px] h-[25px] rounded-[100%] bg-gradient-to-b from-[#4a3220] via-[#1f1715] to-[#0b0a0e] border-t border-[#ffc98b]/85 shadow-[0_-6px_28px_rgba(245,162,82,0.52)]" />
          {/* Sloped pedestal base skirt */}
          <div className="w-[240px] sm:w-[332px] h-[17px] -mt-2.5 rounded-b-[100%] bg-gradient-to-b from-[#1a171e] to-[#060609] border-b border-white/[0.07] shadow-[0_20px_38px_rgba(0,0,0,0.98)]" />
        </div>

        {/* SIX ORBITAL SPECIALIST EMPLOYEE BUBBLES (Desktop / Tablet >= 640px) */}
        {ORBITAL_SPECIALISTS.map((spec) => {
          const fullAgent = AGENTS_BY_ID[spec.agentId];
          const live = agentStates[spec.agentId];
          const statusMeta = getReferenceStatusDisplay(live.status);
          const isLit =
            hoveredAgent === spec.agentId ||
            pulsingConnections.includes(spec.agentId) ||
            live.status === 'working' ||
            live.status === 'assigned';

          return (
            <button
              key={spec.agentId}
              type="button"
              onMouseEnter={() => setHoveredAgent(spec.agentId)}
              onMouseLeave={() => setHoveredAgent(null)}
              onFocus={() => setHoveredAgent(spec.agentId)}
              onBlur={() => setHoveredAgent(null)}
              onClick={(ev) => openAgentWorkspace(spec.agentId, ev.currentTarget)}
              aria-label={`Open ${fullAgent.name} workspace (${statusMeta.label})`}
              style={{
                left: `${spec.leftPct}%`,
                top: `${spec.topPct}%`,
              }}
              className={`hidden sm:flex -translate-x-1/2 -translate-y-1/2 absolute z-20 w-[114px] h-[114px] md:w-[122px] md:h-[122px] rounded-full flex-col items-center justify-center text-center transition-all duration-300 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-bright ceo-orbital-bubble hover:scale-105 ${
                isLit ? 'ceo-orbital-bubble-active' : ''
              }`}
            >
              <DimensionalAgentIcon kind={spec.agentId} size={44} />
              <span className="mt-1 font-display text-[14px] md:text-[14.5px] font-semibold text-white tracking-[-0.01em] leading-tight">
                {spec.displayLabel}
              </span>
              <span
                className={`mt-0.5 inline-flex items-center space-x-1 font-body text-[11.5px] font-medium ${statusMeta.colorClass}`}
              >
                {statusMeta.isCheck ? (
                  <Check className="w-2.5 h-2.5 stroke-[2.6]" />
                ) : (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`}
                  />
                )}
                <span>{statusMeta.label}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* COMPACT MOBILE 6-NODE ORBITAL GRID (< 640px) */}
      <div className="sm:hidden w-full grid grid-cols-3 gap-2.5 mt-3">
        {ORBITAL_SPECIALISTS.map((spec) => {
          const fullAgent = AGENTS_BY_ID[spec.agentId];
          const live = agentStates[spec.agentId];
          const statusMeta = getReferenceStatusDisplay(live.status);
          return (
            <button
              key={spec.agentId}
              type="button"
              onClick={(ev) => openAgentWorkspace(spec.agentId, ev.currentTarget)}
              aria-label={`Open ${fullAgent.name} workspace`}
              className="ceo-orbital-bubble rounded-2xl py-2.5 px-2 flex flex-col items-center text-center"
            >
              <DimensionalAgentIcon kind={spec.agentId} size={36} />
              <span className="mt-1 font-display text-xs font-medium text-chalk-50">
                {spec.displayLabel}
              </span>
              <span
                className={`mt-0.5 inline-flex items-center space-x-1 text-[10px] ${statusMeta.colorClass}`}
              >
                {statusMeta.isCheck ? (
                  <Check className="w-2.5 h-2.5" />
                ) : (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`}
                  />
                )}
                <span>{statusMeta.label}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
