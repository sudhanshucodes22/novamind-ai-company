import type { AgentId } from '../data/agents';

interface AgentMotifProps {
  agentId: AgentId;
  size?: number;
  active?: boolean;
  className?: string;
}

/**
 * Seven bespoke geometric, kinetic & particle-inspired visual identities.
 * Zero cartoon avatars or generic SaaS clip-art icons.
 */
export default function AgentMotif({
  agentId,
  size = 68,
  active = false,
  className = '',
}: AgentMotifProps) {
  const uid = `motif-${agentId}`;
  const strokeMain = active ? '#FFF7ED' : '#E2E8F0';
  const strokeAccent = active ? '#F29C50' : '#E07D38';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none overflow-visible ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor="#F29C50"
            stopOpacity={active ? '0.42' : '0.2'}
          />
          <stop
            offset="55%"
            stopColor="#E2E8F0"
            stopOpacity={active ? '0.14' : '0.06'}
          />
          <stop offset="100%" stopColor="#060608" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft atmospheric back-aura */}
      <circle cx="50" cy="50" r="46" fill={`url(#${uid}-glow)`} />

      {agentId === 'orchestrator' && (
        <g>
          {/* Outer celestial calibration boundary */}
          <circle
            cx="50"
            cy="50"
            r="41"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="0.8"
          />
          {/* Counter-rotating particle-dashed meridian rings */}
          <g className="motif-spin-slow">
            <circle
              cx="50"
              cy="50"
              r="34"
              stroke={strokeMain}
              strokeOpacity="0.65"
              strokeWidth="1.2"
              strokeDasharray="2 5.5"
              strokeLinecap="round"
            />
            <ellipse
              cx="50"
              cy="50"
              rx="34"
              ry="14"
              transform="rotate(-28 50 50)"
              stroke={strokeAccent}
              strokeOpacity="0.7"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
          </g>
          <g className="motif-spin-reverse">
            <circle
              cx="50"
              cy="50"
              r="24"
              stroke={strokeAccent}
              strokeOpacity="0.85"
              strokeWidth="1.25"
              strokeDasharray="1.5 4.5"
              strokeLinecap="round"
            />
            <ellipse
              cx="50"
              cy="50"
              rx="14"
              ry="32"
              transform="rotate(24 50 50)"
              stroke="rgba(255,255,255,0.35)"
              strokeWidth="0.9"
            />
          </g>
          {/* Luminous central intelligence core & 4-point executive star */}
          <g className="motif-breathe">
            <circle
              cx="50"
              cy="50"
              r="11"
              fill={strokeAccent}
              fillOpacity="0.22"
            />
            <path
              d="M50 35C51.2 45.8 54.2 48.8 65 50C54.2 51.2 51.2 54.2 50 65C48.8 54.2 45.8 51.2 35 50C45.8 48.8 48.8 45.8 50 35Z"
              fill="#FFF7ED"
            />
          </g>
        </g>
      )}

      {agentId === 'researcher' && (
        <g>
          {/* Discovery radar field & floating signal particles */}
          <circle
            cx="50"
            cy="50"
            r="36"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="0.9"
            strokeDasharray="2 4"
          />
          <circle
            cx="50"
            cy="50"
            r="23"
            stroke={strokeMain}
            strokeOpacity="0.32"
            strokeWidth="0.9"
          />
          {/* Triangulated discovery vectors */}
          <path
            d="M31 62L46 36L69 44L56 68Z"
            stroke={strokeMain}
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          <line
            x1="46"
            y1="36"
            x2="56"
            y2="68"
            stroke={strokeAccent}
            strokeOpacity="0.6"
            strokeWidth="0.9"
            strokeDasharray="2 3"
          />
          {/* Rotating focal scan arc */}
          <g className="motif-spin-slow">
            <path
              d="M50 14 A36 36 0 0 1 83 36"
              stroke={strokeAccent}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <circle cx="72" cy="24" r="2.3" fill={strokeAccent} />
          </g>
          {/* Floating discovery nodes */}
          <g className="motif-breathe">
            <circle cx="46" cy="36" r="3.4" fill="#FFF7ED" />
            <circle cx="69" cy="44" r="3" fill={strokeAccent} />
            <circle cx="31" cy="62" r="2.6" fill={strokeMain} />
            <circle cx="56" cy="68" r="2.8" fill="#FFF7ED" />
            <circle cx="50" cy="50" r="2" fill={strokeAccent} />
          </g>
        </g>
      )}

      {agentId === 'engineer' && (
        <g>
          {/* Precision axonometric polyhedron & structured code lattice */}
          <polygon
            points="50,16 80,33 80,67 50,84 20,67 20,33"
            stroke={strokeMain}
            strokeOpacity="0.55"
            strokeWidth="1.15"
          />
          {/* Inner rotated structural cube */}
          <g className="motif-breathe">
            <polygon
              points="50,28 69,39 69,61 50,72 31,61 31,39"
              stroke={strokeAccent}
              strokeOpacity="0.88"
              strokeWidth="1.3"
              fill="rgba(224,125,56,0.06)"
            />
            <path
              d="M50 28V50M69 39L50 50M31 39L50 50M50 50V72"
              stroke="#FFF7ED"
              strokeOpacity="0.65"
              strokeWidth="1.05"
            />
          </g>
          {/* Vertex precision terminals */}
          {[
            [50, 16],
            [80, 33],
            [80, 67],
            [50, 84],
            [20, 67],
            [20, 33],
          ].map(([cx, cy], idx) => (
            <rect
              key={idx}
              x={cx - 2}
              y={cy - 2}
              width="4"
              height="4"
              rx="0.8"
              fill={idx % 2 === 0 ? '#FFF7ED' : strokeAccent}
            />
          ))}
          <circle cx="50" cy="50" r="3.2" fill="#FFF7ED" />
        </g>
      )}

      {agentId === 'marketing' && (
        <g>
          {/* Flowing creative harmonic ribbons & broadcast resonance */}
          <circle
            cx="50"
            cy="50"
            r="35"
            stroke="rgba(255,255,255,0.11)"
            strokeWidth="0.85"
          />
          <path
            d="M18 54C30 30 46 30 54 50C62 70 74 68 83 43"
            stroke={strokeMain}
            strokeOpacity="0.8"
            strokeWidth="1.5"
            strokeLinecap="round"
            className="motif-dash-flow"
            strokeDasharray="6 4"
          />
          <path
            d="M18 44C32 66 47 68 57 48C67 28 75 34 83 56"
            stroke={strokeAccent}
            strokeWidth="1.65"
            strokeLinecap="round"
          />
          <path
            d="M24 50C38 40 62 60 77 50"
            stroke="#FFF7ED"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          <g className="motif-breathe">
            <circle cx="54" cy="50" r="4" fill={strokeAccent} />
            <circle cx="34" cy="41" r="2.3" fill="#FFF7ED" />
            <circle cx="72" cy="42" r="2.5" fill="#FFF7ED" />
          </g>
        </g>
      )}

      {agentId === 'finance' && (
        <g>
          {/* Precision calibrated financial telemetry bars & trajectory curve */}
          <line
            x1="20"
            y1="74"
            x2="80"
            y2="74"
            stroke="rgba(255,255,255,0.24)"
            strokeWidth="1"
          />
          <line
            x1="20"
            y1="32"
            x2="80"
            y2="32"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="0.8"
            strokeDasharray="2 4"
          />
          {/* Precision data columns */}
          {[
            { x: 26, y: 58, h: 16, accent: false },
            { x: 39, y: 49, h: 25, accent: false },
            { x: 52, y: 41, h: 33, accent: true },
            { x: 65, y: 29, h: 45, accent: true },
          ].map((bar, i) => (
            <rect
              key={i}
              x={bar.x}
              y={bar.y}
              width="7"
              height={bar.h}
              rx="1.5"
              fill={bar.accent ? strokeAccent : strokeMain}
              fillOpacity={bar.accent ? '0.78' : '0.32'}
            />
          ))}
          {/* Compounding trajectory vector */}
          <path
            d="M24 55 C38 52, 50 42, 74 23"
            stroke="#FFF7ED"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <g className="motif-breathe">
            <circle cx="74" cy="23" r="3.4" fill={strokeAccent} />
            <circle cx="55" cy="37" r="2.2" fill="#FFF7ED" />
          </g>
        </g>
      )}

      {agentId === 'hr' && (
        <g>
          {/* Symmetrical connected human-network constellation */}
          <g className="motif-spin-slow">
            <polygon
              points="50,20 76,35 76,65 50,80 24,65 24,35"
              stroke="rgba(255,255,255,0.18)"
              strokeWidth="0.95"
              strokeDasharray="3 4"
            />
          </g>
          {/* Harmonic bridges from central culture node */}
          {[
            [50, 22],
            [74, 36],
            [74, 64],
            [50, 78],
            [26, 64],
            [26, 36],
          ].map(([nx, ny], idx) => (
            <g key={idx}>
              <line
                x1="50"
                y1="50"
                x2={nx}
                y2={ny}
                stroke={idx % 2 === 0 ? strokeAccent : strokeMain}
                strokeOpacity="0.52"
                strokeWidth="1.05"
              />
              <circle
                cx={nx}
                cy={ny}
                r="3.2"
                fill="#0A0A0E"
                stroke={idx % 2 === 0 ? '#FFF7ED' : strokeAccent}
                strokeWidth="1.4"
              />
            </g>
          ))}
          <g className="motif-breathe">
            <circle
              cx="50"
              cy="50"
              r="7.5"
              fill="rgba(224,125,56,0.2)"
              stroke={strokeAccent}
              strokeWidth="1.4"
            />
            <circle cx="50" cy="50" r="2.8" fill="#FFF7ED" />
          </g>
        </g>
      )}

      {agentId === 'operations' && (
        <g>
          {/* Coordinated workflow pathways & synchronized cadence checkpoints */}
          <path
            d="M20 34 H44 L54 50 H80"
            stroke={strokeMain}
            strokeOpacity="0.65"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M20 50 H80"
            stroke={strokeAccent}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeDasharray="6 4"
            className="motif-dash-flow"
          />
          <path
            d="M20 66 H42 L54 50"
            stroke={strokeMain}
            strokeOpacity="0.55"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M54 50 L64 66 H80"
            stroke={strokeAccent}
            strokeOpacity="0.7"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Synchronized checkpoint nodes */}
          <circle cx="24" cy="34" r="2.6" fill="#FFF7ED" />
          <circle cx="24" cy="50" r="2.6" fill={strokeAccent} />
          <circle cx="24" cy="66" r="2.6" fill="#FFF7ED" />
          <g className="motif-breathe">
            <circle
              cx="54"
              cy="50"
              r="5.2"
              fill="#0A0A0E"
              stroke={strokeAccent}
              strokeWidth="1.6"
            />
            <circle cx="54" cy="50" r="2.1" fill="#FFF7ED" />
          </g>
          <circle cx="77" cy="50" r="3" fill={strokeAccent} />
          <circle cx="77" cy="66" r="2.5" fill="#FFF7ED" />
        </g>
      )}
    </svg>
  );
}
