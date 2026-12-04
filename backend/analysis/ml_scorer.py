"""
Real Machine Learning Risk Scorer & SHAP Localizer for ShieldScan AI.
Loads trained XGBoost model (xgboost_model.pkl) and calculates:
1. Maliciousness Probability / Risk Score (0-100)
2. SHAP (SHapley Additive exPlanations) values to identify the exact permissions/APIs driving the risk.
"""

import os
import json
import joblib
import numpy as np
import shap

MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "models", "xgboost_model.pkl")
FEATURES_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "models", "features.json")

class MLScorer:
    def __init__(self):
        self.model = None
        self.features = []
        self.explainer = None
        self.load_artifacts()

    def load_artifacts(self):
        try:
            if os.path.exists(MODEL_PATH) and os.path.exists(FEATURES_PATH):
                self.model = joblib.load(MODEL_PATH)
                with open(FEATURES_PATH, "r") as f:
                    self.features = json.load(f)
                # TreeExplainer for fast exact SHAP computation on trees
                self.explainer = shap.TreeExplainer(self.model)
                print("[+] Loaded trained XGBoost model and SHAP TreeExplainer.")
            else:
                print(f"[!] Warning: Model files not found at {MODEL_PATH}.")
        except Exception as e:
            print(f"[!] Error loading ML artifacts: {e}")

    def vectorize_features(self, static_data):
        """Converts static analysis output into model feature vector."""
        if not self.features:
            return np.zeros((1, 35))
            
        declared_perms = set(static_data.get("permissions", []))
        risky_apis = set(static_data.get("risky_apis", []))
        
        vec = np.zeros(len(self.features), dtype=int)
        
        for idx, feat in enumerate(self.features):
            if feat.startswith("api_"):
                api_name = feat.replace("api_", "")
                if any(api_name.lower() in r.lower() for r in risky_apis):
                    vec[idx] = 1
            else:
                if feat in declared_perms:
                    vec[idx] = 1
                    
        return vec.reshape(1, -1)

    def calculate_risk(self, static_data):
        """
        Calculates Risk Score (0 - 100) and SHAP impact list.
        Returns:
            dict with risk_score, confidence, and top_shap_contributions
        """
        if self.model is None or not self.features:
            # Fallback heuristic if model is not loaded
            critical = len(static_data.get("critical_permissions", []))
            return {
                "risk_score": 85 if critical > 0 else 15,
                "confidence": 0.85,
                "top_drivers": []
            }

        X = self.vectorize_features(static_data)
        
        # 1. Real Model Prediction & Probability
        prob = float(self.model.predict_proba(X)[0][1]) # Probability of being malware
        risk_score = int(round(prob * 100))
        
        # 2. SHAP Values Computation
        top_drivers = []
        try:
            if self.explainer:
                shap_values = self.explainer.shap_values(X)
                # For binary classification TreeExplainer, shap_values is an array of shape (1, n_features)
                s_vals = shap_values[0] if isinstance(shap_values, list) else shap_values[0]
                
                # Pair with feature names and filter positive contributors
                impacts = []
                for idx, feat_name in enumerate(self.features):
                    val = float(s_vals[idx])
                    is_present = int(X[0][idx])
                    if is_present == 1 and val > 0: # Features present in this APK that increase risk
                        impacts.append({
                            "feature": feat_name,
                            "shap_value": round(val, 3),
                            "direction": "RISK_INCREASE"
                        })
                
                # Sort descending by impact
                impacts.sort(key=lambda x: x["shap_value"], reverse=True)
                top_drivers = impacts[:5] # Top 5 risk drivers
        except Exception as e:
            print(f"[!] SHAP calculation notice: {e}")

        # 3. Banking Fraud Heuristic Rule Engine (Sec 2.5.3)
        perms = set(static_data.get("permissions", []))
        apis = set(static_data.get("risky_apis", []))
        ara = static_data.get("ara_detections", [])
        c2_urls = static_data.get("c2_urls", [])
        c2_ips = static_data.get("c2_ips", [])
        obf = static_data.get("obfuscation", {})
        cert = static_data.get("certificate", {})

        triggered_rules = []
        if "android.permission.READ_SMS" in perms or "android.permission.RECEIVE_SMS" in perms:
            triggered_rules.append({"rule": "OTP_THEFT", "severity": "CRITICAL", "detail": "SMS read/receive privilege enables 2FA OTP interception."})
        if "android.permission.SYSTEM_ALERT_WINDOW" in perms:
            triggered_rules.append({"rule": "OVERLAY_ATTACK", "severity": "CRITICAL", "detail": "SYSTEM_ALERT_WINDOW allows fake banking login overlays."})
        if "android.permission.BIND_ACCESSIBILITY_SERVICE" in perms:
            triggered_rules.append({"rule": "ACCESSIBILITY_TROJAN", "severity": "CRITICAL", "detail": "Accessibility binding enables auto-clicking & MFA bypass."})
        if "android.permission.RECEIVE_BOOT_COMPLETED" in perms:
            triggered_rules.append({"rule": "PERSISTENCE", "severity": "HIGH", "detail": "Auto-starts malicious background services on device reboot."})
        if ara:
            triggered_rules.append({"rule": "ARA_EVASION", "severity": "HIGH", "detail": f"Anti-Runtime Analysis checks detected ({len(ara)} indicators)."})
        if c2_urls or c2_ips:
            triggered_rules.append({"rule": "HARDCODED_C2_ENDPOINT", "severity": "HIGH", "detail": f"Extracted {len(c2_urls)} URL(s) and {len(c2_ips)} IP(s) from bytecode."})
        if obf.get("is_obfuscated"):
            triggered_rules.append({"rule": "CODE_OBFUSCATION", "severity": "MEDIUM", "detail": f"Elevated obfuscation / DEX entropy ({obf.get('dex_entropy', 0)})."})
        if cert.get("status") in ("UNSIGNED_OR_TAMPERED", "SELF_SIGNED_SUSPICIOUS"):
            triggered_rules.append({"rule": "CERTIFICATE_ANOMALY", "severity": "MEDIUM", "detail": f"Certificate status: {cert.get('status')}."})

        return {
            "risk_score": risk_score,
            "probability": round(prob, 4),
            "confidence": round(abs(prob - 0.5) * 2, 2), # Distance from decision boundary
            "top_drivers": top_drivers,
            "triggered_rules": triggered_rules,
        }

# Global singleton
ml_engine = MLScorer()

def predict_apk_risk(static_data):
    return ml_engine.calculate_risk(static_data)

if __name__ == "__main__":
    dummy_sample = {
        "permissions": [
            "android.permission.INTERNET",
            "android.permission.READ_SMS",
            "android.permission.SYSTEM_ALERT_WINDOW",
            "android.permission.BIND_ACCESSIBILITY_SERVICE"
        ],
        "risky_apis": ["sendTextMessage", "Runtime.exec"]
    }
    res = predict_apk_risk(dummy_sample)
    print(json.dumps(res, indent=2))
