"""
Flask ML API — Isolation Forest anomaly detection
Run: python app.py
Endpoint: POST /predict
"""
from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import joblib
import os

app = Flask(__name__)
CORS(app)

# Load trained model and scaler
MODEL_PATH  = 'model/isolation_forest.pkl'
SCALER_PATH = 'model/scaler.pkl'

if not os.path.exists(MODEL_PATH):
    print('⚠️  Model not found. Run: python train_model.py')
    model, scaler = None, None
else:
    model  = joblib.load(MODEL_PATH)
    scaler = joblib.load(SCALER_PATH)
    print('✅ Model loaded successfully')


def compute_confidence(score):
    """Convert Isolation Forest anomaly score to 0–100 confidence."""
    # score ranges roughly -0.5 (anomaly) to 0.5 (normal)
    normalized = (score + 0.5) / 1.0          # shift to 0–1
    normalized = max(0.0, min(1.0, normalized))
    return round(normalized * 100, 1)


@app.route('/', methods=['GET'])
def health():
    return jsonify({
        'status': 'running',
        'model_loaded': model is not None,
        'message': 'ML Anomaly Detection API'
    })


@app.route('/predict', methods=['POST'])
def predict():
    if model is None:
        return jsonify({'error': 'Model not loaded. Run train_model.py first.'}), 503

    data = request.get_json()

    # Expected input fields
    try:
        features = np.array([[
            float(data.get('motion_intensity',  2.0)),
            float(data.get('touch_frequency',  45.0)),
            float(data.get('usage_hours',       4.5)),
            float(data.get('unlock_attempts',   1.0)),
            float(data.get('app_switches',     12.0)),
            float(data.get('typing_speed',     55.0)),
        ]])
    except (TypeError, ValueError) as e:
        return jsonify({'error': f'Invalid input: {str(e)}'}), 400

    # Scale and predict
    features_scaled = scaler.transform(features)
    prediction      = model.predict(features_scaled)[0]      # 1=normal, -1=anomaly
    anomaly_score   = model.decision_function(features_scaled)[0]
    confidence      = compute_confidence(anomaly_score)

    is_anomaly = bool(prediction == -1)

    # Determine threat level
    if is_anomaly and confidence < 40:
        threat = 'high'
    elif is_anomaly and confidence < 60:
        threat = 'medium'
    elif not is_anomaly and confidence > 80:
        threat = 'low'
    else:
        threat = 'medium'

    return jsonify({
        'is_anomaly':     is_anomaly,
        'confidence':     float(confidence),
        'threat_level':   threat,
        'prediction':     int(prediction),
        'anomaly_score':  float(round(float(anomaly_score), 4)),
        'input_features': data
    })


@app.route('/batch-predict', methods=['POST'])
def batch_predict():
    """Predict for multiple sensor readings at once."""
    if model is None:
        return jsonify({'error': 'Model not loaded'}), 503

    data    = request.get_json()
    samples = data.get('samples', [])
    results = []

    for sample in samples:
        features = np.array([[
            float(sample.get('motion_intensity',  2.0)),
            float(sample.get('touch_frequency',  45.0)),
            float(sample.get('usage_hours',       4.5)),
            float(sample.get('unlock_attempts',   1.0)),
            float(sample.get('app_switches',     12.0)),
            float(sample.get('typing_speed',     55.0)),
        ]])
        features_scaled = scaler.transform(features)
        prediction      = model.predict(features_scaled)[0]
        anomaly_score   = model.decision_function(features_scaled)[0]
        confidence      = compute_confidence(anomaly_score)

        results.append({
            'device_id':    sample.get('device_id', 'unknown'),
            'is_anomaly':   bool(prediction == -1),
            'confidence':   float(confidence),
            'threat_level': 'high' if (prediction == -1 and confidence < 40) else
                            'medium' if prediction == -1 else 'low'
        })

    return jsonify({ 'results': results, 'total': len(results) })


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, debug=True)
