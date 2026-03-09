import numpy as np
from sklearn.ensemble import IsolationForest
import pickle
import os
from config import ANOMALY_MODEL_PATH

class AnomalyDetector:
    def __init__(self, contamination: float = 0.1):
        self.model = IsolationForest(
            contamination=contamination,
            random_state=42,
            n_estimators=100
        )
        self.is_fitted = False

    def fit(self, X: np.ndarray):
        print("Training anomaly detection model...")
        self.model.fit(X)
        self.is_fitted = True
        print("Anomaly detector trained successfully")

    def predict(self, X: np.ndarray) -> tuple:
        if not self.is_fitted:
            raise ValueError("Model not fitted. Call fit() first or load a trained model.")

        predictions = self.model.predict(X)

        scores = self.model.score_samples(X)

        is_anomaly = predictions == -1

        anomaly_scores = -scores

        return is_anomaly, anomaly_scores

    def save_model(self, path: str = ANOMALY_MODEL_PATH):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'wb') as f:
            pickle.dump(self.model, f)
        print(f"Anomaly model saved to {path}")

    def load_model(self, path: str = ANOMALY_MODEL_PATH):
        if not os.path.exists(path):
            print("Warning: Anomaly model not found. Using untrained model.")
            return

        with open(path, 'rb') as f:
            self.model = pickle.load(f)
        self.is_fitted = True
        print("Anomaly model loaded successfully")

def train_anomaly_detector(X_benign: np.ndarray):
    detector = AnomalyDetector(contamination=0.05)
    detector.fit(X_benign)
    detector.save_model()
    return detector
