from supabase import create_client, Client
from config import SUPABASE_URL, SUPABASE_SERVICE_KEY
from datetime import datetime
from typing import Dict, List, Optional
import json

class DatabaseClient:
    def __init__(self):
        self.client: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)

    def insert_alert(self, alert_data: Dict) -> Optional[Dict]:
        try:
            result = self.client.table('alerts').insert(alert_data).execute()
            return result.data[0] if result.data else None
        except Exception as e:
            print(f"Error inserting alert: {e}")
            return None

    def get_alerts(self, limit: int = 100, status: Optional[str] = None) -> List[Dict]:
        try:
            query = self.client.table('alerts').select('*')
            if status:
                query = query.eq('status', status)
            result = query.order('timestamp', desc=True).limit(limit).execute()
            return result.data if result.data else []
        except Exception as e:
            print(f"Error fetching alerts: {e}")
            return []

    def update_alert_status(self, alert_id: str, status: str) -> bool:
        try:
            self.client.table('alerts').update({'status': status}).eq('id', alert_id).execute()
            return True
        except Exception as e:
            print(f"Error updating alert: {e}")
            return False

    def insert_traffic_log(self, traffic_data: Dict) -> Optional[Dict]:
        try:
            result = self.client.table('traffic_logs').insert(traffic_data).execute()
            return result.data[0] if result.data else None
        except Exception as e:
            print(f"Error inserting traffic log: {e}")
            return None

    def get_traffic_logs(self, limit: int = 1000) -> List[Dict]:
        try:
            result = self.client.table('traffic_logs').select('*').order('timestamp', desc=True).limit(limit).execute()
            return result.data if result.data else []
        except Exception as e:
            print(f"Error fetching traffic logs: {e}")
            return []

    def insert_system_metrics(self, metrics_data: Dict) -> Optional[Dict]:
        try:
            result = self.client.table('system_metrics').insert(metrics_data).execute()
            return result.data[0] if result.data else None
        except Exception as e:
            print(f"Error inserting system metrics: {e}")
            return None

    def get_latest_metrics(self) -> Optional[Dict]:
        try:
            result = self.client.table('system_metrics').select('*').order('timestamp', desc=True).limit(1).execute()
            return result.data[0] if result.data else None
        except Exception as e:
            print(f"Error fetching metrics: {e}")
            return None

    def insert_correlation(self, correlation_data: Dict) -> Optional[Dict]:
        try:
            result = self.client.table('attack_correlations').insert(correlation_data).execute()
            return result.data[0] if result.data else None
        except Exception as e:
            print(f"Error inserting correlation: {e}")
            return None

    def get_correlations(self, limit: int = 50) -> List[Dict]:
        try:
            result = self.client.table('attack_correlations').select('*').order('created_at', desc=True).limit(limit).execute()
            return result.data if result.data else []
        except Exception as e:
            print(f"Error fetching correlations: {e}")
            return []

    def get_attack_statistics(self, hours: int = 24) -> Dict:
        try:
            from datetime import timedelta
            cutoff = (datetime.utcnow() - timedelta(hours=hours)).isoformat()

            alerts = self.client.table('alerts').select('attack_type, severity').gte('timestamp', cutoff).execute()

            stats = {
                'total_alerts': len(alerts.data) if alerts.data else 0,
                'by_type': {},
                'by_severity': {},
                'critical_count': 0
            }

            if alerts.data:
                for alert in alerts.data:
                    attack_type = alert.get('attack_type', 'Unknown')
                    severity = alert.get('severity', 'Low')

                    stats['by_type'][attack_type] = stats['by_type'].get(attack_type, 0) + 1
                    stats['by_severity'][severity] = stats['by_severity'].get(severity, 0) + 1

                    if severity == 'Critical':
                        stats['critical_count'] += 1

            return stats
        except Exception as e:
            print(f"Error fetching statistics: {e}")
            return {'total_alerts': 0, 'by_type': {}, 'by_severity': {}, 'critical_count': 0}
