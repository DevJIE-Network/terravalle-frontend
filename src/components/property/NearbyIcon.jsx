/*
 * Íconos de las categorías de lugares cercanos. SVG de trazo, sin dependencias.
 */
const PATHS = {
  Escuela: ['M2 9l10-5 10 5-10 5-10-5Z', 'M6 11v5c3 2 9 2 12 0v-5', 'M22 9v6'],
  Hospital: ['M4 21V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v16', 'M2 21h20', 'M12 7v6', 'M9 10h6'],
  Farmacia: ['M10.5 20.5a5 5 0 0 1-7-7l10-10a5 5 0 0 1 7 7l-10 10Z', 'M8.5 8.5l7 7'],
  Supermercado: [
    'M3 4h2l2.4 10.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2',
    'M9 20h.01',
    'M17 20h.01',
  ],
  Parque: ['M12 22v-6', 'M12 16a6 6 0 0 0 6-6c0-4-3-7-6-8-3 1-6 4-6 8a6 6 0 0 0 6 6Z', 'M8 22h8'],
  Gasolinera: [
    'M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16',
    'M3 21h12',
    'M7 9h4',
    'M14 10h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V8l-3-3',
  ],
  Banco: ['M3 10l9-6 9 6', 'M5 10v8', 'M10 10v8', 'M14 10v8', 'M19 10v8', 'M3 21h18'],
  Transporte: [
    'M6 17V6a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v11',
    'M6 12h12',
    'M5 17h14',
    'M8 21v-4',
    'M16 21v-4',
  ],
  default: [
    'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z',
    'M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  ],
};

/** @param {{ category: string, className?: string }} props */
export default function NearbyIcon({ category, className = 'size-5' }) {
  const paths = PATHS[category] ?? PATHS.default;
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
