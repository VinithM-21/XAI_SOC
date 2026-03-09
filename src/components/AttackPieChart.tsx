import { Alert } from '../lib/supabase';

interface AttackPieChartProps {
  alerts: Alert[];
}

export default function AttackPieChart({ alerts }: AttackPieChartProps) {
  const attackCounts: { [key: string]: number } = {};

  alerts.forEach((alert) => {
    if (alert.attack_type !== 'Benign') {
      attackCounts[alert.attack_type] = (attackCounts[alert.attack_type] || 0) + 1;
    }
  });

  const total = Object.values(attackCounts).reduce((a, b) => a + b, 0);

  const colors = [
    'rgb(239, 68, 68)',
    'rgb(245, 158, 11)',
    'rgb(59, 130, 246)',
    'rgb(16, 185, 129)',
    'rgb(139, 92, 246)',
    'rgb(236, 72, 153)',
  ];

  const attackTypes = Object.entries(attackCounts).map(([type, count], index) => ({
    type,
    count,
    percentage: (count / total) * 100,
    color: colors[index % colors.length],
  }));

  let cumulativePercentage = 0;

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg p-5">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-white">Attack Distribution</h3>
        <p className="text-sm text-slate-400">By attack type</p>
      </div>

      {total === 0 ? (
        <div className="flex items-center justify-center h-48 text-slate-500 text-sm">
          No attacks detected
        </div>
      ) : (
        <>
          <div className="flex items-center justify-center mb-6">
            <svg viewBox="0 0 200 200" className="w-48 h-48">
              {attackTypes.map((attack, index) => {
                const angle = (attack.percentage / 100) * 360;
                const startAngle = (cumulativePercentage / 100) * 360 - 90;
                const endAngle = startAngle + angle;

                const x1 = 100 + 80 * Math.cos((startAngle * Math.PI) / 180);
                const y1 = 100 + 80 * Math.sin((startAngle * Math.PI) / 180);
                const x2 = 100 + 80 * Math.cos((endAngle * Math.PI) / 180);
                const y2 = 100 + 80 * Math.sin((endAngle * Math.PI) / 180);

                const largeArc = angle > 180 ? 1 : 0;

                const pathData = [
                  `M 100 100`,
                  `L ${x1} ${y1}`,
                  `A 80 80 0 ${largeArc} 1 ${x2} ${y2}`,
                  `Z`,
                ].join(' ');

                cumulativePercentage += attack.percentage;

                return (
                  <path
                    key={index}
                    d={pathData}
                    fill={attack.color}
                    stroke="rgb(15, 23, 42)"
                    strokeWidth="2"
                  />
                );
              })}
              <circle cx="100" cy="100" r="50" fill="rgb(15, 23, 42)" />
            </svg>
          </div>

          <div className="space-y-2">
            {attackTypes.map((attack, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded"
                    style={{ backgroundColor: attack.color }}
                  />
                  <span className="text-sm text-slate-300">{attack.type}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-white">{attack.count}</span>
                  <span className="text-xs text-slate-500">
                    ({attack.percentage.toFixed(1)}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
