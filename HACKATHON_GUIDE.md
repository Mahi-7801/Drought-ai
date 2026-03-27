# 🌾 AgriGuard AI: Hackathon Demo & Operations Guide

This document serves as the master reference for the **AgriGuard AI** system. It contains all demo credentials, user roles, core workflows, and technical specs for a successful hackathon presentation.

---

## 🔐 1. Demo Credentials (Master List)

Access the system at `http://localhost:5173/login` using these pre-configured accounts.

| Role | Demo ID / Phone | Password | Starting Page | Core Objective |
| :--- | :--- | :--- | :--- | :--- |
| 👨‍🌾 **Farmer** | `9999999999` | `farmer@123` | `/dashboard` | View DSI Alerts & Telugu Advisories |
| 👮 **Govt. Officer** | `officer001` | `officer@123` | `/officer` | Monitor Regional Risk & Trigger DSI Analysis |
| 🏪 **RSK Operator** | `rsk001` | `rsk@123` | `/rsk` | Ground-Truth Reporting & Village Archives |

---

## 🔄 2. Presentation User Workflow (Step-by-Step)

Follow this sequence for the most impactful demo:

### Step 1: Regional Monitoring (Officer View)
1. **Login as Officer (`officer001`)**.
2. **Dashboard**: Show the "Drought Risk Distribution" chart.
3. **Trigger Engine**: Click **"Run Satellite DSI Engine"**. Watch the live toast notifications as it fetches GEE data.
4. **Data Governance**: Click **"Export PDF Report"** to show real-world compliance capability.

### Step 2: Deep Satellite Analysis (GIS Hub)
1. Navigate to **Satellite Analysis**.
2. **Interactive Map**: Show the mandal-level NDVI heatmaps (Sentinel-2).
3. **Raw Data**: Click **"Export TIFF (Raw)"** to download the CSV of spectral telemetry.

### Step 3: Farmer Empowerment (Farmer View)
1. **Logout & Login as Farmer (`9999999999`)**.
2. **Alerts**: Highlight the **"Agri-Guard Score" (DSI)** and the 7-day Drought Probability.
3. **Telugu Advisory**: Show the AI-generated recommendations (Gemini) in localized Telugu.
4. **Download**: Use the **"Download Guide"** button to export the advice for offline field use.

### Step 4: Market Intelligence
1. Navigate to **Market Intelligence**.
2. **Live Feeds**: Show the real-time prices from **Agmarknet**.
3. **calculator**: Use the "Smart Yield Calculator" to estimate crop value based on current mandi trends.

---

## 🏗️ 3. Technical Core Architecture

### **Data Source Synchronization**
- **Satellite**: Google Earth Engine (Sentinel-2 / ERA-5 / CHIRPS).
- **Climate Indices**: NOAA Real-time MEI (ENSO) and IOD tracking.
- **Market**: Agmarknet (Ministry of Agriculture) for live APMC mandis.
- **AI Engine**: Gemini 1.5 & Groq for localized multilingual advisories.

### **Backend Engine (FastAPI)**
- **XGBoost/RF**: Predictive model for DSI (Drought Severity Index) 7–10 days ahead.
- **Automated Alerts**: Twilio integration for SMS dispatch to farmers.
- **Real-time Sync**: Universal 2-minute update cycle for all dashboards.

---

## 🛠️ 4. System Support & Contact
If entries are missing or the dashboard is "Loading...", ensure the backend state is active:
- **Backend URL**: `http://localhost:8000`
- **Frontend URL**: `http://localhost:5173`

---
**AgriGuard AI — Scaling Resilience for Andhra Pradesh Farmers.**
*(Developed for Hackathon 2024)*
