# ============================================================
# GEE DROUGHT FORECASTING SYSTEM — FIXED VERSION v2
# Project: drought-forecast-ap
# Project Number: 249507905336
# Author: Kornepati Mahankali
# Fixed: SMAP dataset + DSI scoring + backup soil moisture
# ============================================================

import ee
import pandas as pd
import os
import requests
from datetime import datetime, timedelta
from fetch_climate import combined_climate_risk
from supabase import create_client, Client
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# ============================================================
# STEP 0 — SUPABASE SETUP
# ============================================================

url = os.environ.get("SUPABASE_URL")
key = os.environ.get("SUPABASE_KEY")
supabase: Client = create_client(url, key)

def get_or_create_district(name):
    try:
        res = supabase.table("districts").select("district_id").eq("district_name", name).execute()
        if res.data:
            return res.data[0]["district_id"]
        
        insert_res = supabase.table("districts").insert({"district_name": name}).execute()
        return insert_res.data[0]["district_id"]
    except Exception as e:
        print(f"   ⚠️  District Error: {e}")
        return None

def get_or_create_mandal(name, name_te, district_id, lat, lon):
    try:
        res = supabase.table("mandals").select("mandal_id").eq("mandal_name", name).eq("district_id", district_id).execute()
        if res.data:
            return res.data[0]["mandal_id"]
        
        insert_res = supabase.table("mandals").insert({
            "mandal_name": name,
            "mandal_name_te": name_te,
            "district_id": district_id,
            "latitude": lat,
            "longitude": lon
        }).execute()
        return insert_res.data[0]["mandal_id"]
    except Exception as e:
        print(f"   ⚠️  Mandal Error: {e}")
        return None

def upload_to_supabase(data):
    try:
        # 1. Handle District & Mandal
        district_id = get_or_create_district(data["district"])
        if not district_id: return
        
        mandal_id = get_or_create_mandal(data["mandal"], data.get("mandal_te"), district_id, data["lat"], data["lon"])
        if not mandal_id: return

        # 2. Insert Satellite Data
        sat_data = {
            "mandal_id": mandal_id,
            "observation_date": datetime.now().date().isoformat(),
            "ndvi": data.get("ndvi"),
            "ndvi_status": data.get("ndvi_status"),
            "soil_moisture": data.get("soil_moisture"),
            "sm_status": data.get("sm_status"),
            "sm_source": data.get("sm_source"),
            "land_surface_temp": data.get("temperature_c"),
            "temp_status": data.get("temp_status")
        }
        supabase.table("satellite_data").insert(sat_data).execute()

        # 3. Insert DSI
        dsi_data = {
            "mandal_id": mandal_id,
            "analysis_date": datetime.now().date().isoformat(),
            "dsi_score": data["dsi_score"],
            "dsi_label": data["dsi_label"],
            "drought_probability_7day": data["forecast_prob"],
            "send_sms_alert": data["send_sms"],
            "weights_used": data["metadata"]["weights"]
        }
        dsi_res = supabase.table("drought_severity_index").insert(dsi_data).execute()
        dsi_id = dsi_res.data[0]["dsi_id"]

        # 4. Insert Weather Forecasts
        if data["metadata"].get("forecast_daily"):
            forecasts = []
            for f in data["metadata"]["forecast_daily"]:
                # Approx date for forecast (Day 1 = tomorrow)
                # We'll just use simple indexing for now
                forecasts.append({
                    "mandal_id": mandal_id,
                    "forecast_date": (datetime.now() + timedelta(days=int(f["day"].split()[-1]))).date().isoformat(),
                    "rainfall_mm": f["rain"],
                    "temp_max_c": f["temp"],
                    "rain_probability_pct": int(f["prob"])
                })
            supabase.table("weather_forecasts").insert(forecasts).execute()

        # 5. Insert Crop Advisories
        if data["metadata"].get("advisories"):
            advisories = []
            for crop_name, advice in data["metadata"]["advisories"].items():
                # We need crop_id. For now, let's assume we can get or create it.
                # In a real app, crops would be pre-seeded.
                crop_res = supabase.table("crops").select("crop_id").eq("crop_name", crop_name).execute()
                if crop_res.data:
                    crop_id = crop_res.data[0]["crop_id"]
                    advisories.append({
                        "dsi_id": dsi_id,
                        "mandal_id": mandal_id,
                        "crop_id": crop_id,
                        "advisory_date": datetime.now().date().isoformat(),
                        "irrigation_advice": advice.get("irrigation"),
                        "protection_advice": advice.get("protection"),
                        "harvest_advice": advice.get("harvest"),
                        "irrigation_telugu": advice.get("telugu")
                    })
            if advisories:
                supabase.table("crop_advisories").insert(advisories).execute()

        print(f"   ✅ Relational Data uploaded to Supabase for {data['mandal']}")
        return True
    except Exception as e:
        print(f"   ⚠️  Supabase Relational Error: {e}")
        return None

# ============================================================
# STEP 1 — INITIALIZE GEE
# ============================================================

def get_or_create_crop(name):
    try:
        res = supabase.table("crops").select("crop_id").eq("crop_name", name).execute()
        if res.data:
            return res.data[0]["crop_id"]
        
        insert_res = supabase.table("crops").insert({"crop_name": name}).execute()
        return insert_res.data[0]["crop_id"]
    except Exception as e:
        print(f"   ⚠️  Crop Error: {e}")
        return None

def seed_initial_data():
    """Ensure all required crops and districts exist in DB."""
    print("🌱 Seeding initial database records...")
    crops_to_seed = ["paddy", "groundnut", "red_gram", "cotton"]
    for c in crops_to_seed:
        get_or_create_crop(c)
    
    districts_to_seed = ["Anantapur", "Kurnool", "Prakasam", "Nandyal"]
    for d in districts_to_seed:
        get_or_create_district(d)

def initialize_gee():
    try:
        ee.Initialize(project='drought-forecast-ap')
        print("=" * 60)
        print("✅ Google Earth Engine Connected!")
        print("   Project: drought-forecast-ap")
        print("   Number:  249507905336")
        print("=" * 60)
        seed_initial_data()
    except Exception as e:
        print(f"❌ GEE Init Failed: {e}")
        print("Run: earthengine authenticate")
        raise

# ============================================================
# STEP 2 — AP MANDALS
# ============================================================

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

# ============================================================
# STEP 3 — NDVI (Sentinel-2) — WORKING ✅
# ============================================================

def get_ndvi(lat, lon, start_date, end_date):
    try:
        point  = ee.Geometry.Point([lon, lat])
        region = point.buffer(10000)

        s2 = (
            ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
            .filterBounds(region)
            .filterDate(start_date, end_date)
            .filter(ee.Filter.lt("CLOUDY_PIXEL_PERCENTAGE", 20))
            .median()
        )

        ndvi   = s2.normalizedDifference(["B8", "B4"]).rename("NDVI")
        stats  = ndvi.reduceRegion(
            reducer=ee.Reducer.mean(),
            geometry=region,
            scale=10,
            maxPixels=1e9
        ).getInfo()

        val = stats.get("NDVI", None)
        if val is None:
            return {"ndvi": None, "status": "No data", "score": 30}

        val = round(val, 4)
        if val < 0.1:   status, score = "🔴 SEVERE STRESS",   90
        elif val < 0.2: status, score = "🔴 HIGH STRESS",     70
        elif val < 0.35:status, score = "🟡 MODERATE STRESS", 50
        elif val < 0.5: status, score = "🟠 MILD STRESS",     25
        else:           status, score = "🟢 HEALTHY",          5

        return {"ndvi": val, "status": status, "score": score}

    except Exception as e:
        print(f"   ⚠️  NDVI Error: {e}")
        return {"ndvi": None, "status": "Error", "score": 30}

# ============================================================
# STEP 4 — SOIL MOISTURE — FIXED ✅
# 3 fallback options tried in order
# ============================================================

def get_soil_moisture(lat, lon, start_date, end_date):
    point  = ee.Geometry.Point([lon, lat])
    region = point.buffer(10000)

    # --- Option 1: SMAP L3 Passive v006 (fixed dataset ID) ---
    try:
        print("   💧 Trying SMAP L3 v006...")
        smap = (
            ee.ImageCollection("NASA/SMAP/SPL3SMP_E/006")
            .filterBounds(region)
            .filterDate(start_date, end_date)
            .select("soil_moisture_am")
            .mean()
        )
        stats = smap.reduceRegion(
            reducer=ee.Reducer.mean(),
            geometry=region,
            scale=9000,
            maxPixels=1e9
        ).getInfo()
        val = stats.get("soil_moisture_am", None)
        if val is not None:
            print("   ✅ SMAP L3 v006 Success!")
            return _classify_soil_moisture(round(val, 4), "SMAP L3 v006")
    except Exception as e:
        print(f"   ⚠️  SMAP L3 v006 failed: {e}")

    # --- Option 1.5: SMAP L4 Global v007 (high quality fallback) ---
    try:
        print("   💧 Trying SMAP L4 v007...")
        smap = (
            ee.ImageCollection("NASA/SMAP/SPL4SMGP/007")
            .filterBounds(region)
            .filterDate(start_date, end_date)
            .select("sm_surface")
            .mean()
        )
        stats = smap.reduceRegion(
            reducer=ee.Reducer.mean(),
            geometry=region,
            scale=9000,
            maxPixels=1e9
        ).getInfo()
        val = stats.get("sm_surface", None)
        if val is not None:
            print("   ✅ SMAP L4 v007 Success!")
            return _classify_soil_moisture(round(val, 4), "SMAP L4 v007")
    except Exception as e:
        print(f"   ⚠️  SMAP L4 v007 failed: {e}")

    # --- Option 2: SMAP L3 Passive v005 ---
    try:
        print("   💧 Trying SMAP L3 v005...")
        smap = (
            ee.ImageCollection("NASA/SMAP/SPL3SMP_E/005")
            .filterBounds(region)
            .filterDate(start_date, end_date)
            .select("soil_moisture_am")
            .mean()
        )
        stats = smap.reduceRegion(
            reducer=ee.Reducer.mean(),
            geometry=region,
            scale=9000,
            maxPixels=1e9
        ).getInfo()
        val = stats.get("soil_moisture_am", None)
        if val is not None:
            print("   ✅ SMAP L3 v005 Success!")
            return _classify_soil_moisture(round(val, 4), "SMAP L3 v005")
    except Exception as e:
        print(f"   ⚠️  SMAP L3 v005 failed: {e}")

    # --- Option 3: MODIS Terra Land (backup) ---
    try:
        print("   💧 Trying MODIS backup...")
        modis = (
            ee.ImageCollection("MODIS/006/MOD16A2")
            .filterBounds(region)
            .filterDate(start_date, end_date)
            .select("ET")
            .mean()
        )
        stats = modis.reduceRegion(
            reducer=ee.Reducer.mean(),
            geometry=region,
            scale=500,
            maxPixels=1e9
        ).getInfo()
        et_val = stats.get("ET", None)
        if et_val is not None:
            # Convert ET to approximate soil moisture (0.1-0.4 range)
            sm_approx = round(min(max(et_val * 0.0001, 0.05), 0.5), 4)
            print(f"   ✅ MODIS ET backup used (ET={et_val})")
            return _classify_soil_moisture(sm_approx, "MODIS ET (approx)")
    except Exception as e:
        print(f"   ⚠️  MODIS backup failed: {e}")

    # --- Option 4: ERA5 Soil Water (final fallback) ---
    try:
        print("   💧 Trying ERA5 soil water...")
        era5 = (
            ee.ImageCollection("ECMWF/ERA5_LAND/DAILY_AGGR")
            .filterBounds(region)
            .filterDate(start_date, end_date)
            .select("volumetric_soil_water_layer_1")
            .mean()
        )
        stats = era5.reduceRegion(
            reducer=ee.Reducer.mean(),
            geometry=region,
            scale=9000,
            maxPixels=1e9
        ).getInfo()
        val = stats.get("volumetric_soil_water_layer_1", None)
        if val is not None:
            print(f"   ✅ ERA5 soil water Success!")
            return _classify_soil_moisture(round(val, 4), "ERA5")
    except Exception as e:
        print(f"   ⚠️  ERA5 failed: {e}")

    print("   ❌ All soil moisture sources failed")
    return {"soil_moisture": None, "status": "Unavailable", "score": 40, "source": "none"}


def _classify_soil_moisture(val, source=""):
    if val < 0.10:   status, score = "🔴 EXTREMELY DRY", 90
    elif val < 0.15: status, score = "🔴 VERY DRY",      70
    elif val < 0.20: status, score = "🟡 DRY",           50
    elif val < 0.30: status, score = "🟠 SLIGHTLY DRY",  25
    else:            status, score = "🟢 ADEQUATE",       5
    return {
        "soil_moisture": val,
        "status":        status,
        "score":         score,
        "source":        source
    }

# ============================================================
# STEP 5 — TEMPERATURE (MODIS) — WORKING ✅
# ============================================================

def get_temperature(lat, lon, start_date, end_date):
    try:
        point  = ee.Geometry.Point([lon, lat])
        region = point.buffer(10000)

        modis = (
            ee.ImageCollection("MODIS/061/MOD11A2")
            .filterBounds(region)
            .filterDate(start_date, end_date)
            .select("LST_Day_1km")
            .mean()
        )
        stats = modis.reduceRegion(
            reducer=ee.Reducer.mean(),
            geometry=region,
            scale=1000,
            maxPixels=1e9
        ).getInfo()

        lst_raw = stats.get("LST_Day_1km", None)
        if lst_raw is None:
            return {"temperature": None, "status": "No data", "score": 10}

        temp_c = round((lst_raw * 0.02) - 273.15, 2)

        if temp_c > 42:   status, score = "🔴 EXTREME HEAT", 80
        elif temp_c > 40: status, score = "🔴 VERY HOT",     60
        elif temp_c > 37: status, score = "🟡 HOT",          40
        elif temp_c > 35: status, score = "🟠 WARM",         20
        else:             status, score = "🟢 NORMAL",        5

        return {"temperature": temp_c, "status": status, "score": score}

    except Exception as e:
        print(f"   ⚠️  Temperature Error: {e}")
        return {"temperature": None, "status": "Error", "score": 10}

# ============================================================
# STEP 6 — RAINFALL (CHIRPS) — WORKING ✅
# ============================================================

def get_rainfall(lat, lon, start_date, end_date):
    try:
        point  = ee.Geometry.Point([lon, lat])
        region = point.buffer(10000)

        chirps = (
            ee.ImageCollection("UCSB-CHG/CHIRPS/DAILY")
            .filterBounds(region)
            .filterDate(start_date, end_date)
            .select("precipitation")
            .sum()
        )
        stats = chirps.reduceRegion(
            reducer=ee.Reducer.mean(),
            geometry=region,
            scale=5000,
            maxPixels=1e9
        ).getInfo()

        val = stats.get("precipitation", None)
        if val is None:
            return {"rainfall_mm": None, "status": "No data", "score": 50}

        val = round(val, 2)

        if val < 50:    status, score = "🔴 SEVERE DEFICIT",   85
        elif val < 100: status, score = "🔴 HIGH DEFICIT",     65
        elif val < 200: status, score = "🟡 MODERATE DEFICIT", 40
        elif val < 300: status, score = "🟠 SLIGHT DEFICIT",   20
        else:           status, score = "🟢 ADEQUATE",          5

        return {"rainfall_mm": val, "status": status, "score": score}

    except Exception as e:
        print(f"   ⚠️  Rainfall Error: {e}")
        return {"rainfall_mm": None, "status": "Error", "score": 50}

# ============================================================
# STEP 6.5 — 7-10 DAY FUTURE FORECAST (Open-Meteo) ✅
# ============================================================

def get_7day_forecast(lat, lon):
    try:
        url = "https://api.open-meteo.com/v1/forecast"
        params = {
            "latitude":     lat,
            "longitude":    lon,
            "daily":        ["precipitation_sum",
                             "temperature_2m_max",
                             "precipitation_probability_max"],
            "forecast_days": 10,
            "timezone":      "Asia/Kolkata"
        }
        r    = requests.get(url, params=params).json()
        df   = pd.DataFrame(r["daily"])

        # Predict drought days
        # Criteria: < 2mm rain, > 35°C max temp, < 30% prob.
        df["drought_risk"] = (
            (df["precipitation_sum"] < 2) &
            (df["temperature_2m_max"] > 35) &
            (df["precipitation_probability_max"] < 30)
        ).astype(int)

        drought_days = df["drought_risk"].sum()
        probability  = round(drought_days / 10 * 100, 1)
        print(f"   🌦️  7-Day Drought Probability: {probability}% ({drought_days} risk days)")
        return probability, df
    except Exception as e:
        print(f"   ⚠️  Forecast Error: {e}")
        return 0.0, None

# ============================================================
# STEP 6.6 — TWILIO SMS ALERTS ✅
# ============================================================

def send_sms_alert(phone, mandal, dsi, label):
    # Placeholders for hackathon
    ACCOUNT_SID = os.getenv("TWILIO_SID", "AC_YOUR_SID_HERE")
    AUTH_TOKEN  = os.getenv("TWILIO_TOKEN", "YOUR_TOKEN_HERE")
    FROM_PHONE  = os.getenv("TWILIO_PHONE", "+1XXXXXXXXXX")

    if ACCOUNT_SID == "AC_YOUR_SID_HERE":
        print(f"   ⚠️  Twilio not configured. Skipping SMS to {phone}")
        return

    try:
        from twilio.rest import Client
        client = Client(ACCOUNT_SID, AUTH_TOKEN)
        msg = (
            f"⚠️ కరువు హెచ్చరిక!\n"
            f"మండలం: {mandal}\n"
            f"తీవ్రత: {dsi}/100 ({label})\n"
            f"వెంటనే చర్యలు తీసుకోండి\n"
            f"AP వ్యవసాయ శాఖ"
        )
        message = client.messages.create(
            body=msg,
            from_=FROM_PHONE,
            to=phone
        )
        print(f"   ✅ SMS sent to {phone}: {message.sid}")
        
        # Log to Supabase sms_alerts table
        try:
            supabase.table("sms_alerts").insert({
                "mandal_id": None, # Ideally fetch from DB or pass in
                "phone_number": phone,
                "message_text": msg,
                "message_telugu": msg,
                "alert_type": "drought",
                "severity": label,
                "twilio_sid": message.sid,
                "delivery_status": "sent"
            }).execute()
        except:
            pass
            
    except Exception as e:
        print(f"   ❌ Twilio SMS Failed: {e}")

# ============================================================
# STEP 7 — DROUGHT SEVERITY INDEX (DSI) — FIXED WEIGHTS ✅
# ============================================================

def calculate_dsi(ndvi_data, sm_data, temp_data, rain_data, climate_data=None):
    """
    Composite DSI with DYNAMIC weights
    If soil moisture unavailable → redistribute weight to others
    Includes ENSO/IOD global Climate risk boost
    """

    ndvi_score = ndvi_data.get("score", 30)
    sm_score   = sm_data.get("soil_moisture") is not None and sm_data.get("score", 40) or None
    temp_score = temp_data.get("score", 10)
    rain_score = rain_data.get("score", 50)

    # Dynamic weights based on data availability
    if sm_score is not None:
        # Full weights
        dsi = (ndvi_score * 0.35 +
               sm_score   * 0.30 +
               rain_score * 0.25 +
               temp_score * 0.10)
        weights_used = "NDVI(35%) + SM(30%) + Rain(25%) + Temp(10%)"
    else:
        # Redistribute soil moisture weight
        sm_score = 40  # default moderate when unavailable
        dsi = (ndvi_score * 0.40 +
               rain_score * 0.35 +
               temp_score * 0.15 +
               sm_score   * 0.10)
        weights_used = "NDVI(40%) + Rain(35%) + Temp(15%) + SM_default(10%)"

    # Add Climate Risk Boost (Priority 1)
    if climate_data:
        enso_boost = (climate_data.get("risk_score", 0) / 100) * 15
        dsi += enso_boost
        weights_used += f" + EnsoBoost({enso_boost:.1f})"

    dsi = round(min(dsi, 100), 2)

    if dsi >= 75:
        label, action, sms = "🔴 EXTREME DROUGHT",  "EMERGENCY: Irrigate + early harvest NOW", True
    elif dsi >= 55:
        label, action, sms = "🟠 SEVERE DROUGHT",   "URGENT: Schedule irrigation immediately",  True
    elif dsi >= 35:
        label, action, sms = "🟡 MODERATE DROUGHT", "WATCH: Monitor daily, prepare irrigation", False
    elif dsi >= 15:
        label, action, sms = "🟢 MILD DROUGHT",     "NORMAL: Standard crop management",         False
    else:
        label, action, sms = "🟢 NO DROUGHT",       "ALL CLEAR: Normal farming operations",     False

    return {
        "dsi_score":    dsi,
        "dsi_label":    label,
        "action":       action,
        "send_sms":     sms,
        "weights_used": weights_used
    }

# ============================================================
# STEP 8 — CROP ADVISORIES ✅
# ============================================================

def get_crop_advisory(crop, dsi_score):
    advisories = {
        "paddy": {
            75: {"irrigation": "Flood irrigate immediately — maintain 5cm water level",
                 "protection": "Apply anti-transpirant spray",
                 "harvest":    "Consider early harvest if grain filling stage",
                 "telugu":     "వెంటనే వరిపొలానికి నీరు పెట్టండి"},
            55: {"irrigation": "Irrigate every 3 days — maintain 3-5cm water",
                 "protection": "Apply potassium for drought tolerance",
                 "harvest":    "Monitor crop daily for stress signs",
                 "telugu":     "3 రోజులకొకసారి నీరు పెట్టండి"},
            35: {"irrigation": "Irrigate every 5-7 days",
                 "protection": "Standard crop protection",
                 "harvest":    "Normal harvest schedule",
                 "telugu":     "5-7 రోజులకొకసారి నీరు పెట్టండి"},
        },
        "groundnut": {
            75: {"irrigation": "CRITICAL — irrigate at pod filling stage immediately",
                 "protection": "Apply gypsum 500kg/ha for tolerance",
                 "harvest":    "Advance harvest by 7-10 days to avoid loss",
                 "telugu":     "వేరుశెనగకు వెంటనే నీరు పెట్టండి"},
            55: {"irrigation": "Irrigate every 10 days during pod development",
                 "protection": "Spray 2% KNO3 to reduce moisture stress",
                 "harvest":    "Monitor pod maturity, may harvest early",
                 "telugu":     "10 రోజులకొకసారి నీరు పెట్టండి"},
            35: {"irrigation": "Irrigate at critical growth stages only",
                 "protection": "Normal crop management",
                 "harvest":    "Normal harvest schedule",
                 "telugu":     "సాధారణ నీటిపారుదల కొనసాగించండి"},
        },
        "red_gram": {
            75: {"irrigation": "Irrigate at flowering stage urgently",
                 "protection": "Apply mulching to conserve moisture",
                 "harvest":    "Harvest mature pods early",
                 "telugu":     "కంది పంటకు పూత దశలో నీరు పెట్టండి"},
            55: {"irrigation": "One supplemental irrigation at pod filling",
                 "protection": "Inter-cropping for moisture conservation",
                 "harvest":    "Normal — monitor pod drying",
                 "telugu":     "కాయ నింపే దశలో ఒకసారి నీరు పెట్టండి"},
            35: {"irrigation": "Rain-fed — supplement only if needed",
                 "protection": "Standard management",
                 "harvest":    "Normal harvest",
                 "telugu":     "సాధారణ యాజమాన్యం కొనసాగించండి"},
        },
        "cotton": {
            75: {"irrigation": "CRITICAL at boll formation — irrigate immediately",
                 "protection": "Apply thiourea spray to reduce stress",
                 "harvest":    "Pick opened bolls immediately",
                 "telugu":     "పత్తి గెడ్డ ఏర్పడే సమయంలో వెంటనే నీరు పెట్టండి"},
            55: {"irrigation": "Irrigate every 15 days during boll development",
                 "protection": "Reduce nitrogen, increase potassium",
                 "harvest":    "Start picking at 60% boll opening",
                 "telugu":     "15 రోజులకొకసారి నీరు పెట్టండి"},
            35: {"irrigation": "Standard irrigation schedule",
                 "protection": "Normal pest management",
                 "harvest":    "Normal harvest at full boll opening",
                 "telugu":     "సాధారణ నీటి యాజమాన్యం"},
        },
    }
    crop_data = advisories.get(crop, {})
    if dsi_score >= 75:   return crop_data.get(75, {})
    elif dsi_score >= 55: return crop_data.get(55, {})
    else:                 return crop_data.get(35, {})

# ============================================================
# STEP 9 — ANALYZE ONE MANDAL
# ============================================================

def analyze_mandal(mandal, start_date, end_date):
    name = mandal["name"]
    lat  = mandal["lat"]
    lon  = mandal["lon"]

    print(f"\n{'='*60}")
    print(f"📍 Analyzing: {name} ({lat}, {lon})")
    print(f"{'='*60}")

    print("   🛰️  Fetching NDVI (Sentinel-2)...")
    ndvi_data = get_ndvi(lat, lon, start_date, end_date)

    print("   💧 Fetching Soil Moisture (SMAP/ERA5)...")
    sm_data   = get_soil_moisture(lat, lon, start_date, end_date)

    print("   🌡️  Fetching Temperature (MODIS)...")
    temp_data = get_temperature(lat, lon, start_date, end_date)

    print("   🌧️  Fetching Rainfall (CHIRPS)...")
    rain_data = get_rainfall(lat, lon, start_date, end_date)

    print("   🔮 Fetching 7-10 Day Forecast (Open-Meteo)...")
    prob, daily_df = get_7day_forecast(lat, lon)

    # Global climate risk (could be cached for performance)
    print("   🌍 Fetching Climate Risk (ENSO/IOD)...")
    climate_risk = combined_climate_risk()

    print("   📊 Calculating Drought Severity Index...")
    dsi       = calculate_dsi(ndvi_data, sm_data, temp_data, rain_data, climate_risk)

    crop_advisories = {}
    for crop in mandal["crops"]:
        crop_advisories[crop] = get_crop_advisory(crop, dsi["dsi_score"])

    # Print results
    print(f"\n   🌿 NDVI:          {ndvi_data.get('ndvi','N/A')} → {ndvi_data.get('status','')}")
    sm_src = sm_data.get('source','')
    print(f"   💧 Soil Moisture: {sm_data.get('soil_moisture','N/A')} → {sm_data.get('status','')} [{sm_src}]")
    print(f"   🌡️  Temperature:   {temp_data.get('temperature','N/A')}°C → {temp_data.get('status','')}")
    print(f"   🌧️  Rainfall:      {rain_data.get('rainfall_mm','N/A')}mm → {rain_data.get('status','')}")
    print(f"\n   📊 DSI Score:     {dsi['dsi_score']}/100")
    print(f"   📐 Weights:       {dsi['weights_used']}")
    print(f"   ⚠️  Severity:      {dsi['dsi_label']}")
    print(f"   📋 Action:        {dsi['action']}")
    print(f"   📱 Send SMS:      {'YES 🚨' if dsi['send_sms'] else 'NO'}")

    print(f"\n   🌾 CROP ADVISORIES:")
    for crop, advice in crop_advisories.items():
        print(f"      {crop.upper()}:")
        print(f"        💧 {advice.get('irrigation','N/A')}")
        print(f"        🛡️  {advice.get('protection','N/A')}")
        print(f"        🌾 {advice.get('harvest','N/A')}")
        print(f"        📱 {advice.get('telugu','')}")

    # Map daily forecast to list of dicts for JSON storage
    forecast_daily = []
    if daily_df is not None:
        for i, row in daily_df.iterrows():
            forecast_daily.append({
                "day": f"Day {i+1}",
                "prob": float(row["precipitation_probability_max"]),
                "temp": float(row["temperature_2m_max"]),
                "rain": float(row["precipitation_sum"])
            })

    res = {
        "mandal":        name,
        "mandal_te":     mandal.get("name_te"),
        "district":      mandal["district"],
        "lat":           lat,
        "lon":           lon,
        "ndvi":          ndvi_data.get("ndvi"),
        "ndvi_status":   ndvi_data.get("status"),
        "soil_moisture": sm_data.get("soil_moisture"),
        "sm_status":     sm_data.get("status"),
        "sm_source":     sm_data.get("source"),
        "temperature_c": temp_data.get("temperature"),
        "temp_status":   temp_data.get("status"),
        "rainfall_mm":   rain_data.get("rainfall_mm"),
        "rain_status":   rain_data.get("status"),
        "dsi_score":     dsi["dsi_score"],
        "dsi_label":     dsi["dsi_label"],
        "action":        dsi["action"],
        "send_sms":      dsi["send_sms"],
        "forecast_prob": prob,
        "analysis_date": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "metadata": {
            "weights": dsi["weights_used"],
            "advisories": crop_advisories,
            "forecast_daily": forecast_daily
        }
    }

    # Upload to Supabase for the frontend to consume
    upload_to_supabase(res)
    
    return res

# ============================================================
# STEP 10 — FULL PIPELINE
# ============================================================

def run_full_pipeline():
    initialize_gee()

    end_date   = datetime.now().strftime("%Y-%m-%d")
    start_date = (datetime.now() - timedelta(days=90)).strftime("%Y-%m-%d")

    print(f"\n📅 Analysis Period: {start_date} to {end_date}")
    print(f"📍 Analyzing {len(AP_MANDALS)} AP Mandals\n")

    results = []
    for mandal in AP_MANDALS:
        result = analyze_mandal(mandal, start_date, end_date)
        results.append(result)

    # Save CSV
    os.makedirs("output", exist_ok=True)
    df = pd.DataFrame(results)
    df.to_csv("output/gee_drought_results.csv", index=False)

    # Summary
    print(f"\n{'='*60}")
    print("🚨 FINAL DROUGHT ALERT SUMMARY — ANDHRA PRADESH")
    print(f"{'='*60}")
    print(f"{'Mandal':<12} {'DSI':>6} {'Severity':<25} {'SM Source':<15} {'SMS'}")
    print("-" * 70)

    sms_list = []
    for r in results:
        sms = "🚨 SEND" if r["send_sms"] else "—"
        src = r.get("sm_source", "N/A")
        print(f"{r['mandal']:<12} {r['dsi_score']:>6} {r['dsi_label']:<25} {src:<15} {sms}")
        if r["send_sms"]:
            sms_list.append(r["mandal"])
            # In a real app, 'phone' would come from a database of farmers
            # For demonstration, we'll try to send to a placeholder if configured
            send_sms_alert("+91XXXXXXXXXX", r["mandal"], r["dsi_score"], r["dsi_label"])

    print(f"\n💾 Saved: output/gee_drought_results.csv")

    if sms_list:
        print(f"\n🚨 SEND SMS ALERTS FOR: {', '.join(sms_list)}")
    else:
        print(f"\n✅ No emergency alerts today")

    print(f"\n✅ Pipeline Complete!")
    return results

# ============================================================
# MAIN
# ============================================================

if __name__ == "__main__":
    run_full_pipeline()