import { useState, useEffect } from 'react';
import { supabase, Alert } from '../../lib/supabase';
import { AlertTriangle, Filter, Search } from 'lucide-react';

export default function Alerts() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [filteredAlerts, setFilteredAlerts] = useState<Alert[]>([]);
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadAlerts();

    const subscription = supabase
      .channel('alerts-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'alerts' }, () => {
        loadAlerts();
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    filterAlerts();
  }, [alerts, selectedSeverity, selectedStatus, searchTerm]);

  const loadAlerts = async () => {
    const { data } = await supabase
      .from('alerts')
      .select('*')
      .order('timestamp', { ascending: false });

    if (data) setAlerts(data);
  };

  const filterAlerts = () => {
    let filtered = alerts;

    if (selectedSeverity !== 'all') {
      filtered = filtered.filter((alert) => alert.severity === selectedSeverity);
    }

    if (selectedStatus !== 'all') {
      filtered = filtered.filter((alert) => alert.status === selectedStatus);
    }

    if (searchTerm) {
      filtered = filtered.filter(
        (alert) =>
          alert.source_ip.includes(searchTerm) ||
          alert.destination_ip.includes(searchTerm) ||
          alert.attack_type.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredAlerts(filtered);
  };

  const updateAlertStatus = async (alertId: string, newStatus: string) => {
    await supabase.from('alerts').update({ status: newStatus }).eq('id', alertId);
    loadAlerts();
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'Critical':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'High':
        return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
      case 'Medium':
        return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      default:
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-red-500/10 text-red-500';
      case 'investigating':
        return 'bg-yellow-500/10 text-yellow-500';
      case 'resolved':
        return 'bg-green-500/10 text-green-500';
      case 'false_positive':
        return 'bg-gray-500/10 text-gray-500';
      default:
        return 'bg-blue-500/10 text-blue-500';
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Security Alerts</h1>
        <p className="text-slate-400 text-sm">Manage and investigate detected threats</p>
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-lg p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-slate-400" />
            <span className="text-sm text-slate-400">Filters:</span>
          </div>

          <select
            value={selectedSeverity}
            onChange={(e) => setSelectedSeverity(e.target.value)}
            className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white"
          >
            <option value="all">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="investigating">Investigating</option>
            <option value="resolved">Resolved</option>
            <option value="false_positive">False Positive</option>
          </select>

          <div className="flex-1 flex items-center gap-2 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2">
            <Search size={18} className="text-slate-400" />
            <input
              type="text"
              placeholder="Search by IP or attack type..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 bg-transparent text-sm text-white outline-none"
            />
          </div>

          <div className="text-sm text-slate-400">
            {filteredAlerts.length} of {alerts.length} alerts
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {filteredAlerts.map((alert) => (
          <div
            key={alert.id}
            className={`bg-slate-800 border rounded-lg p-5 hover:border-slate-600 transition-colors ${getSeverityColor(
              alert.severity
            )}`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-lg ${getSeverityColor(alert.severity)}`}>
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-lg font-semibold text-white">{alert.attack_type}</h3>
                    <span
                      className={`px-2 py-1 text-xs rounded border ${getSeverityColor(alert.severity)}`}
                    >
                      {alert.severity}
                    </span>
                    {alert.is_anomaly && (
                      <span className="px-2 py-1 text-xs rounded bg-purple-500/10 text-purple-500">
                        Anomaly
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-400">
                    {new Date(alert.timestamp).toLocaleString()}
                  </p>
                </div>
              </div>

              <select
                value={alert.status}
                onChange={(e) => updateAlertStatus(alert.id, e.target.value)}
                className={`px-3 py-1 rounded text-xs font-medium border-0 outline-none cursor-pointer ${getStatusColor(
                  alert.status
                )}`}
              >
                <option value="active">Active</option>
                <option value="investigating">Investigating</option>
                <option value="resolved">Resolved</option>
                <option value="false_positive">False Positive</option>
              </select>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
              <div>
                <span className="text-xs text-slate-500">Source IP</span>
                <p className="text-sm text-white font-mono">{alert.source_ip}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Destination IP</span>
                <p className="text-sm text-white font-mono">{alert.destination_ip}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Protocol</span>
                <p className="text-sm text-white">{alert.protocol}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Confidence</span>
                <p className="text-sm text-white">{(alert.confidence_score * 100).toFixed(1)}%</p>
              </div>
            </div>

            {alert.recommended_action && (
              <div className="bg-slate-900 rounded-lg p-3">
                <span className="text-xs text-slate-500 font-medium">Recommended Action:</span>
                <p className="text-sm text-slate-300 mt-1">{alert.recommended_action}</p>
              </div>
            )}
          </div>
        ))}

        {filteredAlerts.length === 0 && (
          <div className="text-center py-12 text-slate-500">No alerts found</div>
        )}
      </div>
    </div>
  );
}
