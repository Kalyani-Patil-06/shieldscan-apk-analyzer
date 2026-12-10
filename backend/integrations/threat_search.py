"""
Online Threat Intelligence & App Verification Search Engine for ShieldScan AI.
Queries:
1. Local SQLite Scan Repository (shieldscan.db)
2. Curated Official Indian Banking App Registry (Typosquatting / Impersonation check)
3. Live Google Play Store Package Verification (Keyless)
4. AlienVault / LevelBlue OTX Threat Intel API (Keyless indicator lookup)
5. Optional MalwareBazaar, URLhaus (ABUSECH_AUTH_KEY) & VirusTotal v3 (VT_API_KEY)
"""

import os
import re
import html
import urllib.parse
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeout
from pathlib import Path
import requests
from dotenv import load_dotenv
from sqlalchemy import or_

from backend.database import SessionLocal, ScanRecord

env_path = Path(__file__).resolve().parent.parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

# Authoritative Indian Banking & Payment App Package Whitelist
OFFICIAL_BANK_APPS = [
    {"bank": "Bank of India", "aliases": ["boi", "bank of india", "boimobile", "star token"], "packages": ["com.boi.app", "com.boi.mobile", "com.bankofindia.boimobile", "com.infrasofttech.boi"]},
    {"bank": "State Bank of India (SBI)", "aliases": ["sbi", "yono", "state bank"], "packages": ["com.sbi.lotusintouch", "com.sbi.SBIFreedomPlus", "com.sbi.upi"]},
    {"bank": "HDFC Bank", "aliases": ["hdfc", "payzapp"], "packages": ["com.snapwork.hdfc", "com.enstage.wibmo.hdfc"]},
    {"bank": "ICICI Bank", "aliases": ["icici", "imobile"], "packages": ["com.csam.icici.bank.imobile", "com.icicibank.pockets"]},
    {"bank": "Axis Bank", "aliases": ["axis"], "packages": ["com.axis.mobile"]},
    {"bank": "Punjab National Bank (PNB)", "aliases": ["pnb", "punjab national"], "packages": ["com.Version1", "com.fss.pnbpsp"]},
    {"bank": "Bank of Baroda", "aliases": ["bob", "bob world", "baroda"], "packages": ["com.bankofbaroda.mconnect"]},
    {"bank": "Kotak Mahindra Bank", "aliases": ["kotak", "811"], "packages": ["com.msf.kbank.mobile"]},
    {"bank": "Canara Bank", "aliases": ["canara", "ai1"], "packages": ["com.canarabank.mobility"]},
    {"bank": "BHIM / NPCI UPI", "aliases": ["bhim", "npci"], "packages": ["in.org.npci.upiapp"]},
    {"bank": "PhonePe", "aliases": ["phonepe"], "packages": ["com.phonepe.app"]},
    {"bank": "Google Pay", "aliases": ["gpay", "google pay"], "packages": ["com.google.android.apps.nbu.paisa.user"]},
    {"bank": "Paytm", "aliases": ["paytm"], "packages": ["net.one97.paytm"]},
]

SUSPICIOUS_SCAM_WORDS = [
    "reward", "rewards", "kyc", "gift", "bonus", "verify", "verification",
    "trojan", "fake", "update", "support", "helpline", "refund", "tax",
    "pan", "aadhaar", "electricity", "challan", "apk", "mod",
]


def classify_query(query: str) -> str:
    q = query.strip()
    if re.fullmatch(r"[A-Fa-f0-9]{64}", q) or re.fullmatch(r"[A-Fa-f0-9]{40}", q) or re.fullmatch(r"[A-Fa-f0-9]{32}", q):
        return "hash"
    if re.fullmatch(r"(?:25[0-5]|2[0-4]\d|[01]?\d\d?)(?:\.(?:25[0-5]|2[0-4]\d|[01]?\d\d?)){3}", q):
        return "ipv4"
    if re.fullmatch(r"[a-zA-Z][a-zA-Z0-9_]*(?:\.[a-zA-Z0-9_]+){2,}", q) and not q.lower().endswith((".com", ".in", ".org", ".net", ".top", ".xyz", ".php", ".io", ".co")):
        return "package"
    if q.startswith(("http://", "https://")) or ("." in q and " " not in q):
        return "domain"
    return "keyword"


def check_official_bank_registry(query: str, query_type: str) -> dict:
    q_lower = query.strip().lower()
    for entry in OFFICIAL_BANK_APPS:
        if q_lower in [p.lower() for p in entry["packages"]]:
            return {
                "status": "OFFICIAL_WHITELISTED",
                "bank": entry["bank"],
                "official_packages": entry["packages"],
                "impersonation_detected": False,
                "message": f"Verified official package ID belonging to {entry['bank']}.",
            }

    # Check if query targets a bank name but is NOT an official package
    for entry in OFFICIAL_BANK_APPS:
        if any(alias in q_lower for alias in entry["aliases"]):
            has_scam_terms = any(w in q_lower for w in SUSPICIOUS_SCAM_WORDS)
            if query_type == "package" or has_scam_terms:
                return {
                    "status": "POTENTIAL_IMPERSONATION",
                    "bank": entry["bank"],
                    "official_packages": entry["packages"],
                    "impersonation_detected": True,
                    "message": (
                        f"Matches '{entry['bank']}' branding, but is NOT in the verified official package list "
                        f"({', '.join(entry['packages'])}). High probability of lookalike/phishing APK."
                    ),
                }
            return {
                "status": "BANK_KEYWORD_MATCH",
                "bank": entry["bank"],
                "official_packages": entry["packages"],
                "impersonation_detected": False,
                "message": f"Related to {entry['bank']}. Official Google Play packages: {', '.join(entry['packages'])}.",
            }

    return {
        "status": "UNREGISTERED",
        "bank": None,
        "official_packages": [],
        "impersonation_detected": False,
        "message": "Not in the curated Indian Banking official package whitelist.",
    }


def query_google_play(package_id: str) -> dict:
    """Verify if an Android package ID actually exists on Google Play Store."""
    url = f"https://play.google.com/store/apps/details?id={urllib.parse.quote(package_id)}&hl=en&gl=in"
    try:
        resp = requests.get(
            url,
            timeout=4,
            headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"},
        )
        if resp.status_code == 200:
            title_match = re.search(r"<title[^>]*>(.*?)</title>", resp.text, re.IGNORECASE | re.DOTALL)
            title = html.unescape(title_match.group(1)).replace(" - Apps on Google Play", "").strip() if title_match else package_id
            return {
                "source": "Google Play Store",
                "status": "LISTED",
                "listed": True,
                "app_title": title,
                "url": url,
                "detail": f"Officially listed on Google Play as '{title}'.",
            }
        if resp.status_code == 404:
            return {
                "source": "Google Play Store",
                "status": "NOT_FOUND",
                "listed": False,
                "app_title": None,
                "url": url,
                "detail": "Package NOT found on Google Play Store. Likely sideloaded / unofficial APK.",
            }
        return {
            "source": "Google Play Store",
            "status": f"HTTP_{resp.status_code}",
            "listed": None,
            "url": url,
            "detail": f"Google Play returned status {resp.status_code}.",
        }
    except Exception as e:
        return {
            "source": "Google Play Store",
            "status": "OFFLINE",
            "listed": None,
            "url": url,
            "detail": f"Could not reach Google Play Store ({type(e).__name__}).",
        }


def query_google_play_search(keyword: str) -> dict:
    """Search Google Play Store by app name/keyword to surface matching live Android package IDs."""
    url = f"https://play.google.com/store/search?q={urllib.parse.quote(keyword)}&c=apps&hl=en&gl=in"
    try:
        resp = requests.get(
            url,
            timeout=4,
            headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"},
        )
        if resp.status_code == 200:
            pkgs = list(dict.fromkeys(re.findall(r"/store/apps/details\?id=([a-zA-Z0-9_.]+)", resp.text)))[:5]
            return {
                "source": "Google Play Store Search",
                "status": "LISTED" if pkgs else "NOT_FOUND",
                "listed": len(pkgs) > 0,
                "matched_packages": pkgs,
                "url": url,
                "detail": (
                    f"Found {len(pkgs)} Play Store app(s): {', '.join(pkgs[:3])}"
                    if pkgs
                    else "No matching official apps found on Google Play Store search."
                ),
            }
        return {"source": "Google Play Store Search", "status": f"HTTP_{resp.status_code}", "listed": None, "url": url, "detail": f"Google Play search returned HTTP {resp.status_code}."}
    except Exception as e:
        return {"source": "Google Play Store Search", "status": "OFFLINE", "listed": None, "url": url, "detail": f"Could not reach Google Play ({type(e).__name__})."}


def query_otx(query: str, query_type: str) -> dict:
    """Query AlienVault / LevelBlue OTX public endpoint (keyless)."""
    endpoint = None
    if query_type == "hash":
        endpoint = f"https://otx.alienvault.com/api/v1/indicators/file/{query}/general"
    elif query_type == "ipv4":
        endpoint = f"https://otx.alienvault.com/api/v1/indicators/IPv4/{query}/general"
    elif query_type == "domain":
        host = urllib.parse.urlparse(query if query.startswith("http") else f"http://{query}").hostname or query
        endpoint = f"https://otx.alienvault.com/api/v1/indicators/domain/{host}/general"

    if not endpoint:
        return {"source": "AlienVault OTX", "status": "SKIPPED", "detail": "OTX indicator lookup applies to hashes, IPs, and domains."}

    headers = {"Accept": "application/json"}
    otx_key = os.environ.get("OTX_API_KEY", "").strip()
    if otx_key:
        headers["X-OTX-API-KEY"] = otx_key

    try:
        resp = requests.get(endpoint, headers=headers, timeout=4)
        if resp.status_code == 200:
            data = resp.json()
            pulse_count = data.get("pulse_info", {}).get("count", 0)
            pulses = [p.get("name") for p in data.get("pulse_info", {}).get("pulses", [])[:5]]
            return {
                "source": "AlienVault OTX",
                "status": "MATCHED" if pulse_count > 0 else "CLEAN",
                "pulse_count": pulse_count,
                "pulses": pulses,
                "detail": f"Found in {pulse_count} threat intelligence pulse(s)." if pulse_count > 0 else "No malicious OTX pulses recorded.",
            }
        return {"source": "AlienVault OTX", "status": f"HTTP_{resp.status_code}", "pulse_count": 0, "detail": f"OTX returned HTTP {resp.status_code}."}
    except Exception as e:
        return {"source": "AlienVault OTX", "status": "OFFLINE", "pulse_count": 0, "detail": f"OTX unreachable ({type(e).__name__})."}


def query_malwarebazaar(query: str, query_type: str) -> dict:
    """Query MalwareBazaar v1 API if ABUSECH_AUTH_KEY is set."""
    auth_key = os.environ.get("ABUSECH_AUTH_KEY", "").strip()
    if not auth_key:
        return {
            "source": "MalwareBazaar (abuse.ch)",
            "status": "KEY_NOT_SET",
            "detail": "Add free ABUSECH_AUTH_KEY in .env to enable automated MalwareBazaar API queries.",
            "matches": [],
        }

    headers = {"Auth-Key": auth_key}
    payload = {"query": "get_info", "hash": query} if query_type == "hash" else {"query": "get_taginfo", "tag": query.split()[0], "limit": 10}
    try:
        resp = requests.post("https://mb-api.abuse.ch/api/v1/", headers=headers, data=payload, timeout=5)
        if resp.status_code == 200:
            data = resp.json()
            rows = data.get("data") or []
            matches = [
                {
                    "sha256": row.get("sha256_hash"),
                    "file_name": row.get("file_name"),
                    "signature": row.get("signature") or "Android/Trojan",
                    "file_type": row.get("file_type"),
                    "first_seen": row.get("first_seen"),
                }
                for row in rows[:5]
            ]
            return {
                "source": "MalwareBazaar (abuse.ch)",
                "status": "MATCHED" if matches else "CLEAN",
                "detail": f"Found {len(matches)} sample(s) on MalwareBazaar." if matches else "No MalwareBazaar records matched.",
                "matches": matches,
            }
        return {"source": "MalwareBazaar (abuse.ch)", "status": f"HTTP_{resp.status_code}", "detail": "MalwareBazaar query failed.", "matches": []}
    except Exception as e:
        return {"source": "MalwareBazaar (abuse.ch)", "status": "OFFLINE", "detail": f"MalwareBazaar unreachable ({type(e).__name__}).", "matches": []}


def query_virustotal(query: str, query_type: str) -> dict:
    """Query VirusTotal v3 API if VT_API_KEY is set in .env."""
    vt_key = os.environ.get("VT_API_KEY", "").strip()
    if not vt_key:
        return {
            "source": "VirusTotal v3",
            "status": "KEY_NOT_SET",
            "detail": "Add VT_API_KEY in .env to enable 70+ AV engine live lookup.",
        }

    headers = {"x-apikey": vt_key}
    try:
        if query_type == "hash":
            url = f"https://www.virustotal.com/api/v3/files/{query}"
        else:
            url = f"https://www.virustotal.com/api/v3/search?query={urllib.parse.quote(query)}&limit=5"

        resp = requests.get(url, headers=headers, timeout=5)
        if resp.status_code == 200:
            body = resp.json()
            item = body.get("data")
            if isinstance(item, list):
                item = item[0] if item else None
            if not item:
                return {"source": "VirusTotal v3", "status": "CLEAN", "detail": "No matching records on VirusTotal."}
            stats = item.get("attributes", {}).get("last_analysis_stats", {})
            malicious = stats.get("malicious", 0)
            suspicious = stats.get("suspicious", 0)
            total = sum(stats.values()) or 70
            return {
                "source": "VirusTotal v3",
                "status": "MATCHED" if (malicious + suspicious) > 0 else "CLEAN",
                "malicious_engines": malicious,
                "total_engines": total,
                "detail": f"Flagged by {malicious}/{total} antivirus engines on VirusTotal.",
            }
        if resp.status_code == 404:
            return {"source": "VirusTotal v3", "status": "CLEAN", "detail": "Indicator not present in VirusTotal database."}
        return {"source": "VirusTotal v3", "status": f"HTTP_{resp.status_code}", "detail": f"VirusTotal returned HTTP {resp.status_code}."}
    except Exception as e:
        return {"source": "VirusTotal v3", "status": "OFFLINE", "detail": f"VirusTotal unreachable ({type(e).__name__})."}


def search_local_db(query: str) -> list[dict]:
    """Search local SQLite ScanRecord repository."""
    db = SessionLocal()
    try:
        like_pat = f"%{query}%"
        rows = (
            db.query(ScanRecord)
            .filter(
                or_(
                    ScanRecord.app_name.ilike(like_pat),
                    ScanRecord.package_name.ilike(like_pat),
                    ScanRecord.sha256.ilike(like_pat),
                    ScanRecord.malware_family.ilike(like_pat),
                    ScanRecord.target_bank.ilike(like_pat),
                    ScanRecord.static_data_json.ilike(like_pat),
                )
            )
            .order_by(ScanRecord.created_at.desc())
            .limit(10)
            .all()
        )
        return [
            {
                "id": f"APK-{r.id:04d}",
                "file_id": r.file_id,
                "name": r.app_name,
                "pkg": r.package_name,
                "sha256": r.sha256,
                "family": r.malware_family,
                "risk": r.risk_score,
                "status": r.threat_status,
                "target": r.target_bank,
                "time": r.created_at.strftime("%d %b, %H:%M"),
            }
            for r in rows
        ]
    finally:
        db.close()


def search_online_threats(query: str) -> dict:
    """Orchestrate multi-source online threat intelligence lookup."""
    clean_query = query.strip()
    if not clean_query:
        raise ValueError("Search query cannot be empty.")

    query_type = classify_query(clean_query)
    local_matches = search_local_db(clean_query)
    bank_check = check_official_bank_registry(clean_query, query_type)

    sources_checked = [
        {
            "source": "ShieldScan Local Repository",
            "status": "MATCHED" if local_matches else "CLEAN",
            "detail": f"Found {len(local_matches)} matching record(s) in shieldscan.db." if local_matches else "No local historical scan matched.",
        }
    ]

    play_result = None
    otx_result = {"source": "AlienVault OTX", "status": "SKIPPED", "pulse_count": 0}
    mb_result = {"source": "MalwareBazaar (abuse.ch)", "status": "OFFLINE", "detail": "Timeout.", "matches": []}
    vt_result = {"source": "VirusTotal v3", "status": "OFFLINE", "detail": "Timeout."}

    executor = ThreadPoolExecutor(max_workers=4)
    try:
        if query_type == "package":
            f_play = executor.submit(query_google_play, clean_query)
        elif query_type == "keyword":
            f_play = executor.submit(query_google_play_search, clean_query)
        else:
            f_play = None
        f_otx = executor.submit(query_otx, clean_query, query_type)
        f_mb = executor.submit(query_malwarebazaar, clean_query, query_type)
        f_vt = executor.submit(query_virustotal, clean_query, query_type)

        if f_play:
            try:
                play_result = f_play.result(timeout=4.5)
            except FuturesTimeout:
                play_result = {"source": "Google Play Store", "status": "OFFLINE", "listed": None, "detail": "Google Play check timed out."}
            sources_checked.append({
                "source": play_result["source"],
                "status": play_result["status"],
                "detail": play_result["detail"],
            })

        try:
            otx_result = f_otx.result(timeout=4.5)
        except FuturesTimeout:
            otx_result = {"source": "AlienVault OTX", "status": "OFFLINE", "pulse_count": 0, "detail": "AlienVault OTX timed out."}
        if otx_result["status"] != "SKIPPED":
            sources_checked.append(otx_result)

        try:
            mb_result = f_mb.result(timeout=4.5)
        except FuturesTimeout:
            mb_result = {"source": "MalwareBazaar (abuse.ch)", "status": "OFFLINE", "detail": "MalwareBazaar timed out.", "matches": []}
        sources_checked.append({
            "source": mb_result["source"],
            "status": mb_result["status"],
            "detail": mb_result["detail"],
        })

        try:
            vt_result = f_vt.result(timeout=4.5)
        except FuturesTimeout:
            vt_result = {"source": "VirusTotal v3", "status": "OFFLINE", "detail": "VirusTotal timed out."}
        sources_checked.append({
            "source": vt_result["source"],
            "status": vt_result["status"],
            "detail": vt_result["detail"],
        })
    finally:
        executor.shutdown(wait=False)

    # Compute overall threat risk score for the searched indicator
    risk_score = 15
    reasons = []

    if local_matches:
        top_local_risk = max(m["risk"] for m in local_matches)
        risk_score = max(risk_score, top_local_risk)
        if top_local_risk >= 60:
            reasons.append(f"Matched known flagged sample in ShieldScan DB (Risk {top_local_risk}/100).")

    if bank_check["status"] == "OFFICIAL_WHITELISTED":
        risk_score = 5
        reasons.append(bank_check["message"])
    elif bank_check["impersonation_detected"]:
        risk_score = max(risk_score, 85)
        reasons.append(bank_check["message"])

    if play_result:
        if play_result.get("listed") is False:
            risk_score = max(risk_score, 72 if bank_check.get("bank") or any(w in clean_query.lower() for w in SUSPICIOUS_SCAM_WORDS) else 55)
            reasons.append("Not found on official Google Play Store (sideloaded / unverified distribution risk).")
        elif play_result.get("listed") is True and bank_check["status"] != "OFFICIAL_WHITELISTED":
            risk_score = min(risk_score, 30) if not local_matches else risk_score
            if play_result.get("app_title"):
                reasons.append(f"Verified active listing on Google Play Store ({play_result.get('app_title')}).")
            elif play_result.get("matched_packages"):
                reasons.append(f"Google Play Store returned matching package(s): {', '.join(play_result['matched_packages'][:3])}.")

    if otx_result.get("pulse_count", 0) > 0:
        risk_score = max(risk_score, 88)
        reasons.append(f"AlienVault OTX flagged indicator across {otx_result['pulse_count']} threat pulse(s).")

    if vt_result.get("malicious_engines", 0) > 0:
        risk_score = max(risk_score, min(99, 60 + vt_result["malicious_engines"] * 2))
        reasons.append(vt_result["detail"])

    if mb_result.get("matches"):
        risk_score = max(risk_score, 92)
        reasons.append(mb_result["detail"])

    if not reasons:
        reasons.append("No active malicious IOCs matched across queried feeds; verify APK signature before sideloading.")

    verdict = (
        "VERIFIED_OFFICIAL" if bank_check["status"] == "OFFICIAL_WHITELISTED"
        else "CRITICAL" if risk_score >= 80
        else "HIGH" if risk_score >= 60
        else "MEDIUM" if risk_score >= 40
        else "LOW"
    )

    encoded_q = urllib.parse.quote(clean_query)
    osint_links = [
        {"label": "VirusTotal Search", "url": f"https://www.virustotal.com/gui/search/{encoded_q}"},
        {"label": "MalwareBazaar", "url": f"https://bazaar.abuse.ch/browse.php?search={encoded_q}"},
        {"label": "Koodous APKs", "url": f"https://koodous.com/apks?search={encoded_q}"},
    ]
    if query_type == "package":
        osint_links.append({"label": "Google Play Store", "url": f"https://play.google.com/store/apps/details?id={encoded_q}"})

    return {
        "query": clean_query,
        "query_type": query_type,
        "risk_score": risk_score,
        "verdict": verdict,
        "summary": " ".join(reasons),
        "official_verification": bank_check,
        "play_store": play_result,
        "sources_checked": sources_checked,
        "local_matches": local_matches,
        "online_findings": {
            "otx": otx_result,
            "malwarebazaar": mb_result,
            "virustotal": vt_result,
        },
        "osint_links": osint_links,
    }
