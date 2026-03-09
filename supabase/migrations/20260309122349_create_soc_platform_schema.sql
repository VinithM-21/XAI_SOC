/*
  # SOC Threat Detection Platform Database Schema

  ## Overview
  Creates the complete database schema for the AI-driven Security Operations Center platform
  
  ## New Tables
  
  ### 1. `alerts`
  Stores detected security threats and anomalies
  - `id` (uuid, primary key) - Unique alert identifier
  - `timestamp` (timestamptz) - Detection time in ISO 8601 format
  - `attack_type` (text) - Classification: DDoS, Port Scan, Botnet, Brute Force, Anomaly, Benign
  - `severity` (text) - Critical, High, Medium, Low
  - `source_ip` (text) - Source IP address
  - `destination_ip` (text) - Destination IP address
  - `protocol` (text) - Network protocol (TCP, UDP, ICMP, etc.)
  - `confidence_score` (numeric) - Model confidence (0.0 to 1.0)
  - `anomaly_score` (numeric) - Anomaly detection score (nullable)
  - `is_anomaly` (boolean) - Whether detected as anomaly
  - `status` (text) - active, investigating, resolved, false_positive
  - `shap_explanation` (jsonb) - SHAP feature importance data
  - `recommended_action` (text) - Suggested response
  - `telegram_notified` (boolean) - Whether Telegram alert was sent
  - `created_at` (timestamptz) - Record creation time
  
  ### 2. `traffic_logs`
  Stores network traffic flow data for analysis
  - `id` (uuid, primary key) - Unique log identifier
  - `timestamp` (timestamptz) - Traffic capture time
  - `source_ip` (text) - Source IP
  - `destination_ip` (text) - Destination IP
  - `source_port` (integer) - Source port number
  - `destination_port` (integer) - Destination port number
  - `protocol` (text) - Protocol type
  - `packet_length` (integer) - Packet size in bytes
  - `flow_duration` (numeric) - Flow duration in seconds
  - `flags` (text) - TCP flags
  - `features` (jsonb) - Extracted flow features for ML
  - `is_malicious` (boolean) - Classification result
  - `created_at` (timestamptz) - Record creation time
  
  ### 3. `system_metrics`
  Stores system performance and operational metrics
  - `id` (uuid, primary key) - Unique metric identifier
  - `timestamp` (timestamptz) - Metric capture time
  - `packets_per_second` (numeric) - Current packet processing rate
  - `critical_threats` (integer) - Count of critical threats
  - `active_alerts` (integer) - Count of active alerts
  - `blocked_ips` (integer) - Count of blocked IP addresses
  - `cpu_usage` (numeric) - CPU utilization percentage
  - `memory_usage` (numeric) - Memory utilization percentage
  - `model_latency` (numeric) - ML inference latency in ms
  - `created_at` (timestamptz) - Record creation time
  
  ### 4. `attack_correlations`
  Stores correlated attack chains and multi-stage intrusions
  - `id` (uuid, primary key) - Unique correlation identifier
  - `correlation_id` (text) - Group identifier for related attacks
  - `alert_ids` (uuid[]) - Array of related alert IDs
  - `attack_chain` (jsonb) - Timeline of correlated events
  - `confidence` (numeric) - Correlation confidence score
  - `description` (text) - Human-readable correlation description
  - `created_at` (timestamptz) - Record creation time
  
  ## Security
  - Enable RLS on all tables
  - Public read access for dashboard (can be restricted based on requirements)
  - System/service role for write operations from backend
*/

-- Create alerts table
CREATE TABLE IF NOT EXISTS alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp timestamptz NOT NULL DEFAULT now(),
  attack_type text NOT NULL,
  severity text NOT NULL,
  source_ip text NOT NULL,
  destination_ip text NOT NULL,
  protocol text NOT NULL,
  confidence_score numeric NOT NULL CHECK (confidence_score >= 0 AND confidence_score <= 1),
  anomaly_score numeric,
  is_anomaly boolean DEFAULT false,
  status text DEFAULT 'active',
  shap_explanation jsonb,
  recommended_action text,
  telegram_notified boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Create index on timestamp for efficient queries
CREATE INDEX IF NOT EXISTS idx_alerts_timestamp ON alerts(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_severity ON alerts(severity);
CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts(status);

-- Create traffic_logs table
CREATE TABLE IF NOT EXISTS traffic_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp timestamptz NOT NULL DEFAULT now(),
  source_ip text NOT NULL,
  destination_ip text NOT NULL,
  source_port integer,
  destination_port integer,
  protocol text NOT NULL,
  packet_length integer,
  flow_duration numeric,
  flags text,
  features jsonb,
  is_malicious boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Create index on timestamp for efficient queries
CREATE INDEX IF NOT EXISTS idx_traffic_timestamp ON traffic_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_traffic_malicious ON traffic_logs(is_malicious);

-- Create system_metrics table
CREATE TABLE IF NOT EXISTS system_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp timestamptz NOT NULL DEFAULT now(),
  packets_per_second numeric DEFAULT 0,
  critical_threats integer DEFAULT 0,
  active_alerts integer DEFAULT 0,
  blocked_ips integer DEFAULT 0,
  cpu_usage numeric DEFAULT 0,
  memory_usage numeric DEFAULT 0,
  model_latency numeric DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create index on timestamp
CREATE INDEX IF NOT EXISTS idx_metrics_timestamp ON system_metrics(timestamp DESC);

-- Create attack_correlations table
CREATE TABLE IF NOT EXISTS attack_correlations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  correlation_id text NOT NULL,
  alert_ids uuid[],
  attack_chain jsonb NOT NULL,
  confidence numeric NOT NULL,
  description text,
  created_at timestamptz DEFAULT now()
);

-- Create index on correlation_id
CREATE INDEX IF NOT EXISTS idx_correlations_id ON attack_correlations(correlation_id);

-- Enable RLS on all tables
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE traffic_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE attack_correlations ENABLE ROW LEVEL SECURITY;

-- Create policies for public read access (suitable for dashboard monitoring)
-- In production, these should be restricted to authenticated users
CREATE POLICY "Allow public read access to alerts"
  ON alerts FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow public read access to traffic logs"
  ON traffic_logs FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow public read access to system metrics"
  ON system_metrics FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow public read access to correlations"
  ON attack_correlations FOR SELECT
  TO anon
  USING (true);

-- Create policies for service role write access (backend API)
CREATE POLICY "Allow service role to insert alerts"
  ON alerts FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Allow service role to update alerts"
  ON alerts FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow service role to insert traffic logs"
  ON traffic_logs FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Allow service role to insert system metrics"
  ON system_metrics FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Allow service role to insert correlations"
  ON attack_correlations FOR INSERT
  TO service_role
  WITH CHECK (true);
