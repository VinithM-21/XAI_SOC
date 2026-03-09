from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, List, Optional
from datetime import datetime
import time
import psutil
import uvicorn

from threat_detector import ThreatDetector
from packet_capture import RealTimeProcessor
from telegram_bot import TelegramNotifier
from database import DatabaseClient

app = FastAPI(title="SOC Threat Detection API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

threat_detector = ThreatDetector()
telegram_notifier = TelegramNotifier()
db_client = DatabaseClient()
realtime_processor: Optional[RealTimeProcessor] = None

system_state = {
    'is_online': False,
    'start_time': None,
    'total_detections': 0,
    'last_detection': None
}

class PredictionRequest(BaseModel):
    flow_duration: float = 0.0
    total_fwd_packets: int = 0
    total_bwd_packets: int = 0
    flow_bytes_per_sec: float = 0.0
    flow_packets_per_sec: float = 0.0
    fwd_packet_length_mean: float = 0.0
    bwd_packet_length_mean: float = 0.0
    flow_iat_mean: float = 0.0
    fwd_iat_mean: float = 0.0
    bwd_iat_mean: float = 0.0
    active_mean: float = 0.0
    idle_mean: float = 0.0
    source_ip: str = "0.0.0.0"
    destination_ip: str = "0.0.0.0"
    protocol: str = "TCP"

class AlertUpdateRequest(BaseModel):
    status: str

@app.on_event("startup")
async def startup_event():
    print("Starting SOC Threat Detection API...")

    try:
        threat_detector.initialize()
        system_state['is_online'] = True
        system_state['start_time'] = datetime.utcnow()

        metrics_data = {
            'timestamp': datetime.utcnow().isoformat() + 'Z',
            'packets_per_second': 0,
            'critical_threats': 0,
            'active_alerts': 0,
            'blocked_ips': 0,
            'cpu_usage': psutil.cpu_percent(),
            'memory_usage': psutil.virtual_memory().percent,
            'model_latency': 0
        }
        db_client.insert_system_metrics(metrics_data)

        print("API started successfully")
    except Exception as e:
        print(f"Error during startup: {e}")
        system_state['is_online'] = False

def handle_detection(features: Dict):
    try:
        start_time = time.time()

        result = threat_detector.detect_threat(features)

        latency = (time.time() - start_time) * 1000

        packet_info = features.get('packet_info', {})
        source_ip = packet_info.get('src_ip', '0.0.0.0')
        destination_ip = packet_info.get('dst_ip', '0.0.0.0')
        protocol = packet_info.get('protocol', 'TCP')

        alert_data = {
            'timestamp': result['timestamp'],
            'attack_type': result['attack_type'],
            'severity': result['severity'],
            'source_ip': source_ip,
            'destination_ip': destination_ip,
            'protocol': protocol,
            'confidence_score': result['confidence_score'],
            'anomaly_score': result.get('anomaly_score'),
            'is_anomaly': result['is_anomaly'],
            'status': 'active',
            'shap_explanation': result['shap_explanation'],
            'recommended_action': result['recommended_action'],
            'telegram_notified': False
        }

        if result['attack_type'] != 'Benign':
            inserted_alert = db_client.insert_alert(alert_data)

            if inserted_alert and telegram_notifier.send_alert(alert_data):
                db_client.update_alert_status(inserted_alert['id'], 'active')
                alert_data['telegram_notified'] = True

            system_state['total_detections'] += 1
            system_state['last_detection'] = result['timestamp']

        traffic_data = {
            'timestamp': result['timestamp'],
            'source_ip': source_ip,
            'destination_ip': destination_ip,
            'source_port': packet_info.get('src_port', 0),
            'destination_port': packet_info.get('dst_port', 0),
            'protocol': protocol,
            'packet_length': packet_info.get('length', 0),
            'flow_duration': features.get('flow_duration', 0),
            'flags': ','.join(packet_info.get('flags', set())),
            'features': features,
            'is_malicious': result['attack_type'] != 'Benign'
        }
        db_client.insert_traffic_log(traffic_data)

        stats = db_client.get_attack_statistics(hours=1)

        metrics_data = {
            'timestamp': result['timestamp'],
            'packets_per_second': realtime_processor.get_stats()['packets_per_second'] if realtime_processor else 0,
            'critical_threats': stats.get('by_severity', {}).get('Critical', 0),
            'active_alerts': len(db_client.get_alerts(status='active')),
            'blocked_ips': 0,
            'cpu_usage': psutil.cpu_percent(),
            'memory_usage': psutil.virtual_memory().percent,
            'model_latency': latency
        }
        db_client.insert_system_metrics(metrics_data)

        print(f"Detected: {result['attack_type']} ({result['severity']}) - {source_ip} -> {destination_ip}")

    except Exception as e:
        print(f"Error handling detection: {e}")

@app.post("/api/predict")
async def predict_threat(request: PredictionRequest):
    if not system_state['is_online']:
        raise HTTPException(status_code=503, detail="System not initialized")

    try:
        features = request.dict()

        result = threat_detector.detect_threat(features)

        alert_data = {
            'timestamp': result['timestamp'],
            'attack_type': result['attack_type'],
            'severity': result['severity'],
            'source_ip': request.source_ip,
            'destination_ip': request.destination_ip,
            'protocol': request.protocol,
            'confidence_score': result['confidence_score'],
            'anomaly_score': result.get('anomaly_score'),
            'is_anomaly': result['is_anomaly'],
            'status': 'active',
            'shap_explanation': result['shap_explanation'],
            'recommended_action': result['recommended_action'],
            'telegram_notified': False
        }

        if result['attack_type'] != 'Benign':
            db_client.insert_alert(alert_data)

        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/alerts")
async def get_alerts(limit: int = 100, status: Optional[str] = None):
    try:
        alerts = db_client.get_alerts(limit=limit, status=status)
        return {"alerts": alerts, "count": len(alerts)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.patch("/api/alerts/{alert_id}")
async def update_alert(alert_id: str, request: AlertUpdateRequest):
    try:
        success = db_client.update_alert_status(alert_id, request.status)
        if success:
            return {"message": "Alert updated successfully", "alert_id": alert_id}
        else:
            raise HTTPException(status_code=404, detail="Alert not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/traffic")
async def get_traffic(limit: int = 1000):
    try:
        traffic_logs = db_client.get_traffic_logs(limit=limit)
        return {"traffic": traffic_logs, "count": len(traffic_logs)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/metrics")
async def get_metrics():
    try:
        latest_metrics = db_client.get_latest_metrics()
        return latest_metrics or {}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/statistics")
async def get_statistics(hours: int = 24):
    try:
        stats = db_client.get_attack_statistics(hours=hours)
        return stats
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/correlations")
async def get_correlations(limit: int = 50):
    try:
        correlations = db_client.get_correlations(limit=limit)
        return {"correlations": correlations, "count": len(correlations)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/health")
async def health_check():
    return {
        "status": "online" if system_state['is_online'] else "offline",
        "start_time": system_state['start_time'].isoformat() + 'Z' if system_state['start_time'] else None,
        "total_detections": system_state['total_detections'],
        "last_detection": system_state['last_detection'],
        "capture_stats": realtime_processor.get_stats() if realtime_processor else None,
        "telegram_enabled": telegram_notifier.is_enabled
    }

@app.post("/api/capture/start")
async def start_capture():
    global realtime_processor

    if realtime_processor and realtime_processor.is_running:
        return {"message": "Capture already running"}

    try:
        realtime_processor = RealTimeProcessor(detection_callback=handle_detection)
        realtime_processor.start()
        return {"message": "Packet capture started successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to start capture: {str(e)}")

@app.post("/api/capture/stop")
async def stop_capture():
    global realtime_processor

    if not realtime_processor or not realtime_processor.is_running:
        return {"message": "Capture not running"}

    try:
        realtime_processor.stop()
        return {"message": "Packet capture stopped successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to stop capture: {str(e)}")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
