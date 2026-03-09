import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score
import xgboost as xgb
import pickle
import os
from config import MODEL_PATH, LABEL_ENCODER_PATH, SCALER_PATH, DATASET_PATH

class MLTrainer:
    def __init__(self):
        self.model = None
        self.label_encoder = LabelEncoder()
        self.scaler = StandardScaler()
        self.feature_columns = None

    def load_and_preprocess_data(self, dataset_path: str = DATASET_PATH):
        print(f"Loading dataset from {dataset_path}...")

        if not os.path.exists(dataset_path):
            print("Dataset not found. Creating synthetic dataset for demonstration...")
            df = self._create_synthetic_dataset()
        else:
            df = pd.read_csv(dataset_path)

        print(f"Dataset shape: {df.shape}")

        df = df.dropna()

        if 'Label' not in df.columns and 'label' not in df.columns:
            label_col = [col for col in df.columns if 'label' in col.lower()]
            if label_col:
                df.rename(columns={label_col[0]: 'Label'}, inplace=True)

        if 'Label' not in df.columns:
            print("Warning: No label column found. Using 'attack_type' or creating synthetic labels.")
            if 'attack_type' in df.columns:
                df['Label'] = df['attack_type']
            else:
                df['Label'] = 'Benign'

        numeric_columns = df.select_dtypes(include=[np.number]).columns.tolist()
        if 'Label' in numeric_columns:
            numeric_columns.remove('Label')

        for col in df.columns:
            if col not in numeric_columns and col != 'Label':
                if df[col].dtype == 'object':
                    le = LabelEncoder()
                    df[col] = le.fit_transform(df[col].astype(str))

        self.feature_columns = [col for col in df.columns if col != 'Label']

        return df

    def _create_synthetic_dataset(self, n_samples: int = 10000):
        print("Creating synthetic network intrusion dataset...")

        np.random.seed(42)

        attack_types = ['Benign', 'DDoS', 'Port Scan', 'Botnet', 'Brute Force']
        labels = np.random.choice(attack_types, n_samples, p=[0.5, 0.15, 0.15, 0.1, 0.1])

        data = {
            'flow_duration': np.random.exponential(2, n_samples),
            'total_fwd_packets': np.random.poisson(10, n_samples),
            'total_bwd_packets': np.random.poisson(8, n_samples),
            'flow_bytes_per_sec': np.random.exponential(1000, n_samples),
            'flow_packets_per_sec': np.random.exponential(10, n_samples),
            'fwd_packet_length_mean': np.random.normal(500, 200, n_samples),
            'bwd_packet_length_mean': np.random.normal(400, 150, n_samples),
            'flow_iat_mean': np.random.exponential(100, n_samples),
            'fwd_iat_mean': np.random.exponential(80, n_samples),
            'bwd_iat_mean': np.random.exponential(120, n_samples),
            'active_mean': np.random.exponential(500, n_samples),
            'idle_mean': np.random.exponential(1000, n_samples),
            'Label': labels
        }

        df = pd.DataFrame(data)

        for attack_type in ['DDoS', 'Port Scan', 'Botnet', 'Brute Force']:
            mask = df['Label'] == attack_type
            if attack_type == 'DDoS':
                df.loc[mask, 'flow_bytes_per_sec'] *= 5
                df.loc[mask, 'flow_packets_per_sec'] *= 5
            elif attack_type == 'Port Scan':
                df.loc[mask, 'total_fwd_packets'] *= 0.3
                df.loc[mask, 'flow_duration'] *= 0.1
            elif attack_type == 'Botnet':
                df.loc[mask, 'flow_packets_per_sec'] *= 2
                df.loc[mask, 'active_mean'] *= 3
            elif attack_type == 'Brute Force':
                df.loc[mask, 'total_fwd_packets'] *= 2
                df.loc[mask, 'flow_iat_mean'] *= 0.5

        return df

    def train_model(self, df: pd.DataFrame):
        print("Training XGBoost model...")

        X = df[self.feature_columns]
        y = df['Label']

        y_encoded = self.label_encoder.fit_transform(y)

        X_scaled = self.scaler.fit_transform(X)

        X_train, X_test, y_train, y_test = train_test_split(
            X_scaled, y_encoded, test_size=0.2, random_state=42, stratify=y_encoded
        )

        self.model = xgb.XGBClassifier(
            n_estimators=100,
            max_depth=6,
            learning_rate=0.1,
            objective='multi:softmax',
            num_class=len(self.label_encoder.classes_),
            random_state=42,
            tree_method='hist'
        )

        self.model.fit(X_train, y_train)

        y_pred = self.model.predict(X_test)

        accuracy = accuracy_score(y_test, y_pred)
        print(f"\nModel Accuracy: {accuracy:.4f}")

        print("\nClassification Report:")
        print(classification_report(y_test, y_pred, target_names=self.label_encoder.classes_))

        print("\nConfusion Matrix:")
        print(confusion_matrix(y_test, y_pred))

        return accuracy

    def save_models(self):
        os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)

        with open(MODEL_PATH, 'wb') as f:
            pickle.dump(self.model, f)
        print(f"Model saved to {MODEL_PATH}")

        with open(LABEL_ENCODER_PATH, 'wb') as f:
            pickle.dump(self.label_encoder, f)
        print(f"Label encoder saved to {LABEL_ENCODER_PATH}")

        with open(SCALER_PATH, 'wb') as f:
            pickle.dump(self.scaler, f)
        print(f"Scaler saved to {SCALER_PATH}")

        feature_info = {'feature_columns': self.feature_columns}
        with open('models/feature_info.pkl', 'wb') as f:
            pickle.dump(feature_info, f)
        print("Feature info saved")

    def load_models(self):
        if not os.path.exists(MODEL_PATH):
            raise FileNotFoundError("Model files not found. Please train the model first.")

        with open(MODEL_PATH, 'rb') as f:
            self.model = pickle.load(f)

        with open(LABEL_ENCODER_PATH, 'rb') as f:
            self.label_encoder = pickle.load(f)

        with open(SCALER_PATH, 'rb') as f:
            self.scaler = pickle.load(f)

        with open('models/feature_info.pkl', 'rb') as f:
            feature_info = pickle.load(f)
            self.feature_columns = feature_info['feature_columns']

        print("Models loaded successfully")

if __name__ == "__main__":
    trainer = MLTrainer()

    df = trainer.load_and_preprocess_data()

    accuracy = trainer.train_model(df)

    trainer.save_models()

    print("\n✓ Training completed successfully!")
    print(f"Model accuracy: {accuracy:.2%}")
