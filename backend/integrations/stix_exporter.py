"""
STIX 2.1 Threat Intelligence Exporter for ShieldScan AI.
Converts analysis results into a STIX 2.1 Bundle that can be
pushed to an Enterprise SIEM via TAXII.
"""
from stix2 import (
    Bundle, Malware, Indicator, AttackPattern,
    Relationship, CourseOfAction, Identity
)
import json
import datetime


def create_shieldscan_identity():
    """Create the ShieldScan AI identity as the report source."""
    return Identity(
        name="ShieldScan AI",
        identity_class="system",
        description="Generative AI-Powered APK Malware Analysis & Risk Scoring Platform"
    )


def generate_stix_bundle(static_data, risk_score, file_id):
    """
    Generate a STIX 2.1 Bundle from the analysis results.
    
    Args:
        static_data: dict from static_analyzer.py
        risk_score: int (0-100)
        file_id: str UUID of the analyzed file
    
    Returns:
        dict: The STIX 2.1 Bundle as a JSON-serializable dictionary
    """
    objects = []
    
    # 1. Source Identity
    identity = create_shieldscan_identity()
    objects.append(identity)
    
    # 2. Malware Object
    threat_level = "critical" if risk_score >= 80 else "high" if risk_score >= 60 else "medium" if risk_score >= 40 else "low"
    
    malware = Malware(
        name=f"Suspicious APK: {static_data.get('app_name', 'Unknown')}",
        description=f"Package: {static_data.get('package_name', 'Unknown')}. "
                    f"Risk Score: {risk_score}/100 ({threat_level.upper()}). "
                    f"Critical Permissions: {', '.join(static_data.get('critical_permissions', []))}.",
        malware_types=["trojan"],
        is_family=False,
        created_by_ref=identity.id
    )
    objects.append(malware)
    
    # 3. Indicator Objects (Hashes)
    hashes = static_data.get("hashes", {})
    if hashes:
        hash_pattern = " OR ".join([
            f"[file:hashes.'{k.upper()}' = '{v}']" for k, v in hashes.items()
        ])
        indicator = Indicator(
            name=f"File Hash Indicator for {static_data.get('app_name', 'Unknown')}",
            description=f"SHA-256, SHA-1, and MD5 hashes of the malicious APK.",
            pattern=hash_pattern,
            pattern_type="stix",
            valid_from=datetime.datetime.now(datetime.timezone.utc),
            created_by_ref=identity.id
        )
        objects.append(indicator)
        
        # Relationship: Indicator -> indicates -> Malware
        rel = Relationship(
            source_ref=indicator.id,
            target_ref=malware.id,
            relationship_type="indicates"
        )
        objects.append(rel)
    
    # 4. Attack Patterns (Based on critical permissions found)
    critical_perms = static_data.get("critical_permissions", [])
    
    attack_mapping = {
        "android.permission.READ_SMS": {
            "name": "Input Capture: SMS Interception",
            "external_id": "T1417.002",
            "description": "APK intercepts incoming SMS to steal OTPs."
        },
        "android.permission.SYSTEM_ALERT_WINDOW": {
            "name": "Input Capture: GUI Overlay",
            "external_id": "T1417.001",
            "description": "APK draws over banking apps with fake login screens."
        },
        "android.permission.BIND_ACCESSIBILITY_SERVICE": {
            "name": "Abuse Accessibility Features",
            "external_id": "T1453",
            "description": "APK abuses accessibility to auto-click and bypass MFA."
        },
        "android.permission.RECORD_AUDIO": {
            "name": "Audio Capture",
            "external_id": "T1429",
            "description": "APK records audio for surveillance purposes."
        }
    }
    
    for perm in critical_perms:
        if perm in attack_mapping:
            info = attack_mapping[perm]
            ap = AttackPattern(
                name=info["name"],
                description=info["description"],
                external_references=[{
                    "source_name": "mitre-mobile-attack",
                    "external_id": info["external_id"],
                    "url": f"https://attack.mitre.org/techniques/{info['external_id'].replace('.', '/')}"
                }],
                created_by_ref=identity.id
            )
            objects.append(ap)
            
            rel = Relationship(
                source_ref=malware.id,
                target_ref=ap.id,
                relationship_type="uses"
            )
            objects.append(rel)
    
    # 5. Course of Action
    if risk_score >= 80:
        action_desc = "Immediately block the APK hash across all endpoints. Issue a customer advisory. File CERT-In incident report within 6 hours."
    elif risk_score >= 60:
        action_desc = "Escalate to SOC for priority investigation. Issue internal advisory within 24 hours."
    else:
        action_desc = "Archive for periodic review. Monitor for behavioral drift."
    
    coa = CourseOfAction(
        name=f"Recommended Response for {static_data.get('app_name', 'Unknown')}",
        description=action_desc,
        created_by_ref=identity.id
    )
    objects.append(coa)
    
    rel = Relationship(
        source_ref=coa.id,
        target_ref=malware.id,
        relationship_type="mitigates"
    )
    objects.append(rel)
    
    # 6. Build the Bundle
    bundle = Bundle(objects=objects)
    
    return json.loads(bundle.serialize())


# Quick test if run directly
if __name__ == "__main__":
    dummy_static = {
        "app_name": "SBI Rewards Update",
        "package_name": "com.sbi.rewards.update.malicious",
        "hashes": {
            "md5": "d41d8cd98f00b204e9800998ecf8427e",
            "sha1": "da39a3ee5e6b4b0d3255bfef95601890afd80709",
            "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
        },
        "permissions_count": 25,
        "critical_permissions": [
            "android.permission.READ_SMS",
            "android.permission.SYSTEM_ALERT_WINDOW"
        ],
        "risky_apis": ["sendTextMessage"]
    }
    
    bundle = generate_stix_bundle(dummy_static, risk_score=92, file_id="test-123")
    print(json.dumps(bundle, indent=2))
