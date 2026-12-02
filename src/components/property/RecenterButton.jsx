/**
 * Botón «Reubicar»: regresa el mapa al punto de la propiedad después de moverlo.
 * Va encima del mapa, en la esquina superior derecha.
 */
export default function RecenterButton({ onClick, disabled = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="text-primary-800 hover:bg-primary-50 focus-visible:ring-primary-500/40 absolute top-3 right-3 z-[500] inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3 py-1.5 text-sm font-semibold shadow-md transition focus-visible:ring-4 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        className="size-4"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
        <circle cx="12" cy="12" r="7" />
      </svg>
      Reubicar
    </button>
  );
}
