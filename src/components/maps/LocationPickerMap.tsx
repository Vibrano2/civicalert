import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Crosshair, MapPin, AlertCircle, Check } from 'lucide-react';
import { Button } from '../common/Button';
import { publicMode } from '../../services/publicData';

interface LocationPickerProps {
  initialLat?: number;
  initialLng?: number;
  /** accuracy in metres when the pin came from GPS, undefined for manual pins */
  onLocationChange: (lat: number, lng: number, accuracy?: number) => void;
  className?: string;
}

// Map opens on a Nigeria-wide view with NO pin. A location exists only
// after the reporter explicitly clicks/drags on the map or uses GPS —
// never a prefilled default presented as their location.
const NIGERIA_CENTER: [number, number] = [9.082, 8.6753];

const pickerMarkerIcon = L.divIcon({
  className: 'custom-picker-pin',
  html: `
    <div style="
      background-color: #0B7A3E;
      width: 36px;
      height: 36px;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      display: flex;
      align-items: center;
      justify-content: center;
      border: 3px solid white;
      box-shadow: 0 4px 10px rgba(0,0,0,0.35);
    ">
      <div style="
        width: 10px;
        height: 10px;
        background: white;
        border-radius: 50%;
        transform: rotate(45deg);
      "></div>
    </div>
  `,
  iconSize: [36, 36],
  iconAnchor: [18, 36],
});

export const LocationPickerMap: React.FC<LocationPickerProps> = ({
  initialLat,
  initialLng,
  onLocationChange,
  className = 'h-72 w-full rounded-xl overflow-hidden border border-slate-300',
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const [currentCoords, setCurrentCoords] = useState<{ lat: number; lng: number } | null>(
    initialLat !== undefined && initialLng !== undefined
      ? { lat: initialLat, lng: initialLng }
      : null
  );
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationStatus, setLocationStatus] = useState<string | null>(null);
  const [gpsSuccess, setGpsSuccess] = useState(false);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const hasInitial = initialLat !== undefined && initialLng !== undefined;
      const map = L.map(mapContainerRef.current, {
        center: hasInitial ? [initialLat, initialLng] : NIGERIA_CENTER,
        zoom: hasInitial ? 13 : 6,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 18,
      }).addTo(map);

      const placeMarker = (lat: number, lng: number) => {
        if (!markerRef.current) {
          const marker = L.marker([lat, lng], {
            icon: pickerMarkerIcon,
            draggable: true,
          }).addTo(map);
          marker.on('dragend', () => {
            const pos = marker.getLatLng();
            setCurrentCoords({ lat: pos.lat, lng: pos.lng });
            setGpsAccuracy(null);
            onLocationChange(pos.lat, pos.lng);
            setLocationStatus('Marker manually repositioned. Check it sits on the incident location.');
          });
          markerRef.current = marker;
        } else {
          markerRef.current.setLatLng([lat, lng]);
        }
      };

      if (hasInitial) placeMarker(initialLat, initialLng);

      map.on('click', (e: L.LeafletMouseEvent) => {
        placeMarker(e.latlng.lat, e.latlng.lng);
        setCurrentCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
        setGpsAccuracy(null);
        onLocationChange(e.latlng.lat, e.latlng.lng);
        setLocationStatus('Location pinned on map. Drag the pin or click again to correct it.');
      });

      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const handleUseGPS = () => {
    if (!navigator.geolocation) {
      setLocationStatus('Geolocation is not supported by your browser.');
      return;
    }

    setIsLocating(true);
    setLocationStatus('Requesting GPS coordinates...');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        setCurrentCoords({ lat: latitude, lng: longitude });
        setGpsAccuracy(accuracy);
        onLocationChange(latitude, longitude, accuracy);

        if (mapInstanceRef.current) {
          mapInstanceRef.current.setView([latitude, longitude], 16, { animate: true });
          if (markerRef.current) {
            markerRef.current.setLatLng([latitude, longitude]);
          } else {
            const marker = L.marker([latitude, longitude], {
              icon: pickerMarkerIcon,
              draggable: true,
            }).addTo(mapInstanceRef.current);
            marker.on('dragend', () => {
              const pos = marker.getLatLng();
              setCurrentCoords({ lat: pos.lat, lng: pos.lng });
              setGpsAccuracy(null);
              onLocationChange(pos.lat, pos.lng);
              setLocationStatus('Marker manually repositioned. Check it sits on the incident location.');
            });
            markerRef.current = marker;
          }
        }

        setIsLocating(false);
        setGpsSuccess(true);
        setLocationStatus(
          `GPS located (${latitude.toFixed(4)}, ${longitude.toFixed(4)}), accurate to about ±${Math.round(accuracy)} metres. Drag the pin if it is not on the incident.`
        );
      },
      (error) => {
        setIsLocating(false);
        setGpsSuccess(false);
        let msg = 'Unable to retrieve your location.';
        if (error.code === error.PERMISSION_DENIED) {
          msg = 'Location permission denied. Click anywhere on the map to set location manually.';
        }
        setLocationStatus(msg);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm text-[#0F2747] font-semibold">
          <MapPin className="w-4 h-4 text-[#0B7A3E]" />
          <span>Pin Location on Map</span>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleUseGPS}
          isLoading={isLocating}
          leftIcon={gpsSuccess ? <Check className="w-4 h-4 text-[#0B7A3E]" /> : <Crosshair className="w-4 h-4 text-[#0B7A3E]" />}
          className="text-xs font-semibold py-1.5 border-slate-300"
        >
          {isLocating ? 'Locating...' : 'Use My GPS Location'}
        </Button>
      </div>

      <div className="relative">
        <div ref={mapContainerRef} className={className} />
        <div className="absolute top-2 left-2 z-[400] bg-white/95 px-2.5 py-1 rounded shadow-xs text-xs font-mono text-[#0F2747] border border-slate-200">
          {currentCoords
            ? `Lat: ${currentCoords.lat.toFixed(4)}, Lng: ${currentCoords.lng.toFixed(4)}${
                gpsAccuracy !== null ? ` (±${Math.round(gpsAccuracy)} m)` : ''
              }`
            : 'No pin set yet — click the map or use GPS'}
        </div>
      </div>

      {locationStatus && (
        <div className="flex items-start gap-2 text-xs text-[#475569] bg-slate-50 p-2.5 rounded-lg border border-slate-200">
          <AlertCircle className="w-4 h-4 text-[#0B7A3E] shrink-0 mt-0.5" />
          <span>{locationStatus}</span>
        </div>
      )}

      <p className="text-xs text-slate-500">
        <strong>Privacy:</strong>{' '}
        {publicMode() === 'live'
          ? 'your precise pin is sent to CivicAlert privately for moderation and is never published. If approved, the public pin is snapped to an approximate 1.1 km grid and can be coarsened or hidden by moderators.'
          : 'in this demonstration your precise pin is stored only in this browser with your report and is never published or transmitted. Demonstration reports on the public board show only a ~200-metre grid location.'}
      </p>
    </div>
  );
};
