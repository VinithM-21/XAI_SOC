import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Overview from './components/views/Overview';
import Traffic from './components/views/Traffic';
import Alerts from './components/views/Alerts';
import Correlation from './components/views/Correlation';
import XAI from './components/views/XAI';
import { supabase } from './lib/supabase';

function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [currentView, setCurrentView] = useState('overview');
  const [isOnline, setIsOnline] = useState(true);
  const [alertCount, setAlertCount] = useState(0);

  useEffect(() => {
    checkSystemStatus();
    loadAlertCount();

    const interval = setInterval(() => {
      checkSystemStatus();
      loadAlertCount();
    }, 5000);

    const subscription = supabase
      .channel('alert-notifications')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'alerts' }, () => {
        loadAlertCount();
      })
      .subscribe();

    return () => {
      clearInterval(interval);
      subscription.unsubscribe();
    };
  }, []);

  const checkSystemStatus = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/health');
      const data = await response.json();
      setIsOnline(data.status === 'online');
    } catch (error) {
      setIsOnline(false);
    }
  };

  const loadAlertCount = async () => {
    const { data } = await supabase
      .from('alerts')
      .select('id', { count: 'exact' })
      .eq('status', 'active');

    if (data) {
      setAlertCount(data.length);
    }
  };

  const renderView = () => {
    switch (currentView) {
      case 'overview':
        return <Overview />;
      case 'traffic':
        return <Traffic />;
      case 'alerts':
        return <Alerts />;
      case 'correlation':
        return <Correlation />;
      case 'xai':
        return <XAI />;
      default:
        return <Overview />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-white">
      <Sidebar
        collapsed={sidebarCollapsed}
        currentView={currentView}
        onViewChange={setCurrentView}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header isOnline={isOnline} alertCount={alertCount} />
        <main className="flex-1 overflow-y-auto">{renderView()}</main>
      </div>
    </div>
  );
}

export default App;
