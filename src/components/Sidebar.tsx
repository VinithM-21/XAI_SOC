import { Home, Activity, AlertTriangle, GitMerge, Brain, Settings } from 'lucide-react';

interface SidebarProps {
  collapsed: boolean;
  currentView: string;
  onViewChange: (view: string) => void;
  onToggle: () => void;
}

export default function Sidebar({ collapsed, currentView, onViewChange, onToggle }: SidebarProps) {
  const navItems = [
    { id: 'overview', label: 'Overview', icon: Home },
    { id: 'traffic', label: 'Traffic', icon: Activity },
    { id: 'alerts', label: 'Alerts', icon: AlertTriangle },
    { id: 'correlation', label: 'Correlation', icon: GitMerge },
    { id: 'xai', label: 'Explainability', icon: Brain },
  ];

  return (
    <div
      className={`${
        collapsed ? 'w-16' : 'w-56'
      } bg-slate-900 border-r border-slate-800 transition-all duration-300 flex flex-col`}
    >
      <div className="p-4 border-b border-slate-800">
        <button
          onClick={onToggle}
          className="w-full flex items-center justify-center text-white hover:bg-slate-800 rounded-lg p-2"
        >
          {collapsed ? (
            <div className="text-xl font-bold">S</div>
          ) : (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">SOC</span>
              </div>
              <span className="text-white font-semibold">Threat Detection</span>
            </div>
          )}
        </button>
      </div>

      <nav className="flex-1 p-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg mb-1 transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon size={20} />
              {!collapsed && <span className="text-sm font-medium">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      <div className="p-2 border-t border-slate-800">
        <button
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors`}
        >
          <Settings size={20} />
          {!collapsed && <span className="text-sm font-medium">Settings</span>}
        </button>
      </div>
    </div>
  );
}
