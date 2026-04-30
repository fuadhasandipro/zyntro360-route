'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { RiceMill } from '../data/mills';
import { OptimizedRoute, LocationPoint } from '../utils/routeOptimizer';

interface MapViewProps {
  mills: RiceMill[];
  selectedIds: Set<string>;
  visitedIds: Set<string>;
  optimizedRoute: OptimizedRoute | null;
  onToggleMill: (id: string) => void;
  onDeleteMill: (id: string) => void;
  onEditMill: (mill: RiceMill) => void;
  onMapMove?: (lat: number, lng: number) => void;
  startingLocation: LocationPoint;
}

export default function MapView({
  mills,
  selectedIds,
  visitedIds,
  optimizedRoute,
  onToggleMill,
  onDeleteMill,
  onEditMill,
  onMapMove,
  startingLocation,
}: MapViewProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<Map<string, any>>(new Map());
  const routeLayerRef = useRef<any>(null);
  const startMarkerRef = useRef<any>(null);
  const [mapReady, setMapReady] = useState(false);

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    
    // Check if container already has a map
    // @ts-expect-error - _leaflet_id is an internal property
    if (mapContainerRef.current._leaflet_id) {
       return;
    }

    // Dynamically import Leaflet (browser only)
    let isMounted = true;
    import('leaflet').then((L) => {
      if (!isMounted) return;
      
      // Check again inside promise in case of race condition
      // @ts-expect-error - _leaflet_id is an internal property
      if (mapContainerRef.current?._leaflet_id) {
         return;
      }

      // Fix Leaflet default icon issue with webpack/next
      // @ts-expect-error - Leaflet icon hack
      delete L.default.Icon.Default.prototype._getIconUrl;
      L.default.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
      });

      const map = L.default.map(mapContainerRef.current!, {
        center: [startingLocation.lat, startingLocation.lng],
        zoom: 13,
        zoomControl: true,
        attributionControl: true,
      });

      // Use Google Maps tiles
      L.default.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        attribution: '&copy; Google Maps',
        maxZoom: 20,
      }).addTo(map);

      mapRef.current = map;
      setMapReady(true);

      // Listen for map move to update reference location
      map.on('moveend', () => {
        if (onMapMove) {
          const center = map.getCenter();
          onMapMove(center.lat, center.lng);
        }
      });
    });

    return () => {
      isMounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        setMapReady(false);
      }
    };
  }, []);

  // Create SVG marker HTML
  const createMarkerHTML = useCallback(
    (mill: RiceMill, isSelected: boolean, order?: number, isVisited?: boolean) => {
      const priorityColors: Record<string, string> = {
        high: '#34d367',
        medium: '#fbbf24',
        low: '#94a3b8',
      };
      const color = priorityColors[mill.priority];
      const bgColor = isSelected ? color : 'rgba(22,34,24,0.92)';
      const borderColor = isSelected ? color : 'rgba(52,211,103,0.4)';
      const textColor = isSelected ? '#0d1a12' : color;
      const size = isSelected ? 40 : 34;

      return `
        <div style="
          width:${size}px;height:${size}px;
          background:${bgColor};
          border:2.5px solid ${borderColor};
          border-radius:50%;
          display:flex;align-items:center;justify-content:center;
          cursor:pointer;
          box-shadow:${isSelected ? `0 0 16px ${color}55, 0 2px 8px #0008` : '0 2px 8px #0006'};
          transition:all 0.2s ease;
          font-family:Poppins,sans-serif;
          font-weight:700;
          font-size:${order ? '13px' : '16px'};
          color:${textColor};
          opacity:${isVisited ? 0.6 : 1};
          filter:${isVisited ? 'grayscale(100%)' : 'none'};
        ">
          ${isVisited ? '✓' : order ? order : '🏭'}
        </div>`;
    },
    []
  );

  // Create start marker HTML
  const createStartMarkerHTML = useCallback(() => {
    return `
      <div style="
        width:44px;height:44px;
        background:linear-gradient(135deg,#22c55e,#15803d);
        border:3px solid #4ade80;
        border-radius:50%;
        display:flex;align-items:center;justify-content:center;
        box-shadow:0 0 20px #22c55e44, 0 3px 10px #0008;
        font-size:22px;
      ">📍</div>`;
  }, []);

  // Update markers when mills or selection changes
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;

    import('leaflet').then((L) => {
      const map = mapRef.current;

      // Add/update start marker
      if (!startMarkerRef.current) {
        const startIcon = L.default.divIcon({
          html: createStartMarkerHTML(),
          className: 'custom-marker',
          iconSize: [44, 44],
          iconAnchor: [22, 22],
        });
        startMarkerRef.current = L.default
          .marker([startingLocation.lat, startingLocation.lng], { icon: startIcon })
          .addTo(map)
          .bindPopup(
            `<div style="padding:12px 14px;min-width:180px">
              <p style="font-family:Poppins,sans-serif;font-weight:700;font-size:14px;color:#34d367;margin-bottom:4px">📍 শুরুর স্থান</p>
              <p style="font-size:13px;color:#a7f3d0">${startingLocation.name}</p>
              <p style="font-size:11px;color:#6ee7b7;margin-top:2px">${startingLocation.address}</p>
            </div>`,
            { className: 'ck-popup' }
          );
      } else {
         startMarkerRef.current.setLatLng([startingLocation.lat, startingLocation.lng]);
         startMarkerRef.current.setPopupContent(
            `<div style="padding:12px 14px;min-width:180px">
              <p style="font-family:Poppins,sans-serif;font-weight:700;font-size:14px;color:#34d367;margin-bottom:4px">📍 শুরুর স্থান</p>
              <p style="font-size:13px;color:#a7f3d0">${startingLocation.name}</p>
              <p style="font-size:11px;color:#6ee7b7;margin-top:2px">${startingLocation.address}</p>
            </div>`
         );
      }

      // Update mill markers
      mills.forEach((mill) => {
        const isSelected = selectedIds.has(mill.id);
        const isVisited = visitedIds.has(mill.id);
        const routeOrder = optimizedRoute?.stops.find((s) => s.mill.id === mill.id)?.order;

        const icon = L.default.divIcon({
          html: createMarkerHTML(mill, isSelected, routeOrder, isVisited),
          className: 'custom-marker',
          iconSize: [isSelected ? 40 : 34, isSelected ? 40 : 34],
          iconAnchor: [isSelected ? 20 : 17, isSelected ? 20 : 17],
        });

        const priorityLabel: Record<string, string> = {
          high: '🔴 উচ্চ অগ্রাধিকার',
          medium: '🟡 মধ্যম অগ্রাধিকার',
          low: '⚪ কম অগ্রাধিকার',
        };
        const typeLabel: Record<string, string> = {
          auto: 'অটো মিল',
          'semi-auto': 'সেমি-অটো',
          manual: 'ম্যানুয়াল',
        };

        const popupContent = `
          <div style="padding:14px 16px;min-width:220px;max-width:260px">
            <p style="font-family:Poppins,sans-serif;font-weight:700;font-size:14px;color:#34d367;margin-bottom:6px;line-height:1.4">${mill.name}</p>
            <p style="font-size:12px;color:#a7f3d0;margin-bottom:4px">👤 ${mill.owner || 'অজানা'}</p>
            ${mill.phone ? `<p style="font-size:12px;color:#a7f3d0;margin-bottom:4px">📞 ${mill.phone}</p>` : ''}
            <p style="font-size:12px;color:#6ee7b7;margin-bottom:4px">📍 ${mill.address}</p>
            <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
              <span style="background:#16a34a22;border:1px solid #16a34a66;border-radius:6px;padding:2px 8px;font-size:11px;color:#4ade80">${typeLabel[mill.type] || 'অজানা'}</span>
              <span style="background:#1e293b;border:1px solid #334155;border-radius:6px;padding:2px 8px;font-size:11px;color:#94a3b8">${priorityLabel[mill.priority] || 'অজানা'}</span>
            </div>
            ${mill.capacity ? `<p style="font-size:11px;color:#6ee7b7;margin-top:6px">⚙️ ক্ষমতা: ${mill.capacity}</p>` : ''}
            ${mill.notes ? `<p style="font-size:11px;color:#86efac;margin-top:4px;font-style:italic">💡 ${mill.notes}</p>` : ''}
            <div style="display:flex;gap:8px;margin-top:10px">
              <button 
                onclick="window.ckToggleMill('${mill.id}')"
                style="
                  flex:2;padding:8px 0;
                  background:${isSelected ? '#dc262620' : '#16a34a22'};
                  border:1px solid ${isSelected ? '#dc262688' : '#16a34a88'};
                  border-radius:8px;
                  color:${isSelected ? '#f87171' : '#4ade80'};
                  font-family:Poppins,sans-serif;font-weight:600;font-size:12px;
                  cursor:pointer;
                ">
                ${isSelected ? '✕ বাদ দিন' : '✓ যোগ করুন'}
              </button>
              <button 
                onclick="window.ckEditMill('${mill.id}')"
                style="background:#3b82f622;border:1px solid #3b82f688;border-radius:8px;padding:8px 10px;cursor:pointer;color:#60a5fa;display:flex;align-items:center;justify-content:center">
                ✏️
              </button>
              <button 
                onclick="window.ckDeleteMill('${mill.id}')"
                style="background:#ef444422;border:1px solid #ef444488;border-radius:8px;padding:8px 10px;cursor:pointer;color:#f87171;display:flex;align-items:center;justify-content:center">
                🗑️
              </button>
            </div>
          </div>`;

        if (markersRef.current.has(mill.id)) {
          const existing = markersRef.current.get(mill.id);
          existing.setIcon(icon);
          existing.setPopupContent(popupContent);
          // Keep tooltip synced
          if (existing.getTooltip()) {
             existing.setTooltipContent(mill.name);
          } else {
             existing.bindTooltip(mill.name, { direction: 'top', offset: [0, -10], className: 'hover-tooltip' });
          }
        } else {
          const marker = L.default
            .marker([mill.lat, mill.lng], { icon })
            .addTo(map)
            .bindTooltip(mill.name, { direction: 'top', offset: [0, -10], className: 'hover-tooltip' })
            .bindPopup(popupContent, { className: 'ck-popup' })
            .on('click', () => {
              marker.openPopup();
            });
          markersRef.current.set(mill.id, marker);
        }
      });
      
      // Cleanup removed mills
      for (const [id, marker] of markersRef.current.entries()) {
        if (!mills.find(m => m.id === id)) {
          marker.remove();
          markersRef.current.delete(id);
        }
      }
    });
  }, [mapReady, mills, selectedIds, visitedIds, optimizedRoute, createMarkerHTML, createStartMarkerHTML, startingLocation]);

  // Draw route polyline
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;

    import('leaflet').then((L) => {
      const map = mapRef.current;

      // Remove existing route layer
      if (routeLayerRef.current) {
        map.removeLayer(routeLayerRef.current);
        routeLayerRef.current = null;
      }

      if (!optimizedRoute || optimizedRoute.stops.length === 0) return;

      // Build coordinates: start → stops → back to start
      const coords: [number, number][] = [
        [startingLocation.lat, startingLocation.lng],
        ...optimizedRoute.stops.map((s) => [s.mill.lat, s.mill.lng] as [number, number]),
        [startingLocation.lat, startingLocation.lng],
      ];

      const polyline = L.default.polyline(coords, {
        color: '#34d367',
        weight: 3.5,
        opacity: 0.85,
        dashArray: '8, 6',
        lineJoin: 'round',
      });

      const arrowPolyline = L.default.polyline(coords, {
        color: '#22c55e',
        weight: 1.5,
        opacity: 0.4,
      });

      const layerGroup = L.default.layerGroup([arrowPolyline, polyline]).addTo(map);
      routeLayerRef.current = layerGroup;

      // Fit map to show all route points
      const bounds = L.default.latLngBounds(coords);
      map.fitBounds(bounds, { padding: [50, 50] });
    });
  }, [mapReady, optimizedRoute]);

  // Expose functions to window for popup buttons
  useEffect(() => {
    (window as any).ckToggleMill = (id: string) => {
      onToggleMill(id);
      if (mapRef.current) mapRef.current.closePopup();
    };
    
    (window as any).ckEditMill = (id: string) => {
      const mill = mills.find(m => m.id === id);
      if (mill) onEditMill(mill);
      if (mapRef.current) mapRef.current.closePopup();
    };

    (window as any).ckDeleteMill = (id: string) => {
      if (confirm('আপনি কি নিশ্চিতভাবে এই মিলটি ডিলিট করতে চান?')) {
        onDeleteMill(id);
        if (mapRef.current) mapRef.current.closePopup();
      }
    };

    return () => {
      delete (window as any).ckToggleMill;
      delete (window as any).ckEditMill;
      delete (window as any).ckDeleteMill;
    };
  }, [onToggleMill, onEditMill, onDeleteMill, mills]);

  return (
    <div className="relative w-full h-full">
      <div ref={mapContainerRef} className="w-full h-full" id="map-container" />
      {!mapReady && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'var(--bg-primary)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '16px',
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              border: '3px solid var(--border-color)',
              borderTopColor: 'var(--accent-primary)',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite',
            }}
          />
          <p style={{ color: 'var(--text-muted)', fontFamily: 'Poppins', fontSize: 14 }}>
            মানচিত্র লোড হচ্ছে...
          </p>
        </div>
      )}
    </div>
  );
}
