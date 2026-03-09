import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export default function TrafficChart() {
  const [data, setData] = useState<{ time: string; benign: number; malicious: number }[]>([]);

  useEffect(() => {
    loadChartData();
    const interval = setInterval(loadChartData, 10000);
    return () => clearInterval(interval);
  }, []);

  const loadChartData = async () => {
    const twentyFourHoursAgo = new Date();
    twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

    const { data: traffic } = await supabase
      .from('traffic_logs')
      .select('timestamp, is_malicious')
      .gte('timestamp', twentyFourHoursAgo.toISOString())
      .order('timestamp', { ascending: true });

    if (!traffic) return;

    const hourlyData: { [key: string]: { benign: number; malicious: number } } = {};

    traffic.forEach((log) => {
      const hour = new Date(log.timestamp).getHours();
      const key = `${hour}:00`;

      if (!hourlyData[key]) {
        hourlyData[key] = { benign: 0, malicious: 0 };
      }

      if (log.is_malicious) {
        hourlyData[key].malicious++;
      } else {
        hourlyData[key].benign++;
      }
    });

    const chartData = Object.entries(hourlyData).map(([time, counts]) => ({
      time,
      ...counts,
    }));

    setData(chartData);
  };

  const maxValue = Math.max(
    ...data.map((d) => Math.max(d.benign, d.malicious)),
    10
  );

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg p-5">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-white">Traffic Overview</h3>
        <p className="text-sm text-slate-400">24-hour traffic pattern</p>
      </div>

      <div className="flex items-end gap-1 h-48">
        {data.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
            No data available
          </div>
        ) : (
          data.slice(-24).map((point, index) => (
            <div key={index} className="flex-1 flex flex-col items-center gap-1">
              <div className="w-full flex flex-col gap-0.5 h-full justify-end">
                {point.malicious > 0 && (
                  <div
                    className="bg-red-500 rounded-t"
                    style={{
                      height: `${(point.malicious / maxValue) * 100}%`,
                    }}
                  />
                )}
                {point.benign > 0 && (
                  <div
                    className="bg-green-500 rounded-t"
                    style={{
                      height: `${(point.benign / maxValue) * 100}%`,
                    }}
                  />
                )}
              </div>
              {index % 4 === 0 && (
                <span className="text-xs text-slate-500">{point.time}</span>
              )}
            </div>
          ))
        )}
      </div>

      <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-slate-700">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-green-500 rounded" />
          <span className="text-sm text-slate-300">Benign</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-red-500 rounded" />
          <span className="text-sm text-slate-300">Malicious</span>
        </div>
      </div>
    </div>
  );
}
