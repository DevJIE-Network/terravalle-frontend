import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getPublicProperties } from '@/api';
import { PropertyCardSkeleton, PublicPropertyCard } from '@/components/property';
import { Button } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/utils/constants';
import HeroLandscape from './HeroLandscape';

/** Ejemplo de cómo se ordena cada ficha técnica (mismo formato en todas las publicaciones). */
const SAMPLE_SHEET = [
  {
    group: 'Terreno',
    rows: [
      ['Superficie', '320 m²'],
      ['Frente × fondo', '12 × 26.5 m'],
    ],
  },
  {
    group: 'Construcción',
    rows: [
      ['Construidos', '280 m²'],
      ['Recámaras · baños', '4 · 3.5'],
      ['Estado general', 'Excelente'],
    ],
  },
  {
    group: 'Servicios',
    rows: [['Disponibles', 'Agua, luz, drenaje, internet']],
  },
  {
    group: 'Entorno',
    rows: [
      ['Escuela', '≈ 350 m'],
      ['Hospital', '≈ 1.2 km'],
    ],
  },
];

const SELLER_STEPS = [
  { title: 'Datos y fotos', text: 'Tipo, título, descripción y las fotos de portada.' },
  {
    title: 'Medidas y servicios',
    text: 'Terreno, construcción y los servicios con los que cuenta.',
  },
  {
    title: 'Ubicación y precio',
    text: 'Marca el punto en el mapa y compara tu precio con la estimación.',
  },
];

const RECENT_LIMIT = 4;

/** Últimas publicaciones activas; si la API no responde, la sección no se muestra. */
function useRecentProperties() {
  const [state, setState] = useState({ status: 'loading', items: [] });
  useEffect(() => {
    let active = true;
    getPublicProperties({ page: 1, limit: RECENT_LIMIT })
      .then(({ properties }) => active && setState({ status: 'ready', items: properties }))
      .catch(() => active && setState({ status: 'error', items: [] }));
    return () => {
      active = false;
    };
  }, []);
  return state;
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="size-5"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path strokeLinecap="round" d="m20 20-3.5-3.5" />
    </svg>
  );
}

export default function HomePage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const recent = useRecentProperties();

  function handleSearch(event) {
    event.preventDefault();
    const q = query.trim();
    void navigate(q ? `${ROUTES.CATALOG}?q=${encodeURIComponent(q)}` : ROUTES.CATALOG);
  }

  return (
    <div className="flex flex-col gap-16 sm:gap-24">
      {/* Portada */}
      <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
        <div className="flex flex-col gap-6">
          <p className="font-highlight text-earth-700 text-xl">terrenos con historia clara</p>
          <h1 className="font-display text-ink text-4xl leading-[1.05] font-bold text-balance sm:text-5xl lg:text-6xl">
            Bienvenido a TerraValle
          </h1>
          <p className="text-ink-muted max-w-xl text-lg leading-relaxed">
            Terrenos y casas con su ficha técnica completa: medidas, servicios, ubicación en el mapa
            y una estimación orientativa de su valor. Todo antes de la primera visita.
          </p>

          <form
            role="search"
            aria-label="Buscar propiedades"
            onSubmit={handleSearch}
            className="flex max-w-xl flex-col gap-2 rounded-2xl border border-stone-300 bg-white p-2 shadow-sm sm:flex-row"
          >
            <label htmlFor="home-search" className="sr-only">
              Buscar por título, municipio o estado
            </label>
            <div className="relative flex-1">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-stone-400">
                <SearchIcon />
              </span>
              <input
                id="home-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Municipio, colonia o tipo de inmueble"
                autoComplete="off"
                className="text-ink h-12 w-full rounded-xl bg-transparent pr-3 pl-10 text-base placeholder:text-stone-400 focus:outline-none"
              />
            </div>
            <Button type="submit" size="lg">
              Buscar
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <Button to={ROUTES.CATALOG} variant="ghost" size="sm">
              Ver todo el catálogo
            </Button>
            <Button
              to={isAuthenticated ? ROUTES.CREATE_PROPERTY : ROUTES.REGISTER}
              variant="ghost"
              size="sm"
            >
              Publicar un inmueble
            </Button>
          </div>
        </div>

        <div className="relative">
          <HeroLandscape className="aspect-[640/520] w-full rounded-[2rem] shadow-xl" />
        </div>
      </section>

      {/* Recién publicadas */}
      {recent.status !== 'error' && (recent.status === 'loading' || recent.items.length > 0) && (
        <section aria-labelledby="home-recent" className="flex flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="home-recent" className="text-ink text-2xl sm:text-3xl">
              Recién publicadas
            </h2>
            <Button to={ROUTES.CATALOG} variant="secondary" size="sm">
              Ver catálogo completo
            </Button>
          </div>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recent.status === 'loading'
              ? Array.from({ length: RECENT_LIMIT }, (_, index) => (
                  <li key={index}>
                    <PropertyCardSkeleton />
                  </li>
                ))
              : recent.items.map((property) => (
                  <li key={property.id}>
                    <PublicPropertyCard property={property} />
                  </li>
                ))}
          </ul>
        </section>
      )}

      {/* Formato de la ficha */}
      <section
        aria-labelledby="home-sheet"
        className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1fr_1.1fr]"
      >
        <div className="flex flex-col gap-4">
          <h2 id="home-sheet" className="text-ink text-2xl sm:text-3xl">
            Cada publicación, con la misma ficha
          </h2>
          <p className="text-ink-muted max-w-lg leading-relaxed">
            Los vendedores capturan los datos en el mismo orden, así puedes comparar un terreno con
            otro sin pedir información por mensaje. El precio lo pone el vendedor; la estimación con
            IA es solo una referencia y siempre se muestra aparte.
          </p>
        </div>

        <figure className="rounded-3xl border border-stone-300 bg-white p-6 shadow-sm sm:p-8">
          <figcaption className="text-ink-muted mb-4 text-sm">
            Así se ordena la ficha técnica de cada propiedad
          </figcaption>
          <div className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
            {SAMPLE_SHEET.map((block) => (
              <dl key={block.group} aria-label={block.group}>
                <p className="text-primary-800 border-primary-600 mb-1 border-b-2 pb-1.5 text-sm font-semibold">
                  {block.group}
                </p>
                {block.rows.map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-baseline justify-between gap-3 border-b border-stone-200 py-2 last:border-b-0"
                  >
                    <dt className="text-ink-muted text-sm">{label}</dt>
                    <dd className="text-ink text-right text-sm font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            ))}
          </div>
        </figure>
      </section>

      {/* Para vendedores */}
      <section
        aria-labelledby="home-sellers"
        className="bg-primary-700 grid grid-cols-1 gap-10 rounded-[2rem] px-6 py-12 text-white sm:px-12 lg:grid-cols-[1fr_1.4fr]"
      >
        <div className="flex flex-col items-start gap-4">
          <h2 id="home-sellers" className="text-3xl text-white">
            ¿Vendes un terreno o una casa?
          </h2>
          <p className="text-white/80">
            Publica por pasos, revisa la vista previa y activa tu publicación cuando esté lista.
          </p>
          <Button
            to={isAuthenticated ? ROUTES.CREATE_PROPERTY : ROUTES.REGISTER}
            variant="accent"
            size="lg"
            className="mt-2"
          >
            {isAuthenticated ? 'Publicar propiedad' : 'Crear cuenta y publicar'}
          </Button>
        </div>
        <ol className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {SELLER_STEPS.map((step, index) => (
            <li key={step.title} className="flex flex-col gap-2 border-t border-white/25 pt-4">
              <span className="font-display text-earth-300 text-sm font-semibold">
                Paso {index + 1}
              </span>
              <p className="font-display text-lg font-semibold">{step.title}</p>
              <p className="text-sm text-white/75">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
