import { useState, useEffect } from 'react';
import { AlertTriangle, Shield, Activity, Ban } from 'lucide-react';
import { supabase, Alert, SystemMetrics } from '../../lib/supabase';
import StatCard from '../StatCard';
import TrafficChart from '../TrafficChart';
import AttackPieChart from '../AttackPieChart';
import LiveFeed from '../LiveFeed';

export default function Overview() {
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();

    const alertsSubscription = supabase
      .channel('alerts-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'alerts' }, () => {
        loadAlerts();
      })
      .subscribe();

    const metricsSubscription = supabase
      .channel('metrics-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'system_metrics' }, () => {
        loadMetrics();
      })
      .subscribe();

    const interval = setInterval(loadData, 5000);

    return () => {
      alertsSubscription.unsubscribe();
      metricsSubscription.unsubscribe();
      clearInterval(interval);
    };
  }, []);

  const loadData = async () => {
    await Promise.all([loadMetrics(), loadAlerts()]);
    setLoading(false);
  };

  const loadMetrics = async () => {
    const { data } = await supabase
      .from('system_metrics')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (data) setMetrics(data);
  };

  const loadAlerts = async () => {
    const { data } = await supabase
      .from('alerts')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(100);

    if (data) setAlerts(data);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-slate-400">Loading...</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Security Overview</h1>
        <p className="text-slate-400 text-sm">Real-time threat monitoring and detection</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Critical Threats"
          value={metrics?.critical_threats || 0}
          icon={AlertTriangle}
          trend={{ value: 0, isPositive: false }}
          color="red"
        />
        <StatCard
          title="Active Alerts"
          value={metrics?.active_alerts || 0}
          icon={Shield}
          trend={{ value: 0, isPositive: false }}
          color="yellow"
        />
        <StatCard
          title="Packets/sec"
          value={Math.round(metrics?.packets_per_second || 0)}
          icon={Activity}
          trend={{ value: 0, isPositive: true }}
          color="blue"
        />
        <StatCard
          title="Blocked IPs"
          value={metrics?.blocked_ips || 0}
          icon={Ban}
          trend={{ value: 0, isPositive: true }}
          color="green"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <TrafficChart />
        </div>
        <div>
          <AttackPieChart alerts={alerts} />
        </div>
      </div>

      <LiveFeed alerts={alerts} />
    </div>
  );
}
