import React, { useEffect, useId, useRef, useState } from 'react';
import gsap from 'gsap';

export type SpotlightTag = 'div' | 'article' | 'section';

export interface SpotlightCardProps extends React.HTMLAttributes<HTMLElement> {
  children: React.ReactNode;
  className?: string;
  spotColor?: string;
  tilt?: boolean;
  as?: SpotlightTag;
}

/**
 * Cursor-tracking radial spotlight + smooth clamped ±3.2deg 3D tilt surface.
 * Updates DOM CSS variables & transform directly on pointermove for zero-jank 60fps performance.
 */
export function SpotlightCard({
  children,
  className = '',
  spotColor = 'rgba(242, 156, 80, 0.20)',
  tilt = true,
  as = 'div',
  style,
  onPointerMove,
  onPointerLeave,
  ...rest
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLElement | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        el.style.setProperty('--mx', `${x.toFixed(1)}px`);
        el.style.setProperty('--my', `${y.toFixed(1)}px`);

        const reduced =
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (tilt && !reduced && e.pointerType !== 'touch') {
          const normX = (x / rect.width - 0.5) * 2;
          const normY = (y / rect.height - 0.5) * 2;
          const rotateY = Math.max(-3.2, Math.min(3.2, normX * 3.2));
          const rotateX = Math.max(-3.2, Math.min(3.2, -normY * 3.2));
          el.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
        }
      }
    }
    onPointerMove?.(e);
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (el) {
      el.style.transform = '';
    }
    onPointerLeave?.(e);
  };

  const Tag = as as React.ElementType;

  return (
    <Tag
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        {
          '--spot-color': spotColor,
          ...style,
        } as React.CSSProperties
      }
      className={`spotlight-card ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * Smoothly counts up the leading numeric portion of a formatted metric string (e.g. "2.4×", "96%", "$42k", "$20–$30")
 * once scrolled into view. Respects prefers-reduced-motion.
 */
export function AnimatedMetric({
  value,
  className = '',
  style,
}: {
  value: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const [display, setDisplay] = useState<string>(value);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    setDisplay(value);
    hasAnimatedRef.current = false;

    const match = value.match(/^(.*?)(\d+(?:\.\d+)?)(.*)$/);
    if (!match) return;

    const [, prefix, numStr, suffix] = match;
    const target = Number.parseFloat(numStr);
    if (!Number.isFinite(target) || target === 0) return;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined') return;

    const node = spanRef.current;
    if (!node) return;

    const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;
    let tween: gsap.core.Tween | null = null;

    const runTween = () => {
      if (hasAnimatedRef.current) return;
      hasAnimatedRef.current = true;
      const proxy = { n: 0 };
      tween = gsap.to(proxy, {
        n: target,
        duration: 0.65,
        ease: 'power3.out',
        onUpdate: () => {
          const formatted =
            decimals > 0
              ? proxy.n.toFixed(decimals)
              : Math.round(proxy.n).toString();
          setDisplay(`${prefix}${formatted}${suffix}`);
        },
        onComplete: () => {
          setDisplay(value);
        },
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            runTween();
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
      tween?.kill();
    };
  }, [value]);

  return (
    <span ref={spanRef} className={className} style={style}>
      {display}
    </span>
  );
}

/**
 * Clean glowing SVG circular gauge with viewport-triggered arc animation.
 */
export function RadialGauge({
  percent,
  size = 108,
  strokeWidth = 8,
  color,
  glow,
  label,
  sublabel,
}: {
  percent: number;
  size?: number;
  strokeWidth?: number;
  color: string;
  glow?: string;
  label?: string;
  sublabel?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const ref = useRef<HTMLDivElement | null>(null);
  const clamped = Math.max(0, Math.min(100, percent));

  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [inView, setInView] = useState(
    reduced || typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    if (inView) return;
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [inView]);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference * (1 - clamped / 100);
  const dashOffset = inView ? targetOffset : circumference;

  return (
    <div
      ref={ref}
      style={{ width: size, height: size }}
      className="relative inline-flex items-center justify-center shrink-0 select-none"
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90 overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <filter id={`glow-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow
              dx="0"
              dy="0"
              stdDeviation="3"
              floodColor={glow ?? color}
              floodOpacity="0.65"
            />
          </filter>
        </defs>

        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
        />

        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          filter={`url(#glow-${uid})`}
          style={{
            transition: reduced
              ? 'none'
              : 'stroke-dashoffset 1.1s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-none">
        <span className="font-display text-[20px] font-extrabold text-white tracking-tight">
          {label ?? `${Math.round(clamped)}%`}
        </span>
        {sublabel && (
          <span
            style={{ color }}
            className="font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] mt-1"
          >
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Scroll-animated horizontal progress/benchmark bar with subtle luminous shimmer.
 */
export function AnimatedBar({
  percent,
  color,
  glow,
  heightClass = 'h-2.5',
  className = '',
}: {
  percent: number;
  color: string;
  glow?: string;
  heightClass?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const clamped = Math.max(0, Math.min(100, percent));

  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [inView, setInView] = useState(
    reduced || typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    if (inView) return;
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [inView]);

  return (
    <div
      ref={ref}
      className={`w-full ${heightClass} rounded-full bg-white/[0.07] overflow-hidden ${className}`}
    >
      <div
        className="h-full rounded-full bar-shimmer"
        style={{
          width: inView ? `${clamped}%` : '0%',
          backgroundColor: color,
          boxShadow: glow ? `0 0 14px ${glow}` : `0 0 12px ${color}`,
          transition: reduced
            ? 'none'
            : 'width 1s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
    </div>
  );
}

const WAVE_BAR_CONFIGS = [
  { delay: '0s', idleH: '34%', activeH: '62%' },
  { delay: '0.14s', idleH: '54%', activeH: '88%' },
  { delay: '0.28s', idleH: '42%', activeH: '96%' },
  { delay: '0.08s', idleH: '72%', activeH: '100%' },
  { delay: '0.24s', idleH: '46%', activeH: '92%' },
  { delay: '0.18s', idleH: '58%', activeH: '80%' },
  { delay: '0.34s', idleH: '32%', activeH: '58%' },
];

/**
 * Iron Man / JARVIS-inspired concentric HUD reactor with live 7-bar spectrum equalizer.
 * Reacts visually to idle, typing, thinking, and completed mission phases.
 */
export function JarvisReactorCore({
  state,
  accentHex,
  accentGlow,
  size = 'lg',
}: {
  state: 'idle' | 'typing' | 'thinking' | 'complete';
  accentHex: string;
  accentGlow: string;
  size?: 'sm' | 'lg';
}) {
  const isThinking = state === 'thinking';
  const isTyping = state === 'typing';
  const isComplete = state === 'complete';

  const outerDuration = isThinking ? '4.5s' : isTyping ? '8s' : '15s';
  const innerDuration = isThinking ? '3s' : isTyping ? '6s' : '10s';
  const waveSpeed = isThinking ? '0.68s' : isTyping ? '0.95s' : '1.55s';

  if (size === 'sm') {
    return (
      <div className="relative w-11 h-11 rounded-2xl bg-[#07080c] border border-white/[0.14] flex items-center justify-center shrink-0 overflow-hidden">
        <div
          style={{
            backgroundColor: accentGlow,
            opacity: isThinking ? 0.55 : isTyping ? 0.38 : 0.22,
          }}
          className="pointer-events-none absolute inset-1 rounded-full blur-md transition-opacity duration-300"
          aria-hidden="true"
        />
        <svg
          width="36"
          height="36"
          viewBox="0 0 40 40"
          fill="none"
          className="relative z-10"
          aria-hidden="true"
        >
          <circle
            cx="20"
            cy="20"
            r="16"
            stroke={accentHex}
            strokeOpacity="0.55"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            className="animate-jarvis-cw"
            style={{ animationDuration: outerDuration }}
          />
          <circle
            cx="20"
            cy="20"
            r="11"
            stroke={accentHex}
            strokeOpacity="0.85"
            strokeWidth="1.5"
            strokeDasharray="16 8 6 8"
            className="animate-jarvis-ccw"
            style={{ animationDuration: innerDuration }}
          />
          <circle
            cx="20"
            cy="20"
            r={isThinking ? 5.2 : 4}
            fill={accentHex}
            className="animate-jarvis-pulse"
          />
        </svg>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-center justify-center gap-2.5 select-none">
      <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center">
        {/* Ambient radial core bloom */}
        <div
          style={{
            backgroundColor: accentGlow,
            opacity: isThinking ? 0.85 : isTyping ? 0.65 : isComplete ? 0.68 : 0.45,
          }}
          className="pointer-events-none absolute inset-0 rounded-full blur-[34px] transition-opacity duration-500"
          aria-hidden="true"
        />

        {/* Thinking sonar waves */}
        {isThinking && (
          <>
            <span
              style={{ borderColor: accentHex }}
              className="pointer-events-none absolute inset-2 rounded-full border opacity-60 animate-jarvis-sonar"
            />
            <span
              style={{ borderColor: accentHex, animationDelay: '0.9s' }}
              className="pointer-events-none absolute inset-2 rounded-full border opacity-50 animate-jarvis-sonar"
            />
          </>
        )}

        {/* Concentric orbital JARVIS HUD rings */}
        <svg
          viewBox="0 0 120 120"
          fill="none"
          className="w-full h-full relative z-10 overflow-visible"
          aria-hidden="true"
        >
          {/* Outer calibrated dashed HUD track */}
          <circle
            cx="60"
            cy="60"
            r="54"
            stroke={accentHex}
            strokeOpacity={isThinking ? 0.8 : 0.45}
            strokeWidth="1.4"
            strokeDasharray="6 6 2 6"
            className="animate-jarvis-cw"
            style={{ animationDuration: outerDuration }}
          />

          {/* Middle segmented energy ring */}
          <circle
            cx="60"
            cy="60"
            r="43"
            stroke={accentHex}
            strokeOpacity={isThinking ? 0.95 : 0.7}
            strokeWidth="2.2"
            strokeDasharray="44 14 20 14"
            strokeLinecap="round"
            className="animate-jarvis-ccw"
            style={{ animationDuration: innerDuration }}
          />

          {/* Inner fine reticle ring */}
          <circle
            cx="60"
            cy="60"
            r="32"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1"
          />

          {/* Central neural reactor hub */}
          <circle
            cx="60"
            cy="60"
            r="26"
            fill="#080910"
            stroke={accentHex}
            strokeOpacity={isComplete ? 0.95 : 0.6}
            strokeWidth="1.5"
            className="animate-jarvis-pulse"
          />
        </svg>

        {/* Live 7-bar reactive waveform centered inside the reactor hub */}
        <div
          className="absolute inset-0 flex items-center justify-center gap-[3.5px] z-20 pointer-events-none"
          aria-hidden="true"
        >
          {WAVE_BAR_CONFIGS.map((bar, idx) => (
            <span
              key={idx}
              style={
                {
                  height: isThinking || isTyping ? '22px' : '16px',
                  maxHeight: isThinking || isTyping ? bar.activeH : bar.idleH,
                  backgroundColor: accentHex,
                  boxShadow: `0 0 8px ${accentGlow}`,
                  animationDelay: bar.delay,
                  '--bar-speed': waveSpeed,
                } as React.CSSProperties
              }
              className="w-[3px] rounded-full animate-jarvis-bar transition-[height] duration-300"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
