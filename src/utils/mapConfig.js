/*
 * Configuración común de los mapas (OpenStreetMap con Leaflet): capa de calles,
 * atribución y el marcador con los colores de TerraValle.
 */

export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">colaboradores de OpenStreetMap</a>';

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
export async function loadLeaflet() {
  const [module] = await Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]);
  return module.default ?? module;
}
