import React, { useState } from 'react';
import { ArrowRight, ArrowUpRight, CheckCircle2, Sparkles } from 'lucide-react';
import { AGENTS_BY_ID, type AgentId } from '../data/agents';
import { useCompany } from '../context/CompanyContext';
import { useWorkspaceTransition } from './WorkspaceTransition';

const EXAMPLE_OBJECTIVES = [
  {
    label: 'AI education competitors',
    prompt:
      'Research the top five competitors in the AI education market and prepare a comparison report.',
  },
  {
    label: 'Build onboarding flow',
    prompt:
      'Build and ship a responsive customer onboarding flow with launch copy and runway check.',
  },
  {
    label: 'Plan product launch',
    prompt:
      'Plan a Q2 product launch campaign across research, marketing, finance, and operations.',
  },
];

interface CommandInputProps {
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

export default function CommandInput({ inputRef }: CommandInputProps) {
  const [objective, setObjective] = useState('');
  const [delegatedSpecialists, setDelegatedSpecialists] = useState<
    AgentId[] | null
  >(null);
  const { submitCompanyObjective, agentStates, backendEngine } = useCompany();
  const { openAgentWorkspace } = useWorkspaceTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = objective.trim();
    if (!trimmed) return;
    const routed = submitCompanyObjective(trimmed);
    setDelegatedSpecialists(routed);
  };

  return (
    <div id="founder-command" className="w-full max-w-[600px] min-w-0">
      {/* Sleek Pill-Shaped Command Input with Warm Amber Right Halo */}
      <form
        onSubmit={handleSubmit}
        className="command-pill rounded-full p-1.5 transition-all duration-300"
      >
        <div className="flex items-center gap-2.5 pl-4.5 pr-1 py-0.5">
          <Sparkles className="w-4.5 h-4.5 text-amber-glow shrink-0 ml-1" />

          <input
            ref={inputRef}
            type="text"
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            placeholder="Describe a company objective for your AI workforce..."
            aria-label="Company objective command input"
            className="flex-1 min-w-0 bg-transparent py-3 text-[15.5px] font-body text-chalk-100 placeholder:text-chalk-400 focus:outline-none"
          />

          <button
            type="submit"
            disabled={!objective.trim()}
            aria-label="Submit objective to AI workforce"
            className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-all duration-200 border ${
              objective.trim()
                ? 'bg-amber-glow/25 border-amber-glow/80 text-chalk-50 hover:bg-amber-glow hover:text-graphite-950 cursor-pointer shadow-[0_0_24px_rgba(224,125,56,0.45)]'
                : 'bg-[#09090c]/90 border-amber-glow/45 text-chalk-200 hover:border-amber-glow/70 cursor-pointer shadow-[0_0_18px_rgba(224,125,56,0.22)]'
            }`}
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>

      {/* Live Demo Delegation Feedback Connected to Orchestrator & Specialists */}
      {delegatedSpecialists && (
        <div className="mt-3.5 p-4 rounded-2xl bg-[#0d0d12]/95 backdrop-blur-md border border-white/10 text-xs shadow-2xl space-y-3">
          <div className="space-y-1 pb-2.5 border-b border-white/[0.07]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-glow animate-pulse" />
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber-glow">
                  AI CEO / Orchestrator ·{' '}
                  {backendEngine === 'gemini-live'
                    ? 'Gemini 4 Live'
                    : 'Backend Active'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDelegatedSpecialists(null)}
                className="font-mono text-[10px] text-chalk-400 hover:text-chalk-200"
              >
                Dismiss
              </button>
            </div>
            <p className="font-body text-[12px] text-chalk-300">
              Synced to each specialist&apos;s live JARVIS console — click any agent to watch execution.
            </p>
          </div>

          <div className="space-y-2">
            {delegatedSpecialists.map((specId) => {
              const agent = AGENTS_BY_ID[specId];
              const state = agentStates[specId];
              const isDone = state.status === 'completed';
              return (
                <button
                  key={specId}
                  type="button"
                  onClick={(ev) => openAgentWorkspace(specId, ev.currentTarget)}
                  className="w-full text-left group flex items-center justify-between gap-3 py-1.5 px-2 -mx-2 rounded-lg hover:bg-white/[0.04] transition-colors"
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isDone ? 'text-emerald-400' : 'text-amber-glow'
                      }`}
                    />
                    <span className="font-display font-medium text-chalk-100 group-hover:text-white truncate">
                      {agent.name}
                    </span>
                    <span className="font-mono text-[10px] text-chalk-400 truncate hidden sm:inline">
                      · {state.lastUpdated}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-amber-bright shrink-0 inline-flex items-center space-x-1">
                    <span>Open Live JARVIS</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
            <a
              href="#workforce"
              className="font-mono text-[10.5px] text-chalk-300 hover:text-chalk-100 no-underline"
            >
              ↓ Watch signal routing below
            </a>
            <button
              type="button"
              onClick={(ev) =>
                openAgentWorkspace('orchestrator', ev.currentTarget)
              }
              className="inline-flex items-center space-x-1.5 font-mono text-[10.5px] uppercase tracking-wider text-amber-bright hover:text-chalk-50 transition-colors"
            >
              <span>Open Orchestrator Command</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {/* Sleek Editorial Micro-Prompt Row */}
      <div className="mt-4 pl-2 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 font-body text-[13px] text-chalk-400">
        <span className="font-mono text-[10.5px] uppercase tracking-wider text-chalk-500">
          Try:
        </span>
        {EXAMPLE_OBJECTIVES.map((item, index) => (
          <React.Fragment key={item.label}>
            <button
              type="button"
              onClick={() => {
                setObjective(item.prompt);
                setDelegatedSpecialists(null);
              }}
              className="text-chalk-300 hover:text-amber-bright transition-colors duration-200"
            >
              {item.label}
            </button>
            {index < EXAMPLE_OBJECTIVES.length - 1 && (
              <span className="text-chalk-500 select-none" aria-hidden="true">
                ·
              </span>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
