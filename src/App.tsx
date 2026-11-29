import { useCallback, useEffect, useRef, useState } from 'react';
import Navigation, { BRAND_NAME } from './components/Navigation';
import Scene3D from './components/Scene3D';
import EditorialOverlay from './components/EditorialOverlay';
import CommandInput from './components/CommandInput';
import ControlsOverlay from './components/ControlsOverlay';
import AgentWorkspace from './components/AgentWorkspace';
import OrchestratorWorkspace from './components/OrchestratorWorkspace';
import {
  AIWorkforcePage,
  AboutPage,
  HowItWorksPage,
  type PageRoute,
} from './components/SubPages';
import {
  AGENTS_BY_ID,
  isValidAgentId,
  type AgentId,
} from './data/agents';
import { CompanyProvider, useCompany } from './context/CompanyContext';
import { WorkspaceTransitionProvider } from './components/WorkspaceTransition';

interface ResolvedRouteState {
  page: PageRoute;
  agentId?: AgentId;
}

function parsePathname(pathname: string): ResolvedRouteState {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  if (clean === '/ai-workforce' || clean === '/workforce') {
    return { page: 'ai-workforce' };
  }
  if (clean === '/how-it-works') {
    return { page: 'how-it-works' };
  }
  if (clean === '/about') {
    return { page: 'about' };
  }
  if (clean.startsWith('/workspace/')) {
    const slug = clean.slice('/workspace/'.length);
    if (isValidAgentId(slug)) {
      return { page: 'workspace', agentId: slug };
    }
    return { page: 'workspace', agentId: 'orchestrator' };
  }
  return { page: 'home' };
}

function AppShell({
  route,
  onNavigate,
}: {
  route: ResolvedRouteState;
  onNavigate: (path: string) => void;
}) {
  const commandInputRef = useRef<HTMLInputElement | null>(null);
  const { spherePulseCount } = useCompany();

  useEffect(() => {
    if (route.page === 'workspace' && route.agentId) {
      const agent = AGENTS_BY_ID[route.agentId];
      document.title = `${BRAND_NAME} — ${agent.name} Workspace`;
      return;
    }
    const titles: Record<Exclude<PageRoute, 'workspace'>, string> = {
      home: `${BRAND_NAME} — Build Your Company. Without Building a Team.`,
      'ai-workforce': `${BRAND_NAME} — Living AI Workforce`,
      'how-it-works': `${BRAND_NAME} — How It Works`,
      about: `${BRAND_NAME} — About`,
    };
    document.title = titles[route.page === 'workspace' ? 'ai-workforce' : route.page];
  }, [route]);

  const handleGetStarted = () => {
    if (route.page !== 'home') {
      onNavigate('/');
      window.setTimeout(() => {
        commandInputRef.current?.focus();
        commandInputRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 120);
      return;
    }
    commandInputRef.current?.focus();
    commandInputRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  };

  return (
    <div className="relative min-h-screen w-full studio-backdrop text-chalk-100 flex flex-col justify-between overflow-x-clip">
      {/* Subtle Editorial Film Grain */}
      <div
        className="fixed inset-0 pointer-events-none z-0 studio-grain"
        aria-hidden="true"
      />

      {/* Top Navigation */}
      <Navigation
        activePage={route.page}
        activeAgentId={route.agentId}
        onGetStarted={handleGetStarted}
        onNavigate={onNavigate}
        onNavigateHome={() => onNavigate('/')}
        onOpenOrchestrator={() => onNavigate('/workspace/orchestrator')}
      />

      {/* Route Views */}
      {route.page === 'home' && (
        <main className="relative z-10 flex-1 flex flex-col justify-between">
          {/* Spacious Hero: Left Editorial Content, Right Signature Particle Intelligence Sphere */}
          <EditorialOverlay
            rightSlot={<Scene3D pulseTrigger={spherePulseCount} />}
          >
            <CommandInput inputRef={commandInputRef} />
          </EditorialOverlay>

          {/* Living AI Workforce Constellation, How It Works Bridge & Footer */}
          <ControlsOverlay onNavigate={onNavigate} />
        </main>
      )}

      {route.page === 'ai-workforce' && <AIWorkforcePage />}
      {route.page === 'how-it-works' && <HowItWorksPage />}
      {route.page === 'about' && <AboutPage />}
      {route.page === 'workspace' &&
        route.agentId &&
        (route.agentId === 'orchestrator' ? (
          <OrchestratorWorkspace />
        ) : (
          <AgentWorkspace agentId={route.agentId} />
        ))}
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState<ResolvedRouteState>(() =>
    parsePathname(window.location.pathname)
  );

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parsePathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleNavigate = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(parsePathname(path));
  }, []);

  return (
    <CompanyProvider>
      <WorkspaceTransitionProvider onNavigate={handleNavigate}>
        <AppShell route={route} onNavigate={handleNavigate} />
      </WorkspaceTransitionProvider>
    </CompanyProvider>
  );
}
