/*
 * Configuración común de los mapas (Leaflet con datos de OpenStreetMap): capa de calles,
 * atribución y el marcador con los colores de TerraValle.
 *
 * Con VITE_MAP_TILES_KEY se usa la capa Voyager de CARTO (llave gratuita para uso no
 * comercial). Sin llave se usa el servidor comunitario de OpenStreetMap, que puede
 * bloquear sitios publicados; sirve para desarrollo local.
 */

import { isStaleChunkError, reloadOnceForNewVersion } from '@/utils/appUpdates';

const OSM_LINK =
  '&copy; <a href="https://www.openstreetmap.org/copyright">colaboradores de OpenStreetMap</a>';
const CARTO_KEY = (import.meta.env.VITE_MAP_TILES_KEY ?? '').trim();

export const TILE_PROVIDER = CARTO_KEY ? 'carto' : 'osm';

export const TILE_URL = CARTO_KEY
  ? `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=${encodeURIComponent(CARTO_KEY)}`
  : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

export const TILE_ATTRIBUTION = CARTO_KEY
  ? `${OSM_LINK} &copy; <a href="https://carto.com/attributions">CARTO</a>`
  : OSM_LINK;

/** Crédito en texto plano para mostrar debajo del mapa. */
export const TILE_CREDIT = CARTO_KEY
  ? '© colaboradores de OpenStreetMap · © CARTO'
  : '© colaboradores de OpenStreetMap';

/** Opciones de la capa: los servidores de mapas exigen identificar el sitio (Referer). */
export const TILE_OPTIONS = {
  maxZoom: 19,
  attribution: TILE_ATTRIBUTION,
  referrerPolicy: 'strict-origin-when-cross-origin',
};

/** Centro por defecto (Puerto Vallarta) cuando todavía no hay un punto. */
export const DEFAULT_CENTER = [20.6534, -105.2253];
export const PROPERTY_ZOOM = 16;

const PIN_HTML = `<svg viewBox="0 0 32 42" width="32" height="42" aria-hidden="true">
  <path d="M16 1C7.7 1 1 7.6 1 15.8 1 27 16 41 16 41s15-14 15-25.2C31 7.6 24.3 1 16 1Z" fill="#1f5c56" stroke="#fff" stroke-width="2"/>
  <circle cx="16" cy="15.5" r="5.5" fill="#b6552b" stroke="#fff" stroke-width="2"/>
</svg>`;

/** Ícono del marcador de la propiedad (evita las imágenes por defecto de Leaflet). */
export function propertyPinIcon(L) {
  return L.divIcon({
    html: PIN_HTML,
    className: 'terravalle-pin',
    iconSize: [32, 42],
    iconAnchor: [16, 41],
  });
}

/** Carga Leaflet y su hoja de estilos solo cuando un mapa se muestra. */
const importLeaflet = () => Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]);

export async function loadLeaflet(importer = importLeaflet) {
  try {
    const [module] = await importer();
    return module.default ?? module;
  } catch (error) {
    // La versión guardada de la app pide un archivo que ya no existe: se recarga una vez
    // para tomar la versión publicada; si ya se intentó, se muestra el aviso del mapa.
    if (isStaleChunkError(error) && reloadOnceForNewVersion()) return new Promise(() => {});
    throw error;
  }
}
