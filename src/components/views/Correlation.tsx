import { useState, useEffect } from 'react';
import { supabase, Alert } from '../../lib/supabase';
import { GitMerge, Clock } from 'lucide-react';

interface CorrelatedEvent {
  id: string;
  timestamp: string;
  attack_type: string;
  severity: string;
  source_ip: string;
}

export default function Correlation() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [correlatedChains, setCorrelatedChains] = useState<{
    [key: string]: CorrelatedEvent[];
  }>({});

  useEffect(() => {
    loadAlerts();

    const subscription = supabase
      .channel('correlation-alerts')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'alerts' }, () => {
        loadAlerts();
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (alerts.length > 0) {
      identifyCorrelations();
    }
  }, [alerts]);

  const loadAlerts = async () => {
    const { data } = await supabase
      .from('alerts')
      .select('*')
      .order('timestamp', { ascending: true })
      .limit(200);

    if (data) setAlerts(data);
  };

  const identifyCorrelations = () => {
    const chains: { [key: string]: CorrelatedEvent[] } = {};
    const timeWindow = 5 * 60 * 1000;

    alerts.forEach((alert, index) => {
      if (alert.attack_type === 'Benign') return;

      const alertTime = new Date(alert.timestamp).getTime();

      const relatedAlerts = alerts.filter((otherAlert, otherIndex) => {
        if (otherIndex <= index || otherAlert.attack_type === 'Benign') return false;

        const otherTime = new Date(otherAlert.timestamp).getTime();
        const timeDiff = otherTime - alertTime;

        return (
          timeDiff > 0 &&
          timeDiff < timeWindow &&
          (otherAlert.source_ip === alert.source_ip ||
            otherAlert.destination_ip === alert.destination_ip)
        );
      });

      if (relatedAlerts.length > 0) {
        const chainKey = `${alert.source_ip}-${alertTime}`;
        chains[chainKey] = [
          {
            id: alert.id,
            timestamp: alert.timestamp,
            attack_type: alert.attack_type,
            severity: alert.severity,
            source_ip: alert.source_ip,
          },
          ...relatedAlerts.map((a) => ({
            id: a.id,
            timestamp: a.timestamp,
            attack_type: a.attack_type,
            severity: a.severity,
            source_ip: a.source_ip,
          })),
        ];
      }
    });

    setCorrelatedChains(chains);
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'Critical':
        return 'bg-red-500 border-red-500';
      case 'High':
        return 'bg-orange-500 border-orange-500';
      case 'Medium':
        return 'bg-yellow-500 border-yellow-500';
      default:
        return 'bg-blue-500 border-blue-500';
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Attack Correlation</h1>
        <p className="text-slate-400 text-sm">Multi-stage attack detection and timeline analysis</p>
      </div>

      {Object.keys(correlatedChains).length === 0 ? (
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-12 text-center">
          <GitMerge size={48} className="text-slate-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">No Correlations Detected</h3>
          <p className="text-slate-400 text-sm">
            Attack chains will appear here when related events are detected within a 5-minute window
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(correlatedChains).map(([chainKey, events]) => (
            <div
              key={chainKey}
              className="bg-slate-800 border border-slate-700 rounded-lg p-6"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-red-500/10 rounded-lg">
                  <GitMerge size={20} className="text-red-500" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">Multi-Stage Attack Chain</h3>
                  <p className="text-sm text-slate-400">
                    {events.length} correlated events from {events[0].source_ip}
                  </p>
                </div>
              </div>

              <div className="relative">
                <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-slate-700" />

                <div className="space-y-4">
                  {events.map((event, index) => (
                    <div key={event.id} className="relative flex items-start gap-4">
                      <div className="relative z-10 flex items-center justify-center">
                        <div
                          className={`w-12 h-12 rounded-full border-4 border-slate-900 flex items-center justify-center ${getSeverityColor(
                            event.severity
                          )}`}
                        >
                          <span className="text-white font-bold text-sm">{index + 1}</span>
                        </div>
                      </div>

                      <div className="flex-1 bg-slate-900 rounded-lg p-4 min-w-0">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="text-white font-semibold">{event.attack_type}</h4>
                            <div className="flex items-center gap-2 mt-1">
                              <Clock size={14} className="text-slate-500" />
                              <span className="text-xs text-slate-400">
                                {formatTimestamp(event.timestamp)}
                              </span>
                            </div>
                          </div>
                          <span
                            className={`px-2 py-1 text-xs rounded text-white ${getSeverityColor(
                              event.severity
                            )}`}
                          >
                            {event.severity}
                          </span>
                        </div>

                        <div className="text-sm text-slate-400">
                          Source: <span className="text-slate-300 font-mono">{event.source_ip}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 p-4 bg-red-500/5 border border-red-500/20 rounded-lg">
                <h4 className="text-sm font-semibold text-red-400 mb-2">Analysis</h4>
                <p className="text-sm text-slate-300">
                  This attack chain suggests a coordinated multi-stage intrusion attempt. The sequence
                  of {events[0].attack_type} followed by additional attack vectors indicates reconnaissance
                  and potential exploitation attempts. Immediate investigation and response recommended.
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
