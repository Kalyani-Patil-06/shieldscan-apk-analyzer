"""
Test APK Generator for ShieldScan AI Hackathon Demo.
Creates valid .apk zip archives containing authentic AndroidManifest.xml structures:
1. Fake_BOI_Rewards_Trojan.apk (Simulates Drinik/SOVA Indian Banking Trojan)
2. Safe_Utility_App.apk (Simulates clean benign app)
"""

import os
import zipfile

SAMPLES_DIR = os.path.join(os.path.dirname(__file__), "..", "sample_apks")
os.makedirs(SAMPLES_DIR, exist_ok=True)

# 1. Fake Banking Trojan Manifest (Triggers high XGBoost risk & SHAP drivers)
MALICIOUS_MANIFEST = """<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.boi.rewards.giftpass.trojan"
    android:versionCode="1"
    android:versionName="1.0">

    <!-- Banking Trojan OTP Stealing & Overlay Privileges -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.READ_SMS" />
    <uses-permission android:name="android.permission.RECEIVE_SMS" />
    <uses-permission android:name="android.permission.SEND_SMS" />
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
    <uses-permission android:name="android.permission.BIND_ACCESSIBILITY_SERVICE" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
    <uses-permission android:name="android.permission.READ_PHONE_STATE" />
    <uses-permission android:name="android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" />

    <application
        android:allowBackup="true"
        android:label="BOI NetBanking Rewards Update"
        android:supportsRtl="true">
        
        <activity android:name=".MainActivity" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- Hidden SMS Broadcast Receiver -->
        <receiver android:name=".OtpInterceptorReceiver" android:exported="true">
            <intent-filter android:priority="999">
                <action android:name="android.provider.Telephony.SMS_RECEIVED" />
            </intent-filter>
        </receiver>

        <!-- Persistent Background Trojan Service -->
        <service android:name=".AccessibilityKeyloggerService"
            android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE"
            android:exported="true">
            <intent-filter>
                <action android:name="android.accessibilityservice.AccessibilityService" />
            </intent-filter>
        </service>
    </application>
</manifest>
"""

# 2. Benign Safe Manifest
SAFE_MANIFEST = """<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.boi.official.calculators"
    android:versionCode="100"
    android:versionName="1.0.0">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <application
        android:allowBackup="true"
        android:label="BOI Loan EMI Calculator"
        android:supportsRtl="true">
        <activity android:name=".MainActivity" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
"""

def create_sample_apk(filename, manifest_content, dex_payload):
    apk_path = os.path.join(SAMPLES_DIR, filename)
    with zipfile.ZipFile(apk_path, 'w', zipfile.ZIP_DEFLATED) as zip_file:
        # Standard APK structure
        zip_file.writestr("AndroidManifest.xml", manifest_content)
        zip_file.writestr("classes.dex", dex_payload)
        zip_file.writestr("resources.arsc", b"ARSC\x00SampleResources")
        zip_file.writestr("META-INF/MANIFEST.MF", b"Manifest-Version: 1.0\nCreated-By: ShieldScan\n")
    print(f"[+] Created test APK: {apk_path}")
    return apk_path

if __name__ == "__main__":
    malicious_dex = (
        b"DEX\n035\x00"
        b"Lcom/boi/rewards/OtpInterceptorReceiver; "
        b"sendTextMessage Runtime;->exec DexClassLoader WebView loadUrl AccessibilityEvent "
        b"http://185.220.101.42/api/v1/otp-relay "
        b"https://boi-kyc-rewards-verify.top/login.php "
        b"isDebuggerConnected qemu genymotion /system/bin/su "
        b"Bank of India KYC OTP Update"
    )
    safe_dex = (
        b"DEX\n035\x00"
        b"Lcom/boi/official/calculators/MainActivity; "
        b"HttpURLConnection https://bankofindia.co.in/emi-rates"
    )
    create_sample_apk("Fake_BOI_Rewards_Trojan.apk", MALICIOUS_MANIFEST, malicious_dex)
    create_sample_apk("Safe_BOI_Calculator.apk", SAFE_MANIFEST, safe_dex)
