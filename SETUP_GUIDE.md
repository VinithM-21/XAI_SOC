# SOC Threat Detection Platform - Quick Start Guide

## Overview

This platform provides real-time network threat detection using AI-powered analysis, anomaly detection, and explainable AI. The system automatically detects attacks including DDoS, Port Scans, Botnets, Brute Force attempts, and unknown zero-day threats.

## What's Included

### Backend Components
- **ML Training Pipeline**: XGBoost classifier + Isolation Forest anomaly detector
- **Real-time Packet Capture**: Scapy-based network monitoring
- **SHAP Explainability**: Understand why the AI classified traffic as malicious
- **Telegram Alerts**: Instant notifications for critical threats
- **FastAPI Server**: RESTful API with comprehensive endpoints
- **Supabase Integration**: PostgreSQL database with real-time capabilities

### Frontend Components
- **Overview Dashboard**: Real-time metrics, charts, and live event feed
- **Traffic Monitor**: Network packet analysis and statistics
- **Alert Management**: Filter, sort, and track security alerts
- **Correlation View**: Multi-stage attack chain detection
- **XAI View**: SHAP feature importance visualizations

## Quick Start

### Step 1: Configure Environment Variables

**Frontend (.env):**
```bash
# Copy the example file
cp .env.example .env

# Add your Supabase credentials (already configured)
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

**Backend (backend/.env):**
```bash
# Copy the example file
cd backend
cp .env.example .env

# Add your credentials
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Optional: For Telegram alerts
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_CHAT_ID=your_chat_id
```

### Step 2: Install Dependencies

**Backend:**
```bash
cd backend
pip install -r requirements.txt
```

**Frontend:**
```bash
npm install
```

### Step 3: Train ML Models

```bash
cd backend
python ml_training.py
```

This will:
- Create a synthetic network intrusion dataset (or load your own)
- Train the XGBoost classifier for known attacks
- Train the Isolation Forest for anomaly detection
- Save all models to the `models/` directory

Expected output:
```
Model Accuracy: 0.95+
✓ Training completed successfully!
```

### Step 4: Start the Backend

```bash
# From backend directory
python api.py

# Or with root privileges for packet capture:
sudo python api.py
```

The API will be available at `http://localhost:8000`

You can verify it's running:
```bash
curl http://localhost:8000/api/health
```

### Step 5: Start the Frontend

```bash
# From project root
npm run dev
```

The dashboard will be available at `http://localhost:5173`

### Step 6: Start Packet Capture (Optional)

To enable real-time network monitoring:

```bash
curl -X POST http://localhost:8000/api/capture/start
```

**Important**: Packet capture requires root/administrator privileges.

## Testing the System

### Option 1: Manual API Testing

Send a prediction request to test the ML model:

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

### Option 2: Simulate Attacks (Controlled Environment Only)

With packet capture running, you can simulate attacks:

**Port Scan:**
```bash
nmap -p 1-1000 localhost
```

**Ping Flood:**
```bash
ping -c 100 localhost
```

**Important**: Only perform these tests on systems you own or have authorization to test.

### Option 3: Use the Dashboard

1. Open the dashboard at `http://localhost:5173`
2. Navigate through the different views:
   - **Overview**: See real-time statistics
   - **Traffic**: Monitor network packets
   - **Alerts**: Manage detected threats
   - **Correlation**: View attack chains
   - **XAI**: Understand AI decisions

## Understanding the Dashboard

### Overview View
- **Stat Cards**: Critical threats, active alerts, packets/sec, blocked IPs
- **Traffic Chart**: 24-hour visualization of benign vs malicious traffic
- **Attack Distribution**: Pie chart showing attack type breakdown
- **Live Feed**: Real-time scrolling list of detected events

### Traffic View
- **Statistics**: Total packets, malicious/benign ratio, protocol distribution
- **Traffic Table**: Detailed view of recent network packets with source/destination IPs

### Alerts View
- **Filters**: Filter by severity (Critical, High, Medium, Low) and status
- **Search**: Find alerts by IP address or attack type
- **Status Management**: Update alert status (Active, Investigating, Resolved, False Positive)
- **Recommended Actions**: AI-generated response recommendations

### Correlation View
- **Attack Chains**: Visualizes multi-stage attacks within 5-minute windows
- **Timeline**: Shows progression of correlated events
- **Analysis**: Provides insights into attack patterns

### XAI View
- **SHAP Explanations**: Shows which features influenced the AI's decision
- **Feature Importance**: Bar charts displaying positive/negative contributions
- **Understanding**: Helps security analysts understand model predictions

## Telegram Integration Setup

1. **Create a Bot:**
   - Message [@BotFather](https://t.me/botfather) on Telegram
   - Send `/newbot` and follow instructions
   - Copy the bot token

2. **Get Your Chat ID:**
   - Message your new bot
   - Visit: `https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getUpdates`
   - Find your `chat.id` in the response

3. **Configure Backend:**
   ```bash
   # In backend/.env
   TELEGRAM_BOT_TOKEN=123456789:ABCdefGHIjklMNOpqrsTUVwxyz
   TELEGRAM_CHAT_ID=987654321
   ```

4. **Restart Backend:**
   ```bash
   python api.py
   ```

Alerts with "High" or "Critical" severity will now be sent to Telegram automatically.

## Architecture Flow

```
User's Network
      ↓
Packet Capture (Scapy)
      ↓
Feature Extraction
      ↓
ML Model (XGBoost + Isolation Forest)
      ↓
SHAP Explainability
      ↓
├─→ Supabase Database
│        ↓
│   React Dashboard (Real-time Updates)
│
└─→ Telegram Bot (Critical Alerts)
```

## Troubleshooting

### "Permission Denied" on Packet Capture
**Solution**: Run the backend with sudo
```bash
sudo python api.py
```

### "Model files not found"
**Solution**: Train the models first
```bash
python ml_training.py
```

### Dashboard shows "System Offline"
**Solution**: Ensure the backend is running on port 8000
```bash
# Check if backend is running
curl http://localhost:8000/api/health
```

### Real-time updates not working
**Solution**: Verify Supabase configuration
- Check that VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set correctly
- Ensure RLS policies are enabled (already configured)

### Telegram alerts not sending
**Solution**: Verify Telegram configuration
- Test bot token: `https://api.telegram.org/bot<TOKEN>/getMe`
- Verify chat ID is correct
- Check backend logs for errors

## Security Notes

- **Never commit `.env` files** with real credentials
- **Use service role key only in backend** (never expose to frontend)
- **Run packet capture only on authorized networks**
- **Implement authentication** for production deployment
- **Review RLS policies** based on your security requirements

## Dataset Notes

The system ships with synthetic dataset generation for demonstration. For production use:

1. Replace with real network intrusion dataset (e.g., CICIDS2017, NSL-KDD)
2. Place CSV file at `backend/data/network_intrusion.csv`
3. Ensure it has proper feature columns and a "Label" column
4. Retrain models: `python ml_training.py`

## Performance Optimization

- **Database**: Add indexes on frequently queried columns
- **ML Models**: Adjust model parameters in `ml_training.py`
- **Packet Capture**: Adjust filter strings to reduce noise
- **Real-time Updates**: Configure Supabase subscription frequency

## Next Steps

1. **Train with Real Data**: Replace synthetic dataset with real network traffic
2. **Tune ML Models**: Adjust hyperparameters for better accuracy
3. **Add Authentication**: Implement user authentication for production
4. **Deploy**: Host backend and frontend on production servers
5. **Scale**: Add load balancing and horizontal scaling as needed

## Support

- Check `README.md` for detailed documentation
- Review `backend/README.md` for backend-specific details
- Open GitHub issues for bugs or feature requests
- Consult SHAP documentation for advanced XAI features

## License

MIT License - See LICENSE file for details
