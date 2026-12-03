import { useEffect, useRef, useState } from 'react';
import {
  loadLeaflet,
  PROPERTY_ZOOM,
  propertyPinIcon,
  TILE_ATTRIBUTION,
  TILE_URL,
} from '@/utils/mapConfig';
import RecenterButton from './RecenterButton';

/**
 * Mapa de solo lectura con el punto de la propiedad (ficha pública y vista previa).
 * Se puede mover y acercar; «Reubicar» regresa al punto. Si no carga, avisa en texto.
 *
 * @param {object} props
 * @param {number} props.latitude
 * @param {number} props.longitude
 * @param {string} props.title Título de la propiedad (para la etiqueta accesible).
 */
export default function PropertyMap({ latitude, longitude, title }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadLeaflet()
      .then((L) => {
        if (cancelled || !containerRef.current || mapRef.current) return;
        const center = [latitude, longitude];
        const map = L.map(containerRef.current, {
          center,
          zoom: PROPERTY_ZOOM,
          scrollWheelZoom: false,
        });
        const tiles = L.tileLayer(TILE_URL, { maxZoom: 19, attribution: TILE_ATTRIBUTION });
        let failedTiles = 0;
        tiles.on('tileerror', () => {
          failedTiles += 1;
          if (failedTiles > 6) setFailed(true);
        });
        tiles.addTo(map);
        L.marker(center, { icon: propertyPinIcon(L), keyboard: false, title }).addTo(map);
        mapRef.current = map;
        setTimeout(() => map.invalidateSize(), 0);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [latitude, longitude, title]);

  if (failed) {
    return (
      <p className="bg-surface text-ink-muted rounded-2xl border border-dashed border-stone-300 px-4 py-6 text-center text-sm">
        No se pudo cargar el mapa. Usa «Abrir mapa completo» para verlo en OpenStreetMap.
      </p>
    );
  }

  return (
    <div className="relative">
      <div
        ref={containerRef}
        role="region"
        aria-label={`Mapa de la ubicación de ${title}`}
        className="bg-surface-muted relative z-0 aspect-[16/9] w-full"
      />
      <RecenterButton
        onClick={() => mapRef.current?.setView([latitude, longitude], PROPERTY_ZOOM)}
      />
    </div>
  );
}
