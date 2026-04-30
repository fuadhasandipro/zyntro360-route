import { RiceMill } from "../data/mills";

export interface LocationPoint {
  lat: number;
  lng: number;
  name: string;
  address: string;
}

export interface RouteStop {
  mill: RiceMill;
  distanceFromPrev: number; // km
  cumulativeDistance: number; // km
  order: number;
}

export interface OptimizedRoute {
  stops: RouteStop[];
  totalDistance: number; // km
  estimatedTime: number; // minutes
}

// Haversine formula for distance between two lat/lng points (km)
export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Nearest Neighbor TSP heuristic starting from a dynamic location
export function optimizeRoute(selectedMills: RiceMill[], startingLocation: LocationPoint): OptimizedRoute {
  if (selectedMills.length === 0) {
    return { stops: [], totalDistance: 0, estimatedTime: 0 };
  }

  const unvisited = [...selectedMills];
  const visited: RiceMill[] = [];

  let currentLat = startingLocation.lat;
  let currentLng = startingLocation.lng;

  while (unvisited.length > 0) {
    let nearestIdx = 0;
    let nearestDist = Infinity;

    unvisited.forEach((mill, idx) => {
      const dist = haversineDistance(currentLat, currentLng, mill.lat, mill.lng);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestIdx = idx;
      }
    });

    const nearest = unvisited[nearestIdx];
    visited.push(nearest);
    currentLat = nearest.lat;
    currentLng = nearest.lng;
    unvisited.splice(nearestIdx, 1);
  }

  let cumulativeDistance = 0;
  const stops: RouteStop[] = visited.map((mill, idx) => {
    let prevLat = startingLocation.lat;
    let prevLng = startingLocation.lng;

    if (idx > 0) {
      prevLat = visited[idx - 1].lat;
      prevLng = visited[idx - 1].lng;
    }

    const distFromPrev = haversineDistance(prevLat, prevLng, mill.lat, mill.lng);
    cumulativeDistance += distFromPrev;

    return {
      mill,
      distanceFromPrev: Math.round(distFromPrev * 10) / 10,
      cumulativeDistance: Math.round(cumulativeDistance * 10) / 10,
      order: idx + 1,
    };
  });

  if (visited.length > 0) {
    const lastMill = visited[visited.length - 1];
    const returnDist = haversineDistance(
      lastMill.lat,
      lastMill.lng,
      startingLocation.lat,
      startingLocation.lng
    );
    cumulativeDistance += returnDist;
  }

  const totalDistance = Math.round(cumulativeDistance * 10) / 10;
  const travelTime = (totalDistance / 30) * 60;
  const visitTime = visited.length * 20;
  const estimatedTime = Math.round(travelTime + visitTime);

  return { stops, totalDistance, estimatedTime };
}

// Priority-based auto-selection: picks all high priority mills, 
// then fills up to maxCount with medium ones
export function autoSelectMills(mills: RiceMill[], maxCount: number = 8): string[] {
  const high = mills.filter((m) => m.priority === "high");
  const medium = mills.filter((m) => m.priority === "medium");
  const selected = [...high];

  for (const mill of medium) {
    if (selected.length >= maxCount) break;
    selected.push(mill);
  }

  return selected.slice(0, maxCount).map((m) => m.id);
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)}m`;
  return `${km.toFixed(1)}km`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}
