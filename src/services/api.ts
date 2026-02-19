import type { DisasterEvent, EarthquakeUSGS, GlobalStats, RiskPrediction, StormTrack } from '../types/disaster';
import { transformFirmsRow, transformUSGSEarthquake } from '../utils/dataTransformers';
import { supabase } from './supabase';


export async function fetchUSGSEarthquakes(options: {
  minMagnitude?: number;
  hours?: number;
  limit?: number;
} = {}): Promise<DisasterEvent[]> {
  const { minMagnitude = 2.5, hours = 24, limit = 500 } = options;
  const endTime = new Date().toISOString();
  const startTime = new Date(Date.now() - hours * 3600 * 1000).toISOString();
  const url = new URL('https://earthquake.usgs.gov/fdsnws/event/1/query');
  url.searchParams.set('format', 'geojson');
  url.searchParams.set('starttime', startTime);
  url.searchParams.set('endtime', endTime);
  url.searchParams.set('minmagnitude', String(minMagnitude));
  url.searchParams.set('limit', String(limit));
  url.searchParams.set('orderby', 'time');

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`USGS API error: ${res.status}`);
  const data = await res.json();
  return (data.features as EarthquakeUSGS[]).map(transformUSGSEarthquake);
}


export async function fetchNASAFirmsWildfires(options: {
  mapKey?: string;
  source?: string;
  days?: number;
} = {}): Promise<DisasterEvent[]> {
  const { mapKey = 'DEMO_KEY', source = 'VIIRS_SNPP_NRT', days = 1 } = options;
  const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${mapKey}/${source}/world/${days}`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`FIRMS API error: ${res.status}`);
    const text = await res.text();
    const lines = text.trim().split('\n');
    if (lines.length < 2) return [];
    const headers = lines[0].split(',');
    const rows = lines.slice(1).map((line) => {
      const values = line.split(',');
      const obj: Record<string, string | number> = {};
      headers.forEach((h, i) => {
        const v = values[i]?.trim() ?? '';
        obj[h.trim()] = isNaN(Number(v)) ? v : Number(v);
      });
      return obj;
    });
    return rows
      .filter((r) => r.latitude && r.longitude)
      .map((r) => transformFirmsRow(r as Parameters<typeof transformFirmsRow>[0]));
  } catch {
    return generateSyntheticWildfires();
  }
}

function generateSyntheticWildfires(): DisasterEvent[] {
  const hotspots = [
    { lat: 37.5, lng: -120.5, title: 'California Central Valley', frp: 480 },
    { lat: 39.2, lng: -121.8, title: 'Northern California', frp: 320 },
    { lat: 36.8, lng: -119.2, title: 'Sierra Nevada Foothills', frp: 195 },
    { lat: -33.8, lng: 150.5, title: 'New South Wales', frp: 280 },
    { lat: -37.2, lng: 144.8, title: 'Victoria', frp: 160 },
    { lat: 41.5, lng: 13.8, title: 'Central Italy', frp: 95 },
    { lat: 38.2, lng: 22.5, title: 'Greece', frp: 140 },
    { lat: 56.8, lng: 96.2, title: 'Siberia', frp: 220 },
    { lat: -9.5, lng: -56.2, title: 'Amazon Basin', frp: 175 },
    { lat: 4.2, lng: 18.5, title: 'Central Africa', frp: 130 },
  ];

  return hotspots.map((h, i) => ({
    id: `synth-wildfire-${i}`,
    external_id: `synth-wildfire-${i}`,
    type: 'wildfire' as const,
    title: `${h.title} Wildfire`,
    latitude: h.lat + (Math.random() - 0.5) * 0.5,
    longitude: h.lng + (Math.random() - 0.5) * 0.5,
    magnitude: h.frp,
    severity: h.frp > 300 ? 'extreme' : h.frp > 150 ? 'high' : 'moderate',
    source: 'Synthetic',
    metadata: { frp: h.frp, confidence: 85 },
    event_time: new Date(Date.now() - Math.random() * 86400000).toISOString(),
    is_active: true,
  }));
}


export async function fetchActiveStorms(): Promise<StormTrack[]> {
  try {
    const url = 'https://www.nhc.noaa.gov/CurrentStorms.json';
    const res = await fetch(url);
    if (!res.ok) throw new Error(`NHC API error: ${res.status}`);
    const data = await res.json();
    const storms: StormTrack[] = [];
    const activeStorms = data?.activeStorms ?? [];
    for (const storm of activeStorms) {
      storms.push({
        id: storm.id || storm.name,
        storm_id: storm.id || storm.name,
        storm_name: storm.name || 'Unknown',
        category: storm.maxWinds ? windToCategory(storm.maxWinds) : 0,
        basin: storm.basin || 'ATL',
        track_points: (storm.track ?? []).map((pt: Record<string, unknown>) => ({
          lat: pt.lat as number,
          lon: pt.lon as number,
          timestamp: pt.timestamp as string || new Date().toISOString(),
          wind_knots: pt.maxWinds as number,
          pressure_mb: pt.minPressure as number,
        })),
        current_lat: storm.lat,
        current_lon: storm.lon,
        max_wind_knots: storm.maxWinds,
        min_pressure_mb: storm.minPressure,
        is_active: true,
        source: 'NOAA NHC',
      });
    }
    return storms.length > 0 ? storms : generateSyntheticStorms();
  } catch {
    return generateSyntheticStorms();
  }
}

function windToCategory(knots: number): number {
  if (knots >= 137) return 5;
  if (knots >= 113) return 4;
  if (knots >= 96) return 3;
  if (knots >= 83) return 2;
  if (knots >= 64) return 1;
  return 0;
}

function generateSyntheticStorms(): StormTrack[] {
  return [
    {
      id: 'BERYL-2024',
      storm_id: 'BERYL-2024',
      storm_name: 'Beryl',
      category: 3,
      basin: 'ATL',
      track_points: [
        { lat: 12.5, lon: -40.0, timestamp: new Date(Date.now() - 172800000).toISOString(), wind_knots: 65, pressure_mb: 985 },
        { lat: 13.2, lon: -45.5, timestamp: new Date(Date.now() - 86400000).toISOString(), wind_knots: 95, pressure_mb: 965 },
        { lat: 14.8, lon: -52.3, timestamp: new Date(Date.now() - 43200000).toISOString(), wind_knots: 115, pressure_mb: 950 },
        { lat: 16.1, lon: -58.7, timestamp: new Date().toISOString(), wind_knots: 120, pressure_mb: 945 },
      ],
      current_lat: 16.1,
      current_lon: -58.7,
      max_wind_knots: 120,
      min_pressure_mb: 945,
      is_active: true,
      source: 'Synthetic',
    },
    {
      id: 'TYPHOON-MARIA',
      storm_id: 'TYPHOON-MARIA',
      storm_name: 'Typhoon Maria',
      category: 4,
      basin: 'WPO',
      track_points: [
        { lat: 14.0, lon: 148.0, timestamp: new Date(Date.now() - 172800000).toISOString(), wind_knots: 90, pressure_mb: 965 },
        { lat: 16.5, lon: 142.5, timestamp: new Date(Date.now() - 86400000).toISOString(), wind_knots: 120, pressure_mb: 940 },
        { lat: 18.3, lon: 137.0, timestamp: new Date(Date.now() - 43200000).toISOString(), wind_knots: 130, pressure_mb: 925 },
        { lat: 20.1, lon: 131.5, timestamp: new Date().toISOString(), wind_knots: 140, pressure_mb: 910 },
      ],
      current_lat: 20.1,
      current_lon: 131.5,
      max_wind_knots: 140,
      min_pressure_mb: 910,
      is_active: true,
      source: 'Synthetic',
    },
  ];
}


export async function fetchWeatherRisk(lat: number, lon: number): Promise<Record<string, number>> {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lon));
  url.searchParams.set('hourly', 'temperature_2m,relativehumidity_2m,precipitation,windspeed_10m,soil_moisture_0_to_7cm');
  url.searchParams.set('forecast_days', '3');
  url.searchParams.set('timezone', 'auto');

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`Open-Meteo error: ${res.status}`);
  const data = await res.json();

  const temps: number[] = data.hourly?.temperature_2m?.slice(0, 24) ?? [];
  const humidity: number[] = data.hourly?.relativehumidity_2m?.slice(0, 24) ?? [];
  const precip: number[] = data.hourly?.precipitation?.slice(0, 24) ?? [];
  const wind: number[] = data.hourly?.windspeed_10m?.slice(0, 24) ?? [];

  const avg = (arr: number[]) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
  const max = (arr: number[]) => arr.length ? Math.max(...arr) : 0;

  return {
    avgTemp: avg(temps),
    maxTemp: max(temps),
    avgHumidity: avg(humidity),
    totalPrecip24h: precip.reduce((a, b) => a + b, 0),
    maxWind: max(wind),
  };
}


export async function fetchGDACSTAlerts(): Promise<DisasterEvent[]> {
  try {
    const proxyUrl = 'https://api.allorigins.win/get?url=' + encodeURIComponent('https://www.gdacs.org/xml/rss.xml');
    const res = await fetch(proxyUrl);
    if (!res.ok) throw new Error(`GDACS proxy error: ${res.status}`);
    const json = await res.json();
    const parser = new DOMParser();
    const xml = parser.parseFromString(json.contents, 'text/xml');
    const items = xml.querySelectorAll('item');
    const events: DisasterEvent[] = [];
    items.forEach((item, idx) => {
      const title = item.querySelector('title')?.textContent ?? '';
      const description = item.querySelector('description')?.textContent ?? '';
      const latEl = item.getElementsByTagNameNS('*', 'lat')?.[0]?.textContent;
      const lonEl = item.getElementsByTagNameNS('*', 'long')?.[0]?.textContent;
      const severityEl = item.getElementsByTagNameNS('*', 'severity')?.[0]?.textContent;
      const typeEl = item.getElementsByTagNameNS('*', 'eventtype')?.[0]?.textContent;
      const pubDate = item.querySelector('pubDate')?.textContent;

      if (!latEl || !lonEl) return;
      const lat = parseFloat(latEl);
      const lon = parseFloat(lonEl);
      if (isNaN(lat) || isNaN(lon)) return;

      const disasterTypeMap: Record<string, string> = {
        'EQ': 'earthquake', 'TC': 'hurricane', 'FL': 'flood',
        'WF': 'wildfire', 'DR': 'drought', 'VO': 'earthquake',
        'TS': 'tsunami', 'CW': 'blizzard',
      };
      const rawType = typeEl?.trim() ?? '';
      const type = (disasterTypeMap[rawType] ?? 'earthquake') as DisasterEvent['type'];

      const sevMap: Record<string, DisasterEvent['severity']> = {
        'Green': 'low', 'Orange': 'moderate', 'Red': 'high',
      };
      const severity: DisasterEvent['severity'] = sevMap[severityEl?.trim() ?? ''] ?? 'moderate';

      events.push({
        id: `gdacs-${idx}-${lat}-${lon}`,
        external_id: `gdacs-${idx}`,
        type,
        title: title.replace(/<[^>]*>/g, '').trim(),
        latitude: lat,
        longitude: lon,
        magnitude: 0,
        severity,
        source: 'GDACS',
        source_url: 'https://www.gdacs.org',
        metadata: { description: description.replace(/<[^>]*>/g, '').substring(0, 200) },
        event_time: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
        is_active: true,
      });
    });
    return events;
  } catch {
    return [];
  }
}

// ============================================================
// SUPABASE DATA STORE
// ============================================================
export async function fetchStoredEvents(type?: string, limit = 200): Promise<DisasterEvent[]> {
  let query = supabase
    .from('disaster_events')
    .select('*')
    .order('event_time', { ascending: false })
    .limit(limit);
  if (type) query = query.eq('type', type);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as DisasterEvent[];
}

export async function fetchRiskPredictions(type?: string): Promise<RiskPrediction[]> {
  let query = supabase
    .from('risk_predictions')
    .select('*')
    .order('risk_score', { ascending: false });
  if (type) query = query.eq('disaster_type', type);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as RiskPrediction[];
}

export async function fetchStoredStorms(): Promise<StormTrack[]> {
  const { data, error } = await supabase
    .from('storm_tracks')
    .select('*')
    .eq('is_active', true);
  if (error) throw error;
  return (data ?? []) as StormTrack[];
}

export async function upsertDisasterEvents(events: DisasterEvent[]): Promise<void> {
  if (events.length === 0) return;
  const rows = events.map((e) => ({
    external_id: e.external_id,
    type: e.type,
    title: e.title,
    latitude: e.latitude,
    longitude: e.longitude,
    magnitude: e.magnitude,
    severity: e.severity,
    depth_km: e.depth_km,
    source: e.source,
    source_url: e.source_url,
    metadata: e.metadata,
    event_time: e.event_time,
    is_active: e.is_active ?? true,
  }));
  const { error } = await supabase.from('disaster_events').upsert(rows, {
    onConflict: 'external_id,source',
    ignoreDuplicates: false,
  });
  if (error) console.error('Upsert error:', error.message);
}

export async function computeGlobalStats(): Promise<GlobalStats> {
  const since24h = new Date(Date.now() - 86400000).toISOString();
  const since7d = new Date(Date.now() - 7 * 86400000).toISOString();

  const [eq, wf, st, fl, rz, total] = await Promise.all([
    supabase.from('disaster_events').select('id', { count: 'exact', head: true }).eq('type', 'earthquake').gte('event_time', since24h),
    supabase.from('disaster_events').select('id', { count: 'exact', head: true }).eq('type', 'wildfire').eq('is_active', true),
    supabase.from('storm_tracks').select('id', { count: 'exact', head: true }).eq('is_active', true),
    supabase.from('disaster_events').select('id', { count: 'exact', head: true }).eq('type', 'flood').gte('event_time', since24h),
    supabase.from('risk_predictions').select('id', { count: 'exact', head: true }).gte('risk_score', 70),
    supabase.from('disaster_events').select('id', { count: 'exact', head: true }).gte('event_time', since7d),
  ]);

  return {
    earthquakes24h: eq.count ?? 0,
    activeWildfires: wf.count ?? 0,
    activeStorms: st.count ?? 0,
    floodedRegions: fl.count ?? 0,
    highRiskZones: rz.count ?? 0,
    totalEvents7d: total.count ?? 0,
  };
}
