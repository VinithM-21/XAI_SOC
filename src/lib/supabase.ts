import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Alert {
  id: string;
  timestamp: string;
  attack_type: string;
  severity: string;
  source_ip: string;
  destination_ip: string;
  protocol: string;
  confidence_score: number;
  anomaly_score?: number;
  is_anomaly: boolean;
  status: string;
  shap_explanation?: any;
  recommended_action?: string;
  telegram_notified: boolean;
  created_at: string;
}

export interface TrafficLog {
  id: string;
  timestamp: string;
  source_ip: string;
  destination_ip: string;
  source_port?: number;
  destination_port?: number;
  protocol: string;
  packet_length?: number;
  flow_duration?: number;
  flags?: string;
  features?: any;
  is_malicious: boolean;
  created_at: string;
}

export interface SystemMetrics {
  id: string;
  timestamp: string;
  packets_per_second: number;
  critical_threats: number;
  active_alerts: number;
  blocked_ips: number;
  cpu_usage: number;
  memory_usage: number;
  model_latency: number;
  created_at: string;
}

export interface AttackCorrelation {
  id: string;
  correlation_id: string;
  alert_ids: string[];
  attack_chain: any;
  confidence: number;
  description?: string;
  created_at: string;
}
