import React from 'react';
import { ArrowDown } from 'lucide-react';

interface EditorialOverlayProps {
  children?: React.ReactNode;
  rightSlot?: React.ReactNode;
}

const CAPABILITY_ITEMS = [
  '01 · Executive Core',
  '02 · Market Intelligence',
  '03 · Production Code',
  '04 · Brand & Growth',
  '05 · Financial Runway',
  '06 · Talent & Ops',
];

export default function EditorialOverlay({
  children,
  rightSlot,
}: EditorialOverlayProps) {
  return (
    <section
      id="home"
      className="relative w-full min-h-[760px] lg:min-h-[850px] flex flex-col justify-between overflow-visible -mt-24 pt-32 pb-6 lg:pt-36 lg:pb-8"
    >
      {/* FULL-BLEED 3D PARTICLE INTELLIGENCE BACKGROUND STAGE (Extends downward, zero horizontal clipping) */}
      <div className="absolute inset-x-0 top-0 -bottom-24 z-0 pointer-events-auto">
        {/* Soft atmospheric studio lighting behind the 3D particle field */}
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center lg:justify-end lg:pr-[12%]"
          aria-hidden="true"
        >
          <div className="w-[460px] h-[460px] md:w-[680px] md:h-[680px] rounded-full bg-gradient-to-tr from-amber-glow/[0.1] via-slate-200/[0.05] to-transparent blur-[120px]" />
        </div>

        {rightSlot}

        {/* Feathered left-side readability veil behind hero typography */}
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(52%_58%_at_24%_48%,rgba(6,6,8,0.6)_0%,rgba(6,6,8,0.22)_56%,transparent_100%)]"
          aria-hidden="true"
        />
      </div>

      {/* FOREGROUND EDITORIAL CONTENT FLOATING SEAMLESSLY OVER THE 3D SPHERE */}
      <div className="relative z-10 pointer-events-none w-full max-w-[1400px] mx-auto px-6 sm:px-10 md:px-14 my-auto">
        <div className="max-w-[820px] flex flex-col space-y-7">
          {/* Restrained Product Category Label */}
          <div className="animate-entrance inline-flex items-center space-x-2.5 self-start px-4 py-1.5 rounded-full bg-[#0a0a0f]/70 backdrop-blur-md border border-white/[0.1] text-[13.5px] font-body">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-glow shadow-[0_0_8px_#E07D38] shrink-0" />
            <span className="text-chalk-200">Autonomous AI Startup Platform</span>
          </div>

          {/* Commanding Two-Line Monumental Headline */}
          <h1 className="animate-entrance-delay-1 hero-headline drop-shadow-[0_8px_32px_rgba(0,0,0,0.75)]">
            <span className="hero-headline-primary block">
              Build Your Company.
            </span>
            <span className="text-chalk-100 font-medium block mt-1.5">
              Without Building a{' '}
              <span className="hero-headline-amber">Team.</span>
            </span>
          </h1>

          {/* Concise Supporting Copy */}
          <p className="animate-entrance-delay-2 body-copy text-[18px] md:text-[20.5px] font-body text-chalk-200 font-normal leading-[1.58] drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)]">
            Your AI workforce is here. Research, build, market and grow your
            startup with a team of specialized AI employees.
          </p>

          {/* Interactive Company Objective Command Input */}
          <div className="animate-entrance-delay-2 pt-2 min-w-0 w-full pointer-events-auto">
            {children}
          </div>
        </div>
      </div>

      {/* FULL-WIDTH TRANSPARENT KINETIC CAPABILITY MARQUEE STRIP */}
      <div className="relative z-10 w-full mt-12 lg:mt-16 border-y border-white/[0.07] bg-[#07070b]/45 backdrop-blur-md pointer-events-auto">
        <div className="max-w-[1400px] mx-auto px-6 sm:px-10 md:px-14 py-3.5 flex items-center justify-between gap-6">
          {/* Infinite scrolling kinetic capability ticker (pauses on hover) */}
          <div className="ticker-wrap flex-1 min-w-0">
            <div className="animate-ticker items-center">
              {[0, 1].map((dupIdx) => (
                <div
                  key={dupIdx}
                  aria-hidden={dupIdx === 1}
                  className="flex items-center gap-x-7 pr-7 shrink-0"
                >
                  {CAPABILITY_ITEMS.map((item) => (
                    <span
                      key={`${dupIdx}-${item}`}
                      className="inline-flex items-center space-x-2 font-mono text-[10.5px] xl:text-[11px] uppercase tracking-[0.14em] text-chalk-200 whitespace-nowrap"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-glow/85 shrink-0" />
                      <span>{item}</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Right interactive scroll link */}
          <a
            href="#workforce"
            className="inline-flex items-center space-x-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-amber-bright hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <span>Meet All 07 Minds</span>
            <ArrowDown className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}
