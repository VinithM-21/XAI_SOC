import { useState, useEffect } from 'react';
import { supabase, TrafficLog } from '../../lib/supabase';
import { Activity, ArrowRight } from 'lucide-react';

export default function Traffic() {
  const [traffic, setTraffic] = useState<TrafficLog[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    malicious: 0,
    benign: 0,
    protocols: {} as { [key: string]: number },
  });

  useEffect(() => {
    loadTraffic();

    const subscription = supabase
      .channel('traffic-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'traffic_logs' }, () => {
        loadTraffic();
      })
      .subscribe();

    const interval = setInterval(loadTraffic, 3000);

    return () => {
      subscription.unsubscribe();
      clearInterval(interval);
    };
  }, []);

  const loadTraffic = async () => {
    const { data } = await supabase
      .from('traffic_logs')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(500);

    if (data) {
      setTraffic(data);
      calculateStats(data);
    }
  };

  const calculateStats = (logs: TrafficLog[]) => {
    const protocols: { [key: string]: number } = {};
    let malicious = 0;
    let benign = 0;

    logs.forEach((log) => {
      protocols[log.protocol] = (protocols[log.protocol] || 0) + 1;
      if (log.is_malicious) {
        malicious++;
      } else {
        benign++;
      }
    });

    setStats({
      total: logs.length,
      malicious,
      benign,
      protocols,
    });
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Network Traffic</h1>
        <p className="text-slate-400 text-sm">Real-time packet capture and analysis</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-400 text-sm">Total Packets</span>
            <Activity size={20} className="text-blue-500" />
          </div>
          <div className="text-3xl font-bold text-white">{stats.total}</div>
        </div>

        <div className="bg-slate-800 border border-slate-700 rounded-lg p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-400 text-sm">Malicious</span>
            <div className="w-3 h-3 bg-red-500 rounded-full" />
          </div>
          <div className="text-3xl font-bold text-white">{stats.malicious}</div>
          <div className="text-xs text-slate-500 mt-1">
            {stats.total > 0 ? ((stats.malicious / stats.total) * 100).toFixed(1) : 0}%
          </div>
        </div>

        <div className="bg-slate-800 border border-slate-700 rounded-lg p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-400 text-sm">Benign</span>
            <div className="w-3 h-3 bg-green-500 rounded-full" />
          </div>
          <div className="text-3xl font-bold text-white">{stats.benign}</div>
          <div className="text-xs text-slate-500 mt-1">
            {stats.total > 0 ? ((stats.benign / stats.total) * 100).toFixed(1) : 0}%
          </div>
        </div>

        <div className="bg-slate-800 border border-slate-700 rounded-lg p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-400 text-sm">Protocols</span>
          </div>
          <div className="space-y-1">
            {Object.entries(stats.protocols)
              .slice(0, 3)
              .map(([protocol, count]) => (
                <div key={protocol} className="flex items-center justify-between text-sm">
                  <span className="text-slate-300">{protocol}</span>
                  <span className="text-white font-medium">{count}</span>
                </div>
              ))}
          </div>
        </div>
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-lg p-5">
        <h3 className="text-lg font-semibold text-white mb-4">Recent Traffic</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-xs text-slate-400 border-b border-slate-700">
                <th className="pb-3 font-medium">Timestamp</th>
                <th className="pb-3 font-medium">Source</th>
                <th className="pb-3 font-medium"></th>
                <th className="pb-3 font-medium">Destination</th>
                <th className="pb-3 font-medium">Protocol</th>
                <th className="pb-3 font-medium">Size</th>
                <th className="pb-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {traffic.slice(0, 50).map((log) => (
                <tr key={log.id} className="border-b border-slate-800 hover:bg-slate-700/50">
                  <td className="py-3 text-slate-400">{formatTimestamp(log.timestamp)}</td>
                  <td className="py-3 text-slate-300 font-mono text-xs">
                    {log.source_ip}
                    {log.source_port && `:${log.source_port}`}
                  </td>
                  <td className="py-3 text-slate-500">
                    <ArrowRight size={16} />
                  </td>
                  <td className="py-3 text-slate-300 font-mono text-xs">
                    {log.destination_ip}
                    {log.destination_port && `:${log.destination_port}`}
                  </td>
                  <td className="py-3 text-slate-400">{log.protocol}</td>
                  <td className="py-3 text-slate-400">{log.packet_length || 0} B</td>
                  <td className="py-3">
                    {log.is_malicious ? (
                      <span className="inline-block px-2 py-1 text-xs rounded bg-red-500/10 text-red-500">
                        Malicious
                      </span>
                    ) : (
                      <span className="inline-block px-2 py-1 text-xs rounded bg-green-500/10 text-green-500">
                        Benign
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {traffic.length === 0 && (
            <div className="text-center py-8 text-slate-500 text-sm">No traffic data available</div>
          )}
        </div>
      </div>
    </div>
  );
}
