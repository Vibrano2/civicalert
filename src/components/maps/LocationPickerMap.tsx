import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Crosshair, MapPin, AlertCircle, Check } from 'lucide-react';
import { Button } from '../common/Button';

interface LocationPickerProps {
  initialLat?: number;
  initialLng?: number;
  onLocationChange: (lat: number, lng: number) => void;
  className?: string;
}

const pickerMarkerIcon = L.divIcon({
  className: 'custom-picker-pin',
  html: `
    <div style="
      background-color: #087F5B;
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
  initialLat = 6.5244,
  initialLng = 3.3792,
  onLocationChange,
  className = 'h-72 w-full rounded-xl overflow-hidden border border-slate-300',
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const [currentCoords, setCurrentCoords] = useState<{ lat: number; lng: number }>({
    lat: initialLat,
    lng: initialLng,
  });
  const [isLocating, setIsLocating] = useState(false);
  const [locationStatus, setLocationStatus] = useState<string | null>(null);
  const [gpsSuccess, setGpsSuccess] = useState(false);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [initialLat, initialLng],
        zoom: 13,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 18,
      }).addTo(map);

      const marker = L.marker([initialLat, initialLng], {
        icon: pickerMarkerIcon,
        draggable: true,
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        setCurrentCoords({ lat: pos.lat, lng: pos.lng });
        onLocationChange(pos.lat, pos.lng);
        setLocationStatus('Marker manually repositioned');
      });

      map.on('click', (e: L.LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        setCurrentCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
        onLocationChange(e.latlng.lat, e.latlng.lng);
        setLocationStatus('Location pinned on map');
      });

      mapInstanceRef.current = map;
      markerRef.current = marker;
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
        const { latitude, longitude } = position.coords;
        setCurrentCoords({ lat: latitude, lng: longitude });
        onLocationChange(latitude, longitude);

        if (mapInstanceRef.current && markerRef.current) {
          mapInstanceRef.current.setView([latitude, longitude], 16, { animate: true });
          markerRef.current.setLatLng([latitude, longitude]);
        }

        setIsLocating(false);
        setGpsSuccess(true);
        setLocationStatus(`GPS located (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);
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
        <div className="flex items-center gap-2 text-sm text-[#102542] font-semibold">
          <MapPin className="w-4 h-4 text-[#087F5B]" />
          <span>Pin Location on Map</span>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleUseGPS}
          isLoading={isLocating}
          leftIcon={gpsSuccess ? <Check className="w-4 h-4 text-[#087F5B]" /> : <Crosshair className="w-4 h-4 text-[#087F5B]" />}
          className="text-xs font-semibold py-1.5 border-slate-300"
        >
          {isLocating ? 'Locating...' : 'Use My GPS Location'}
        </Button>
      </div>

      <div className="relative">
        <div ref={mapContainerRef} className={className} />
        <div className="absolute top-2 left-2 z-[400] bg-white/95 px-2.5 py-1 rounded shadow-xs text-xs font-mono text-[#102542] border border-slate-200">
          Lat: {currentCoords.lat.toFixed(4)}, Lng: {currentCoords.lng.toFixed(4)}
        </div>
      </div>

      {locationStatus && (
        <div className="flex items-start gap-2 text-xs text-[#475569] bg-slate-50 p-2.5 rounded-lg border border-slate-200">
          <AlertCircle className="w-4 h-4 text-[#087F5B] shrink-0 mt-0.5" />
          <span>{locationStatus}</span>
        </div>
      )}

      <p className="text-xs text-slate-500">
        💡 <strong>Privacy Protection:</strong> Precise GPS coordinates are stored privately for inspection. If published to the community board, public coordinates are automatically generalized to a ~200-metre grid.
      </p>
    </div>
  );
};
