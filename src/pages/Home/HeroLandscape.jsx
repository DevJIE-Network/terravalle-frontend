/**
 * Ilustración del inicio: la bahía, la sierra y un fraccionamiento visto como plano de lotes,
 * con un lote marcado. Resume la idea de TerraValle: cada terreno con sus datos a la vista.
 * Es decorativa (aria-hidden); el texto del encabezado ya dice lo importante.
 */
export default function HeroLandscape({ className }) {
  return (
    <svg
      viewBox="0 0 640 520"
      className={className}
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="hero-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f1e1d6" />
          <stop offset="1" stopColor="#eae2d3" />
        </linearGradient>
        <linearGradient id="hero-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#396f69" />
          <stop offset="1" stopColor="#1f5c56" />
        </linearGradient>
        <clipPath id="hero-lots">
          <path d="M0 330 C 120 300 260 318 380 296 S 560 270 640 282 V520 H0 Z" />
        </clipPath>
      </defs>

      {/* Cielo y sol */}
      <rect width="640" height="520" fill="url(#hero-sky)" />
      <circle cx="470" cy="128" r="46" fill="#d8a68e" />
      <circle cx="470" cy="128" r="30" fill="#c98363" />

      {/* Sierra: tres planos de montaña con curvas de nivel */}
      <path
        d="M0 210 L70 150 L130 182 L210 110 L290 170 L360 132 L430 190 L520 150 L640 205 V300 H0 Z"
        fill="#aab4a1"
      />
      <path
        d="M0 240 L90 192 L170 226 L250 170 L330 218 L410 188 L500 228 L580 200 L640 226 V300 H0 Z"
        fill="#72806b"
      />
      <g fill="none" stroke="#eae2d3" strokeOpacity="0.35" strokeWidth="1.2">
        <path d="M60 205 C 110 190 150 206 200 186 S 300 196 350 180" />
        <path d="M30 228 C 90 214 150 230 220 210 S 330 222 400 206 S 520 220 600 212" />
        <path d="M120 250 C 180 236 240 250 300 238 S 420 246 480 236" />
      </g>

      {/* Bahía */}
      <path
        d="M0 262 C 160 250 300 268 420 256 S 600 246 640 252 V330 H0 Z"
        fill="url(#hero-sea)"
      />
      <g stroke="#eae2d3" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round">
        <path d="M60 282 H120" />
        <path d="M200 292 H290" />
        <path d="M360 280 H420" />
        <path d="M480 296 H560" />
        <path d="M140 306 H180" />
      </g>

      {/* Ladera con el plano de lotes */}
      <path d="M0 330 C 120 300 260 318 380 296 S 560 270 640 282 V520 H0 Z" fill="#e1d8c6" />
      <g clipPath="url(#hero-lots)" fill="none" stroke="#a89c89" strokeWidth="1.4">
        {/* Calles en perspectiva */}
        <path d="M-40 520 L250 300" strokeWidth="10" stroke="#cfc4b1" />
        <path d="M700 520 L420 290" strokeWidth="10" stroke="#cfc4b1" />
        {/* Divisiones de lotes */}
        <path d="M0 390 C 140 360 300 372 420 352 S 580 330 640 336" />
        <path d="M0 450 C 150 418 320 430 450 408 S 600 386 640 392" />
        <path d="M80 520 L230 316" />
        <path d="M170 520 L290 310" />
        <path d="M270 520 L340 304" />
        <path d="M370 520 L390 300" />
        <path d="M470 520 L440 296" />
        <path d="M570 520 L500 290" />
      </g>

      {/* Lote marcado */}
      <path
        d="M296 409 L345 404 L366 351 L322 356 Z"
        fill="#b6552b"
        fillOpacity="0.85"
        stroke="#7c3c20"
        strokeWidth="1.5"
      />

      {/* Marcador y etiqueta del lote */}
      <g transform="translate(331 366)">
        <path
          d="M0 -34 C -11 -34 -19 -26 -19 -16 C -19 -2 0 16 0 16 C 0 16 19 -2 19 -16 C 19 -26 11 -34 0 -34 Z"
          fill="#1f5c56"
          stroke="#fff"
          strokeWidth="2.5"
        />
        <circle cy="-16" r="6.5" fill="#b6552b" stroke="#fff" strokeWidth="2.5" />
      </g>
      <g transform="translate(364 292)">
        <rect width="168" height="70" rx="12" fill="#ffffff" />
        <text
          x="16"
          y="28"
          fontFamily="Space Grotesk Variable, sans-serif"
          fontSize="15"
          fontWeight="600"
          fill="#2b2420"
        >
          Lote 14
        </text>
        <text x="16" y="50" fontFamily="Inter Variable, sans-serif" fontSize="13" fill="#5a5048">
          320 m² · agua · luz
        </text>
      </g>
    </svg>
  );
}
