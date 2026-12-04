from fastapi import FastAPI, UploadFile, File, BackgroundTasks, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
import shutil
import os
import uuid
import json
import traceback
from datetime import datetime

from backend.analysis.static_analyzer import analyze_apk_static
from backend.analysis.genai_reporter import generate_threat_report
from backend.analysis.ml_scorer import predict_apk_risk
from backend.integrations.threat_search import search_online_threats
from backend.integrations.stix_exporter import generate_stix_bundle
from backend.database import SessionLocal, ScanRecord, init_db

app = FastAPI(title="ShieldScan AI Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

init_db()

analysis_db = {}


def determine_malware_family(critical_perms, risk_score):
    if risk_score < 40:
        return "Clean / Benign"
    if "android.permission.BIND_ACCESSIBILITY_SERVICE" in critical_perms and "android.permission.READ_SMS" in critical_perms:
        return "SOVA Banking Trojan"
    if "android.permission.READ_SMS" in critical_perms:
        return "Drinik Trojan"
    if "android.permission.SYSTEM_ALERT_WINDOW" in critical_perms:
        return "Elibomi Overlay"
    return "Generic Banking Trojan"


def determine_target_bank(app_name, package_name):
    combined = (str(app_name) + " " + str(package_name)).lower()
    if "boi" in combined or "bank of india" in combined:
        return "Bank of India"
    if "sbi" in combined or "yono" in combined:
        return "SBI"
    if "hdfc" in combined:
        return "HDFC Bank"
    if "icici" in combined:
        return "ICICI Bank"
    return "Indian Banking Sector"


def background_analysis_task(file_id: str, file_path: str):
    """Real background execution pipeline with deep static RE, XGBoost+SHAP, GenAI, and SQLite."""
    if file_id not in analysis_db:
        analysis_db[file_id] = {
            "status": "QUEUED",
            "static_data": None,
            "report": None,
            "risk_score": None,
            "ml_details": None,
            "error": None,
        }

    try:
        # Step 1: Deep Static Reverse Engineering via Androguard + Bytecode Scanner
        analysis_db[file_id]["status"] = "ANALYZING_STATIC"
        static_results = analyze_apk_static(file_path)
        analysis_db[file_id]["static_data"] = static_results

        # Step 2: Real Machine Learning Inference, SHAP Localization & Rule Engine
        analysis_db[file_id]["status"] = "RUNNING_ML_CLASSIFIER"
        ml_result = predict_apk_risk(static_results)
        risk_score = ml_result["risk_score"]
        analysis_db[file_id]["risk_score"] = risk_score
        analysis_db[file_id]["ml_details"] = ml_result

        # Step 3: GenAI Multi-View Synthesis
        analysis_db[file_id]["status"] = "GENERATING_REPORT"
        report_text = generate_threat_report(static_results, risk_score=risk_score)
        analysis_db[file_id]["report"] = report_text

        # Step 4: Persist in SQLite Database
        db = SessionLocal()
        try:
            status_label = (
                "CRITICAL" if risk_score >= 80
                else "HIGH" if risk_score >= 60
                else "MEDIUM" if risk_score >= 40
                else "LOW"
            )
            critical_perms = static_results.get("critical_permissions", [])
            family = determine_malware_family(critical_perms, risk_score)
            target = determine_target_bank(
                static_results.get("app_name", ""),
                static_results.get("package_name", ""),
            )

            record = ScanRecord(
                file_id=file_id,
                app_name=static_results.get("app_name", "Unknown Application"),
                package_name=static_results.get("package_name", "unknown.package"),
                sha256=static_results.get("hashes", {}).get("sha256", ""),
                risk_score=risk_score,
                threat_status=status_label,
                malware_family=family,
                target_bank=target,
                critical_permissions=json.dumps(critical_perms),
                top_drivers=json.dumps(ml_result.get("top_drivers", [])),
                static_data_json=json.dumps(static_results),
                report=report_text,
                created_at=datetime.utcnow(),
            )
            db.add(record)
            db.commit()
            print(f"[+] Scan {file_id} saved to SQLite database.")
        except Exception as dbe:
            print(f"[!] Warning: Could not write to DB: {dbe}")
        finally:
            db.close()

        analysis_db[file_id]["status"] = "COMPLETED"
    except Exception as e:
        traceback.print_exc()
        analysis_db[file_id]["status"] = "FAILED"
        analysis_db[file_id]["error"] = str(e)


@app.get("/")
def read_root():
    return {"status": "ShieldScan Real SQLite & ML API is running"}


@app.get("/search_threat")
def search_threat_intel(q: str = Query(..., min_length=2, description="Package ID, hash, domain, IP, or app keyword")):
    """Search online threat feeds, Play Store verification, official bank registry, and local DB."""
    try:
        return search_online_threats(q)
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Search failed: {str(e)}")


@app.get("/stats")
def get_dashboard_stats():
    db = SessionLocal()
    try:
        total_scans = db.query(ScanRecord).count()
        threats_count = db.query(ScanRecord).filter(ScanRecord.risk_score >= 60).count()
        threat_rate = f"{(threats_count / total_scans * 100):.1f}%" if total_scans > 0 else "0%"

        recent_records = db.query(ScanRecord).order_by(ScanRecord.created_at.desc()).limit(10).all()
        recent_list = [
            {
                "id": f"APK-{r.id:04d}",
                "file_id": r.file_id,
                "name": r.app_name,
                "pkg": r.package_name,
                "family": r.malware_family,
                "risk": r.risk_score,
                "status": r.threat_status,
                "target": r.target_bank,
                "time": r.created_at.strftime("%d %b, %H:%M"),
            }
            for r in recent_records
        ]

        return {
            "total_scans": total_scans,
            "threats_detected": threats_count,
            "threat_rate": threat_rate,
            "avg_time": "< 8 min",
            "stix_bundles": total_scans,
            "recent_threats": recent_list,
        }
    finally:
        db.close()


@app.post("/upload_apk")
async def upload_apk(file: UploadFile = File(...), background_tasks: BackgroundTasks = BackgroundTasks()):
    if not file.filename.endswith(".apk"):
        raise HTTPException(status_code=400, detail="Invalid file type. Only .apk is allowed.")

    file_id = str(uuid.uuid4())
    file_path = os.path.join(UPLOAD_DIR, f"{file_id}.apk")

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    analysis_db[file_id] = {
        "filename": file.filename,
        "status": "QUEUED",
        "static_data": None,
        "report": None,
        "risk_score": None,
        "ml_details": None,
        "error": None,
    }

    background_tasks.add_task(background_analysis_task, file_id, file_path)

    return {
        "message": "APK uploaded successfully. Starting Real ML Pipeline.",
        "file_id": file_id,
        "filename": file.filename,
        "status": "QUEUED",
    }


@app.get("/status/{file_id}")
def get_analysis_status(file_id: str):
    if file_id in analysis_db:
        return {
            "file_id": file_id,
            "status": analysis_db[file_id]["status"],
            "error": analysis_db[file_id].get("error"),
        }

    db = SessionLocal()
    record = db.query(ScanRecord).filter(ScanRecord.file_id == file_id).first()
    db.close()
    if record:
        return {"file_id": file_id, "status": "COMPLETED"}

    raise HTTPException(status_code=404, detail="File ID not found")


def _build_report_from_record(record: ScanRecord) -> dict:
    static_data = None
    if record.static_data_json:
        try:
            static_data = json.loads(record.static_data_json)
        except Exception:
            static_data = None

    if not static_data:
        perms = json.loads(record.critical_permissions or "[]")
        static_data = {
            "app_name": record.app_name,
            "package_name": record.package_name,
            "hashes": {"sha256": record.sha256},
            "critical_permissions": perms,
            "permissions_count": len(perms),
            "permissions": perms,
            "receivers_count": 1,
            "services_count": 1,
            "risky_apis": [],
            "ara_detections": [],
            "c2_urls": [],
            "c2_ips": [],
            "banking_keywords": [],
            "obfuscation": {"dex_entropy": 0.0, "short_class_ratio": 0.0, "is_obfuscated": False},
            "certificate": {"status": "ARCHIVED_RECORD"},
        }

    return {
        "file_id": record.file_id,
        "status": "COMPLETED",
        "risk_score": record.risk_score,
        "report": record.report,
        "static_data": static_data,
        "ml_details": {
            "risk_score": record.risk_score,
            "top_drivers": json.loads(record.top_drivers or "[]"),
        },
    }


@app.get("/report/{file_id}")
def get_analysis_report(file_id: str):
    if file_id in analysis_db and analysis_db[file_id].get("status") == "COMPLETED":
        data = analysis_db[file_id]
        return {
            "file_id": file_id,
            "status": data["status"],
            "risk_score": data["risk_score"],
            "report": data["report"],
            "static_data": data["static_data"],
            "ml_details": data.get("ml_details"),
        }

    db = SessionLocal()
    record = db.query(ScanRecord).filter(ScanRecord.file_id == file_id).first()
    db.close()
    if record:
        return _build_report_from_record(record)

    if file_id in analysis_db and analysis_db[file_id].get("status") == "FAILED":
        raise HTTPException(status_code=500, detail=analysis_db[file_id].get("error", "Analysis failed"))

    raise HTTPException(status_code=404, detail="Analysis report still in progress or not found")


@app.get("/export_stix/{file_id}")
def export_stix_report(file_id: str):
    """Generate and return an OASIS STIX 2.1 Threat Intelligence Bundle for SIEM ingestion."""
    report_payload = get_analysis_report(file_id)
    return generate_stix_bundle(
        static_data=report_payload["static_data"],
        risk_score=report_payload["risk_score"] or 0,
        file_id=file_id,
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
