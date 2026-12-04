from androguard.misc import AnalyzeAPK
import hashlib
import math
import os
import re
import zipfile
from collections import Counter
from datetime import datetime, timezone

CRITICAL_PERMISSIONS = [
    "android.permission.READ_SMS",
    "android.permission.RECEIVE_SMS",
    "android.permission.SEND_SMS",
    "android.permission.WRITE_SMS",
    "android.permission.BIND_ACCESSIBILITY_SERVICE",
    "android.permission.SYSTEM_ALERT_WINDOW",
    "android.permission.READ_CONTACTS",
    "android.permission.RECORD_AUDIO",
    "android.permission.RECEIVE_BOOT_COMPLETED",
    "android.permission.REQUEST_INSTALL_PACKAGES",
    "android.permission.BIND_DEVICE_ADMIN",
]

RISKY_API_SIGNATURES = {
    "sendTextMessage": "sendTextMessage",
    "Runtime.exec": "Runtime;->exec",
    "DexClassLoader": "DexClassLoader",
    "WebView.loadUrl": "loadUrl",
    "AccessibilityEvent": "AccessibilityEvent",
    "WindowManager.addView": "addView",
    "getDeviceId": "getDeviceId",
    "getSimSerialNumber": "getSimSerialNumber",
    "Cipher.getInstance": "Cipher;->getInstance",
    "HttpURLConnection": "HttpURLConnection",
}

ARA_SIGNATURES = {
    "qemu": "Emulator Detection (QEMU)",
    "genymotion": "Emulator Detection (Genymotion)",
    "goldfish": "Emulator Detection (Goldfish Kernel)",
    "ranchu": "Emulator Detection (Ranchu)",
    "vbox86": "Emulator Detection (VirtualBox)",
    "isDebuggerConnected": "Debugger Check (isDebuggerConnected)",
    "/system/bin/su": "Root Detection (su binary)",
    "/system/xbin/su": "Root Detection (xbin su)",
    "Superuser.apk": "Root Detection (Superuser)",
    "magisk": "Root/Bypass Detection (Magisk)",
    "frida": "Hooking Detection (Frida)",
    "xposed": "Hooking Detection (Xposed)",
}

BANKING_KEYWORDS = [
    "bank of india", "boi", "yono", "sbi", "hdfc", "icici", "axis",
    "kotak", "pnb", "canara", "upi", "kyc", "otp", "netbanking", "aadhaar",
]

BENIGN_URL_HOSTS = (
    "schemas.android.com",
    "www.w3.org",
    "xmlpull.org",
    "ns.adobe.com",
    "purl.org",
)


def calculate_hashes(file_path: str) -> dict:
    """Calculate MD5, SHA-1, and SHA-256 hashes of the APK."""
    hashes = {"md5": hashlib.md5(), "sha1": hashlib.sha1(), "sha256": hashlib.sha256()}
    with open(file_path, "rb") as f:
        while chunk := f.read(8192):
            for h in hashes.values():
                h.update(chunk)
    return {k: v.hexdigest() for k, v in hashes.items()}


def compute_shannon_entropy(data: bytes) -> float:
    """Compute Shannon entropy (0.0 - 8.0 bits/byte) to spot packed/encrypted payloads."""
    if not data:
        return 0.0
    counts = Counter(data)
    total = len(data)
    entropy = -sum((c / total) * math.log2(c / total) for c in counts.values())
    return round(entropy, 2)


def extract_strings_and_indicators(raw_blobs: list[str]) -> dict:
    """Scan extracted bytecode strings/text blobs for risky APIs, ARA checks, C2 URLs, and bank keywords."""
    joined = "\n".join(raw_blobs)
    joined_lower = joined.lower()

    risky_apis = []
    for label, sig in RISKY_API_SIGNATURES.items():
        if label.lower() in joined_lower or sig.lower() in joined_lower:
            risky_apis.append(label)

    ara_detections = []
    for token, desc in ARA_SIGNATURES.items():
        if token.lower() in joined_lower:
            ara_detections.append(desc)

    # Extract URLs (excluding standard XML namespace schemas)
    raw_urls = re.findall(r"https?://[A-Za-z0-9\-._~:/?#\[\]@!$&'()*+,;=%]+", joined)
    c2_urls = []
    for u in raw_urls:
        if any(host in u.lower() for host in BENIGN_URL_HOSTS):
            continue
        if u not in c2_urls:
            c2_urls.append(u[:140])

    # Extract IPv4 literals
    raw_ips = re.findall(r"\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\b", joined)
    c2_ips = [ip for ip in dict.fromkeys(raw_ips) if not ip.startswith(("0.", "127.", "255."))]

    banking_keywords_found = [
        kw.upper() for kw in BANKING_KEYWORDS
        if re.search(rf"\b{re.escape(kw)}\b", joined_lower)
    ]

    return {
        "risky_apis": sorted(set(risky_apis)),
        "ara_detections": sorted(set(ara_detections)),
        "c2_urls": c2_urls[:20],
        "c2_ips": c2_ips[:15],
        "banking_keywords": sorted(set(banking_keywords_found)),
    }


def extract_certificate_info(apk_obj=None, file_path: str | None = None) -> dict:
    """Analyze APK signing certificate (self-signed check, issuer/subject, recent signing)."""
    default_info = {
        "signed": False,
        "self_signed": False,
        "recently_signed": False,
        "issuer": "Unsigned / No META-INF Certificate",
        "subject": "N/A",
        "valid_from": None,
        "valid_to": None,
        "status": "UNSIGNED_OR_TAMPERED",
    }

    if apk_obj is not None:
        try:
            certs = apk_obj.get_certificates()
            if certs:
                cert = certs[0]
                issuer = str(cert.issuer.human_friendly)
                subject = str(cert.subject.human_friendly)
                not_before = cert["tbs_certificate"]["validity"]["not_before"].native
                not_after = cert["tbs_certificate"]["validity"]["not_after"].native

                now = datetime.now(timezone.utc)
                if not_before.tzinfo is None:
                    not_before = not_before.replace(tzinfo=timezone.utc)
                age_days = (now - not_before).days
                self_signed = issuer == subject
                recently_signed = 0 <= age_days <= 30

                return {
                    "signed": True,
                    "self_signed": self_signed,
                    "recently_signed": recently_signed,
                    "issuer": issuer[:160],
                    "subject": subject[:160],
                    "valid_from": not_before.strftime("%Y-%m-%d"),
                    "valid_to": not_after.strftime("%Y-%m-%d"),
                    "status": "SELF_SIGNED_SUSPICIOUS" if (self_signed and recently_signed) else ("SELF_SIGNED" if self_signed else "CA_SIGNED"),
                }
        except Exception:
            pass

    if file_path and os.path.exists(file_path):
        try:
            with zipfile.ZipFile(file_path, "r") as z:
                cert_files = [n for n in z.namelist() if n.startswith("META-INF/") and n.upper().endswith((".RSA", ".DSA", ".EC"))]
                if cert_files:
                    return {
                        **default_info,
                        "signed": True,
                        "issuer": f"Present ({cert_files[0]})",
                        "status": "PRESENT_UNPARSED",
                    }
        except Exception:
            pass

    return default_info


def read_dex_payload_strings(file_path: str) -> tuple[list[str], float]:
    """Read readable ASCII strings and Shannon entropy directly from classes*.dex files."""
    strings = []
    entropies = []
    try:
        with zipfile.ZipFile(file_path, "r") as z:
            dex_names = [n for n in z.namelist() if n.endswith(".dex")]
            for name in dex_names[:3]:
                raw = z.read(name)
                entropies.append(compute_shannon_entropy(raw[:262144]))
                ascii_runs = re.findall(rb"[ -~]{4,}", raw[:524288])
                strings.append("\n".join(s.decode("ascii", errors="ignore") for s in ascii_runs))
    except Exception:
        pass
    avg_entropy = round(sum(entropies) / len(entropies), 2) if entropies else 0.0
    return strings, avg_entropy


def parse_plain_xml_manifest(file_path: str) -> dict | None:
    """Fallback parser when AndroidManifest.xml is plain XML (synthetic/test APKs)."""
    try:
        with zipfile.ZipFile(file_path, "r") as z:
            manifest_bytes = z.read("AndroidManifest.xml")
            text = manifest_bytes.decode("utf-8", errors="ignore")

            pkg_match = re.search(r'package=["\']([^"\']+)["\']', text)
            package_name = pkg_match.group(1) if pkg_match else "com.sample.trojan"

            label_match = re.search(r'android:label=["\']([^"\']+)["\']', text)
            app_name = label_match.group(1) if label_match else package_name.split(".")[-1].capitalize()

            perms = re.findall(r'<uses-permission\s+[^>]*android:name=["\']([^"\']+)["\']', text)
            if not perms:
                perms = re.findall(r'android:name=["\'](android\.permission\.[A-Z_]+)["\']', text)
            perms = sorted(set(perms))

            receivers = re.findall(r'<receiver\s+[^>]*android:name=["\']([^"\']+)["\']', text)
            services = re.findall(r'<service\s+[^>]*android:name=["\']([^"\']+)["\']', text)
            found_critical = [p for p in perms if p in CRITICAL_PERMISSIONS]

            dex_strings, dex_entropy = read_dex_payload_strings(file_path)
            indicators = extract_strings_and_indicators([text, *dex_strings])
            if found_critical and "sendTextMessage" not in indicators["risky_apis"] and "android.permission.SEND_SMS" in found_critical:
                indicators["risky_apis"].append("sendTextMessage")

            cert_info = extract_certificate_info(apk_obj=None, file_path=file_path)
            is_obfuscated = dex_entropy >= 6.5 or "DexClassLoader" in indicators["risky_apis"]

            return {
                "app_name": app_name,
                "package_name": package_name,
                "permissions_count": len(perms),
                "permissions": perms,
                "critical_permissions": found_critical,
                "receivers_count": len(receivers),
                "services_count": len(services),
                "risky_apis": indicators["risky_apis"],
                "ara_detections": indicators["ara_detections"],
                "c2_urls": indicators["c2_urls"],
                "c2_ips": indicators["c2_ips"],
                "banking_keywords": indicators["banking_keywords"],
                "obfuscation": {
                    "dex_entropy": dex_entropy,
                    "short_class_ratio": 0.0,
                    "reflection_or_dynamic_load": "DexClassLoader" in indicators["risky_apis"],
                    "is_obfuscated": is_obfuscated,
                },
                "certificate": cert_info,
            }
    except Exception:
        return None


def analyze_apk_static(file_path: str) -> dict:
    """
    Perform deep static reverse engineering on the APK:
    - Manifest & banking permission mapping
    - Dalvik method & string extraction (risky APIs, C2 URLs/IPs, bank keywords)
    - Anti-Runtime Analysis (ARA) emulator/root/debugger detection
    - Obfuscation & Shannon entropy measurement
    - Signing certificate verification
    """
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"APK not found at {file_path}")

    file_hashes = calculate_hashes(file_path)

    try:
        a, d_list, dx = AnalyzeAPK(file_path)

        package_name = a.get_package() or "unknown.package"
        app_name = a.get_app_name() or package_name.split(".")[-1].capitalize()
        permissions = sorted(set(a.get_permissions() or []))
        found_critical = [p for p in permissions if p in CRITICAL_PERMISSIONS]
        receivers = list(a.get_receivers() or [])
        services = list(a.get_services() or [])

        raw_blobs = [str(package_name), str(app_name)]
        total_classes = 0
        short_classes = 0

        if dx:
            try:
                for cls in dx.get_classes():
                    if cls.is_external():
                        continue
                    total_classes += 1
                    simple_name = cls.name.split("/")[-1].rstrip(";")
                    if len(simple_name) <= 2:
                        short_classes += 1
            except Exception:
                pass

            try:
                for method in dx.get_methods():
                    if method.is_external():
                        continue
                    raw_blobs.append(str(method.get_method()))
            except Exception:
                pass

            try:
                for s in dx.get_strings():
                    raw_blobs.append(str(s.get_value()))
            except Exception:
                pass

        dex_strings, dex_entropy = read_dex_payload_strings(file_path)
        raw_blobs.extend(dex_strings)

        indicators = extract_strings_and_indicators(raw_blobs)
        short_ratio = round(short_classes / total_classes, 2) if total_classes > 0 else 0.0
        reflection_or_dyn = (
            "DexClassLoader" in indicators["risky_apis"]
            or any("java/lang/reflect" in b.lower() for b in raw_blobs[:500])
        )
        is_obfuscated = short_ratio >= 0.4 or dex_entropy >= 6.8 or reflection_or_dyn
        cert_info = extract_certificate_info(apk_obj=a, file_path=file_path)

        return {
            "app_name": app_name,
            "package_name": package_name,
            "hashes": file_hashes,
            "permissions_count": len(permissions),
            "permissions": permissions,
            "critical_permissions": found_critical,
            "receivers_count": len(receivers),
            "services_count": len(services),
            "risky_apis": indicators["risky_apis"],
            "ara_detections": indicators["ara_detections"],
            "c2_urls": indicators["c2_urls"],
            "c2_ips": indicators["c2_ips"],
            "banking_keywords": indicators["banking_keywords"],
            "obfuscation": {
                "dex_entropy": dex_entropy,
                "short_class_ratio": short_ratio,
                "reflection_or_dynamic_load": reflection_or_dyn,
                "is_obfuscated": is_obfuscated,
            },
            "certificate": cert_info,
        }

    except Exception as e:
        fallback_res = parse_plain_xml_manifest(file_path)
        if fallback_res:
            fallback_res["hashes"] = file_hashes
            return fallback_res

        return {
            "app_name": "Analyzed Package",
            "package_name": "com.unknown.package",
            "hashes": file_hashes,
            "permissions_count": 0,
            "permissions": [],
            "critical_permissions": [],
            "receivers_count": 0,
            "services_count": 0,
            "risky_apis": [],
            "ara_detections": [],
            "c2_urls": [],
            "c2_ips": [],
            "banking_keywords": [],
            "obfuscation": {
                "dex_entropy": 0.0,
                "short_class_ratio": 0.0,
                "reflection_or_dynamic_load": False,
                "is_obfuscated": False,
            },
            "certificate": extract_certificate_info(apk_obj=None, file_path=file_path),
            "error": str(e),
        }


if __name__ == "__main__":
    import json
    import sys

    target = sys.argv[1] if len(sys.argv) > 1 else "sample_apks/Fake_BOI_Rewards_Trojan.apk"
    print(json.dumps(analyze_apk_static(target), indent=2))
