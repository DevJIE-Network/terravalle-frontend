import { useEffect, useRef, useState } from 'react';
import Card from '@/components/ui/Card';
import { useOnlineStatus } from '@/hooks';
import { parseMapPoint } from '@/utils/propertyLocation';

/** Centro por defecto (Puerto Vallarta) cuando todavía no hay un punto capturado. */
const DEFAULT_CENTER = [20.6534, -105.2253];
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">colaboradores de OpenStreetMap</a>';

/** Marcador con los colores de TerraValle (evita las imágenes por defecto de Leaflet). */
const PIN_HTML = `<svg viewBox="0 0 32 42" width="32" height="42" aria-hidden="true">
  <path d="M16 1C7.7 1 1 7.6 1 15.8 1 27 16 41 16 41s15-14 15-25.2C31 7.6 24.3 1 16 1Z" fill="#1f5c56" stroke="#fff" stroke-width="2"/>
  <circle cx="16" cy="15.5" r="5.5" fill="#b6552b" stroke="#fff" stroke-width="2"/>
</svg>`;

/**
 * Mapa interactivo de OpenStreetMap (Leaflet) para ver y ajustar el punto de la propiedad.
 *
 * - Clic en el mapa o arrastrar el marcador actualiza latitud y longitud del formulario.
 * - Leaflet se carga solo cuando se abre esta pantalla, para no pesar en el resto de la app.
 * - Sin conexión (o si el mapa no carga) la ubicación se puede capturar a mano.
 *
 * @param {object} props
 * @param {object|null} props.location Ubicación guardada en el backend.
 * @param {{ latitude: string, longitude: string }} props.point Coordenadas del formulario.
 * @param {(latitude: number, longitude: number) => void} props.onPick
 * @param {boolean} [props.disabled]
 */
export default function LocationMapPanel({ location, point, onPick, disabled = false }) {
  const online = useOnlineStatus();
  const [mapError, setMapError] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const leafletRef = useRef(null);
  const onPickRef = useRef(onPick);
  const disabledRef = useRef(disabled);
  useEffect(() => {
    onPickRef.current = onPick;
    disabledRef.current = disabled;
  }, [onPick, disabled]);

  const current = parseMapPoint(point);
  const registeredPlace = buildRegisteredPlace(location);
  const hasSavedCoordinates =
    typeof location?.latitude === 'number' && typeof location?.longitude === 'number';

  // Crea el mapa una sola vez (cuando hay conexión).
  useEffect(() => {
    if (!online || !containerRef.current || mapRef.current) return undefined;
    let cancelled = false;

    Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')])
      .then(([module]) => {
        if (cancelled || !containerRef.current) return;
        const L = module.default ?? module;
        leafletRef.current = L;
        const start = parseMapPoint(point);
        const map = L.map(containerRef.current, {
          center: start ? [start.latitude, start.longitude] : DEFAULT_CENTER,
          zoom: start ? 16 : 12,
          scrollWheelZoom: false,
        });
        const tiles = L.tileLayer(TILE_URL, { maxZoom: 19, attribution: ATTRIBUTION }).addTo(map);
        let failedTiles = 0;
        tiles.on('tileerror', () => {
          failedTiles += 1;
          if (failedTiles > 6) setMapError(true);
        });
        map.on('click', (event) => {
          if (disabledRef.current) return;
          onPickRef.current?.(event.latlng.lat, event.latlng.lng);
        });
        mapRef.current = map;
        setMapReady(true);
        // El contenedor puede cambiar de tamaño al terminar de pintar la página.
        setTimeout(() => map.invalidateSize(), 0);
      })
      .catch(() => !cancelled && setMapError(true));

    return () => {
      cancelled = true;
    };
    // Solo al montar o al recuperar la conexión; el punto se sincroniza en el efecto de abajo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online]);

  // Destruye el mapa al salir de la pantalla.
  useEffect(
    () => () => {
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
    },
    [],
  );

  // Coloca o mueve el marcador cuando cambian las coordenadas del formulario.
  const latitude = current?.latitude;
  const longitude = current?.longitude;
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map) return;
    if (latitude === undefined) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    const position = [latitude, longitude];
    if (markerRef.current) {
      markerRef.current.setLatLng(position);
    } else {
      const icon = L.divIcon({
        html: PIN_HTML,
        className: 'terravalle-pin',
        iconSize: [32, 42],
        iconAnchor: [16, 41],
      });
      markerRef.current = L.marker(position, {
        icon,
        draggable: true,
        keyboard: false,
        title: 'Ubicación de la propiedad',
      }).addTo(map);
      markerRef.current.on('dragend', (event) => {
        const { lat, lng } = event.target.getLatLng();
        onPickRef.current?.(lat, lng);
      });
      map.setView(position, Math.max(map.getZoom(), 16));
    }
    if (!map.getBounds().contains(position)) map.panTo(position);
  }, [latitude, longitude, mapReady]);

  const showMap = online && !mapError;

  return (
    <Card title="Mapa">
      {showMap ? (
        <div
          ref={containerRef}
          role="region"
          aria-label="Mapa de la ubicación"
          className="bg-surface-muted relative z-0 h-72 overflow-hidden rounded-lg border border-stone-200 sm:h-80"
        />
      ) : (
        <div
          role="note"
          className="bg-surface-muted flex min-h-56 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-stone-300 px-6 text-center"
        >
          <p className="text-ink text-sm font-semibold">
            {online ? 'No se pudo cargar el mapa.' : 'El mapa requiere conexión a Internet.'}
          </p>
          <p className="text-ink-muted text-sm">
            Puedes escribir la latitud y la longitud en el formulario.
          </p>
        </div>
      )}

      {showMap && (
        <p className="text-ink-muted mt-3 text-sm">
          Haz clic en el mapa para colocar el punto o arrastra el marcador para ajustarlo. Las
          coordenadas se llenan solas; recuerda guardar.
        </p>
      )}

      {registeredPlace && <p className="text-ink-muted mt-3 text-sm">{registeredPlace}</p>}

      {hasSavedCoordinates && (
        <dl className="mt-3 flex flex-col gap-1 text-sm">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-ink-muted">Coordenadas registradas</dt>
            <dd className="text-ink font-semibold" data-testid="coordinates-summary">
              {location.latitude}, {location.longitude}
            </dd>
          </div>
        </dl>
      )}
    </Card>
  );
}

/** Resumen textual de lo guardado (municipio/estado o dirección). */
function buildRegisteredPlace(location) {
  if (!location) return null;
  const parts = [location.municipality, location.state].filter(Boolean);
  if (parts.length > 0) return parts.join(', ');
  return location.formattedAddress ?? null;
}
