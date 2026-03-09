const API_BASE_URL = 'http://localhost:8000/api';

export const api = {
  async getHealth() {
    const response = await fetch(`${API_BASE_URL}/health`);
    return response.json();
  },

  async getAlerts(limit = 100, status?: string) {
    const params = new URLSearchParams({ limit: limit.toString() });
    if (status) params.append('status', status);
    const response = await fetch(`${API_BASE_URL}/alerts?${params}`);
    return response.json();
  },

  async updateAlert(alertId: string, status: string) {
    const response = await fetch(`${API_BASE_URL}/alerts/${alertId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    return response.json();
  },

  async getTraffic(limit = 1000) {
    const response = await fetch(`${API_BASE_URL}/traffic?limit=${limit}`);
    return response.json();
  },

  async getMetrics() {
    const response = await fetch(`${API_BASE_URL}/metrics`);
    return response.json();
  },

  async getStatistics(hours = 24) {
    const response = await fetch(`${API_BASE_URL}/statistics?hours=${hours}`);
    return response.json();
  },

  async getCorrelations(limit = 50) {
    const response = await fetch(`${API_BASE_URL}/correlations?limit=${limit}`);
    return response.json();
  },

  async startCapture() {
    const response = await fetch(`${API_BASE_URL}/capture/start`, {
      method: 'POST',
    });
    return response.json();
  },

  async stopCapture() {
    const response = await fetch(`${API_BASE_URL}/capture/stop`, {
      method: 'POST',
    });
    return response.json();
  },
};
