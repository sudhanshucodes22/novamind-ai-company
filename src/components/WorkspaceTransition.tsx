import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from 'react';
import gsap from 'gsap';
import { AGENTS_BY_ID, type AgentId } from '../data/agents';
import AgentMotif from './AgentMotif';

interface TransitionPortalState {
  active: boolean;
  direction: 'enter' | 'exit';
  agentId: AgentId;
  originRect: { left: number; top: number; width: number; height: number } | null;
}

interface WorkspaceTransitionContextValue {
  isTransitioning: boolean;
  transitioningAgentId: AgentId | null;
  openAgentWorkspace: (
    agentId: AgentId,
    originElement?: HTMLElement | null
  ) => void;
  exitWorkspace: (targetPath?: string) => void;
  navigatePath: (path: string) => void;
}

const WorkspaceTransitionContext =
  createContext<WorkspaceTransitionContextValue | null>(null);

export function WorkspaceTransitionProvider({
  onNavigate,
  children,
}: {
  onNavigate: (path: string) => void;
  children: React.ReactNode;
}) {
  const [portal, setPortal] = useState<TransitionPortalState | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const emblemRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);
  const lockRef = useRef(false);

  const navigatePath = useCallback(
    (path: string) => {
      onNavigate(path);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [onNavigate]
  );

  const openAgentWorkspace = useCallback(
    (agentId: AgentId, originElement?: HTMLElement | null) => {
      if (lockRef.current) return;

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const targetRoute = `/workspace/${agentId}`;

      if (prefersReduced) {
        navigatePath(targetRoute);
        return;
      }

      lockRef.current = true;
      const rect = originElement?.getBoundingClientRect();
      const originRect = rect
        ? {
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
          }
        : null;

      setPortal({
        active: true,
        direction: 'enter',
        agentId,
        originRect,
      });

      // Wait one animation frame for portal DOM mount, then run 7-stage GSAP camera zoom
      requestAnimationFrame(() => {
        const backdrop = backdropRef.current;
        const emblem = emblemRef.current;
        const ring = ringRef.current;
        const label = labelRef.current;

        if (!backdrop || !emblem || !ring || !label) {
          navigatePath(targetRoute);
          setPortal(null);
          lockRef.current = false;
          return;
        }

        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const startX = originRect
          ? originRect.left + originRect.width / 2 - vw / 2
          : 0;
        const startY = originRect
          ? originRect.top + originRect.height / 2 - vh / 2
          : 28;

        gsap.set(backdrop, { opacity: 0 });
        gsap.set(emblem, {
          x: startX,
          y: startY,
          scale: 0.72,
          opacity: 0.95,
        });
        gsap.set(ring, {
          x: startX,
          y: startY,
          scale: 0.5,
          opacity: 0,
        });
        gsap.set(label, { opacity: 0, y: 12 });

        const tl = gsap.timeline({
          defaults: { ease: 'power3.inOut' },
          onComplete: () => {
            setPortal(null);
            lockRef.current = false;
          },
        });

        // 1–3: Dim sibling elements, lock onto selected agent motif & expand toward viewport center
        tl.to(backdrop, { opacity: 1, duration: 0.34, ease: 'power2.out' }, 0)
          .to(
            emblem,
            {
              x: 0,
              y: -10,
              scale: 1.45,
              duration: 0.44,
              ease: 'expo.out',
            },
            0.02
          )
          .to(
            ring,
            {
              x: 0,
              y: -10,
              scale: 1.35,
              opacity: 0.75,
              duration: 0.44,
              ease: 'expo.out',
            },
            0.04
          )
          .to(
            label,
            { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out' },
            0.14
          )
          // 4–6: Camera dolly-zoom through the agent core & swap to dedicated workspace route
          .add(() => {
            navigatePath(targetRoute);
          }, 0.46)
          .to(
            emblem,
            {
              scale: 2.85,
              opacity: 0,
              duration: 0.34,
              ease: 'power3.in',
            },
            0.46
          )
          .to(
            ring,
            {
              scale: 3.6,
              opacity: 0,
              duration: 0.36,
              ease: 'power3.in',
            },
            0.46
          )
          .to(label, { opacity: 0, y: -10, duration: 0.2 }, 0.46)
          // 7: Reveal staggered workspace panels underneath
          .to(backdrop, { opacity: 0, duration: 0.3, ease: 'power2.out' }, 0.56);
      });
    },
    [navigatePath]
  );

  const exitWorkspace = useCallback(
    (targetPath = '/') => {
      if (lockRef.current) return;
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReduced) {
        navigatePath(targetPath);
        return;
      }

      lockRef.current = true;
      setPortal({
        active: true,
        direction: 'exit',
        agentId: 'orchestrator',
        originRect: null,
      });

      requestAnimationFrame(() => {
        const backdrop = backdropRef.current;
        if (!backdrop) {
          navigatePath(targetPath);
          setPortal(null);
          lockRef.current = false;
          return;
        }

        gsap.set(backdrop, { opacity: 0 });
        const tl = gsap.timeline({
          onComplete: () => {
            setPortal(null);
            lockRef.current = false;
          },
        });

        tl.to(backdrop, { opacity: 0.96, duration: 0.22, ease: 'power2.in' })
          .add(() => {
            navigatePath(targetPath);
          })
          .to(backdrop, { opacity: 0, duration: 0.28, ease: 'power2.out' });
      });
    },
    [navigatePath]
  );

  const activeAgent = portal ? AGENTS_BY_ID[portal.agentId] : null;

  return (
    <WorkspaceTransitionContext.Provider
      value={{
        isTransitioning: Boolean(portal?.active),
        transitioningAgentId: portal?.agentId ?? null,
        openAgentWorkspace,
        exitWorkspace,
        navigatePath,
      }}
    >
      {children}

      {/* Cinematic Camera-Zoom Portal Overlay */}
      {portal?.active && activeAgent && (
        <div
          ref={backdropRef}
          className="fixed inset-0 z-50 pointer-events-none flex flex-col items-center justify-center bg-[#050507]/95 backdrop-blur-xl overflow-hidden"
          aria-hidden="true"
        >
          {/* Ambient radial zoom halo */}
          <div
            ref={ringRef}
            className="absolute w-64 h-64 rounded-full border border-amber-glow/35 bg-gradient-to-tr from-amber-glow/15 via-white/5 to-transparent shadow-[0_0_90px_rgba(224,125,56,0.28)]"
          />

          {portal.direction === 'enter' && (
            <>
              <div ref={emblemRef} className="relative z-10">
                <AgentMotif agentId={activeAgent.agentId} size={118} active />
              </div>
              <div
                ref={labelRef}
                className="relative z-10 mt-8 text-center space-y-1.5"
              >
                <div className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-amber-glow">
                  Entering Dedicated Workspace · {activeAgent.index}
                </div>
                <div className="font-display text-2xl font-light text-chalk-50 tracking-tight">
                  {activeAgent.name}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </WorkspaceTransitionContext.Provider>
  );
}

export function useWorkspaceTransition() {
  const ctx = useContext(WorkspaceTransitionContext);
  if (!ctx) {
    throw new Error(
      'useWorkspaceTransition must be used inside <WorkspaceTransitionProvider>'
    );
  }
  return ctx;
}
