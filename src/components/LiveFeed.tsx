import { Alert } from '../lib/supabase';
import { AlertTriangle, Shield, Activity } from 'lucide-react';

interface LiveFeedProps {
  alerts: Alert[];
}

export default function LiveFeed({ alerts }: LiveFeedProps) {
  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'Critical':
        return 'text-red-500 bg-red-500/10';
      case 'High':
        return 'text-orange-500 bg-orange-500/10';
      case 'Medium':
        return 'text-yellow-500 bg-yellow-500/10';
      default:
        return 'text-blue-500 bg-blue-500/10';
    }
  };

  const getIcon = (attackType: string) => {
    if (attackType === 'Benign') return Activity;
    if (attackType === 'Anomaly') return AlertTriangle;
    return Shield;
  };

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white">Live Event Feed</h3>
          <p className="text-sm text-slate-400">Real-time security events</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          <span className="text-sm text-slate-400">Live</span>
        </div>
      </div>

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {alerts.slice(0, 20).map((alert) => {
          const Icon = getIcon(alert.attack_type);
          return (
            <div
              key={alert.id}
              className="flex items-start gap-3 p-3 bg-slate-900 rounded-lg hover:bg-slate-700 transition-colors"
            >
              <div className={`p-2 rounded-lg ${getSeverityColor(alert.severity)}`}>
                <Icon size={16} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-medium text-white">{alert.attack_type}</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded ${getSeverityColor(alert.severity)}`}
                  >
                    {alert.severity}
                  </span>
                  {alert.is_anomaly && (
                    <span className="text-xs px-2 py-0.5 rounded bg-purple-500/10 text-purple-500">
                      Anomaly
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 truncate">
                  {alert.source_ip} → {alert.destination_ip} ({alert.protocol})
                </p>
              </div>
              <span className="text-xs text-slate-500 whitespace-nowrap">
                {formatTimestamp(alert.timestamp)}
              </span>
            </div>
          );
        })}
        {alerts.length === 0 && (
          <div className="text-center py-8 text-slate-500 text-sm">No events detected</div>
        )}
      </div>
    </div>
  );
}
