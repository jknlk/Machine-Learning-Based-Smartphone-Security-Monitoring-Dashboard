"""
Train Isolation Forest model on behavioral data.
Run this once: python train_model.py
"""
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
import joblib
import os

np.random.seed(42)

# ── Simulate normal user behavioral data ──────────────────────
# Features: [motion_intensity, touch_frequency, usage_hours,
#            unlock_attempts, app_switches, typing_speed]
normal_data = np.column_stack([
    np.random.normal(2.0, 0.5,  800),   # motion_intensity  (low, steady)
    np.random.normal(45.0, 8.0, 800),   # touch_frequency   (taps/min)
    np.random.normal(4.5, 1.0,  800),   # usage_hours       (per day)
    np.random.normal(1.2, 0.4,  800),   # unlock_attempts   (per hour)
    np.random.normal(12.0, 3.0, 800),   # app_switches      (per hour)
    np.random.normal(55.0, 10.0,800),   # typing_speed      (chars/min)
])

# ── Simulate anomalous/suspicious behavioral data ─────────────
anomaly_data = np.column_stack([
    np.random.normal(8.0, 2.0,  200),   # high motion (device grabbed)
    np.random.normal(15.0, 5.0, 200),   # low touch   (unfamiliar user)
    np.random.normal(0.5, 0.3,  200),   # very low usage
    np.random.normal(6.0, 2.0,  200),   # many unlock attempts
    np.random.normal(35.0, 8.0, 200),   # rapid app switching
    np.random.normal(20.0, 8.0, 200),   # slow typing (unfamiliar)
])

X = np.vstack([normal_data, anomaly_data])

# ── Scale features ────────────────────────────────────────────
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

# ── Train Isolation Forest ────────────────────────────────────
model = IsolationForest(
    n_estimators=100,
    contamination=0.2,   # 20% of data is anomalous
    random_state=42
)
model.fit(X_scaled)

# ── Save model and scaler ─────────────────────────────────────
os.makedirs('model', exist_ok=True)
joblib.dump(model,  'model/isolation_forest.pkl')
joblib.dump(scaler, 'model/scaler.pkl')

print('✅ Model trained and saved to model/')
print(f'   Training samples: {X.shape[0]}')
print(f'   Features: motion, touch_freq, usage_hours, unlock_attempts, app_switches, typing_speed')
