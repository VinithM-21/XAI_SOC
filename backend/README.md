# SOC Threat Detection Platform - Backend

## Overview
Python-based backend for AI-driven Security Operations Center with real-time threat detection, anomaly detection, and explainable AI.

## Features
- XGBoost classification for known attacks (DDoS, Port Scan, Botnet, Brute Force)
- Isolation Forest anomaly detection for zero-day threats
- SHAP explainability for model predictions
- Real-time packet capture using Scapy
- Telegram bot integration for instant alerts
- RESTful API with FastAPI
- Supabase database integration

## Setup Instructions

### 1. Install Dependencies
```bash
cd backend
pip install -r requirements.txt
```

### 2. Configure Environment
Copy `.env.example` to `.env` and fill in your credentials:
```bash
cp .env.example .env
```

Required environment variables:
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase service role key
- `TELEGRAM_BOT_TOKEN`: (Optional) Telegram bot token from @BotFather
- `TELEGRAM_CHAT_ID`: (Optional) Your Telegram chat ID

### 3. Train the ML Models
```bash
python ml_training.py
```

This will:
- Load or create a synthetic network intrusion dataset
- Train XGBoost classifier
- Train Isolation Forest anomaly detector
- Save models to `models/` directory

### 4. Start the API Server
```bash
python api.py
```

The API will be available at `http://localhost:8000`

### 5. Start Real-Time Packet Capture (Optional)
Send POST request to:
```bash
curl -X POST http://localhost:8000/api/capture/start
```

**Note:** Packet capture requires root/administrator privileges:
```bash
sudo python api.py
```

## API Endpoints

### Health Check
- `GET /api/health` - System status and statistics

### Threat Detection
- `POST /api/predict` - Predict threat from feature vector

### Alerts
- `GET /api/alerts` - Retrieve security alerts
- `PATCH /api/alerts/{alert_id}` - Update alert status

### Traffic
- `GET /api/traffic` - Retrieve network traffic logs

### Metrics
- `GET /api/metrics` - Get latest system metrics
- `GET /api/statistics` - Get attack statistics

### Correlations
- `GET /api/correlations` - Get correlated attack chains

### Packet Capture
- `POST /api/capture/start` - Start real-time packet capture
- `POST /api/capture/stop` - Stop packet capture

## Testing the System

### 1. Manual Prediction
```bash
curl -X POST http://localhost:8000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "flow_duration": 5.0,
    "total_fwd_packets": 100,
    "total_bwd_packets": 50,
    "flow_bytes_per_sec": 50000.0,
    "flow_packets_per_sec": 30.0,
    "source_ip": "192.168.1.100",
    "destination_ip": "10.0.0.1",
    "protocol": "TCP"
  }'
```

### 2. Simulate Attacks (for testing)
With packet capture running, perform controlled attacks:

**Port Scan:**
```bash
nmap -p 1-1000 localhost
```

**Traffic Generation:**
```bash
ping -f localhost
```

**Note:** Only perform these tests on your own systems or in authorized test environments.

## Architecture

### Components
1. **ml_training.py** - Model training pipeline
2. **anomaly_detection.py** - Isolation Forest anomaly detector
3. **packet_capture.py** - Real-time packet capture engine
4. **feature_extraction.py** - Flow-based feature extraction
5. **threat_detector.py** - Main threat detection engine with SHAP
6. **telegram_bot.py** - Telegram notification system
7. **database.py** - Supabase database client
8. **api.py** - FastAPI server

### Data Flow
1. Packets captured via Scapy
2. Converted to flow-based features
3. Features fed to XGBoost classifier and anomaly detector
4. SHAP generates explanations
5. Results stored in Supabase
6. Alerts sent via Telegram (if configured)
7. Dashboard consumes data via API

## Troubleshooting

### Permission Errors
Packet capture requires elevated privileges:
```bash
sudo python api.py
```

### Telegram Not Working
- Verify bot token from @BotFather
- Get chat ID by messaging bot and checking `https://api.telegram.org/bot<TOKEN>/getUpdates`
- Ensure environment variables are set correctly

### Model Not Found
Run training script first:
```bash
python ml_training.py
```

## Security Notes
- Never commit `.env` file with credentials
- Use service role key only on backend (never expose to frontend)
- Run packet capture only on authorized networks
- Implement proper authentication for production deployment
