# ShieldScan AI

**Generative AI-Powered APK Malware Analysis, Explainable ML Risk Scoring & Banking Threat Intelligence Platform**

> Built for **Bank of India × IIT Hyderabad Hackathon (Problem Statement 1)** & Semester Research Project — defending Indian mobile banking and UPI users against fraudulent APKs (SOVA, Drinik, Elibomi).

---

## 1. Problem Statement & Motivation

- **Scale of Banking Fraud in India:** Over **300 million active UPI users** process transactions worth **₹18+ lakh crore monthly**. Cybercriminals distribute fake banking APKs via WhatsApp, SMS phishing, Telegram channels, and third-party app stores.
- **How Banking Trojans Attack:**
  1. **SMS OTP Interception (`READ_SMS`, `RECEIVE_SMS`):** Silently harvests 2FA OTPs before victims notice.
  2. **Fake Login Overlays (`SYSTEM_ALERT_WINDOW`):** Draws deceptive login dialogs on top of authentic banking apps (BOI Mobile, SBI YONO, HDFC, ICICI).
  3. **Accessibility Service Abuse (`BIND_ACCESSIBILITY_SERVICE`):** Automates UI clicks, logs keystrokes, and bypasses MFA.
  4. **Anti-Runtime Analysis (ARA) & Evasion:** Checks for emulators (`qemu`, `genymotion`), debuggers (`isDebuggerConnected`), and root (`su`) while concealing C2 servers in obfuscated DEX bytecode.
- **The Compliance Gap:** Manual APK reverse engineering takes **2 to 5 days**, whereas **CERT-In (Rule 11)** and **RBI** mandate reporting cyber incidents within **6 hours**.
- **ShieldScan AI Solution:** Automates static reverse engineering, ML classification, SHAP explainability, GenAI threat synthesis, online threat verification, and STIX 2.1 SIEM bundling in **under 10 minutes** (seconds for static + ML triage).

---

## 2. System Architecture

```text
                       ┌────────────────────────────────────┐
                       │    React 19 + Vite Analyst UI      │
                       │  Landing ─► Login ─► Workspace     │
                       └──────────┬──────────────┬──────────┘
                                  │              │
                 APK Upload (.apk)│              │ Online Query (Pkg / Hash / IP)
                                  ▼              ▼
┌─────────────────────────────────────┐    ┌─────────────────────────────────────┐
│   1. Static Reverse Engineering     │    │  Online Threat Search Engine        │
│   (backend/analysis/static_analyzer)│    │  (backend/integrations/threat_search)│
│  • Androguard + Plain-XML Fallback  │    │  • Google Play Store Live Verify    │
│  • Permissions, Receivers, Services │    │  • Official Indian Bank Whitelist   │
│  • Dalvik Risky APIs & C2 URLs/IPs  │    │  • AlienVault OTX + Local DB        │
│  • ARA Evasion, Entropy & Cert Info │    │  • Optional VirusTotal/MalwareBazaar│
└─────────────────┬───────────────────┘    └─────────────────┬───────────────────┘
                  │                                          │
                  ▼                                          │
┌─────────────────────────────────────┐                      │
│   2. ML Scoring & Explainable AI    │                      │
│   (backend/analysis/ml_scorer.py)   │                      │
│  • 35-D Permission/API Vectorizer   │                      │
│  • Trained XGBoost Classifier       │                      │
│  • SHAP TreeExplainer Attribution   │                      │
│  • 8-Rule Banking Fraud Engine      │                      │
└─────────────────┬───────────────────┘                      │
                  │                                          │
                  ▼                                          │
┌─────────────────────────────────────┐                      │
│   3. GenAI Threat Narrative         │                      │
│   (backend/analysis/genai_reporter) │                      │
│  • Multi-View Prompting (Gemini)    │                      │
│  • Resilient Offline/429 Fallback   │                      │
└─────────────────┬───────────────────┘                      │
                  │                                          │
                  ▼                                          ▼
┌────────────────────────────────────────────────────────────────────────────────┐
│   4. Persistence & Enterprise SIEM Integration                                 │
│  • SQLite Database (backend/shieldscan.db via SQLAlchemy ORM)                  │
│  • OASIS STIX 2.1 JSON Bundle Exporter (MITRE ATT&CK Mobile Mapped)            │
└────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Implemented Features & Modules

### A. Deep Static Reverse Engineering (`backend/analysis/static_analyzer.py`)
- **Dual-Mode Manifest & Bytecode Parsing:** Uses **Androguard (`AnalyzeAPK`)** for real compiled binary XML (AXML) + DEX bytecode, with a resilient raw-ZIP XML/DEX fallback parser for synthetic or malformed APKs.
- **Cryptographic Fingerprinting:** Computes **MD5**, **SHA-1**, and **SHA-256** hashes.
- **Permission & Component Extraction:** Flags 11 critical banking permissions (`READ_SMS`, `RECEIVE_SMS`, `SEND_SMS`, `WRITE_SMS`, `BIND_ACCESSIBILITY_SERVICE`, `SYSTEM_ALERT_WINDOW`, `READ_CONTACTS`, `RECORD_AUDIO`, `RECEIVE_BOOT_COMPLETED`, `REQUEST_INSTALL_PACKAGES`, `BIND_DEVICE_ADMIN`) plus broadcast receivers and background services.
- **Dalvik API & C2 Extraction:** Scans bytecode and strings for 10 sensitive APIs (`sendTextMessage`, `Runtime.exec`, `DexClassLoader`, `WebView.loadUrl`, `AccessibilityEvent`, `WindowManager.addView`, `getDeviceId`, `getSimSerialNumber`, `Cipher.getInstance`, `HttpURLConnection`), hardcoded external **C2 URLs**, **IPv4 addresses**, and **15 banking impersonation keywords**.
- **Anti-Runtime Analysis (ARA) Detection:** Detects emulator checks (`qemu`, `genymotion`, `goldfish`, `ranchu`, `vbox86`), debugger checks (`isDebuggerConnected`), root checks (`/system/bin/su`, `/system/xbin/su`, `Superuser.apk`, `magisk`), and hooking frameworks (`frida`, `xposed`).
- **Obfuscation & Signing Certificate Analysis:** Computes **Shannon entropy** of `classes*.dex`, short/obfuscated class name ratio, reflection/dynamic loading flags, and signing certificate status (`CA_SIGNED`, `SELF_SIGNED`, `SELF_SIGNED_SUSPICIOUS`, `UNSIGNED_OR_TAMPERED`).

### B. Real XGBoost Classifier, SHAP XAI & Fraud Rule Engine (`backend/analysis/train_model.py`, `backend/analysis/ml_scorer.py`)
- **35-Dimensional Feature Vector:** 26 Android permissions + 9 sensitive API indicators saved in `models/features.json`.
- **Trained XGBoost Model (`models/xgboost_model.pkl`):** `XGBClassifier` (`n_estimators=120`, `max_depth=5`, `learning_rate=0.08`) trained on 5,000 empirical feature vectors (80/20 stratified split) modeled on published **Drebin** & **CICMalDroid** Android malware distributions. Outputs a `0–100` Composite Risk Score (`CRITICAL >= 80`, `HIGH 60–79`, `MEDIUM 40–59`, `LOW 0–39`).
- **Explainable AI (SHAP):** Uses `shap.TreeExplainer` to compute exact positive feature attribution weights for every uploaded APK (eliminating black-box scoring).
- **8-Rule Banking Fraud Heuristic Engine:** Evaluates `OTP_THEFT`, `OVERLAY_ATTACK`, `ACCESSIBILITY_TROJAN`, `PERSISTENCE`, `ARA_EVASION`, `HARDCODED_C2_ENDPOINT`, `CODE_OBFUSCATION`, and `CERTIFICATE_ANOMALY`.

### C. Online Threat Intelligence Search (`backend/integrations/threat_search.py`)
- Classifies queries automatically into `hash`, `ipv4`, `package`, `domain`, or `keyword`.
- **Keyless Out-of-the-Box Checks:**
  - **Google Play Store Live Verification & Keyword Search:** Confirms whether a package ID is legitimately listed on Google Play (with app title) or absent (`NOT_FOUND` -> sideloaded distribution warning).
  - **Official Indian Banking Registry & Lookalike Detector:** Validates against official package IDs for Bank of India, SBI, HDFC, ICICI, Axis, PNB, Bank of Baroda, Kotak, Canara, BHIM/NPCI, PhonePe, Google Pay, and Paytm to catch brand impersonation.
  - **Local SQLite Repository (`shieldscan.db`):** Matches app names, package IDs, SHA-256 hashes, malware families, target banks, and extracted C2 URLs/IPs.
  - **AlienVault / LevelBlue OTX:** Keyless lookup for file hashes, IPv4s, and domains.
  - **Direct OSINT Portal Links:** Generates one-click links to VirusTotal, MalwareBazaar, Koodous, and Google Play.
- **Optional Key-Enabled Feeds:** Automatically queries **MalwareBazaar (`ABUSECH_AUTH_KEY`)** and **VirusTotal v3 (`VT_API_KEY`)** when configured in `.env`.

### D. Multi-View GenAI Reporting (`backend/analysis/genai_reporter.py`)
- Structures Permissions, Sensitive APIs, ARA detections, C2 endpoints, DEX entropy, and Certificate status into a **Multi-View Prompt** for **Google Gemini (`gemini-2.5-flash`)**.
- Produces a 4-part executive report: **Executive Threat Summary**, **Banking Attack Vectors (TTPs)**, **Financial Risk & Impact Assessment**, and **Recommended Incident Response**.
- Includes an automatic **offline / 429 rate-limit fallback synthesis** so live demos never break.

### E. Enterprise SIEM Export & Persistence (`backend/integrations/stix_exporter.py`, `backend/database.py`)
- **STIX 2.1 Exporter (`/export_stix/{file_id}`):** Generates OASIS **STIX 2.1** JSON bundles containing `Identity`, `Malware`, `Indicator` (hash patterns), `AttackPattern` (mapped to **MITRE ATT&CK for Mobile**: `T1417.002`, `T1417.001`, `T1453`, `T1429`), `CourseOfAction`, and `Relationship` objects.
- **SQLite Persistence (`backend/shieldscan.db`):** Stores complete scan metadata, SHAP drivers, full static RE JSON (`static_data_json`), and generated reports via **SQLAlchemy ORM**, updating `/stats` live.

### F. Frontend Analyst Console (`frontend/src/`)
- Clean **Signal Lab / Editorial Light Theme** (`#FAFAFB` canvas, `#2C4A8C` navy primary accents, `#0A132C` hero/footer, `Inter` + `Instrument Serif` + `JetBrains Mono`).
- **3-Page Flow:**
  1. **Landing Page (`/`):** Compact hero with `FIG. 01 / SIGNAL MAP`, dual entry cards (`Upload APK File` & `Search Online Threats`), `32,000+ / 96.4% / <10 min / 100%` metrics bar, and 3-step analyst workflow.
  2. **Analyst Portal (`/login`):** Split-screen `Log in` / `Sign up` UI with one-click demo credential autofill (`analyst@boi.org.in`) and `FIG. 02` Signal Lab visual.
  3. **Workspace Dashboard (`/dashboard`):** 7 sidebar views (`Console Overview`, `Analyze APK`, `Search Threats`, `Threat Archives`, `Risk Analytics`, `Live Surveillance`, `Audit Trail / Config`) + 4-tab **Forensic Report View** (`GenAI Report`, `Explainable AI`, `Static RE`, `Cryptographic IOCs`) with `0–100` Recharts Risk Gauge and STIX 2.1 download.

---

## 4. Honest Project Scope (Implemented vs. Planned Future Work)

| Component | Current Status | Notes |
|---|---|---|
| Static Reverse Engineering (Androguard, APIs, C2, ARA, Entropy, Cert) | **Implemented** | `backend/analysis/static_analyzer.py` |
| Real XGBoost Classifier + SHAP TreeExplainer + 8 Fraud Rules | **Implemented** | Trained via `train_model.py` (`xgboost_model.pkl`) |
| Multi-View GenAI Threat Synthesis + Offline/Quota Fallback | **Implemented** | `backend/analysis/genai_reporter.py` |
| Online Threat Search (Google Play, Bank Registry, OTX, Local DB) | **Implemented** | Optional VT/MalwareBazaar keys in `.env` |
| SQLite Database + Live `/stats` & `/export_stix/{file_id}` | **Implemented** | `backend/database.py`, `stix_exporter.py` |
| React 19 + Tailwind v4 Signal Lab Dashboard & Report UI | **Implemented** | Full 7-view console + 4-tab forensic report |
| Dynamic Sandbox (Tier 2 Local AVD + Frida Instrumentation) | **Architectural / Planned** | Heavy emulator/Frida containerization scoped for Phase 2 |
| Automated 6-Hourly Web/Telegram Crawlers | **UI Telemetry Preview** | Live Surveillance view renders telemetry preview; scheduled crawlers planned |
| Multilingual Regional Customer Alert Generator | **Planned** | Next phase: Hindi/Marathi/Telugu/Tamil SMS alerts |

---

## 5. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7, Recharts 3, Lucide React, React Markdown, Axios, React Dropzone |
| **Backend API** | Python 3.10+, FastAPI, Uvicorn, Python-Multipart, Requests, Python-Dotenv |
| **Reverse Engineering** | Androguard (`3.4.0a1`), Zipfile/AXML/DEX String & Shannon Entropy Analyzers |
| **ML & Explainability** | XGBoost (`2.0.3`), Scikit-learn (`1.5.0`), SHAP (`0.45.1`), Pandas, Joblib |
| **Generative AI** | Google Gemini API (`google-generativeai`) with Multi-View Prompting |
| **Threat Intel & SIEM** | STIX 2.1 (`stix2`), TAXII 2 (`taxii2-client`), MITRE ATT&CK Mobile, Google Play Verification, AlienVault OTX |
| **Database & Infra** | SQLite 3 + SQLAlchemy ORM (`2.0.30`), Docker Compose (`postgres` + `redis` config included) |

---

## 6. Project Structure

```text
├── backend/
│   ├── main.py                     # FastAPI gateway (/upload_apk, /status, /report, /stats, /search_threat, /export_stix)
│   ├── database.py                 # SQLAlchemy ORM models, auto-migration & seed records (shieldscan.db)
│   ├── generate_test_apks.py       # Synthetic test APK generator (trojan + benign samples)
│   ├── requirements.txt            # Python package dependencies
│   ├── analysis/
│   │   ├── static_analyzer.py      # Deep static RE (Androguard, C2, ARA, entropy, cert)
│   │   ├── train_model.py          # XGBoost classifier training & artifact export
│   │   ├── ml_scorer.py            # XGBoost risk scoring, SHAP attribution & 8-rule fraud engine
│   │   └── genai_reporter.py       # Multi-View Gemini synthesis + resilient fallback
│   └── integrations/
│       ├── threat_search.py        # Multi-source online threat intelligence search
│       └── stix_exporter.py        # OASIS STIX 2.1 bundle generator (MITRE Mobile mapped)
├── frontend/
│   ├── index.html                  # Fonts & Signal Lab document head
│   ├── vite.config.js              # Vite + Tailwind v4 + backend proxy config
│   ├── package.json                # React 19 & UI dependencies
│   └── src/
│       ├── App.jsx                 # Client routing (/, /login, /dashboard)
│       ├── index.css               # Tailwind v4 theme & Signal Lab grid utilities
│       ├── pages/
│       │   ├── LandingPage.jsx     # Hero Signal Map, entry cards, stats & workflow
│       │   ├── LoginPage.jsx       # Split-screen auth with demo autofill
│       │   └── Dashboard.jsx       # 7-view analyst workspace
│       └── components/
│           ├── Header.jsx          # Workspace header bar
│           ├── Sidebar.jsx         # 7-module workspace navigation
│           ├── UploadZone.jsx      # Drag-and-drop APK intake + Online Search toggle
│           ├── ThreatSearchPanel.jsx # Online Threat Search results & OSINT cards
│           └── ReportView.jsx      # Risk Gauge, GenAI, SHAP, Static RE & IOC views
├── models/
│   ├── xgboost_model.pkl           # Trained XGBoost model binary
│   └── features.json               # 35-feature vocabulary
├── sample_apks/
│   ├── Fake_BOI_Rewards_Trojan.apk # Demo banking trojan sample
│   └── Safe_BOI_Calculator.apk     # Demo clean utility sample
├── docker-compose.yml              # Optional PostgreSQL + Redis containers
└── .gitignore                      # Excludes Ideation/, .env, uploads/, *.db, node_modules/
```

---

## 7. Running Locally & Testing

### Prerequisites
- Python 3.10+ (`pip install -r backend/requirements.txt` plus `python-dotenv`, `requests`, `joblib`)
- Node.js 18+ (`npm install` inside `frontend/`)

### Environment Configuration (Optional API Keys)
Create a `.env` file in the project root:
```env
GEMINI_API_KEY="your_gemini_api_key"
VT_API_KEY=""              # Optional: VirusTotal v3 API key
ABUSECH_AUTH_KEY=""        # Optional: Abuse.ch Auth-Key for MalwareBazaar
```
*(Note: Even without API keys, static RE, XGBoost, SHAP, fallback GenAI synthesis, SQLite persistence, Google Play verification, and Bank Registry search work out-of-the-box.)*

### Start Backend & Frontend
```powershell
# Terminal 1 — FastAPI Backend (Port 8000)
python -m uvicorn backend.main:app --port 8000

# Terminal 2 — React + Vite Frontend (Port 5173)
cd frontend
npm run dev
```

Open **`http://localhost:5173/`** in your browser.

### Verified Demo Test Samples (`sample_apks/`)
1. **`sample_apks/Fake_BOI_Rewards_Trojan.apk`** (Malicious Drinik/SOVA Simulation)
   - **Observed Output:** Risk Score **`94 / 100` (`CRITICAL`)** · Extracts `READ_SMS`, `RECEIVE_SMS`, `SYSTEM_ALERT_WINDOW`, `BIND_ACCESSIBILITY_SERVICE`, C2 URLs (`http://185.220.101.42/api/v1/otp-relay`, `https://boi-kyc-rewards-verify.top/login.php`), 4 ARA checks, and 8 fraud rules.
2. **`sample_apks/Safe_BOI_Calculator.apk`** (Benign App Simulation)
   - **Observed Output:** Risk Score **`0 / 100` (`LOW`)** · 2 normal network permissions, 0 critical banking permissions.
3. **Online Search Queries to Demo:**
   - `com.sbi.lotusintouch` $\rightarrow$ **`VERIFIED_OFFICIAL` (`5/100`)** via live Google Play + Bank Registry
   - `com.boi.rewards.giftpass.trojan` $\rightarrow$ **`CRITICAL` (`94/100`)** via Play Store `NOT_FOUND` + BOI impersonation + DB match
   - `185.220.101.42` $\rightarrow$ **`CRITICAL` (`94/100`)** via extracted C2 IP match in local repository

---

## 8. Suggested PPT Slide Outline (For Team Presentation)

1. **Title Slide:** ShieldScan AI — Generative AI & ML-Powered APK Malware Defense (BOI × IIT Hyderabad PS1).
2. **Problem Statement:** ₹18L Cr UPI scale, SOVA/Drinik trojans, 2–5 day manual RE bottleneck vs. 6-hour CERT-In mandate.
3. **Solution Overview:** Dual-entry platform (APK Upload + Online Threat Search) cutting analysis turnaround to under 10 minutes.
4. **System Architecture:** 5-layer pipeline diagram (Section 2 above).
5. **Deep Static Reverse Engineering:** Androguard, permissions, Dalvik APIs, C2 URL/IP extraction, ARA evasion, entropy & certificate checks.
6. **Real ML & Explainable AI (XAI):** 35-feature XGBoost classifier + `shap.TreeExplainer` + 8 Banking Fraud Rules (solving the AI black-box problem).
7. **GenAI Multi-View Synthesis & STIX 2.1:** Gemini 4-part CISO report + MITRE ATT&CK Mobile mapped STIX bundle for SIEM ingestion.
8. **Online Threat Discovery:** Google Play verification, Official Indian Bank Whitelist, AlienVault OTX, and optional VT/MalwareBazaar enrichment.
9. **Live Demo Results:** Side-by-side comparison of `Fake_BOI_Rewards_Trojan.apk` (**94/100**) vs. `Safe_BOI_Calculator.apk` (**0/100**) & Signal Lab UI screenshots.
10. **Current Scope & Future Roadmap:** Completed core vs. Phase 2 goals (Local AVD + Frida dynamic sandbox, 6-hour crawlers, multilingual RBI customer advisories).
