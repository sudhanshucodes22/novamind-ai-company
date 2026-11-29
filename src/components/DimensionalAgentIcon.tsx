import { useId } from 'react';
import type { AgentId } from '../data/agents';

export type DimensionalSymbolKind = Exclude<AgentId, 'orchestrator'> | 'deliverableStack';

interface DimensionalAgentIconProps {
  kind: DimensionalSymbolKind;
  size?: number;
  className?: string;
}

/**
 * Studio-lit 3D-shaded metallic silver & warm amber dimensional symbols
 * crafted specifically to match the AI CEO / Orchestrator reference composition:
 * - researcher: 3D brushed-chrome & amber magnifying lens
 * - engineer: Isometric 3D metallic cube cluster
 * - marketing: Sculpted 3D liquid-silver & gold ribbon wave
 * - finance: Stacked 3D metallic & amber precision discs
 * - hr: Sculpted 3D metallic trio of human silhouettes
 * - operations: Interlocking 3D brushed-silver twin chain rings
 * - deliverableStack: Isometric 3D stack of translucent amber/glass document layers
 */
export default function DimensionalAgentIcon({
  kind,
  size = 44,
  className = '',
}: DimensionalAgentIconProps) {
  const rawId = useId().replace(/:/g, '');
  const p = `dim-${kind}-${rawId}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        {/* Brushed bright silver-chrome top-lit gradient */}
        <linearGradient id={`${p}-chrome`} x1="16" y1="12" x2="64" y2="68" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="32%" stopColor="#E2E6EE" />
          <stop offset="68%" stopColor="#8E96A4" />
          <stop offset="100%" stopColor="#3B3F4A" />
        </linearGradient>

        {/* Darker machined steel side-face gradient */}
        <linearGradient id={`${p}-steel`} x1="20" y1="20" x2="66" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B8C0CE" />
          <stop offset="52%" stopColor="#656C7A" />
          <stop offset="100%" stopColor="#262830" />
        </linearGradient>

        {/* Warm luminous amber-gold rim light gradient */}
        <linearGradient id={`${p}-amber`} x1="14" y1="14" x2="68" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF3E0" />
          <stop offset="42%" stopColor="#F5A352" />
          <stop offset="100%" stopColor="#B85A1E" />
        </linearGradient>

        {/* Soft ambient warm floor shadow */}
        <radialGradient id={`${p}-glow`} cx="50%" cy="55%" r="48%">
          <stop offset="0%" stopColor="#F29C50" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="40" cy="42" r="34" fill={`url(#${p}-glow)`} />

      {kind === 'researcher' && (
        <g>
          {/* Diagonal sculpted handle */}
          <path
            d="M28 52 L15 65"
            stroke={`url(#${p}-amber)`}
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <path
            d="M28 52 L16 64"
            stroke="#FFF7ED"
            strokeOpacity="0.55"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* 3D Torus Magnifying Ring */}
          <circle
            cx="45"
            cy="35"
            r="19"
            fill="rgba(16, 18, 24, 0.72)"
            stroke={`url(#${p}-steel)`}
            strokeWidth="8.5"
          />
          <circle
            cx="45"
            cy="35"
            r="19"
            stroke={`url(#${p}-chrome)`}
            strokeWidth="5.5"
          />
          {/* Inner warm amber optical rim */}
          <circle
            cx="45"
            cy="35"
            r="14.5"
            stroke={`url(#${p}-amber)`}
            strokeOpacity="0.78"
            strokeWidth="1.4"
          />
          {/* Crisp glass specular arc */}
          <path
            d="M35 26 A13 13 0 0 1 53 24"
            stroke="#FFFFFF"
            strokeOpacity="0.85"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      )}

      {kind === 'engineer' && (
        <g>
          {/* Sculpted 3D Isometric Voxel Cube Cluster (Top, Left, Right, Front Cubes) */}
          {[
            { cx: 40, cy: 25, scale: 1, accent: false },
            { cx: 26, cy: 36, scale: 0.95, accent: false },
            { cx: 54, cy: 36, scale: 0.95, accent: true },
            { cx: 40, cy: 47, scale: 1.02, accent: false },
          ].map((cube, idx) => {
            const w = 13 * cube.scale;
            const h = 7.6 * cube.scale;
            const v = 13.5 * cube.scale;
            const { cx, cy } = cube;
            return (
              <g key={idx}>
                {/* Top diamond face */}
                <polygon
                  points={`${cx},${cy - h} ${cx + w},${cy} ${cx},${cy + h} ${cx - w},${cy}`}
                  fill={cube.accent ? '#FFEAD2' : '#F4F6FA'}
                />
                {/* Left shaded face */}
                <polygon
                  points={`${cx - w},${cy} ${cx},${cy + h} ${cx},${cy + h + v} ${cx - w},${cy + v}`}
                  fill={`url(#${p}-chrome)`}
                />
                {/* Right deep metallic face */}
                <polygon
                  points={`${cx},${cy + h} ${cx + w},${cy} ${cx + w},${cy + v} ${cx},${cy + h + v}`}
                  fill={cube.accent ? `url(#${p}-amber)` : `url(#${p}-steel)`}
                />
                {/* Crisp bevel highlight */}
                <polyline
                  points={`${cx - w},${cy} ${cx},${cy + h} ${cx + w},${cy}`}
                  stroke="#FFFFFF"
                  strokeOpacity="0.7"
                  strokeWidth="0.9"
                />
              </g>
            );
          })}
        </g>
      )}

      {kind === 'marketing' && (
        <g>
          {/* Sculpted 3D Flowing Liquid-Chrome & Warm-Gold Ribbon Wave */}
          <path
            d="M11 45 C21 24, 34 25, 42 41 C50 57, 61 56, 70 33"
            stroke={`url(#${p}-steel)`}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M11 45 C21 24, 34 25, 42 41 C50 57, 61 56, 70 33"
            stroke={`url(#${p}-amber)`}
            strokeWidth="8.5"
            strokeLinecap="round"
          />
          <path
            d="M12 42 C22 25, 35 28, 43 43 C51 58, 60 52, 69 31"
            stroke={`url(#${p}-chrome)`}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M14 40 C23 26, 34 29, 42 42"
            stroke="#FFFFFF"
            strokeOpacity="0.9"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      )}

      {kind === 'finance' && (
        <g>
          {/* Stacked 3D Cylindrical Metallic & Amber Discs (Bottom to Top) */}
          {[54, 41, 28].map((yPos, idx) => {
            const isMid = idx === 1;
            return (
              <g key={yPos}>
                {/* Cylinder side wall */}
                <path
                  d={`M20 ${yPos - 5} V${yPos + 3} C20 ${yPos + 8.5}, 60 ${yPos + 8.5}, 60 ${yPos + 3} V${yPos - 5} Z`}
                  fill={isMid ? `url(#${p}-amber)` : `url(#${p}-steel)`}
                />
                {/* Top elliptical metallic face */}
                <ellipse
                  cx="40"
                  cy={yPos - 5}
                  rx="20"
                  ry="6.5"
                  fill={`url(#${p}-chrome)`}
                  stroke={isMid ? '#FFD6A8' : '#FFFFFF'}
                  strokeOpacity="0.65"
                  strokeWidth="1"
                />
                {/* Inner recessed precision ring */}
                <ellipse
                  cx="40"
                  cy={yPos - 5}
                  rx="11"
                  ry="3.2"
                  fill="#171820"
                  stroke={`url(#${p}-amber)`}
                  strokeOpacity="0.7"
                  strokeWidth="1"
                />
              </g>
            );
          })}
        </g>
      )}

      {kind === 'hr' && (
        <g>
          {/* Left & Right Flanking Sculpted Metallic Busts */}
          <path
            d="M13 59 C13 50, 20 46, 26 46 C32 46, 37 50, 37 59 Z"
            fill={`url(#${p}-steel)`}
          />
          <circle cx="25" cy="36" r="6.5" fill={`url(#${p}-chrome)`} />

          <path
            d="M43 59 C43 50, 48 46, 54 46 C60 46, 67 50, 67 59 Z"
            fill={`url(#${p}-steel)`}
          />
          <circle cx="55" cy="36" r="6.5" fill={`url(#${p}-chrome)`} />

          {/* Prominent Center Foreground Bust with Warm Rim */}
          <path
            d="M24 63 C24 51, 31 46, 40 46 C49 46, 56 51, 56 63 Z"
            fill={`url(#${p}-chrome)`}
            stroke={`url(#${p}-amber)`}
            strokeOpacity="0.55"
            strokeWidth="1.2"
          />
          <circle
            cx="40"
            cy="33"
            r="8.2"
            fill={`url(#${p}-chrome)`}
            stroke="#FFFFFF"
            strokeOpacity="0.75"
            strokeWidth="1"
          />
        </g>
      )}

      {kind === 'operations' && (
        <g>
          {/* Interlocking 3D Brushed-Chrome & Amber Twin Chain Rings */}
          <g transform="rotate(-22 32 42)">
            <rect
              x="16"
              y="30"
              width="32"
              height="22"
              rx="11"
              stroke={`url(#${p}-steel)`}
              strokeWidth="8"
            />
            <rect
              x="16"
              y="30"
              width="32"
              height="22"
              rx="11"
              stroke={`url(#${p}-chrome)`}
              strokeWidth="4.5"
            />
          </g>
          <g transform="rotate(-22 48 38)">
            <rect
              x="32"
              y="27"
              width="32"
              height="22"
              rx="11"
              stroke={`url(#${p}-amber)`}
              strokeWidth="7.5"
            />
            <rect
              x="32"
              y="27"
              width="32"
              height="22"
              rx="11"
              stroke={`url(#${p}-chrome)`}
              strokeWidth="3.8"
            />
          </g>
        </g>
      )}

      {kind === 'deliverableStack' && (
        <g>
          {/* 3D Isometric Translucent Glass & Glowing Amber Document Stack */}
          {[56, 48, 40, 32].map((cy, idx) => {
            const isTop = idx === 3;
            return (
              <g key={cy}>
                <polygon
                  points={`40,${cy - 12} 66,${cy} 40,${cy + 12} 14,${cy}`}
                  fill={
                    isTop
                      ? 'rgba(226, 232, 240, 0.26)'
                      : idx === 1
                      ? 'rgba(242, 156, 80, 0.34)'
                      : 'rgba(242, 156, 80, 0.16)'
                  }
                  stroke={isTop ? '#FFFFFF' : '#F29C50'}
                  strokeOpacity={isTop ? '0.75' : '0.62'}
                  strokeWidth="1.25"
                />
              </g>
            );
          })}
        </g>
      )}
    </svg>
  );
}
