# 🏥 Robust Zero Watermarking for Medical Images using CNN

## 📌 Project Overview
This project presents a **Robust Zero-Watermarking System for Medical Images** using **Deep CNN-based Feature Extraction**.  
It is designed to provide **secure copyright protection and integrity verification** of medical images without altering the original image.

Unlike traditional watermarking techniques, this system uses **zero-watermarking**, meaning:
- ❌ No modification to original image
- ✅ Full preservation of medical image quality
- ✅ Strong protection against tampering and attacks

---

## 🎯 Key Features
- 🔐 Zero-Watermarking (No image distortion)
- 🧠 CNN-based Deep Feature Extraction
- 🏥 Patient & Hospital Data Management
- 📍 Hospital Location Integration
- 📊 Authentication using NC & BER metrics
- 🔍 Tamper Detection System
- 🖥️ Modern Web UI (Flask-based)
- 🗄️ SQLite Database Integration

---

## 🧠 Working Principle
1. Upload Medical Image  
2. Preprocessing (resize, grayscale, normalization)  
3. Feature Extraction using CNN/DCT  
4. Generate Zero-Watermark  
5. Store watermark securely  
6. Verify image authenticity using similarity metrics  

👉 The system ensures:
- High robustness against noise, rotation, compression  
- Accurate authentication of medical images  

---

## 🛠️ Tech Stack

### 💻 Backend:
- Python
- Flask

### 📊 Libraries:
- NumPy
- Pandas
- OpenCV
- Matplotlib
- Scikit-image

### 🗄️ Database:
- SQLite3

### 🎨 Frontend:
- HTML
- CSS
- Bootstrap

---

## 📂 Project Modules
- Image Acquisition
- Preprocessing
- Feature Extraction (CNN/DCT)
- Zero-Watermark Generation
- Watermark Verification
- Attack Simulation
- Result Analysis

---

## 📊 Output
The system provides:
- ✔ Patient Details
- ✔ Hospital Details
- ✔ Hospital Location
- ✔ Zero Watermark Image
- ✔ Authentication Result (Authentic / Tampered)
- ✔ Metrics: NC (Normalized Correlation), BER

---

## 🔬 Algorithm Used
- CNN-based Feature Extraction
- DCT (Discrete Cosine Transform)
- Chaotic Encryption (Henon Map)
- XOR-based Watermark Encoding

---

## ⚙️ Installation & Setup

### 1️⃣ Clone Repository
```bash
git clone https://github.com/your-username/your-repo-name.git
cd your-repo-name
