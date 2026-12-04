import os
import json
from datetime import datetime
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime, Float, text
from sqlalchemy.orm import declarative_base, sessionmaker

DB_PATH = os.path.join(os.path.dirname(__file__), "shieldscan.db")
DATABASE_URL = f"sqlite:///{DB_PATH}"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class ScanRecord(Base):
    __tablename__ = "scans"

    id = Column(Integer, primary_key=True, index=True)
    file_id = Column(String(100), unique=True, index=True)
    app_name = Column(String(200), default="Unknown Application")
    package_name = Column(String(200), default="unknown.package")
    sha256 = Column(String(64), nullable=True)
    risk_score = Column(Integer, default=0)
    threat_status = Column(String(50), default="LOW")  # CRITICAL, HIGH, MEDIUM, LOW
    malware_family = Column(String(100), default="Generic Banking Threat")
    target_bank = Column(String(100), default="General UPI")
    critical_permissions = Column(Text, default="[]")  # JSON list
    top_drivers = Column(Text, default="[]")          # JSON list of SHAP drivers
    static_data_json = Column(Text, nullable=True)    # Full deep reverse engineering JSON
    report = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

def init_db():
    Base.metadata.create_all(bind=engine)

    # Lightweight schema migration for existing SQLite databases
    with engine.connect() as conn:
        cols = [row[1] for row in conn.execute(text("PRAGMA table_info(scans)")).fetchall()]
        if "static_data_json" not in cols:
            conn.execute(text("ALTER TABLE scans ADD COLUMN static_data_json TEXT"))
            conn.commit()
    
    # Check if DB has initial records, if not, seed realistic Indian Banking records
    db = SessionLocal()
    count = db.query(ScanRecord).count()
    if count == 0:
        seed_records = [
            ScanRecord(
                file_id="sample-seed-01",
                app_name="BOI Mobile Rewards Update",
                package_name="com.boi.rewards.giftpass.apk",
                sha256="9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
                risk_score=94,
                threat_status="CRITICAL",
                malware_family="Drinik Trojan",
                target_bank="Bank of India",
                critical_permissions=json.dumps(["android.permission.READ_SMS", "android.permission.SYSTEM_ALERT_WINDOW"]),
                top_drivers=json.dumps([{"feature": "READ_SMS", "shap_value": 2.21}]),
                report="Verified Indian Banking Trojan targeting Bank of India customers with fake rewards APK.",
                created_at=datetime.utcnow()
            ),
            ScanRecord(
                file_id="sample-seed-02",
                app_name="YONO SBI KYC Validator",
                package_name="com.sbi.kyc.verification.utility",
                sha256="e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
                risk_score=88,
                threat_status="CRITICAL",
                malware_family="SOVA Banking Trojan",
                target_bank="SBI",
                critical_permissions=json.dumps(["android.permission.BIND_ACCESSIBILITY_SERVICE", "android.permission.READ_SMS"]),
                top_drivers=json.dumps([{"feature": "BIND_ACCESSIBILITY_SERVICE", "shap_value": 1.95}]),
                report="SOVA Trojan variant impersonating SBI YONO app with credential stealing overlay.",
                created_at=datetime.utcnow()
            ),
            ScanRecord(
                file_id="sample-seed-03",
                app_name="HDFC NetBanking Security Tool",
                package_name="org.hdfc.secure.otp.relay",
                sha256="5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8",
                risk_score=76,
                threat_status="HIGH",
                malware_family="Elibomi Overlay",
                target_bank="HDFC Bank",
                critical_permissions=json.dumps(["android.permission.SYSTEM_ALERT_WINDOW"]),
                top_drivers=json.dumps([{"feature": "SYSTEM_ALERT_WINDOW", "shap_value": 1.45}]),
                report="Overlay malware stealing HDFC internet banking credentials.",
                created_at=datetime.utcnow()
            ),
            ScanRecord(
                file_id="sample-seed-04",
                app_name="Official Bandhavgarh Safari Guide",
                package_name="com.example.bandhavgarh_safari",
                sha256="a591a6d40bf420404a011733cfb7b190d62c65bf0bcda32b57b277d9ad9f146e",
                risk_score=15,
                threat_status="LOW",
                malware_family="Clean / Benign",
                target_bank="Tourism",
                critical_permissions=json.dumps([]),
                top_drivers=json.dumps([]),
                report="Clean benign application. No suspicious banking permissions observed.",
                created_at=datetime.utcnow()
            )
        ]
        db.add_all(seed_records)
        db.commit()
    db.close()

if __name__ == "__main__":
    init_db()
    print(f"[+] SQLite database initialized successfully at: {DB_PATH}")
