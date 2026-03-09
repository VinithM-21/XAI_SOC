import { useState, useEffect } from 'react';
import { supabase, Alert } from '../../lib/supabase';
import { Brain, Info } from 'lucide-react';

export default function XAI() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);

  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    const { data } = await supabase
      .from('alerts')
      .select('*')
      .not('shap_explanation', 'is', null)
      .order('timestamp', { ascending: false })
      .limit(50);

    if (data) {
      setAlerts(data);
      if (data.length > 0 && !selectedAlert) {
        setSelectedAlert(data[0]);
      }
    }
  };

  const formatFeatureName = (name: string) => {
    return name
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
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

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Explainable AI (XAI)</h1>
        <p className="text-slate-400 text-sm">
          Understand why the AI classified traffic as malicious
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 bg-slate-800 border border-slate-700 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-white mb-3">Recent Detections</h3>
          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {alerts.map((alert) => (
              <button
                key={alert.id}
                onClick={() => setSelectedAlert(alert)}
                className={`w-full text-left p-3 rounded-lg transition-colors ${
                  selectedAlert?.id === alert.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">{alert.attack_type}</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded ${getSeverityColor(alert.severity)}`}
                  >
                    {alert.severity}
                  </span>
                </div>
                <div className="text-xs opacity-75">
                  {new Date(alert.timestamp).toLocaleTimeString()}
                </div>
              </button>
            ))}
            {alerts.length === 0 && (
              <div className="text-center py-8 text-slate-500 text-sm">
                No detections with explanations
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          {selectedAlert ? (
            <>
              <div className="bg-slate-800 border border-slate-700 rounded-lg p-6">
                <div className="flex items-start gap-4 mb-4">
                  <div className={`p-3 rounded-lg ${getSeverityColor(selectedAlert.severity)}`}>
                    <Brain size={24} />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-white mb-1">
                      {selectedAlert.attack_type}
                    </h3>
                    <p className="text-sm text-slate-400">
                      Detected at {formatTimestamp(selectedAlert.timestamp)}
                    </p>
                    <div className="flex items-center gap-4 mt-3">
                      <div>
                        <span className="text-xs text-slate-500">Confidence</span>
                        <p className="text-lg font-semibold text-white">
                          {(selectedAlert.confidence_score * 100).toFixed(1)}%
                        </p>
                      </div>
                      <div>
                        <span className="text-xs text-slate-500">Severity</span>
                        <p
                          className={`text-lg font-semibold ${
                            getSeverityColor(selectedAlert.severity).split(' ')[0]
                          }`}
                        >
                          {selectedAlert.severity}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 p-4 bg-slate-900 rounded-lg">
                  <div>
                    <span className="text-xs text-slate-500">Source IP</span>
                    <p className="text-sm text-white font-mono">{selectedAlert.source_ip}</p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Destination IP</span>
                    <p className="text-sm text-white font-mono">{selectedAlert.destination_ip}</p>
                  </div>
                </div>
              </div>

              {selectedAlert.shap_explanation?.top_features && (
                <div className="bg-slate-800 border border-slate-700 rounded-lg p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Info size={20} className="text-blue-400" />
                    <h3 className="text-lg font-semibold text-white">
                      Top Contributing Features
                    </h3>
                  </div>
                  <p className="text-sm text-slate-400 mb-6">
                    These features had the most influence on the AI's decision to classify this
                    traffic as malicious. Positive values increase malicious probability, negative
                    values decrease it.
                  </p>

                  <div className="space-y-4">
                    {Object.entries(selectedAlert.shap_explanation.top_features).map(
                      ([feature, data]: [string, any], index) => {
                        const shapValue = data.shap_value;
                        const featureValue = data.feature_value;
                        const isPositive = shapValue > 0;
                        const maxShap = Math.max(
                          ...Object.values(selectedAlert.shap_explanation.top_features).map(
                            (d: any) => Math.abs(d.shap_value)
                          )
                        );
                        const percentage = (Math.abs(shapValue) / maxShap) * 100;

                        return (
                          <div key={feature} className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium text-white">
                                {index + 1}. {formatFeatureName(feature)}
                              </span>
                              <span className="text-xs text-slate-400">
                                Value: {featureValue.toFixed(2)}
                              </span>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="flex-1 h-8 bg-slate-900 rounded-lg overflow-hidden">
                                <div
                                  className={`h-full ${
                                    isPositive ? 'bg-red-500' : 'bg-green-500'
                                  } transition-all duration-500`}
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                              <span
                                className={`text-sm font-bold ${
                                  isPositive ? 'text-red-500' : 'text-green-500'
                                }`}
                              >
                                {isPositive ? '+' : ''}
                                {shapValue.toFixed(4)}
                              </span>
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              )}

              {selectedAlert.recommended_action && (
                <div className="bg-slate-800 border border-slate-700 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-white mb-3">Recommended Action</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {selectedAlert.recommended_action}
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="bg-slate-800 border border-slate-700 rounded-lg p-12 text-center">
              <Brain size={48} className="text-slate-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">No Detection Selected</h3>
              <p className="text-slate-400 text-sm">
                Select a detection from the list to view its AI explanation
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
