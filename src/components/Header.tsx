import { Bell } from 'lucide-react';
import { useState, useEffect } from 'react';

interface HeaderProps {
  isOnline: boolean;
  alertCount: number;
}

export default function Header({ isOnline, alertCount }: HeaderProps) {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="bg-slate-900 border-b border-slate-800 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="relative">
              <div
                className={`w-2.5 h-2.5 rounded-full ${
                  isOnline ? 'bg-green-500' : 'bg-red-500'
                }`}
              />
              {isOnline && (
                <div className="absolute inset-0 w-2.5 h-2.5 rounded-full bg-green-500 animate-ping" />
              )}
            </div>
            <span className="text-sm font-medium text-slate-300">
              {isOnline ? 'System Online' : 'System Offline'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-right">
            <div className="text-lg font-semibold text-white font-mono">
              {formatTime(currentTime)}
            </div>
            <div className="text-xs text-slate-400">{formatDate(currentTime)}</div>
          </div>

          <button className="relative p-2 hover:bg-slate-800 rounded-lg transition-colors">
            <Bell size={20} className="text-slate-300" />
            {alertCount > 0 && (
              <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                {alertCount > 9 ? '9+' : alertCount}
              </div>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
