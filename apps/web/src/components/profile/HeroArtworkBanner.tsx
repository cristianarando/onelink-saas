import React from "react";

export interface HeroArtworkBannerProps {
  artworkId?: string | null;
  accentColor?: string | null;
  secondaryColor?: string | null;
  isLight?: boolean;
  uid: string;
  compact?: boolean;
  className?: string;
}

export function HeroArtworkBanner({
  artworkId,
  accentColor,
  secondaryColor,
  isLight = false,
  uid,
  compact = false,
  className = "",
}: HeroArtworkBannerProps) {
  if (!artworkId || artworkId === "none") {
    return null;
  }

  const accent = accentColor?.trim() || "#10b981";
  const ink = secondaryColor?.trim() || (isLight ? "#0f172a" : "#e4e4e7");
  const mutedStroke = isLight ? "rgba(15, 23, 42, 0.16)" : "rgba(255, 255, 255, 0.16)";
  const panelBg = isLight ? "rgba(15, 23, 42, 0.035)" : "rgba(255, 255, 255, 0.03)";
  const panelBorder = isLight ? "rgba(15, 23, 42, 0.12)" : "rgba(255, 255, 255, 0.1)";
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, "_");
  const gradId = `hero-grad-${safeUid}`;
  const radialId = `hero-radial-${safeUid}`;
  const strokeMain = compact ? 1.5 : 1.25;

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        backgroundColor: panelBg,
        borderColor: panelBorder,
      }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 360 112"
        className="w-full h-full block"
        preserveAspectRatio="xMidYMid slice"
        role="presentation"
      >
        <defs>
          <radialGradient id={radialId} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor={accent} stopOpacity={0.38} />
            <stop offset="65%" stopColor={accent} stopOpacity={0.1} />
            <stop offset="100%" stopColor={accent} stopOpacity={0} />
          </radialGradient>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={accent} stopOpacity={0.08} />
            <stop offset="50%" stopColor={accent} stopOpacity={0.75} />
            <stop offset="100%" stopColor={ink} stopOpacity={0.2} />
          </linearGradient>
        </defs>

        <rect width="360" height="112" fill={`url(#${radialId})`} opacity={0.8} />

        {artworkId === "kerr-black-hole" && (
          <g>
            <ellipse
              cx="180"
              cy="56"
              rx="130"
              ry="24"
              fill="none"
              stroke={accent}
              strokeOpacity={0.45}
              strokeWidth={strokeMain}
              transform="rotate(-8 180 56)"
            />
            <ellipse
              cx="180"
              cy="56"
              rx="92"
              ry="16"
              fill="none"
              stroke={ink}
              strokeOpacity={0.32}
              strokeWidth={1}
              strokeDasharray="4 4"
              transform="rotate(-8 180 56)"
            />
            <circle
              cx="180"
              cy="56"
              r="24"
              fill={isLight ? "#09090b" : "#050507"}
              stroke={accent}
              strokeOpacity={0.85}
              strokeWidth={1.6}
            />
            <circle cx="180" cy="56" r="32" fill="none" stroke={`url(#${gradId})`} strokeWidth={1} />
          </g>
        )}

        {artworkId === "onelink-architecture" && (
          <g>
            <line x1="56" y1="56" x2="162" y2="56" stroke={`url(#${gradId})`} strokeWidth={1.6} />
            <path d="M 198 56 C 235 56, 240 28, 294 28" fill="none" stroke={accent} strokeOpacity={0.65} strokeWidth={1.3} />
            <path d="M 198 56 L 294 56" fill="none" stroke={ink} strokeOpacity={0.4} strokeWidth={1.2} strokeDasharray="3 3" />
            <path d="M 198 56 C 235 56, 240 84, 294 84" fill="none" stroke={accent} strokeOpacity={0.5} strokeWidth={1.3} />
            <rect x="44" y="46" width="20" height="20" rx="5" fill={panelBg} stroke={mutedStroke} />
            <circle cx="54" cy="56" r="3" fill={ink} fillOpacity={0.65} />
            <rect x="162" y="40" width="36" height="32" rx="8" fill={accent} fillOpacity={0.18} stroke={accent} strokeWidth={1.4} />
            <circle cx="180" cy="56" r="5" fill={accent} />
            <circle cx="298" cy="28" r="5" fill={accent} />
            <circle cx="298" cy="56" r="4" fill={ink} fillOpacity={0.6} />
            <circle cx="298" cy="84" r="5" fill={accent} fillOpacity={0.8} />
          </g>
        )}

        {artworkId === "insidelink-network" && (
          <g>
            <line x1="72" y1="30" x2="148" y2="58" stroke={mutedStroke} strokeWidth={1.2} />
            <line x1="72" y1="84" x2="148" y2="58" stroke={accent} strokeOpacity={0.5} strokeWidth={1.2} />
            <line x1="148" y1="58" x2="226" y2="34" stroke={accent} strokeOpacity={0.75} strokeWidth={1.4} />
            <line x1="148" y1="58" x2="232" y2="82" stroke={mutedStroke} strokeWidth={1.2} />
            <line x1="226" y1="34" x2="294" y2="56" stroke={`url(#${gradId})`} strokeWidth={1.4} />
            <line x1="232" y1="82" x2="294" y2="56" stroke={mutedStroke} strokeWidth={1.2} />
            {[
              { x: 72, y: 30, r: 4.5, active: false },
              { x: 72, y: 84, r: 4.5, active: true },
              { x: 148, y: 58, r: 7, active: true },
              { x: 226, y: 34, r: 5.5, active: true },
              { x: 232, y: 82, r: 4.5, active: false },
              { x: 294, y: 56, r: 6, active: true },
            ].map((node, idx) => (
              <circle
                key={idx}
                cx={node.x}
                cy={node.y}
                r={node.r}
                fill={node.active ? accent : ink}
                fillOpacity={node.active ? 0.9 : 0.45}
                stroke={isLight ? "#ffffff" : "#09090b"}
                strokeWidth={1.5}
              />
            ))}
          </g>
        )}

        {artworkId === "portfolio-constellation" && (
          <g>
            <path
              d="M 38 82 Q 125 22 198 54 T 326 32"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth={1.4}
              strokeDasharray="4 4"
            />
            {[
              { x: 54, y: 74, r: 2.5, accent: false },
              { x: 112, y: 40, r: 4.5, accent: true },
              { x: 184, y: 48, r: 3, accent: false },
              { x: 248, y: 66, r: 5, accent: true },
              { x: 308, y: 36, r: 3.5, accent: true },
            ].map((star, idx) => (
              <g key={idx}>
                <circle
                  cx={star.x}
                  cy={star.y}
                  r={star.r * 2.2}
                  fill={star.accent ? accent : ink}
                  fillOpacity={0.14}
                />
                <circle
                  cx={star.x}
                  cy={star.y}
                  r={star.r}
                  fill={star.accent ? accent : ink}
                  fillOpacity={star.accent ? 0.95 : 0.6}
                />
              </g>
            ))}
          </g>
        )}

        {artworkId === "fluenttube-waveform" && (
          <g>
            {[
              26, 44, 62, 80, 98, 116, 134, 152, 170, 188, 206, 224, 242, 260, 278,
              296, 314, 332,
            ].map((x, idx) => {
              const heights = [18, 30, 48, 28, 62, 44, 72, 36, 80, 56, 68, 34, 58, 42, 26, 46, 32, 20];
              const h = heights[idx % heights.length];
              const y = (112 - h) / 2;
              const isPeak = idx % 3 === 1;
              return (
                <rect
                  key={x}
                  x={x}
                  y={y}
                  width={compact ? 6 : 5}
                  height={h}
                  rx={3}
                  fill={isPeak ? accent : ink}
                  fillOpacity={isPeak ? 0.85 : 0.25}
                />
              );
            })}
          </g>
        )}

        {artworkId === "abstract-orbital" && (
          <g>
            <ellipse
              cx="180"
              cy="56"
              rx="105"
              ry="34"
              fill="none"
              stroke={mutedStroke}
              strokeWidth={1.1}
              transform="rotate(-14 180 56)"
            />
            <ellipse
              cx="180"
              cy="56"
              rx="84"
              ry="28"
              fill="none"
              stroke={accent}
              strokeOpacity={0.65}
              strokeWidth={1.4}
              transform="rotate(18 180 56)"
            />
            <circle cx="180" cy="56" r="10" fill={accent} fillOpacity={0.9} />
            <circle cx="180" cy="56" r="18" fill="none" stroke={accent} strokeOpacity={0.35} strokeWidth={1.2} />
            <circle cx="255" cy="44" r="4" fill={ink} fillOpacity={0.7} />
            <circle cx="105" cy="68" r="4" fill={accent} />
          </g>
        )}

        {artworkId === "abstract-nodes" && (
          <g>
            <path
              d="M 24 78 C 96 78, 108 26, 180 26 C 252 26, 264 78, 336 78"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth={1.8}
            />
            <path
              d="M 24 34 C 102 34, 114 86, 180 86 C 246 86, 258 34, 336 34"
              fill="none"
              stroke={mutedStroke}
              strokeWidth={1.2}
              strokeDasharray="5 4"
            />
            <circle cx="180" cy="26" r="5" fill={accent} />
            <circle cx="180" cy="86" r="4.5" fill={ink} fillOpacity={0.55} />
            <circle cx="72" cy="60" r="4" fill={accent} fillOpacity={0.8} />
            <circle cx="288" cy="60" r="4" fill={accent} fillOpacity={0.8} />
          </g>
        )}

        {artworkId === "abstract-grid" && (
          <g>
            {[0, 1, 2, 3, 4].map((row) => {
              const y = 18 + row * 20;
              return (
                <line
                  key={`r-${row}`}
                  x1="18"
                  y1={y}
                  x2="342"
                  y2={y}
                  stroke={row === 2 ? accent : mutedStroke}
                  strokeOpacity={row === 2 ? 0.6 : 0.9}
                  strokeWidth={row === 2 ? 1.3 : 1}
                />
              );
            })}
            {[0, 1, 2, 3, 4, 5, 6, 7].map((col) => {
              const x = 36 + col * 42;
              return (
                <line
                  key={`c-${col}`}
                  x1={x}
                  y1="10"
                  x2={x}
                  y2="102"
                  stroke={col === 3 || col === 4 ? accent : mutedStroke}
                  strokeOpacity={col === 3 || col === 4 ? 0.35 : 0.8}
                  strokeWidth={1}
                />
              );
            })}
            <rect
              x="162"
              y="38"
              width="42"
              height="40"
              rx="6"
              fill={accent}
              fillOpacity={0.14}
              stroke={accent}
              strokeWidth={1.3}
            />
          </g>
        )}
      </svg>
    </div>
  );
}
