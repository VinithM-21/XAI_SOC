# SOC Threat Detection Platform

A full-stack AI-driven Security Operations Center (SOC) platform for real-time network monitoring, machine learning-based attack detection, anomaly detection, and explainable AI analysis.

## Features

### Backend (Python)
- **Machine Learning**: XGBoost classification for known attacks (DDoS, Port Scan, Botnet, Brute Force)
- **Anomaly Detection**: Isolation Forest for detecting zero-day threats and unknown attack patterns
- **Explainable AI**: SHAP integration for understanding model decisions
- **Real-time Packet Capture**: Using Scapy for live network monitoring
- **Telegram Alerts**: Instant notifications for critical threats
- **RESTful API**: FastAPI server with comprehensive endpoints
- **Database**: Supabase PostgreSQL for persistence

### Frontend (React + TypeScript)
- **Overview Dashboard**: Real-time metrics, traffic charts, attack distribution, and live event feed
- **Traffic Monitor**: Network traffic analysis with protocol distribution
- **Alert Management**: Filter, sort, and manage security alerts with status tracking
- **Correlation Analysis**: Multi-stage attack chain detection and visualization
- **XAI Explainability**: SHAP feature importance visualization for AI decisions
- **Real-time Updates**: Live data synchronization with Supabase

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      React Dashboard                         │
│  (Overview, Traffic, Alerts, Correlation, XAI Views)        │
└─────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────┐
│                    Supabase Database                         │
│     (Alerts, Traffic Logs, Metrics, Correlations)          │
└─────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────┐
│                   Python Backend API                         │
│  (FastAPI, XGBoost, SHAP, Anomaly Detection)               │
└─────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────┐
│              Real-time Packet Capture                        │
│           (Scapy/PyShark Network Monitor)                   │
└─────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────┐
│                    Telegram Bot                              │
│              (Instant Alert Notifications)                   │
└─────────────────────────────────────────────────────────────┘
```

## Setup Instructions

### Prerequisites
- Node.js 18+ and npm
- Python 3.8+
- Supabase account
- (Optional) Telegram Bot Token

### 1. Database Setup

The Supabase database schema is already created with the following tables:
- `alerts` - Security threat detections
- `traffic_logs` - Network traffic data
- `system_metrics` - Performance metrics
- `attack_correlations` - Correlated attack chains

### 2. Backend Setup

```bash
cd backend

# Install Python dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Edit .env with your credentials:
# - SUPABASE_URL
# - SUPABASE_SERVICE_ROLE_KEY
# - TELEGRAM_BOT_TOKEN (optional)
# - TELEGRAM_CHAT_ID (optional)

# Train ML models
python ml_training.py

# Start the API server (requires root for packet capture)
sudo python api.py
```

The API will be available at `http://localhost:8000`

### 3. Frontend Setup

```bash
# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with:
# - VITE_SUPABASE_URL
# - VITE_SUPABASE_ANON_KEY

# Start development server
npm run dev
```

The dashboard will be available at `http://localhost:5173`

### 4. Start Packet Capture (Optional)

To enable real-time packet capture and threat detection:

```bash
# Using curl
curl -X POST http://localhost:8000/api/capture/start

# Or access from the dashboard (coming soon)
```

**Note**: Packet capture requires root/administrator privileges.

## Testing the System

### 1. Manual Threat Prediction

Test the API with a sample prediction:

```bash
curl -X POST http://localhost:8000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "flow_duration": 10.0,
    "total_fwd_packets": 150,
    "total_bwd_packets": 75,
    "flow_bytes_per_sec": 75000.0,
    "flow_packets_per_sec": 50.0,
    "fwd_packet_length_mean": 500.0,
    "bwd_packet_length_mean": 400.0,
    "flow_iat_mean": 100.0,
    "fwd_iat_mean": 80.0,
    "bwd_iat_mean": 120.0,
    "active_mean": 500.0,
    "idle_mean": 1000.0,
    "source_ip": "192.168.1.100",
    "destination_ip": "10.0.0.1",
    "protocol": "TCP"
  }'
```

### 2. Simulate Attacks (Controlled Environment Only)

With packet capture running, simulate attacks on localhost:

**Port Scan:**
```bash
nmap -p 1-1000 localhost
```

**Traffic Generation:**
```bash
ping -c 100 localhost
```

**Important**: Only perform these tests on your own systems or in authorized test environments.

### 3. Monitor Dashboard

Open the React dashboard and navigate through:
- **Overview**: See real-time statistics and charts
- **Traffic**: Monitor network packets
- **Alerts**: View and manage detected threats
- **Correlation**: Identify multi-stage attacks
- **XAI**: Understand AI decisions with SHAP explanations

## API Endpoints

### System
- `GET /api/health` - System health and status

### Detection
- `POST /api/predict` - Predict threat from features

### Alerts
- `GET /api/alerts` - Retrieve alerts
- `PATCH /api/alerts/{id}` - Update alert status

### Traffic
- `GET /api/traffic` - Retrieve traffic logs

### Metrics
- `GET /api/metrics` - Get system metrics
- `GET /api/statistics` - Get attack statistics

### Correlations
- `GET /api/correlations` - Get attack correlations

### Capture
- `POST /api/capture/start` - Start packet capture
- `POST /api/capture/stop` - Stop packet capture

## Telegram Integration

To enable Telegram alerts:

1. Create a bot with [@BotFather](https://t.me/botfather)
2. Get your chat ID by messaging your bot and visiting:
   ```
   https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getUpdates
   ```
3. Add credentials to backend `.env`:
   ```
   TELEGRAM_BOT_TOKEN=your_token_here
   TELEGRAM_CHAT_ID=your_chat_id_here
   ```

Alerts with severity "High" or "Critical" will be sent automatically.

## Security Considerations

- Use service role key only in backend (never expose to frontend)
- Run packet capture only on authorized networks
- Implement authentication for production deployment
- Never commit `.env` files with credentials
- Review and adjust RLS policies based on your security requirements

## Troubleshooting

### Backend Issues

**Permission Errors:**
```bash
# Packet capture requires elevated privileges
sudo python api.py
```

**Models Not Found:**
```bash
# Train models first
python ml_training.py
```

### Frontend Issues

**API Connection Errors:**
- Ensure backend is running on port 8000
- Check CORS configuration
- Verify Supabase credentials

**Real-time Updates Not Working:**
- Verify Supabase RLS policies
- Check browser console for errors
- Ensure Supabase URL and keys are correct

## Technology Stack

### Backend
- Python 3.8+
- FastAPI
- XGBoost
- Scikit-learn
- SHAP
- Scapy
- Python-telegram-bot
- Supabase Python Client

### Frontend
- React 18
- TypeScript
- Tailwind CSS
- Vite
- Supabase JS Client
- Lucide Icons

### Database
- Supabase (PostgreSQL)
- Row Level Security (RLS)
- Real-time Subscriptions

## License

MIT License - See LICENSE file for details

## Contributing

Contributions are welcome! Please read CONTRIBUTING.md for guidelines.

## Support

For issues and questions, please open a GitHub issue or contact the development team.
