# SOC Threat Detection Platform - Project Structure

## Overview

This document provides a complete overview of the project structure, file organization, and component relationships.

## Directory Structure

```
project/
├── backend/                          # Python backend
│   ├── requirements.txt             # Python dependencies
│   ├── .env.example                 # Environment variables template
│   ├── README.md                    # Backend documentation
│   ├── config.py                    # Configuration management
│   ├── database.py                  # Supabase database client
│   ├── ml_training.py              # ML model training pipeline
│   ├── anomaly_detection.py        # Isolation Forest anomaly detector
│   ├── feature_extraction.py       # Network flow feature extraction
│   ├── packet_capture.py           # Real-time packet capture engine
│   ├── threat_detector.py          # Main threat detection engine
│   ├── telegram_bot.py             # Telegram notification system
│   ├── api.py                      # FastAPI server
│   ├── models/                     # Trained ML models (generated)
│   │   ├── xgboost_model.pkl
│   │   ├── label_encoder.pkl
│   │   ├── scaler.pkl
│   │   ├── anomaly_detector.pkl
│   │   └── feature_info.pkl
│   └── data/                       # Training datasets (optional)
│       └── network_intrusion.csv
│
├── src/                            # React frontend
│   ├── lib/                        # Utility libraries
│   │   ├── supabase.ts            # Supabase client and types
│   │   └── api.ts                 # Backend API client
│   ├── components/                 # React components
│   │   ├── Sidebar.tsx            # Navigation sidebar
│   │   ├── Header.tsx             # Dashboard header
│   │   ├── StatCard.tsx           # Metric stat card
│   │   ├── TrafficChart.tsx       # Traffic visualization chart
│   │   ├── AttackPieChart.tsx     # Attack distribution chart
│   │   ├── LiveFeed.tsx           # Real-time event feed
│   │   └── views/                 # Main view components
│   │       ├── Overview.tsx       # Overview dashboard
│   │       ├── Traffic.tsx        # Traffic monitoring
│   │       ├── Alerts.tsx         # Alert management
│   │       ├── Correlation.tsx    # Attack correlation
│   │       └── XAI.tsx            # Explainable AI view
│   ├── App.tsx                    # Main application component
│   ├── main.tsx                   # Application entry point
│   ├── index.css                  # Global styles
│   └── vite-env.d.ts             # TypeScript definitions
│
├── dist/                          # Production build (generated)
├── node_modules/                  # Node dependencies (generated)
│
├── .env.example                   # Frontend environment template
├── package.json                   # Node.js dependencies
├── vite.config.ts                # Vite configuration
├── tailwind.config.js            # Tailwind CSS configuration
├── tsconfig.json                 # TypeScript configuration
├── eslint.config.js              # ESLint configuration
├── README.md                     # Main project documentation
├── SETUP_GUIDE.md                # Quick start guide
└── PROJECT_STRUCTURE.md          # This file
```

## Component Relationships

### Backend Flow

```
api.py (FastAPI Server)
    ↓
├── threat_detector.py (Main Detection Engine)
│   ├── ml_training.py (XGBoost Model)
│   ├── anomaly_detection.py (Isolation Forest)
│   └── SHAP Explainability
│
├── packet_capture.py (Network Monitoring)
│   └── feature_extraction.py (Flow Features)
│
├── database.py (Supabase Client)
│   └── Stores: alerts, traffic_logs, metrics
│
└── telegram_bot.py (Alert Notifications)
```

### Frontend Flow

```
App.tsx (Main Component)
    ↓
├── Sidebar.tsx (Navigation)
├── Header.tsx (Status Bar)
│
└── Views
    ├── Overview.tsx
    │   ├── StatCard.tsx
    │   ├── TrafficChart.tsx
    │   ├── AttackPieChart.tsx
    │   └── LiveFeed.tsx
    │
    ├── Traffic.tsx
    ├── Alerts.tsx
    ├── Correlation.tsx
    └── XAI.tsx

All views use:
    ├── lib/supabase.ts (Database Access)
    └── lib/api.ts (Backend API)
```

## File Descriptions

### Backend Files

#### Core Files

**config.py**
- Configuration management
- Environment variable loading
- Model paths and constants
- Severity thresholds

**database.py**
- Supabase client wrapper
- CRUD operations for alerts, traffic logs, metrics
- Attack statistics queries
- Correlation management

**api.py**
- FastAPI server
- RESTful API endpoints
- Real-time packet capture control
- Health monitoring
- Background task management

#### ML and Detection

**ml_training.py**
- XGBoost classifier training
- Synthetic dataset generation
- Model evaluation and metrics
- Model serialization

**anomaly_detection.py**
- Isolation Forest implementation
- Anomaly scoring
- Zero-day threat detection
- Model persistence

**threat_detector.py**
- Main detection pipeline
- Feature preprocessing
- XGBoost + Anomaly detection
- SHAP explainability generation
- Severity determination
- Action recommendations

#### Network Monitoring

**packet_capture.py**
- Scapy-based packet capture
- Real-time packet queue management
- Network interface monitoring
- Capture statistics

**feature_extraction.py**
- Flow-based feature extraction
- Packet aggregation
- Statistical feature computation
- Protocol parsing

#### Alerting

**telegram_bot.py**
- Telegram Bot API integration
- Alert message formatting
- Severity-based filtering
- Async message delivery

### Frontend Files

#### Core Application

**App.tsx**
- Main application component
- View routing logic
- System status monitoring
- Alert count tracking
- Sidebar state management

**main.tsx**
- Application entry point
- React root rendering

#### Utilities

**lib/supabase.ts**
- Supabase client initialization
- TypeScript type definitions
- Database interfaces (Alert, TrafficLog, SystemMetrics, etc.)

**lib/api.ts**
- Backend API client
- HTTP request helpers
- Endpoint abstractions

#### Layout Components

**Sidebar.tsx**
- Collapsible navigation sidebar
- View selection
- Active state highlighting
- Icon-based navigation

**Header.tsx**
- System status indicator
- Real-time clock display
- Alert notification badge
- Responsive header layout

#### Visualization Components

**StatCard.tsx**
- Metric display card
- Trend indicators
- Color-coded by severity

**TrafficChart.tsx**
- 24-hour traffic timeline
- Benign vs malicious visualization
- Real-time data updates

**AttackPieChart.tsx**
- Attack type distribution
- SVG-based pie chart
- Dynamic color coding

**LiveFeed.tsx**
- Real-time event scrolling feed
- Severity-based styling
- Timestamp display

#### View Components

**views/Overview.tsx**
- Main dashboard
- Metric cards integration
- Chart composition
- Real-time subscriptions

**views/Traffic.tsx**
- Network traffic monitoring
- Protocol statistics
- Packet table display
- Traffic filtering

**views/Alerts.tsx**
- Alert list management
- Advanced filtering (severity, status)
- Search functionality
- Status updates
- Recommended actions display

**views/Correlation.tsx**
- Attack chain visualization
- Timeline-based display
- Multi-stage attack detection
- Correlation analysis

**views/XAI.tsx**
- SHAP feature importance
- Model explainability
- Decision visualization
- Interactive feature analysis

## Database Schema

### Tables

**alerts**
- Detected security threats
- SHAP explanations
- Recommended actions
- Status tracking

**traffic_logs**
- Raw network traffic data
- Flow features
- Malicious/benign classification

**system_metrics**
- Performance metrics
- Packet processing rates
- Resource utilization

**attack_correlations**
- Correlated attack chains
- Multi-stage intrusions
- Relationship mapping

## API Endpoints

### System
- `GET /api/health` - System status

### Detection
- `POST /api/predict` - Threat prediction

### Data Retrieval
- `GET /api/alerts` - Fetch alerts
- `GET /api/traffic` - Fetch traffic logs
- `GET /api/metrics` - Get system metrics
- `GET /api/statistics` - Get attack stats
- `GET /api/correlations` - Get correlations

### Management
- `PATCH /api/alerts/{id}` - Update alert
- `POST /api/capture/start` - Start packet capture
- `POST /api/capture/stop` - Stop packet capture

## Dependencies

### Backend
- **fastapi** - API framework
- **uvicorn** - ASGI server
- **pandas** - Data manipulation
- **numpy** - Numerical computing
- **scikit-learn** - ML utilities
- **xgboost** - Gradient boosting
- **shap** - Model explainability
- **scapy** - Packet capture
- **python-telegram-bot** - Telegram integration
- **supabase** - Database client
- **psutil** - System monitoring

### Frontend
- **react** - UI framework
- **typescript** - Type safety
- **vite** - Build tool
- **tailwindcss** - CSS framework
- **@supabase/supabase-js** - Database client
- **lucide-react** - Icons

## Build Process

### Development
```bash
# Backend
cd backend && python api.py

# Frontend
npm run dev
```

### Production
```bash
# Frontend build
npm run build

# Backend (use process manager like PM2 or systemd)
python api.py
```

## Configuration Files

**package.json**
- Node.js dependencies
- Build scripts
- Project metadata

**vite.config.ts**
- Vite build configuration
- Plugin setup
- Optimization rules

**tailwind.config.js**
- Tailwind CSS customization
- Color schemes
- Responsive breakpoints

**tsconfig.json**
- TypeScript compiler options
- Module resolution
- Type checking rules

**eslint.config.js**
- Code linting rules
- React-specific rules
- TypeScript integration

## Environment Variables

### Frontend (.env)
```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

### Backend (backend/.env)
```
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
```

## Deployment Considerations

### Backend Deployment
- Requires Python 3.8+
- Needs root access for packet capture
- Recommend process manager (PM2, systemd)
- Consider containerization (Docker)

### Frontend Deployment
- Static site (deploy to Vercel, Netlify, etc.)
- Configure environment variables
- Update API base URL for production

### Database
- Supabase hosted (already configured)
- Monitor RLS policies
- Regular backups recommended

## Security Checklist

- [ ] Never commit `.env` files
- [ ] Use service role key only in backend
- [ ] Enable authentication for production
- [ ] Review RLS policies
- [ ] Implement rate limiting
- [ ] Use HTTPS in production
- [ ] Secure Telegram bot token
- [ ] Restrict packet capture to authorized networks

## Monitoring

### System Health
- Monitor `/api/health` endpoint
- Track packet capture statistics
- Monitor database connection
- Check Telegram bot connectivity

### Performance
- Monitor model inference latency
- Track packet processing rate
- Database query performance
- Frontend bundle size

## Maintenance

### Regular Tasks
- Update dependencies
- Retrain models with new data
- Review and tune detection thresholds
- Clean up old logs
- Monitor false positive rates

### Model Updates
- Collect new attack samples
- Retrain periodically
- Version control models
- A/B test new models

## Troubleshooting Guide

See `SETUP_GUIDE.md` for detailed troubleshooting steps.

## Future Enhancements

- User authentication system
- Multiple model comparison
- Custom alert rules
- Advanced correlation algorithms
- Export/import capabilities
- API rate limiting
- Webhook integrations
- Mobile app
- Dark/light theme toggle

## License

MIT License - See LICENSE file for details
