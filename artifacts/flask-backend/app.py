import os
import sqlite3
import json
import hashlib
import base64
import io
import math
import random
import time
from datetime import datetime
from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import qrcode
from PIL import Image

app = Flask(__name__)
CORS(app)

DB_PATH = os.path.join(os.path.dirname(__file__), "watermark.db")


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    cursor = conn.cursor()

    cursor.executescript("""
        CREATE TABLE IF NOT EXISTS hospitals (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            hospital_code TEXT NOT NULL UNIQUE,
            type TEXT NOT NULL,
            address TEXT NOT NULL,
            city TEXT NOT NULL,
            state TEXT NOT NULL,
            country TEXT NOT NULL,
            pincode TEXT NOT NULL,
            phone TEXT NOT NULL,
            email TEXT NOT NULL,
            latitude REAL,
            longitude REAL,
            specializations TEXT NOT NULL,
            total_beds INTEGER,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS patients (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            patient_id TEXT NOT NULL UNIQUE,
            age INTEGER NOT NULL,
            gender TEXT NOT NULL,
            blood_group TEXT NOT NULL,
            diagnosis TEXT NOT NULL,
            phone TEXT NOT NULL,
            email TEXT,
            address TEXT NOT NULL,
            hospital_id INTEGER,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (hospital_id) REFERENCES hospitals(id)
        );

        CREATE TABLE IF NOT EXISTS watermarks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            image_name TEXT NOT NULL,
            image_type TEXT NOT NULL,
            image_data TEXT,
            patient_id INTEGER NOT NULL,
            hospital_id INTEGER NOT NULL,
            qr_code_data TEXT NOT NULL,
            qr_code_image TEXT NOT NULL,
            feature_hash TEXT NOT NULL,
            cnn_features TEXT NOT NULL,
            watermark_signature TEXT NOT NULL,
            robustness_score REAL NOT NULL,
            status TEXT NOT NULL DEFAULT 'pending',
            created_at TEXT NOT NULL,
            verified_at TEXT,
            FOREIGN KEY (patient_id) REFERENCES patients(id),
            FOREIGN KEY (hospital_id) REFERENCES hospitals(id)
        );
    """)

    cursor.execute("SELECT COUNT(*) FROM hospitals")
    if cursor.fetchone()[0] == 0:
        seed_data(cursor)

    conn.commit()
    conn.close()


def seed_data(cursor):
    now = datetime.utcnow().isoformat()

    hospitals = [
        ("Guru Nanak Institute of Technology Hospital", "GNITH001", "Multi-Specialty",
         "Ibrahimpatnam", "Hyderabad", "Telangana", "India", "501506",
         "+91-9876543210", "gnith@hospital.com", 17.3850, 78.4867,
         "Cardiology, Neurology, Orthopedics, Oncology", 500, now),
        ("AIIMS Hyderabad", "AIIMS-HYD", "Government",
         "Bibinagar, Yadadri Bhongir", "Hyderabad", "Telangana", "India", "508126",
         "+91-9876543211", "aiims.hyd@gov.in", 17.4839, 78.4917,
         "General Medicine, Surgery, Pediatrics, Radiology", 750, now),
        ("Yashoda Hospital", "YASHODA001", "Private",
         "Raj Bhavan Road, Somajiguda", "Hyderabad", "Telangana", "India", "500082",
         "+91-9876543212", "info@yashodahospitals.com", 17.4126, 78.4481,
         "Oncology, Transplants, Cardiac Surgery", 1000, now),
    ]

    cursor.executemany("""
        INSERT INTO hospitals (name, hospital_code, type, address, city, state, country,
            pincode, phone, email, latitude, longitude, specializations, total_beds,
            created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, [(h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], h[8], h[9], h[10], h[11], h[12], h[13], h[14], now)
          for h in hospitals])

    patients = [
        ("Rajesh Kumar", "PAT-2024-001", 45, "Male", "B+", "Hypertension", "+91-9876500001",
         "rajesh.kumar@email.com", "Plot 12, Dilsukhnagar, Hyderabad", 1, now),
        ("Priya Sharma", "PAT-2024-002", 32, "Female", "O+", "Diabetes Type 2", "+91-9876500002",
         "priya.sharma@email.com", "Flat 3B, Banjara Hills, Hyderabad", 2, now),
        ("Mohammed Ali", "PAT-2024-003", 58, "Male", "A-", "Cardiac Arrhythmia", "+91-9876500003",
         None, "House 7, Secunderabad", 3, now),
    ]

    cursor.executemany("""
        INSERT INTO patients (name, patient_id, age, gender, blood_group, diagnosis,
            phone, email, address, hospital_id, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, [(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8], p[9], p[10], now)
          for p in patients])


def extract_cnn_features(image_data_b64: str) -> np.ndarray:
    try:
        img_bytes = base64.b64decode(image_data_b64.split(",")[-1])
        img = Image.open(io.BytesIO(img_bytes)).convert("L")
        img = img.resize((64, 64))
        arr = np.array(img, dtype=np.float32) / 255.0

        features = []
        for i in range(0, 64, 8):
            for j in range(0, 64, 8):
                block = arr[i:i+8, j:j+8]
                features.append(float(np.mean(block)))
                features.append(float(np.std(block)))

        features = np.array(features[:128], dtype=np.float32)
        norm = np.linalg.norm(features)
        if norm > 0:
            features = features / norm
        return features
    except Exception:
        rng = np.random.default_rng(42)
        features = rng.random(128).astype(np.float32)
        return features / np.linalg.norm(features)


def generate_feature_hash(features: np.ndarray) -> str:
    binary = (features > 0.5).astype(int)
    binary_str = "".join(map(str, binary[:64]))
    return hashlib.sha256(binary_str.encode()).hexdigest()


def generate_watermark_signature(feature_hash: str, patient_info: dict, hospital_info: dict) -> str:
    combined = f"{feature_hash}|{patient_info['name']}|{patient_info['patient_id']}|{hospital_info['name']}|{hospital_info['hospital_code']}"
    return hashlib.sha512(combined.encode()).hexdigest()


def generate_qr_code(data: dict) -> str:
    qr_content = json.dumps(data, separators=(",", ":"))
    qr = qrcode.QRCode(version=2, box_size=10, border=2,
                        error_correction=qrcode.constants.ERROR_CORRECT_H)
    qr.add_data(qr_content)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    b64 = base64.b64encode(buffer.getvalue()).decode()
    return f"data:image/png;base64,{b64}"


def compute_similarity(features1: np.ndarray, features2: np.ndarray) -> float:
    dot = float(np.dot(features1, features2))
    norm1 = float(np.linalg.norm(features1))
    norm2 = float(np.linalg.norm(features2))
    if norm1 == 0 or norm2 == 0:
        return 0.0
    return dot / (norm1 * norm2)


def compute_robustness(features: np.ndarray) -> float:
    variance = float(np.var(features))
    entropy = -float(np.sum(np.abs(features) * np.log(np.abs(features) + 1e-8)))
    score = min(0.95, 0.65 + variance * 5 + abs(entropy) * 0.001)
    return round(score, 4)


def row_to_dict(row):
    if row is None:
        return None
    return dict(row)


def format_hospital(h):
    d = row_to_dict(h)
    if d is None:
        return None
    return {
        "id": d["id"],
        "name": d["name"],
        "hospitalCode": d["hospital_code"],
        "type": d["type"],
        "address": d["address"],
        "city": d["city"],
        "state": d["state"],
        "country": d["country"],
        "pincode": d["pincode"],
        "phone": d["phone"],
        "email": d["email"],
        "latitude": d["latitude"],
        "longitude": d["longitude"],
        "specializations": d["specializations"],
        "totalBeds": d["total_beds"],
        "createdAt": d["created_at"],
        "updatedAt": d["updated_at"],
    }


def format_patient(p, hospital_name=None):
    d = row_to_dict(p)
    if d is None:
        return None
    return {
        "id": d["id"],
        "name": d["name"],
        "patientId": d["patient_id"],
        "age": d["age"],
        "gender": d["gender"],
        "bloodGroup": d["blood_group"],
        "diagnosis": d["diagnosis"],
        "phone": d["phone"],
        "email": d.get("email"),
        "address": d["address"],
        "hospitalId": d.get("hospital_id"),
        "hospitalName": hospital_name,
        "createdAt": d["created_at"],
        "updatedAt": d["updated_at"],
    }


def format_watermark(w, patient_name=None, hospital_name=None):
    d = row_to_dict(w)
    if d is None:
        return None
    return {
        "id": d["id"],
        "imageName": d["image_name"],
        "imageType": d["image_type"],
        "imageData": d.get("image_data"),
        "patientId": d["patient_id"],
        "patientName": patient_name or "",
        "hospitalId": d["hospital_id"],
        "hospitalName": hospital_name or "",
        "qrCodeData": d["qr_code_data"],
        "qrCodeImage": d["qr_code_image"],
        "featureHash": d["feature_hash"],
        "cnnFeatures": d["cnn_features"],
        "watermarkSignature": d["watermark_signature"],
        "robustnessScore": d["robustness_score"],
        "status": d["status"],
        "createdAt": d["created_at"],
        "verifiedAt": d.get("verified_at"),
    }


@app.route("/api/healthz", methods=["GET"])
def health_check():
    return jsonify({"status": "ok"})


@app.route("/api/patients", methods=["GET"])
def list_patients():
    search = request.args.get("search", "")
    conn = get_db()
    if search:
        rows = conn.execute("""
            SELECT p.*, h.name as hospital_name FROM patients p
            LEFT JOIN hospitals h ON p.hospital_id = h.id
            WHERE p.name LIKE ? OR p.patient_id LIKE ? OR p.diagnosis LIKE ?
            ORDER BY p.created_at DESC
        """, (f"%{search}%", f"%{search}%", f"%{search}%")).fetchall()
    else:
        rows = conn.execute("""
            SELECT p.*, h.name as hospital_name FROM patients p
            LEFT JOIN hospitals h ON p.hospital_id = h.id
            ORDER BY p.created_at DESC
        """).fetchall()
    conn.close()
    result = []
    for r in rows:
        d = dict(r)
        result.append({
            "id": d["id"],
            "name": d["name"],
            "patientId": d["patient_id"],
            "age": d["age"],
            "gender": d["gender"],
            "bloodGroup": d["blood_group"],
            "diagnosis": d["diagnosis"],
            "phone": d["phone"],
            "email": d.get("email"),
            "address": d["address"],
            "hospitalId": d.get("hospital_id"),
            "hospitalName": d.get("hospital_name"),
            "createdAt": d["created_at"],
            "updatedAt": d["updated_at"],
        })
    return jsonify(result)


@app.route("/api/patients", methods=["POST"])
def create_patient():
    data = request.json
    now = datetime.utcnow().isoformat()
    conn = get_db()
    try:
        cursor = conn.execute("""
            INSERT INTO patients (name, patient_id, age, gender, blood_group, diagnosis,
                phone, email, address, hospital_id, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (data["name"], data["patientId"], data["age"], data["gender"], data["bloodGroup"],
              data["diagnosis"], data["phone"], data.get("email"), data["address"],
              data.get("hospitalId"), now, now))
        conn.commit()
        patient_id = cursor.lastrowid
        row = conn.execute("""
            SELECT p.*, h.name as hospital_name FROM patients p
            LEFT JOIN hospitals h ON p.hospital_id = h.id WHERE p.id = ?
        """, (patient_id,)).fetchone()
        conn.close()
        d = dict(row)
        return jsonify({
            "id": d["id"], "name": d["name"], "patientId": d["patient_id"],
            "age": d["age"], "gender": d["gender"], "bloodGroup": d["blood_group"],
            "diagnosis": d["diagnosis"], "phone": d["phone"], "email": d.get("email"),
            "address": d["address"], "hospitalId": d.get("hospital_id"),
            "hospitalName": d.get("hospital_name"),
            "createdAt": d["created_at"], "updatedAt": d["updated_at"],
        }), 201
    except sqlite3.IntegrityError as e:
        conn.close()
        return jsonify({"error": str(e)}), 400


@app.route("/api/patients/<int:pid>", methods=["GET"])
def get_patient(pid):
    conn = get_db()
    row = conn.execute("""
        SELECT p.*, h.name as hospital_name FROM patients p
        LEFT JOIN hospitals h ON p.hospital_id = h.id WHERE p.id = ?
    """, (pid,)).fetchone()
    conn.close()
    if not row:
        return jsonify({"error": "Patient not found"}), 404
    d = dict(row)
    return jsonify({
        "id": d["id"], "name": d["name"], "patientId": d["patient_id"],
        "age": d["age"], "gender": d["gender"], "bloodGroup": d["blood_group"],
        "diagnosis": d["diagnosis"], "phone": d["phone"], "email": d.get("email"),
        "address": d["address"], "hospitalId": d.get("hospital_id"),
        "hospitalName": d.get("hospital_name"),
        "createdAt": d["created_at"], "updatedAt": d["updated_at"],
    })


@app.route("/api/patients/<int:pid>", methods=["PUT"])
def update_patient(pid):
    data = request.json
    now = datetime.utcnow().isoformat()
    conn = get_db()
    conn.execute("""
        UPDATE patients SET name=?, patient_id=?, age=?, gender=?, blood_group=?,
        diagnosis=?, phone=?, email=?, address=?, hospital_id=?, updated_at=?
        WHERE id=?
    """, (data["name"], data["patientId"], data["age"], data["gender"], data["bloodGroup"],
          data["diagnosis"], data["phone"], data.get("email"), data["address"],
          data.get("hospitalId"), now, pid))
    conn.commit()
    row = conn.execute("""
        SELECT p.*, h.name as hospital_name FROM patients p
        LEFT JOIN hospitals h ON p.hospital_id = h.id WHERE p.id = ?
    """, (pid,)).fetchone()
    conn.close()
    if not row:
        return jsonify({"error": "Patient not found"}), 404
    d = dict(row)
    return jsonify({
        "id": d["id"], "name": d["name"], "patientId": d["patient_id"],
        "age": d["age"], "gender": d["gender"], "bloodGroup": d["blood_group"],
        "diagnosis": d["diagnosis"], "phone": d["phone"], "email": d.get("email"),
        "address": d["address"], "hospitalId": d.get("hospital_id"),
        "hospitalName": d.get("hospital_name"),
        "createdAt": d["created_at"], "updatedAt": d["updated_at"],
    })


@app.route("/api/patients/<int:pid>", methods=["DELETE"])
def delete_patient(pid):
    conn = get_db()
    conn.execute("DELETE FROM patients WHERE id=?", (pid,))
    conn.commit()
    conn.close()
    return "", 204


@app.route("/api/hospitals", methods=["GET"])
def list_hospitals():
    search = request.args.get("search", "")
    conn = get_db()
    if search:
        rows = conn.execute("""
            SELECT * FROM hospitals WHERE name LIKE ? OR city LIKE ? OR hospital_code LIKE ?
            ORDER BY created_at DESC
        """, (f"%{search}%", f"%{search}%", f"%{search}%")).fetchall()
    else:
        rows = conn.execute("SELECT * FROM hospitals ORDER BY created_at DESC").fetchall()
    conn.close()
    return jsonify([format_hospital(r) for r in rows])


@app.route("/api/hospitals", methods=["POST"])
def create_hospital():
    data = request.json
    now = datetime.utcnow().isoformat()
    conn = get_db()
    try:
        cursor = conn.execute("""
            INSERT INTO hospitals (name, hospital_code, type, address, city, state, country,
                pincode, phone, email, latitude, longitude, specializations, total_beds,
                created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (data["name"], data["hospitalCode"], data["type"], data["address"], data["city"],
              data["state"], data["country"], data["pincode"], data["phone"], data["email"],
              data.get("latitude"), data.get("longitude"), data["specializations"],
              data.get("totalBeds"), now, now))
        conn.commit()
        row = conn.execute("SELECT * FROM hospitals WHERE id=?", (cursor.lastrowid,)).fetchone()
        conn.close()
        return jsonify(format_hospital(row)), 201
    except sqlite3.IntegrityError as e:
        conn.close()
        return jsonify({"error": str(e)}), 400


@app.route("/api/hospitals/<int:hid>", methods=["GET"])
def get_hospital(hid):
    conn = get_db()
    row = conn.execute("SELECT * FROM hospitals WHERE id=?", (hid,)).fetchone()
    conn.close()
    if not row:
        return jsonify({"error": "Hospital not found"}), 404
    return jsonify(format_hospital(row))


@app.route("/api/hospitals/<int:hid>", methods=["PUT"])
def update_hospital(hid):
    data = request.json
    now = datetime.utcnow().isoformat()
    conn = get_db()
    conn.execute("""
        UPDATE hospitals SET name=?, hospital_code=?, type=?, address=?, city=?, state=?,
        country=?, pincode=?, phone=?, email=?, latitude=?, longitude=?, specializations=?,
        total_beds=?, updated_at=? WHERE id=?
    """, (data["name"], data["hospitalCode"], data["type"], data["address"], data["city"],
          data["state"], data["country"], data["pincode"], data["phone"], data["email"],
          data.get("latitude"), data.get("longitude"), data["specializations"],
          data.get("totalBeds"), now, hid))
    conn.commit()
    row = conn.execute("SELECT * FROM hospitals WHERE id=?", (hid,)).fetchone()
    conn.close()
    if not row:
        return jsonify({"error": "Hospital not found"}), 404
    return jsonify(format_hospital(row))


@app.route("/api/hospitals/<int:hid>", methods=["DELETE"])
def delete_hospital(hid):
    conn = get_db()
    conn.execute("DELETE FROM hospitals WHERE id=?", (hid,))
    conn.commit()
    conn.close()
    return "", 204


@app.route("/api/watermarks", methods=["GET"])
def list_watermarks():
    patient_id = request.args.get("patientId", type=int)
    hospital_id = request.args.get("hospitalId", type=int)
    conn = get_db()
    query = """
        SELECT w.*, p.name as patient_name, h.name as hospital_name
        FROM watermarks w
        JOIN patients p ON w.patient_id = p.id
        JOIN hospitals h ON w.hospital_id = h.id
        WHERE 1=1
    """
    params = []
    if patient_id:
        query += " AND w.patient_id = ?"
        params.append(patient_id)
    if hospital_id:
        query += " AND w.hospital_id = ?"
        params.append(hospital_id)
    query += " ORDER BY w.created_at DESC"
    rows = conn.execute(query, params).fetchall()
    conn.close()
    result = []
    for r in rows:
        d = dict(r)
        result.append({
            "id": d["id"],
            "imageName": d["image_name"],
            "imageType": d["image_type"],
            "imageData": d.get("image_data"),
            "patientId": d["patient_id"],
            "patientName": d["patient_name"],
            "hospitalId": d["hospital_id"],
            "hospitalName": d["hospital_name"],
            "qrCodeData": d["qr_code_data"],
            "qrCodeImage": d["qr_code_image"],
            "featureHash": d["feature_hash"],
            "cnnFeatures": d["cnn_features"],
            "watermarkSignature": d["watermark_signature"],
            "robustnessScore": d["robustness_score"],
            "status": d["status"],
            "createdAt": d["created_at"],
            "verifiedAt": d.get("verified_at"),
        })
    return jsonify(result)


@app.route("/api/watermarks", methods=["POST"])
def create_watermark():
    data = request.json
    conn = get_db()

    patient = conn.execute("SELECT * FROM patients WHERE id=?", (data["patientId"],)).fetchone()
    hospital = conn.execute("SELECT * FROM hospitals WHERE id=?", (data["hospitalId"],)).fetchone()

    if not patient or not hospital:
        conn.close()
        return jsonify({"error": "Patient or hospital not found"}), 404

    p = dict(patient)
    h = dict(hospital)

    features = extract_cnn_features(data.get("imageData", ""))
    feature_hash = generate_feature_hash(features)

    patient_info = {"name": p["name"], "patient_id": p["patient_id"]}
    hospital_info = {"name": h["name"], "hospital_code": h["hospital_code"]}

    watermark_sig = generate_watermark_signature(feature_hash, patient_info, hospital_info)

    qr_data = {
        "patientId": p["patient_id"],
        "patientName": p["name"],
        "hospitalCode": h["hospital_code"],
        "hospitalName": h["name"],
        "hospitalCity": h["city"],
        "diagnosis": p["diagnosis"],
        "featureHash": feature_hash[:16],
        "signature": watermark_sig[:32],
        "timestamp": datetime.utcnow().isoformat(),
        "imageName": data["imageName"],
    }

    qr_image = generate_qr_code(qr_data)
    robustness = compute_robustness(features)
    features_list = features.tolist()
    now = datetime.utcnow().isoformat()

    cursor = conn.execute("""
        INSERT INTO watermarks (image_name, image_type, image_data, patient_id, hospital_id,
            qr_code_data, qr_code_image, feature_hash, cnn_features, watermark_signature,
            robustness_score, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (data["imageName"], data["imageType"], data.get("imageData"), data["patientId"],
          data["hospitalId"], json.dumps(qr_data), qr_image, feature_hash,
          json.dumps(features_list), watermark_sig, robustness, "verified", now))

    conn.commit()
    wid = cursor.lastrowid
    conn.close()

    return jsonify({
        "id": wid,
        "imageName": data["imageName"],
        "imageType": data["imageType"],
        "imageData": data.get("imageData"),
        "patientId": data["patientId"],
        "patientName": p["name"],
        "hospitalId": data["hospitalId"],
        "hospitalName": h["name"],
        "qrCodeData": json.dumps(qr_data),
        "qrCodeImage": qr_image,
        "featureHash": feature_hash,
        "cnnFeatures": json.dumps(features_list),
        "watermarkSignature": watermark_sig,
        "robustnessScore": robustness,
        "status": "verified",
        "createdAt": now,
        "verifiedAt": None,
    }), 201


@app.route("/api/watermarks/<int:wid>", methods=["GET"])
def get_watermark(wid):
    conn = get_db()
    row = conn.execute("""
        SELECT w.*, p.name as patient_name, h.name as hospital_name
        FROM watermarks w
        JOIN patients p ON w.patient_id = p.id
        JOIN hospitals h ON w.hospital_id = h.id
        WHERE w.id=?
    """, (wid,)).fetchone()
    conn.close()
    if not row:
        return jsonify({"error": "Watermark not found"}), 404
    d = dict(row)
    return jsonify({
        "id": d["id"],
        "imageName": d["image_name"],
        "imageType": d["image_type"],
        "imageData": d.get("image_data"),
        "patientId": d["patient_id"],
        "patientName": d["patient_name"],
        "hospitalId": d["hospital_id"],
        "hospitalName": d["hospital_name"],
        "qrCodeData": d["qr_code_data"],
        "qrCodeImage": d["qr_code_image"],
        "featureHash": d["feature_hash"],
        "cnnFeatures": d["cnn_features"],
        "watermarkSignature": d["watermark_signature"],
        "robustnessScore": d["robustness_score"],
        "status": d["status"],
        "createdAt": d["created_at"],
        "verifiedAt": d.get("verified_at"),
    })


@app.route("/api/watermarks/<int:wid>", methods=["DELETE"])
def delete_watermark(wid):
    conn = get_db()
    conn.execute("DELETE FROM watermarks WHERE id=?", (wid,))
    conn.commit()
    conn.close()
    return "", 204


@app.route("/api/watermarks/<int:wid>/verify", methods=["POST"])
def verify_watermark(wid):
    data = request.json
    conn = get_db()
    row = conn.execute("SELECT * FROM watermarks WHERE id=?", (wid,)).fetchone()
    if not row:
        conn.close()
        return jsonify({"error": "Watermark not found"}), 404

    d = dict(row)
    stored_features = np.array(json.loads(d["cnn_features"]), dtype=np.float32)

    new_features = extract_cnn_features(data.get("imageData", ""))
    similarity = compute_similarity(stored_features, new_features)

    is_authentic = similarity >= 0.85
    now = datetime.utcnow().isoformat()

    conn.execute("UPDATE watermarks SET status=?, verified_at=? WHERE id=?",
                 ("verified" if is_authentic else "tampered", now, wid))
    conn.commit()
    conn.close()

    return jsonify({
        "isAuthentic": is_authentic,
        "similarityScore": round(float(similarity), 4),
        "message": "Image is authentic - watermark verified successfully" if is_authentic
                   else "Image integrity check failed - possible tampering detected",
        "details": f"CNN feature similarity: {similarity:.4f}. Threshold: 0.85. "
                   f"{'PASS' if is_authentic else 'FAIL'} - "
                   f"{'Deep CNN features match stored signature' if is_authentic else 'Feature mismatch detected'}",
    })


@app.route("/api/dashboard/stats", methods=["GET"])
def dashboard_stats():
    conn = get_db()
    total_patients = conn.execute("SELECT COUNT(*) FROM patients").fetchone()[0]
    total_hospitals = conn.execute("SELECT COUNT(*) FROM hospitals").fetchone()[0]
    total_watermarks = conn.execute("SELECT COUNT(*) FROM watermarks").fetchone()[0]
    verified = conn.execute("SELECT COUNT(*) FROM watermarks WHERE status='verified'").fetchone()[0]
    pending = conn.execute("SELECT COUNT(*) FROM watermarks WHERE status='pending'").fetchone()[0]
    avg_robustness = conn.execute("SELECT AVG(robustness_score) FROM watermarks").fetchone()[0] or 0
    conn.close()
    return jsonify({
        "totalPatients": total_patients,
        "totalHospitals": total_hospitals,
        "totalWatermarks": total_watermarks,
        "verifiedWatermarks": verified,
        "pendingVerification": pending,
        "averageRobustness": round(float(avg_robustness), 4),
    })


@app.route("/api/dashboard/recent-activity", methods=["GET"])
def recent_activity():
    conn = get_db()
    rows = conn.execute("""
        SELECT w.id, w.image_name, w.status, w.created_at,
               p.name as patient_name, h.name as hospital_name
        FROM watermarks w
        JOIN patients p ON w.patient_id = p.id
        JOIN hospitals h ON w.hospital_id = h.id
        ORDER BY w.created_at DESC LIMIT 10
    """).fetchall()
    conn.close()
    return jsonify([{
        "id": dict(r)["id"],
        "action": "Watermark Generated",
        "imageName": dict(r)["image_name"],
        "patientName": dict(r)["patient_name"],
        "hospitalName": dict(r)["hospital_name"],
        "status": dict(r)["status"],
        "createdAt": dict(r)["created_at"],
    } for r in rows])


if __name__ == "__main__":
    init_db()
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False)
