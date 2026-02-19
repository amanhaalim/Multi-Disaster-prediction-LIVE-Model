import type { DisasterEvent, EarthquakeUSGS, NASAFirmsRow, SeverityLevel } from '../types/disaster';
import { magnitudeToSeverity } from './riskCalculator';

export function transformUSGSEarthquake(feature: EarthquakeUSGS): DisasterEvent {
  const [lng, lat, depth] = feature.geometry.coordinates;
  const mag = feature.properties.mag ?? 0;
  return {
    id: feature.id,
    external_id: feature.id,
    type: 'earthquake',
    title: feature.properties.place || `M${mag} Earthquake`,
    latitude: lat,
    longitude: lng,
    magnitude: mag,
    severity: magnitudeToSeverity(mag, 'earthquake'),
    depth_km: depth,
    source: 'USGS',
    source_url: feature.properties.url,
    metadata: {
      sig: feature.properties.sig,
      status: feature.properties.status,
      tsunami: feature.properties.tsunami === 1,
      type: feature.properties.type,
    },
    event_time: new Date(feature.properties.time).toISOString(),
    is_active: true,
  };
}

export function transformFirmsRow(row: NASAFirmsRow): DisasterEvent {
  const confidence = typeof row.confidence === 'string' ? parseInt(row.confidence) : row.confidence;
  const severity: SeverityLevel =
    row.frp > 500 ? 'extreme' : row.frp > 100 ? 'high' : row.frp > 30 ? 'moderate' : 'low';

  return {
    id: `firms-${row.latitude}-${row.longitude}-${row.acq_date}-${row.acq_time}`,
    external_id: `firms-${row.latitude}-${row.longitude}-${row.acq_date}`,
    type: 'wildfire',
    title: `Wildfire Hotspot (FRP: ${row.frp?.toFixed(0)} MW)`,
    latitude: row.latitude,
    longitude: row.longitude,
    magnitude: row.frp,
    severity,
    source: 'NASA FIRMS',
    source_url: 'https://firms.modaps.eosdis.nasa.gov/',
    metadata: {
      brightness: row.brightness,
      scan: row.scan,
      track: row.track,
      satellite: row.satellite,
      confidence,
      frp: row.frp,
    },
    event_time: `${row.acq_date}T${String(row.acq_time).padStart(4, '0').slice(0, 2)}:${String(row.acq_time).padStart(4, '0').slice(2, 4)}:00Z`,
    is_active: true,
  };
}

export function formatMagnitude(value: number, type: string): string {
  if (type === 'earthquake') return `M${value.toFixed(1)}`;
  if (type === 'wildfire') return `${value.toFixed(0)} MW FRP`;
  if (type === 'hurricane') return `Cat. ${Math.round(value)}`;
  return value.toFixed(1);
}

export function formatEventTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short',
    });
  } catch {
    return iso;
  }
}

export function deduplicateEvents(events: DisasterEvent[]): DisasterEvent[] {
  const seen = new Set<string>();
  return events.filter((e) => {
    const key = e.external_id || e.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function filterByThreshold(events: DisasterEvent[], threshold: number): DisasterEvent[] {
  return events.filter((e) => e.magnitude >= threshold);
}

export function buildGridCell(lat: number, lon: number, resolution = 5): string {
  const latGrid = Math.floor(lat / resolution) * resolution;
  const lonGrid = Math.floor(lon / resolution) * resolution;
  return `${latGrid},${lonGrid}`;
}
