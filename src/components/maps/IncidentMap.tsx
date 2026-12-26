import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Report } from '../../types';

// Fix Leaflet's default icon path issues in bundled environments
const createCustomMarkerIcon = (status: string) => {
  let pinColor = '#0B7A3E'; // green
  if (status === 'under_review') pinColor = '#F6B800'; // yellow/amber
  if (status === 'in_progress') pinColor = '#2563EB'; // blue
  if (status === 'resolved') pinColor = '#0B7A3E'; // green
  if (status === 'submitted') pinColor = '#64748B'; // slate

  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div style="
        background-color: ${pinColor};
        width: 32px;
        height: 32px;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        display: flex;
        align-items: center;
        justify-content: center;
        border: 2px solid white;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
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
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32],
  });
};

interface IncidentMapProps {
  reports: Report[];
  selectedReport?: Report | null;
  onSelectReport?: (report: Report) => void;
  className?: string;
  center?: [number, number];
  zoom?: number;
}

export const IncidentMap: React.FC<IncidentMapProps> = ({
  reports,
  selectedReport,
  onSelectReport,
  className = 'h-[450px] w-full rounded-xl overflow-hidden shadow-inner',
  center = [6.5244, 3.3792], // Default Lagos center
  zoom = 12,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<{ [key: string]: L.Marker }>({});

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center,
        zoom,
        scrollWheelZoom: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18,
      }).addTo(map);

      mapInstanceRef.current = map;
    }

    return () => {
      // Clean up on unmount
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update markers when reports change
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear existing markers
    Object.values(markersRef.current).forEach((marker) => marker.remove());
    markersRef.current = {};

    reports.forEach((report) => {
      const lat = report.publicLocation.lat;
      const lng = report.publicLocation.lng;

      if (typeof lat !== 'number' || typeof lng !== 'number') return;

      const icon = createCustomMarkerIcon(report.status);
      const marker = L.marker([lat, lng], { icon }).addTo(map);

      // Report fields are user content in live mode: escape before HTML.
      const esc = (value: string) =>
        value.replace(/[&<>"']/g, (c) =>
          ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string
        );
      const popupContent = `
        <div style="font-family: inherit; font-size: 13px; max-width: 220px; line-height: 1.4;">
          <div style="font-weight: 700; color: #0F2747; margin-bottom: 2px;">
            ${esc(report.publicId)}
          </div>
          <div style="font-weight: 600; color: #0B7A3E; margin-bottom: 4px;">
            ${esc(report.categoryTitle)}
          </div>
          <div style="color: #475569; margin-bottom: 6px;">
            ${esc(report.publicLocation.generalArea)}, ${esc(report.publicLocation.state)}
          </div>
          <div style="font-size: 11px; background: #E8F5EC; color: #0B7A3E; padding: 2px 6px; border-radius: 4px; display: inline-block; font-weight: 600; margin-bottom: 8px;">
            Status: ${report.status.replace('_', ' ').toUpperCase()}
          </div>
          <div style="font-size: 11px; color: #64748B; border-top: 1px solid #E2E8F0; padding-top: 4px;">
            Approximate grid-snapped location (precise pin never shown publicly)
          </div>
        </div>
      `;

      marker.bindPopup(popupContent);

      marker.on('click', () => {
        if (onSelectReport) {
          onSelectReport(report);
        }
      });

      markersRef.current[report.id] = marker;
    });

    // If there are reports, adjust bounds if helpful
    if (reports.length > 0) {
      const validPoints = reports
        .filter(r => typeof r.publicLocation.lat === 'number' && typeof r.publicLocation.lng === 'number')
        .map(r => [r.publicLocation.lat, r.publicLocation.lng] as [number, number]);

      if (validPoints.length > 1) {
        const bounds = L.latLngBounds(validPoints);
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
      }
    }
  }, [reports, onSelectReport]);

  // Focus selected report
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedReport) return;

    const lat = selectedReport.publicLocation.lat;
    const lng = selectedReport.publicLocation.lng;
    if (typeof lat !== 'number' || typeof lng !== 'number') return;
    map.setView([lat, lng], 14, { animate: true });

    const marker = markersRef.current[selectedReport.id];
    if (marker) {
      marker.openPopup();
    }
  }, [selectedReport]);

  return (
    <div className="relative">
      <div ref={mapContainerRef} className={className} />
      <div className="absolute bottom-2 left-2 z-[400] bg-white/90 backdrop-blur-xs px-2.5 py-1 rounded text-xs text-[#475569] border border-slate-200 shadow-xs pointer-events-none">
        Coarse public display (grid-snapped pins) • Respects OpenStreetMap attribution
      </div>
    </div>
  );
};
