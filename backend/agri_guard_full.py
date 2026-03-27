import os
import requests
import pandas as pd
import numpy as np
import ee
from datetime import datetime, timedelta
from supabase import create_client, Client
from dotenv import load_dotenv
from fastapi import FastAPI, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
import subprocess

# Load environment variables
load_dotenv()

# ============================================================
# SECTION 1: CLIMATE RISK FETCHING (From fetch_climate.py)
# ============================================================

def get_latest_oni():
    """Fetches latest ONI (Oceanic Niño Index) from NOAA"""
    primary_url = "https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt"
    try:
        df = pd.read_csv(primary_url, sep=r'\s+', engine='python', skipfooter=0)
        df.columns = [str(c).strip().upper() for c in df.columns]
        if 'ANOM' in df.columns:
            df['ANOM_NUM'] = pd.to_numeric(df['ANOM'], errors='coerce')
            df = df.dropna(subset=['ANOM_NUM'])
            if not df.empty:
                return float(df['ANOM_NUM'].iloc[-1])
        return 0.0
    except Exception as e:
        print(f"⚠️ Error fetching ONI: {e}")
        return 0.0

def get_latest_iod():
    """Fetches latest DMI (Dipole Mode Index)"""
    urls = [
        "https://psl.noaa.gov/gcos_wgsp/Timeseries/Data/dmi.had.diff.data",
        "https://psl.noaa.gov/data/correlation/dmi.data"
    ]
    headers = {'User-Agent': 'Mozilla/5.0'}
    for url in urls:
        try:
            response = requests.get(url, headers=headers, timeout=10)
            lines = response.text.split('\n')
            data_rows = []
            for line in lines:
                parts = line.strip().split()
                if len(parts) >= 2 and parts[0].isdigit() and 1870 <= int(parts[0]) <= 2100:
                    nums = [float(p) for p in parts[1:] if float(p) > -90]
                    if nums: data_rows.append(nums)
            if data_rows: return data_rows[-1][-1]
        except: continue
    return 0.0

def combined_climate_risk():
    oni = get_latest_oni()
    iod = get_latest_iod()
    enso_risk = np.clip((oni + 1.0) / 2.0 * 100, 0, 100)
    iod_risk = np.clip((1.0 - iod) / 2.0 * 100, 0, 100)
    risk_score = (enso_risk * 0.7) + (iod_risk * 0.3)
    return {
        "oni": oni,
        "iod": iod,
        "risk_score": round(risk_score, 2),
        "timestamp": datetime.now().isoformat()
    }

# ============================================================
# SECTION 2: GEE & DROUGHT ANALYSIS (From fjdkfjdk.py)
# ============================================================

url = os.environ.get("SUPABASE_URL")
key = os.environ.get("SUPABASE_KEY")
supabase: Client = create_client(url, key)

AP_MANDALS = [
    {"name": "Anantapur", "name_te": "అనంతపురం", "lat": 14.68, "lon": 77.60,
     "district": "Anantapur", "crops": ["groundnut","red_gram","cotton"]},
    {"name": "Kurnool", "name_te": "కర్నూలు",   "lat": 15.83, "lon": 78.04,
     "district": "Kurnool",   "crops": ["paddy","cotton","groundnut"]},
    {"name": "Prakasam", "name_te": "ప్రకాశం",  "lat": 15.33, "lon": 79.57,
     "district": "Prakasam",  "crops": ["paddy","red_gram","cotton"]},
    {"name": "Dhone", "name_te": "ధోన్",     "lat": 15.39, "lon": 77.87,
     "district": "Kurnool",   "crops": ["groundnut","red_gram"]},
    {"name": "Nandyal", "name_te": "నంద్యాల",   "lat": 15.47, "lon": 78.48,
     "district": "Nandyal",   "crops": ["paddy","groundnut","cotton"]},
    {"name": "Rayadurgam", "name_te": "రాయదుర్గం", "lat": 14.70, "lon": 76.85,
     "district": "Anantapur", "crops": ["groundnut", "cotton"]},
    {"name": "Giddalur", "name_te": "గిద్దలూరు", "lat": 15.38, "lon": 78.92,
     "district": "Prakasam", "crops": ["red_gram", "paddy"]},
    {"name": "Adoni", "name_te": "ఆదోని", "lat": 15.63, "lon": 77.28,
     "district": "Kurnool", "crops": ["cotton", "groundnut"]}
]

def get_or_create_district(name):
    res = supabase.table("districts").select("district_id").eq("district_name", name).execute()
    if res.data: return res.data[0]["district_id"]
    insert_res = supabase.table("districts").insert({"district_name": name}).execute()
    return insert_res.data[0]["district_id"]

def get_or_create_mandal(name, name_te, district_id, lat, lon):
    res = supabase.table("mandals").select("mandal_id").eq("mandal_name", name).eq("district_id", district_id).execute()
    if res.data: return res.data[0]["mandal_id"]
    insert_res = supabase.table("mandals").insert({
        "mandal_name": name, "mandal_name_te": name_te, "district_id": district_id,
        "latitude": lat, "longitude": lon
    }).execute()
    return insert_res.data[0]["mandal_id"]

def upload_to_supabase(data):
    try:
        district_id = get_or_create_district(data["district"])
        mandal_id = get_or_create_mandal(data["mandal"], data.get("mandal_te"), district_id, data["lat"], data["lon"])
        
        # Satellite Data
        supabase.table("satellite_data").insert({
            "mandal_id": mandal_id, "observation_date": datetime.now().date().isoformat(),
            "ndvi": data.get("ndvi"), "soil_moisture": data.get("soil_moisture"),
            "land_surface_temp": data.get("temperature_c")
        }).execute()

        # DSI
        dsi_res = supabase.table("drought_severity_index").insert({
            "mandal_id": mandal_id, "analysis_date": datetime.now().date().isoformat(),
            "dsi_score": data["dsi_score"], "dsi_label": data["dsi_label"],
            "drought_probability_7day": data["forecast_prob"], "weights_used": data["metadata"]["weights"]
        }).execute()
        dsi_id = dsi_res.data[0]["dsi_id"]

        # Advisories
        if data["metadata"].get("advisories"):
            for crop_name, advice in data["metadata"]["advisories"].items():
                crop_res = supabase.table("crops").select("crop_id").eq("crop_name", crop_name).execute()
                if crop_res.data:
                    supabase.table("crop_advisories").insert({
                        "dsi_id": dsi_id, "mandal_id": mandal_id, "crop_id": crop_res.data[0]["crop_id"],
                        "advisory_date": datetime.now().date().isoformat(),
                        "irrigation_advice": advice.get("irrigation"),
                        "protection_advice": advice.get("protection"),
                        "telugu": advice.get("telugu")
                    }).execute()
        return True
    except Exception as e:
        print(f"❌ Upload Error: {e}")
        return False

def get_ndvi(lat, lon, start, end):
    try:
        point = ee.Geometry.Point([lon, lat])
        s2 = ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED").filterBounds(point).filterDate(start, end).filter(ee.Filter.lt("CLOUDY_PIXEL_PERCENTAGE", 20)).median()
        ndvi = s2.normalizedDifference(["B8", "B4"]).rename("NDVI")
        val = ndvi.reduceRegion(ee.Reducer.mean(), point.buffer(5000), 10).getInfo().get("NDVI")
        if val is None: return {"score": 30, "val": 0, "status": "No data"}
        score = 90 if val < 0.1 else 70 if val < 0.2 else 50 if val < 0.35 else 25 if val < 0.5 else 5
        return {"score": score, "val": round(val, 4), "status": "Healthy" if val > 0.5 else "Stressed"}
    except: return {"score": 30, "val": 0, "status": "Error"}

def get_soil_moisture(lat, lon, start, end):
    try:
        point = ee.Geometry.Point([lon, lat])
        smap = ee.ImageCollection("NASA/SMAP/SPL3SMP_E/006").filterBounds(point).filterDate(start, end).select("soil_moisture_am").mean()
        val = smap.reduceRegion(ee.Reducer.mean(), point.buffer(5000), 9000).getInfo().get("soil_moisture_am")
        if val is None: return {"score": 40, "val": 0, "status": "No data"}
        score = 90 if val < 0.1 else 70 if val < 0.15 else 50 if val < 0.2 else 25 if val < 0.3 else 5
        return {"score": score, "val": round(val, 4), "status": "Dry" if val < 0.2 else "Adequate"}
    except: return {"score": 40, "val": 0, "status": "Error"}

def get_7day_forecast(lat, lon):
    try:
        url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&daily=precipitation_sum,temperature_2m_max&forecast_days=7&timezone=Asia/Kolkata"
        r = requests.get(url).json()
        rain = sum(r["daily"]["precipitation_sum"])
        prob = 80 if rain < 5 else 40 if rain < 15 else 10
        return prob, r["daily"]
    except: return 0, None

def calculate_dsi(ndvi, sm, risk):
    score = (ndvi["score"] * 0.4 + sm["score"] * 0.4 + risk["risk_score"] * 0.2)
    label = "🔴 EXTREME" if score >= 75 else "🟠 SEVERE" if score >= 55 else "🟡 MODERATE" if score >= 35 else "🟢 MILD"
    return {"score": round(score, 2), "label": label}

# ============================================================
# SECTION 3: API & BACKEND SERVICE (From backend_api.py)
# ============================================================

app = FastAPI(title="AgriGuard AI Unified Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {"status": "AgriGuard Unified API Online", "time": datetime.now()}

@app.get("/api/drought-data")
def get_data():
    try:
        response = supabase.table("drought_severity_index").select("*, mandals(*, districts(*))").order("analysis_date", desc=True).limit(20).execute()
        results = []
        for dsi in response.data:
            mandal = dsi.get("mandals", {})
            sat_res = supabase.table("satellite_data").select("*").eq("mandal_id", dsi["mandal_id"]).order("observation_date", desc=True).limit(1).execute()
            sat = sat_res.data[0] if sat_res.data else {}
            results.append({
                "id": str(dsi["dsi_id"]),
                "mandal_name": mandal.get("mandal_name"),
                "mandal_name_te": mandal.get("mandal_name_te"),
                "district_name": mandal.get("districts", {}).get("district_name"),
                "lat": float(mandal.get("latitude") or 0),
                "lon": float(mandal.get("longitude") or 0),
                "ndvi": float(sat.get("ndvi") or 0),
                "soil_moisture": float(sat.get("soil_moisture") or 0),
                "temperature_c": float(sat.get("land_surface_temp") or 0),
                "dsi_score": float(dsi["dsi_score"]),
                "dsi_label": dsi["dsi_label"],
                "forecast_prob": float(dsi["drought_probability_7day"] or 0),
                "analysis_date": dsi["analysis_date"],
                "metadata": {"weights": dsi["weights_used"]}
            })
        return results
    except Exception as e:
        return {"error": str(e), "data": []}

@app.get("/api/climate-risk")
def get_climate_risk():
    try:
        return combined_climate_risk()
    except Exception as e:
        return {"error": str(e), "oni": 0, "iod": 0, "risk_score": 0}

@app.post("/api/run-analysis")
def run_pipeline(background_tasks: BackgroundTasks):
    def process():
        try:
            ee.Initialize(project='drought-forecast-ap')
            end = datetime.now().strftime("%Y-%m-%d")
            start = (datetime.now() - timedelta(days=30)).strftime("%Y-%m-%d")
            risk = combined_climate_risk()
            for m in AP_MANDALS:
                ndvi = get_ndvi(m["lat"], m["lon"], start, end)
                sm = get_soil_moisture(m["lat"], m["lon"], start, end)
                prob, f = get_7day_forecast(m["lat"], m["lon"])
                dsi = calculate_dsi(ndvi, sm, risk)
                upload_to_supabase({
                    "mandal": m["name"], "mandal_te": m["name_te"], "district": m["district"],
                    "lat": m["lat"], "lon": m["lon"], "ndvi": ndvi["val"], "soil_moisture": sm["val"],
                    "dsi_score": dsi["score"], "dsi_label": dsi["label"], "forecast_prob": prob,
                    "metadata": {"weights": "NDVI(40%)+SM(40%)+Climate(20%)", "advisories": {}}
                })
            print("✅ Unified Analysis Complete")
        except Exception as e:
            print(f"❌ Analysis Failed: {e}")

    background_tasks.add_task(process)
    return {"message": "Analysis started"}

if __name__ == "__main__":
    import uvicorn
    # Auto-initialize GEE on start if possible
    try: ee.Initialize(project='drought-forecast-ap')
    except: print("⚠️ GEE not initialized, will try during analysis run")
    uvicorn.run(app, host="0.0.0.0", port=8000)
