import numpy as np
import shap
from datetime import datetime
from typing import Dict, Optional
from ml_training import MLTrainer
from anomaly_detection import AnomalyDetector
from config import SEVERITY_THRESHOLD
import pickle

class ThreatDetector:
    def __init__(self):
        self.ml_trainer = MLTrainer()
        self.anomaly_detector = AnomalyDetector()
        self.explainer = None
        self.is_initialized = False

    def initialize(self):
        try:
            print("Initializing Threat Detector...")

            self.ml_trainer.load_models()

            self.anomaly_detector.load_model()

            print("Initializing SHAP explainer...")
            self.explainer = shap.TreeExplainer(self.ml_trainer.model)

            self.is_initialized = True
            print("Threat Detector initialized successfully")

        except Exception as e:
            print(f"Error initializing Threat Detector: {e}")
            raise

    def prepare_features(self, features: Dict) -> np.ndarray:
        feature_vector = []

        for col in self.ml_trainer.feature_columns:
            value = features.get(col, 0)
            feature_vector.append(value)

        feature_array = np.array([feature_vector])

        feature_scaled = self.ml_trainer.scaler.transform(feature_array)

        return feature_scaled

    def detect_threat(self, features: Dict) -> Dict:
        if not self.is_initialized:
            raise ValueError("Threat Detector not initialized. Call initialize() first.")

        try:
            feature_scaled = self.prepare_features(features)

            prediction = self.ml_trainer.model.predict(feature_scaled)[0]
            probabilities = self.ml_trainer.model.predict_proba(feature_scaled)[0]

            attack_type = self.ml_trainer.label_encoder.inverse_transform([prediction])[0]
            confidence = float(probabilities[prediction])

            is_anomaly_arr, anomaly_scores = self.anomaly_detector.predict(feature_scaled)
            is_anomaly = bool(is_anomaly_arr[0])
            anomaly_score = float(anomaly_scores[0])

            if is_anomaly and attack_type == 'Benign':
                attack_type = 'Anomaly'
                confidence = min(anomaly_score, 1.0)

            severity = self._determine_severity(attack_type, confidence, is_anomaly)

            shap_values = self.explainer.shap_values(feature_scaled)

            if isinstance(shap_values, list):
                shap_values_for_pred = shap_values[prediction]
            else:
                shap_values_for_pred = shap_values

            shap_explanation = self._create_shap_explanation(
                shap_values_for_pred[0],
                self.ml_trainer.feature_columns,
                features
            )

            recommended_action = self._recommend_action(attack_type, severity)

            result = {
                'timestamp': datetime.utcnow().isoformat() + 'Z',
                'attack_type': attack_type,
                'confidence_score': confidence,
                'is_anomaly': is_anomaly,
                'anomaly_score': anomaly_score if is_anomaly else None,
                'severity': severity,
                'shap_explanation': shap_explanation,
                'recommended_action': recommended_action,
                'all_probabilities': {
                    self.ml_trainer.label_encoder.inverse_transform([i])[0]: float(prob)
                    for i, prob in enumerate(probabilities)
                }
            }

            return result

        except Exception as e:
            print(f"Error in threat detection: {e}")
            raise

    def _determine_severity(self, attack_type: str, confidence: float, is_anomaly: bool) -> str:
        if attack_type == 'Benign':
            return 'Low'

        critical_attacks = ['DDoS', 'Botnet', 'Brute Force']
        high_attacks = ['Port Scan']

        if is_anomaly:
            if confidence > 0.8:
                return 'Critical'
            elif confidence > 0.6:
                return 'High'
            else:
                return 'Medium'

        if attack_type in critical_attacks:
            if confidence > SEVERITY_THRESHOLD['Critical']:
                return 'Critical'
            elif confidence > SEVERITY_THRESHOLD['High']:
                return 'High'
            else:
                return 'Medium'
        elif attack_type in high_attacks:
            if confidence > SEVERITY_THRESHOLD['High']:
                return 'High'
            else:
                return 'Medium'
        else:
            if confidence > SEVERITY_THRESHOLD['High']:
                return 'High'
            elif confidence > SEVERITY_THRESHOLD['Medium']:
                return 'Medium'
            else:
                return 'Low'

    def _create_shap_explanation(self, shap_values: np.ndarray, feature_names: list, features: Dict) -> Dict:
        shap_dict = {}

        for i, (feature_name, shap_value) in enumerate(zip(feature_names, shap_values)):
            shap_dict[feature_name] = {
                'shap_value': float(shap_value),
                'feature_value': float(features.get(feature_name, 0))
            }

        sorted_features = sorted(
            shap_dict.items(),
            key=lambda x: abs(x[1]['shap_value']),
            reverse=True
        )

        top_features = dict(sorted_features[:5])

        return {
            'all_features': shap_dict,
            'top_features': top_features
        }

    def _recommend_action(self, attack_type: str, severity: str) -> str:
        actions = {
            'DDoS': {
                'Critical': 'IMMEDIATE: Enable DDoS mitigation, rate limiting, and traffic filtering. Consider upstream ISP filtering.',
                'High': 'Implement rate limiting and monitor traffic patterns. Alert network operations team.',
                'Medium': 'Monitor closely and prepare mitigation measures. Document traffic patterns.',
            },
            'Port Scan': {
                'High': 'Block source IP temporarily. Enable enhanced firewall rules. Monitor for follow-up attacks.',
                'Medium': 'Log activity and monitor for escalation. Review firewall rules.',
                'Low': 'Continue monitoring. Standard logging procedures.',
            },
            'Botnet': {
                'Critical': 'IMMEDIATE: Isolate affected systems. Block C2 communication. Initiate incident response.',
                'High': 'Investigate compromised systems. Block suspicious IPs. Alert security team.',
                'Medium': 'Monitor for botnet indicators. Analyze traffic patterns.',
            },
            'Brute Force': {
                'Critical': 'IMMEDIATE: Block source IP. Reset affected credentials. Enable MFA if not present.',
                'High': 'Implement account lockout policies. Monitor authentication logs.',
                'Medium': 'Log attempts and monitor for patterns. Review access controls.',
            },
            'Anomaly': {
                'Critical': 'IMMEDIATE: Treat as potential zero-day attack. Isolate affected systems. Deep packet inspection.',
                'High': 'Investigate thoroughly. Capture traffic for analysis. Alert security analysts.',
                'Medium': 'Monitor and analyze behavior. Document anomaly characteristics.',
            },
            'Benign': {
                'Low': 'No action required. Continue normal monitoring.',
            }
        }

        return actions.get(attack_type, {}).get(severity, 'Monitor and log activity. Investigate if pattern persists.')
