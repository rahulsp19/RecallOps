export function IsometricLayerGraphic() {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-32 w-44 shrink-0 items-center justify-center"
    >
      <svg viewBox="0 0 180 130" className="h-full w-full" fill="none">
        {/* Bottom Plate: Auto-Patch / Execution */}
        <g opacity="0.72">
          <path
            d="M90 66L154 90L90 114L26 90L90 66Z"
            fill="#202230"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="1"
          />
          <text
            x="90"
            y="93"
            textAnchor="middle"
            fill="#9CA3B8"
            fontSize="7.5"
            fontFamily="JetBrains Mono, monospace"
          >
            AUTO-PATCH
          </text>
        </g>

        {/* Center Plate: Hindsight Memory Layer (Floating + Indigo Glow) */}
        <g
          className="animate-iso-float"
          style={{
            filter: 'drop-shadow(0 0 12px rgba(94, 106, 210, 0.45))',
          }}
        >
          <path
            d="M90 38L154 62L90 86L26 62L90 38Z"
            fill="rgba(94, 106, 210, 0.16)"
            stroke="rgba(129, 140, 248, 0.72)"
            strokeWidth="1.2"
          />
          <text
            x="90"
            y="65"
            textAnchor="middle"
            fill="#F3F5F8"
            fontSize="7.5"
            fontWeight="500"
            fontFamily="JetBrains Mono, monospace"
          >
            HINDSIGHT MEMORY
          </text>
        </g>

        {/* Top Plate: Live Logs */}
        <g opacity="0.88">
          <path
            d="M90 12L154 36L90 60L26 36L90 12Z"
            fill="#252838"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1"
          />
          <text
            x="90"
            y="39"
            textAnchor="middle"
            fill="#9CA3B8"
            fontSize="7.5"
            fontFamily="JetBrains Mono, monospace"
          >
            TELEMETRY LOGS
          </text>
        </g>
      </svg>
    </div>
  );
}
