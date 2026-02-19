export type DisasterType =
  | 'earthquake'
  | 'wildfire'
  | 'hurricane'
  | 'flood'
  | 'drought'
  | 'heatwave'
  | 'tsunami'
  | 'blizzard';

export type SeverityLevel = 'low' | 'moderate' | 'high' | 'extreme';

export interface DisasterEvent {
  id: string;
  external_id?: string;
  type: DisasterType;
  title: string;
  latitude: number;
  longitude: number;
  magnitude: number;
  severity: SeverityLevel;
  depth_km?: number;
  source: string;
  source_url?: string;
  metadata: Record<string, unknown>;
  event_time: string;
  ingested_at?: string;
  is_active?: boolean;
}

export interface RiskPrediction {
  id: string;
  disaster_type: DisasterType;
  latitude: number;
  longitude: number;
  grid_cell?: string;
  risk_score: number;
  confidence: number;
  computed_at: string;
  valid_until?: string;
  factors: Record<string, unknown>;
  model_version?: string;
}

export interface StormTrack {
  id: string;
  storm_id: string;
  storm_name: string;
  category: number;
  basin?: string;
  track_points: StormTrackPoint[];
  current_lat?: number;
  current_lon?: number;
  max_wind_knots?: number;
  min_pressure_mb?: number;
  first_active?: string;
  last_active?: string;
  is_active: boolean;
  source: string;
}

export interface StormTrackPoint {
  lat: number;
  lon: number;
  timestamp: string;
  wind_knots?: number;
  pressure_mb?: number;
  category?: number;
}

export interface LayerConfig {
  id: DisasterType;
  label: string;
  icon: string;
  color: string;
  gradientColors: string[];
  enabled: boolean;
  threshold: number;
  description: string;
}

export interface GlobePoint {
  lat: number;
  lng: number;
  altitude?: number;
  color: string;
  size: number;
  label: string;
  data: DisasterEvent | RiskPrediction;
}

export interface HeatmapPoint {
  lat: number;
  lng: number;
  weight: number;
}

export interface ArcPoint {
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  color: string;
  label: string;
}

export interface DataIngestionLog {
  id: string;
  source: string;
  job_type: string;
  status: 'pending' | 'running' | 'success' | 'failed';
  records_fetched: number;
  records_inserted: number;
  started_at: string;
  completed_at?: string;
  error_message?: string;
}

export interface EarthquakeUSGS {
  type: string;
  properties: {
    mag: number;
    place: string;
    time: number;
    updated: number;
    url: string;
    detail: string;
    status: string;
    tsunami: number;
    sig: number;
    type: string;
  };
  geometry: {
    type: string;
    coordinates: [number, number, number];
  };
  id: string;
}

export interface NASAFirmsRow {
  latitude: number;
  longitude: number;
  brightness: number;
  scan: number;
  track: number;
  acq_date: string;
  acq_time: string;
  satellite: string;
  confidence: number | string;
  frp: number;
}

export interface GlobalStats {
  earthquakes24h: number;
  activeWildfires: number;
  activeStorms: number;
  floodedRegions: number;
  highRiskZones: number;
  totalEvents7d: number;
}
