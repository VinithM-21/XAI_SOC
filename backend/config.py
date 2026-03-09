import os
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv('SUPABASE_URL', '')
SUPABASE_SERVICE_KEY = os.getenv('SUPABASE_SERVICE_ROLE_KEY', '')
TELEGRAM_BOT_TOKEN = os.getenv('TELEGRAM_BOT_TOKEN', '')
TELEGRAM_CHAT_ID = os.getenv('TELEGRAM_CHAT_ID', '')

MODEL_PATH = 'models/xgboost_model.pkl'
LABEL_ENCODER_PATH = 'models/label_encoder.pkl'
SCALER_PATH = 'models/scaler.pkl'
ANOMALY_MODEL_PATH = 'models/anomaly_detector.pkl'

DATASET_PATH = 'data/network_intrusion.csv'

SEVERITY_THRESHOLD = {
    'Critical': 0.9,
    'High': 0.7,
    'Medium': 0.5,
    'Low': 0.0
}

TELEGRAM_ALERT_THRESHOLD = 'High'

ATTACK_TYPES = [
    'Benign',
    'DDoS',
    'Port Scan',
    'Botnet',
    'Brute Force',
    'Anomaly'
]
