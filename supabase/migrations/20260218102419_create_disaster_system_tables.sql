
CREATE TABLE IF NOT EXISTS disaster_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_id text,
  type text NOT NULL,
  title text NOT NULL,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  magnitude double precision DEFAULT 0,
  severity text DEFAULT 'moderate' CHECK (severity IN ('low', 'moderate', 'high', 'extreme')),
  depth_km double precision,
  source text NOT NULL,
  source_url text,
  metadata jsonb DEFAULT '{}',
  event_time timestamptz NOT NULL DEFAULT now(),
  ingested_at timestamptz DEFAULT now(),
  is_active boolean DEFAULT true
);

CREATE INDEX IF NOT EXISTS idx_disaster_events_type ON disaster_events(type);
CREATE INDEX IF NOT EXISTS idx_disaster_events_event_time ON disaster_events(event_time DESC);
CREATE INDEX IF NOT EXISTS idx_disaster_events_severity ON disaster_events(severity);
CREATE INDEX IF NOT EXISTS idx_disaster_events_location ON disaster_events USING gist (
  point(longitude, latitude)
) WHERE longitude IS NOT NULL AND latitude IS NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'disaster_events' AND column_name = 'external_id_unique_idx'
  ) THEN
    BEGIN
      CREATE UNIQUE INDEX IF NOT EXISTS idx_disaster_events_external_id ON disaster_events(external_id, source) WHERE external_id IS NOT NULL;
    EXCEPTION WHEN others THEN NULL;
    END;
  END IF;
END $$;

-- ============================================================
-- RISK PREDICTIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS risk_predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  disaster_type text NOT NULL,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  grid_cell text,
  risk_score numeric(5,2) NOT NULL CHECK (risk_score >= 0 AND risk_score <= 100),
  confidence numeric(4,3) DEFAULT 0.5 CHECK (confidence >= 0 AND confidence <= 1),
  computed_at timestamptz DEFAULT now(),
  valid_until timestamptz,
  factors jsonb DEFAULT '{}',
  model_version text DEFAULT '1.0.0'
);

CREATE INDEX IF NOT EXISTS idx_risk_predictions_type ON risk_predictions(disaster_type);
CREATE INDEX IF NOT EXISTS idx_risk_predictions_computed ON risk_predictions(computed_at DESC);
CREATE INDEX IF NOT EXISTS idx_risk_predictions_score ON risk_predictions(risk_score DESC);
CREATE INDEX IF NOT EXISTS idx_risk_predictions_grid ON risk_predictions(grid_cell);

-- ============================================================
-- STORM TRACKS
-- ============================================================
CREATE TABLE IF NOT EXISTS storm_tracks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  storm_id text UNIQUE NOT NULL,
  storm_name text NOT NULL,
  category integer DEFAULT 0,
  basin text,
  track_points jsonb NOT NULL DEFAULT '[]',
  current_lat double precision,
  current_lon double precision,
  max_wind_knots integer,
  min_pressure_mb integer,
  first_active timestamptz,
  last_active timestamptz,
  is_active boolean DEFAULT true,
  source text DEFAULT 'NHC',
  ingested_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_storm_tracks_active ON storm_tracks(is_active);
CREATE INDEX IF NOT EXISTS idx_storm_tracks_basin ON storm_tracks(basin);

-- ============================================================
-- DATA INGESTION LOGS
-- ============================================================
CREATE TABLE IF NOT EXISTS data_ingestion_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source text NOT NULL,
  job_type text NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'success', 'failed')),
  records_fetched integer DEFAULT 0,
  records_inserted integer DEFAULT 0,
  started_at timestamptz DEFAULT now(),
  completed_at timestamptz,
  error_message text,
  metadata jsonb DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS idx_ingestion_logs_source ON data_ingestion_logs(source);
CREATE INDEX IF NOT EXISTS idx_ingestion_logs_status ON data_ingestion_logs(status);
CREATE INDEX IF NOT EXISTS idx_ingestion_logs_started ON data_ingestion_logs(started_at DESC);

-- ============================================================
-- ALERT SUBSCRIPTIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS alert_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  disaster_types text[] NOT NULL DEFAULT '{}',
  min_severity text DEFAULT 'high' CHECK (min_severity IN ('low', 'moderate', 'high', 'extreme')),
  region_bbox jsonb,
  notify_email boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_alert_subscriptions_user ON alert_subscriptions(user_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE disaster_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE risk_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE storm_tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_ingestion_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_subscriptions ENABLE ROW LEVEL SECURITY;

-- Disaster events: public read, authenticated write
CREATE POLICY "Public can read disaster events"
  ON disaster_events FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Authenticated can insert disaster events"
  ON disaster_events FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated can update disaster events"
  ON disaster_events FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Risk predictions: public read, authenticated write
CREATE POLICY "Public can read risk predictions"
  ON risk_predictions FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Authenticated can insert risk predictions"
  ON risk_predictions FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated can update risk predictions"
  ON risk_predictions FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Storm tracks: public read, authenticated write
CREATE POLICY "Public can read storm tracks"
  ON storm_tracks FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Authenticated can insert storm tracks"
  ON storm_tracks FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated can update storm tracks"
  ON storm_tracks FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Ingestion logs: authenticated read
CREATE POLICY "Authenticated can read ingestion logs"
  ON data_ingestion_logs FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated can insert ingestion logs"
  ON data_ingestion_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated can update ingestion logs"
  ON data_ingestion_logs FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Alert subscriptions: users manage their own
CREATE POLICY "Users can view own subscriptions"
  ON alert_subscriptions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own subscriptions"
  ON alert_subscriptions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own subscriptions"
  ON alert_subscriptions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own subscriptions"
  ON alert_subscriptions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================
-- SEED: Fault line risk zones for earthquake baseline
-- ============================================================
INSERT INTO risk_predictions (disaster_type, latitude, longitude, grid_cell, risk_score, confidence, factors, valid_until)
VALUES
  ('earthquake', 35.6762, 139.6503, 'JP-TOKYO', 82, 0.85, '{"fault_proximity": "high", "historical_frequency": "very_high", "tectonic_setting": "subduction_zone"}', now() + interval '30 days'),
  ('earthquake', 37.7749, -122.4194, 'US-SF', 78, 0.82, '{"fault_proximity": "high", "fault_name": "San Andreas", "historical_frequency": "high"}', now() + interval '30 days'),
  ('earthquake', -9.1450, -75.0152, 'PE-ANDES', 71, 0.75, '{"fault_proximity": "high", "tectonic_setting": "subduction_zone", "historical_frequency": "high"}', now() + interval '30 days'),
  ('earthquake', 28.3949, 84.1240, 'NP-KATHMANDU', 75, 0.80, '{"fault_proximity": "high", "tectonic_setting": "collision_zone", "historical_frequency": "high"}', now() + interval '30 days'),
  ('earthquake', 38.9637, 35.2433, 'TR-CENTRAL', 69, 0.77, '{"fault_proximity": "high", "fault_name": "North Anatolian", "historical_frequency": "high"}', now() + interval '30 days'),
  ('wildfire', 36.7783, -119.4179, 'US-CA', 88, 0.90, '{"temperature_anomaly": "+3.2C", "drought_index": "extreme", "vegetation_dryness": "critical", "wind_speed": "high"}', now() + interval '3 days'),
  ('wildfire', -25.2744, 133.7751, 'AU-OUTBACK', 79, 0.85, '{"temperature_anomaly": "+2.8C", "drought_index": "severe", "vegetation_dryness": "high"}', now() + interval '3 days'),
  ('wildfire', 41.5, 13.5, 'IT-SOUTH', 65, 0.72, '{"temperature_anomaly": "+2.1C", "drought_index": "moderate", "wind_speed": "moderate"}', now() + interval '3 days'),
  ('hurricane', 15.0, -60.0, 'ATL-CARIB', 72, 0.70, '{"sst_anomaly": "+1.8C", "wind_shear": "low", "humidity": "high", "season": "peak"}', now() + interval '5 days'),
  ('hurricane', 15.0, 140.0, 'WPO-PHILSEA', 76, 0.73, '{"sst_anomaly": "+2.1C", "wind_shear": "low", "humidity": "very_high", "season": "peak"}', now() + interval '5 days'),
  ('flood', 23.8103, 90.4125, 'BD-DHAKA', 85, 0.88, '{"precipitation_anomaly": "+180%", "soil_moisture": "saturated", "river_level": "above_flood_stage"}', now() + interval '2 days'),
  ('flood', 16.8661, 96.1951, 'MM-YANGON', 77, 0.82, '{"precipitation_anomaly": "+140%", "soil_moisture": "very_high", "cyclone_proximity": "moderate"}', now() + interval '2 days'),
  ('drought', -14.2350, -51.9253, 'BR-CERRADO', 80, 0.84, '{"rainfall_deficit": "-65%", "soil_moisture": "very_low", "vegetation_stress": "severe"}', now() + interval '14 days'),
  ('drought', 15.0, 20.0, 'AF-SAHEL', 91, 0.92, '{"rainfall_deficit": "-78%", "soil_moisture": "critical", "historical_pattern": "chronic"}', now() + interval '14 days'),
  ('heatwave', 48.8566, 2.3522, 'FR-PARIS', 68, 0.74, '{"temperature_anomaly": "+5.2C", "humidity": "high", "urban_heat_island": "significant"}', now() + interval '3 days'),
  ('heatwave', 28.6139, 77.2090, 'IN-DELHI', 88, 0.91, '{"temperature_anomaly": "+6.1C", "humidity": "very_high", "heat_index": "extreme"}', now() + interval '3 days'),
  ('tsunami', 35.6762, 139.6503, 'JP-PACIFIC', 65, 0.71, '{"subduction_zone": true, "historical_tsunamis": "multiple", "coastal_exposure": "high"}', now() + interval '30 days'),
  ('tsunami', -9.1450, -75.0152, 'PE-PACIFIC', 59, 0.68, '{"subduction_zone": true, "historical_tsunamis": "multiple", "coastal_exposure": "moderate"}', now() + interval '30 days'),
  ('blizzard', 44.9778, -93.2650, 'US-MINNEAPOLIS', 62, 0.69, '{"polar_vortex_proximity": "moderate", "historical_frequency": "high", "lake_effect": "possible"}', now() + interval '7 days'),
  ('blizzard', 55.7558, 37.6173, 'RU-MOSCOW', 58, 0.65, '{"polar_vortex_proximity": "high", "historical_frequency": "high", "siberian_high": "active"}', now() + interval '7 days')
ON CONFLICT DO NOTHING;
