#!/usr/bin/env python3
"""
AgriGuard AI - Unified Backend System
Combines all backend modules into a single deployable file
Author: Kornepati Mahankali
Project: drought-forecast-ap
"""

# ============================================================
# IMPORTS & DEPENDENCIES
# ============================================================

import os
import requests
import pandas as pd
import numpy as np
import ee
import subprocess
import sys
import io
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
from dotenv import load_dotenv
from fastapi import FastAPI, BackgroundTasks
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from supabase import create_client, Client

# Load environment variables
load_dotenv()

# ============================================================
# CONFIGURATION
# ============================================================

# Supabase setup
url = os.environ.get("SUPABASE_URL")
key = os.environ.get("SUPABASE_KEY")
supabase: Client = create_client(url, key)

# AP Mandals configuration
def get_mandals_from_db():
    """Fetch mandals from database instead of using hardcoded data"""
    try:
        # Fetch all mandals with their districts
        mandals_res = supabase.table('mandals').select('*, districts(*)').execute()
        
        if mandals_res.data:
            mandals = []
            for mandal in mandals_res.data:
                mandal_data = {
                    "name": mandal.get('mandal_name', 'Unknown'),
                    "name_te": mandal.get('mandal_name_te', mandal.get('mandal_name', 'Unknown')),
                    "lat": mandal.get('latitude', 0.0),
                    "lon": mandal.get('longitude', 0.0),
                    "district": mandal.get('districts', {}).get('district_name', 'Unknown'),
                    "crops": ["groundnut", "red_gram", "cotton"]  # Default crops - can be customized per mandal
                }
                mandals.append(mandal_data)
            
            print(f"✅ Loaded {len(mandals)} mandals from database")
            return mandals
        else:
            print("⚠️  No mandals found in database")
            return []
            
    except Exception as e:
        print(f"❌ Error fetching mandals from database: {e}")
        return []

# ============================================================
# CLIMATE DATA FUNCTIONS (from fetch_climate.py)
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
    """Calculates combined climate risk score from ENSO and IOD"""
    oni = get_latest_oni()
    iod = get_latest_iod()
    enso_risk = np.clip((oni + 1.0) / 2.0 * 100, 0, 100)
    iod_risk = np.clip((1.0 - iod) / 2.0 * 100, 0, 100)
    risk_score = (enso_risk * 0.7) + (iod_risk * 0.3)
    
    print(f"🌍 Climate Risk Analysis:")
    print(f"   ONI (ENSO): {oni} (Risk: {enso_risk:.1f}%)")
    print(f"   DMI (IOD):  {iod} (Risk: {iod_risk:.1f}%)")
    print(f"   Combined Risk Score: {risk_score:.1f}/100")
    
    return {
        "oni": oni,
        "iod": iod,
        "risk_score": round(risk_score, 2),
        "timestamp": datetime.now().isoformat()
    }

def get_7day_forecast(lat: float, lon: float) -> Dict:
    """Get 7-10 day weather forecast using Open-Meteo API"""
    try:
        url = "https://api.open-meteo.com/v1/forecast"
        params = {
            "latitude": lat,
            "longitude": lon,
            "daily": [
                "precipitation_sum",
                "temperature_2m_max",
                "temperature_2m_min",
                "precipitation_probability_max",
                "relativehumidity_2m_mean",
                "windspeed_10m_max"
            ],
            "forecast_days": 10,
            "timezone": "Asia/Kolkata"
        }
        
        response = requests.get(url, params=params, timeout=30)
        response.raise_for_status()
        data = response.json()
        
        # Process daily data
        daily_data = data["daily"]
        forecast_days = []
        
        for i in range(len(daily_data["time"])):
            day_data = {
                "date": daily_data["time"][i],
                "day": f"Day {i+1}",
                "temp_high": daily_data["temperature_2m_max"][i],
                "temp_low": daily_data["temperature_2m_min"][i],
                "rainfall": daily_data["precipitation_sum"][i],
                "rain_probability": daily_data["precipitation_probability_max"][i],
                "humidity": daily_data["relativehumidity_2m_mean"][i],
                "wind_speed": daily_data["windspeed_10m_max"][i]
            }
            
            # Calculate drought risk for this day
            drought_risk = (
                (day_data["rainfall"] < 2) and
                (day_data["temp_high"] > 35) and
                (day_data["rain_probability"] < 30)
            )
            
            day_data["drought_risk"] = 1 if drought_risk else 0
            forecast_days.append(day_data)
        
        # Calculate overall drought probability
        drought_days = sum(day["drought_risk"] for day in forecast_days)
        drought_probability = round((drought_days / len(forecast_days)) * 100, 1)
        
        # Get risk assessment
        if drought_probability >= 70:
            risk_level = "EXTREME"
            risk_color = "red"
        elif drought_probability >= 50:
            risk_level = "HIGH"
            risk_color = "orange"
        elif drought_probability >= 30:
            risk_level = "MODERATE"
            risk_color = "yellow"
        else:
            risk_level = "LOW"
            risk_color = "green"
        
        print(f"🌦️ 7-Day Forecast Analysis:")
        print(f"   Location: {lat:.2f}, {lon:.2f}")
        print(f"   Drought Days: {drought_days}/{len(forecast_days)}")
        print(f"   Drought Probability: {drought_probability}%")
        print(f"   Risk Level: {risk_level}")
        
        return {
            "location": {"lat": lat, "lon": lon},
            "forecast_days": forecast_days,
            "drought_probability": drought_probability,
            "risk_level": risk_level,
            "risk_color": risk_color,
            "summary": {
                "total_days": len(forecast_days),
                "drought_days": drought_days,
                "avg_temp_high": round(sum(day["temp_high"] for day in forecast_days) / len(forecast_days), 1),
                "total_expected_rain": round(sum(day["rainfall"] for day in forecast_days), 1),
                "avg_humidity": round(sum(day["humidity"] for day in forecast_days) / len(forecast_days), 1)
            },
            "timestamp": datetime.now().isoformat()
        }
        
    except requests.exceptions.RequestException as e:
        print(f"❌ Forecast API Error: {e}")
        return {
            "error": f"API request failed: {str(e)}",
            "drought_probability": 50.0,  # Default fallback
            "risk_level": "MODERATE",
            "forecast_days": []
        }
    except Exception as e:
        print(f"❌ Forecast Error: {e}")
        return {
            "error": f"Forecast processing failed: {str(e)}",
            "drought_probability": 50.0,  # Default fallback
            "risk_level": "MODERATE", 
            "forecast_days": []
        }

def send_sms_alert(phone_number: str, mandal_name: str, dsi_score: float, severity: str) -> Dict:
    """Send drought alert SMS via Twilio"""
    try:
        from twilio.rest import Client
        
        # Get Twilio credentials from environment
        account_sid = os.getenv('TWILIO_ACCOUNT_SID')
        auth_token = os.getenv('TWILIO_AUTH_TOKEN')
        twilio_phone = os.getenv('TWILIO_PHONE_NUMBER')
        
        if not all([account_sid, auth_token, twilio_phone]):
            print("❌ Twilio credentials not configured")
            return {"success": False, "error": "Twilio credentials missing"}
        
        # Initialize Twilio client
        client = Client(account_sid, auth_token)
        
        # Create Telugu SMS message
        message_body = (
            f"⚠️ కరువు హెచ్చరిక!\n"
            f"మండలం: {mandal_name}\n"
            f"DSI: {dsi_score}/100 ({severity})\n"
            f"వెంటనే చర్యలు తీసుకోండి\n"
            f"AP వ్యవసాయ శాఖ"
        )
        
        # Send SMS
        message = client.messages.create(
            body=message_body,
            from_=twilio_phone,
            to=phone_number
        )
        
        print(f"✅ SMS sent successfully to {phone_number}")
        print(f"   Message SID: {message.sid}")
        print(f"   Mandal: {mandal_name}")
        print(f"   DSI: {dsi_score}")
        
        return {
            "success": True,
            "message_sid": message.sid,
            "phone": phone_number,
            "mandal": mandal_name,
            "dsi_score": dsi_score,
            "timestamp": datetime.now().isoformat()
        }
        
    except ImportError:
        print("❌ Twilio library not installed. Run: pip install twilio")
        return {"success": False, "error": "Twilio library not installed"}
    except Exception as e:
        print(f"❌ SMS sending failed: {e}")
        return {"success": False, "error": str(e)}

def get_farmer_phone_numbers(mandal_name: str) -> List[str]:
    """Get farmer phone numbers for a specific mandal from database"""
    try:
        # Fetch phone numbers from database - you'll need to create a farmers table
        # For now, return empty list to avoid mock data
        print(f"📱 No phone numbers configured for {mandal_name}")
        print("   Please add farmer phone numbers to your database")
        return []
        
    except Exception as e:
        print(f"❌ Error fetching phone numbers: {e}")
        return []

# ============================================================
# GOOGLE EARTH ENGINE FUNCTIONS (from fjdkfjdk.py)
# ============================================================

def initialize_gee():
    """Initialize Google Earth Engine"""
    try:
        ee.Initialize(project='drought-forecast-ap')
        print("✅ Google Earth Engine initialized successfully")
        return True
    except Exception as e:
        print(f"⚠️ GEE initialization failed: {e}")
        return False

def get_ndvi(lat: float, lon: float, start_date: str, end_date: str) -> Dict:
    """Get NDVI from Sentinel-2"""
    try:
        point = ee.Geometry.Point([lon, lat])
        s2 = ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED") \
            .filterBounds(point) \
            .filterDate(start_date, end_date) \
            .filter(ee.Filter.lt("CLOUDY_PIXEL_PERCENTAGE", 20)) \
            .median()
        ndvi = s2.normalizedDifference(["B8", "B4"]).rename("NDVI")
        val = ndvi.reduceRegion(ee.Reducer.mean(), point.buffer(5000), 10).getInfo().get("NDVI")
        
        if val is None: 
            return {"score": 30, "val": 0, "status": "No data"}
        
        score = 90 if val < 0.1 else 70 if val < 0.2 else 50 if val < 0.35 else 25 if val < 0.5 else 5
        status = "Healthy" if val > 0.5 else "Stressed"
        return {"score": score, "val": round(val, 4), "status": status}
    except Exception as e:
        print(f"NDVI Error: {e}")
        return {"score": 30, "val": 0, "status": "Error"}

def get_soil_moisture(lat: float, lon: float, start_date: str, end_date: str) -> Dict:
    """Get soil moisture from SMAP"""
    try:
        point = ee.Geometry.Point([lon, lat])
        smap = ee.ImageCollection("NASA/SMAP/SPL3SMP_E/006") \
            .filterBounds(point) \
            .filterDate(start_date, end_date) \
            .select("soil_moisture_am") \
            .mean()
        val = smap.reduceRegion(ee.Reducer.mean(), point.buffer(5000), 9000).getInfo().get("soil_moisture_am")
        
        if val is None: 
            return {"score": 40, "val": 0, "status": "No data"}
        
        score = 90 if val < 0.1 else 70 if val < 0.15 else 50 if val < 0.2 else 25 if val < 0.3 else 5
        status = "Dry" if val < 0.2 else "Adequate"
        return {"score": score, "val": round(val, 4), "status": status}
    except Exception as e:
        print(f"Soil Moisture Error: {e}")
        return {"score": 40, "val": 0, "status": "Error"}

def get_temperature(lat: float, lon: float, start_date: str, end_date: str) -> Dict:
    """Get land surface temperature"""
    try:
        point = ee.Geometry.Point([lon, lat])
        modis = ee.ImageCollection("MODIS/061/MOD11A1") \
            .filterBounds(point) \
            .filterDate(start_date, end_date) \
            .select("LST_Day_1km") \
            .mean()
        val = modis.reduceRegion(ee.Reducer.mean(), point.buffer(5000), 1000).getInfo().get("LST_Day_1km")
        
        if val is None: 
            return {"score": 20, "val": 35, "status": "No data"}
        
        # Convert Kelvin to Celsius
        temp_c = val * 0.02 - 273.15
        score = 90 if temp_c > 40 else 70 if temp_c > 37 else 50 if temp_c > 34 else 25 if temp_c > 30 else 5
        status = "Hot" if temp_c > 37 else "Normal"
        return {"score": score, "val": round(temp_c, 2), "status": status}
    except Exception as e:
        print(f"Temperature Error: {e}")
        return {"score": 20, "val": 35, "status": "Error"}

def get_rainfall(lat: float, lon: float, start_date: str, end_date: str) -> Dict:
    """Get rainfall from CHIRPS"""
    try:
        point = ee.Geometry.Point([lon, lat])
        chirps = ee.ImageCollection("UCSB-CHG/CHIRPS/DAILY") \
            .filterBounds(point) \
            .filterDate(start_date, end_date) \
            .select("precipitation") \
            .sum()
        val = chirps.reduceRegion(ee.Reducer.mean(), point.buffer(5000), 5000).getInfo().get("precipitation")
        
        if val is None: 
            return {"score": 60, "val": 0, "status": "No data"}
        
        score = 90 if val < 10 else 70 if val < 25 else 50 if val < 50 else 25 if val < 100 else 5
        status = "Deficit" if val < 25 else "Adequate"
        return {"score": score, "val": round(val, 2), "status": status}
    except Exception as e:
        print(f"Rainfall Error: {e}")
        return {"score": 60, "val": 0, "status": "Error"}

def get_7day_forecast(lat: float, lon: float) -> tuple:
    """Get 7-day weather forecast"""
    try:
        url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&daily=precipitation_sum,temperature_2m_max&forecast_days=7&timezone=Asia/Kolkata"
        r = requests.get(url).json()
        rain = sum(r["daily"]["precipitation_sum"])
        prob = 80 if rain < 5 else 40 if rain < 15 else 10
        
        forecast_daily = []
        for i, (rain_val, temp_val) in enumerate(zip(r["daily"]["precipitation_sum"], r["daily"]["temperature_2m_max"])):
            forecast_daily.append({
                "day": f"Day {i+1}",
                "rain": rain_val,
                "temp": temp_val,
                "prob": prob
            })
        
        return prob, forecast_daily
    except Exception as e:
        print(f"Forecast Error: {e}")
        return 0, []

def calculate_dsi(ndvi_data: Dict, sm_data: Dict, temp_data: Dict, rain_data: Dict, climate_risk: Optional[Dict] = None) -> Dict:
    """Calculate Drought Severity Index"""
    weights = {
        "ndvi": 0.35,
        "soil_moisture": 0.30,
        "rainfall": 0.25,
        "temperature": 0.10
    }
    
    score = (ndvi_data["score"] * weights["ndvi"] + 
             sm_data["score"] * weights["soil_moisture"] + 
             rain_data["score"] * weights["rainfall"] + 
             temp_data["score"] * weights["temperature"])
    
    # Add climate risk boost if available
    if climate_risk:
        climate_boost = climate_risk["risk_score"] * 0.055  # 5.5% max boost
        score += climate_boost
        weights["climate"] = 5.5
    
    if score >= 75:
        label = "🔴 EXTREME"
        action = "URGENT: Schedule irrigation immediately"
        send_sms = True
    elif score >= 55:
        label = "🟠 SEVERE"
        action = "Schedule irrigation within 48 hours"
        send_sms = True
    elif score >= 35:
        label = "🟡 MODERATE"
        action = "Monitor closely, prepare irrigation"
        send_sms = False
    else:
        label = "🟢 MILD"
        action = "Normal conditions, continue monitoring"
        send_sms = False
    
    return {
        "dsi_score": round(score, 2),
        "dsi_label": label,
        "action": action,
        "send_sms": send_sms,
        "weights_used": weights
    }

def get_crop_advisory(crop: str, dsi_score: float) -> Dict:
    """Get crop-specific advisory based on DSI score"""
    advisories = {
        "paddy": {
            75: {"irrigation": "Flood irrigate immediately — maintain 5cm water level",
                 "protection": "Apply potassium nitrate to reduce stress",
                 "harvest": "Consider early harvest if stress continues",
                 "telugu": "వెంటనే వరద నీటిపారుదల - 5సెం.మీ. నీటి స్థాయిని నిర్వహించండి"},
            55: {"irrigation": "Irrigate every 3 days during critical stages",
                 "protection": "Monitor for pest outbreaks",
                 "harvest": "Normal harvest schedule",
                 "telugu": "కీలక దశలలో ప్రతి 3 రోజులకు నీరు పెట్టండి"},
            35: {"irrigation": "Maintain regular irrigation schedule",
                 "protection": "Standard pest management",
                 "harvest": "Normal harvest schedule",
                 "telugu": "సాధారణ నీటి యాజమాన్యం"},
        },
        "groundnut": {
            75: {"irrigation": "Irrigate every 10 days during pod development",
                 "protection": "Spray 2% KNO3 to reduce moisture stress",
                 "harvest": "Monitor pod maturity, may harvest early",
                 "telugu": "10 రోజులకొకసారి నీరు పెట్టండి"},
            55: {"irrigation": "Irrigate every 15 days",
                 "protection": "Reduce nitrogen, increase potassium",
                 "harvest": "Normal harvest timing",
                 "telugu": "15 రోజులకొకసారి నీరు పెట్టండి"},
            35: {"irrigation": "Irrigate every 20-25 days",
                 "protection": "Standard nutrient management",
                 "harvest": "Normal harvest timing",
                 "telugu": "20-25 రోజులకొకసారి నీరు పెట్టండి"},
        },
        "cotton": {
            75: {"irrigation": "Irrigate every 15 days during boll development",
                 "protection": "Reduce nitrogen, increase potassium",
                 "harvest": "Start picking at 60% boll opening",
                 "telugu": "పండ్ల అభివృద్ధిలో 15 రోజులకొకసారి నీరు పెట్టండి"},
            55: {"irrigation": "Irrigate every 20 days",
                 "protection": "Monitor for bollworm infestation",
                 "harvest": "Normal picking schedule",
                 "telugu": "20 రోజులకొకసారి నీరు పెట్టండి"},
            35: {"irrigation": "Irrigate every 25 days",
                 "protection": "Standard pest management",
                 "harvest": "Normal picking schedule",
                 "telugu": "25 రోజులకొకసారి నీరు పెట్టండి"},
        },
        "red_gram": {
            75: {"irrigation": "Irrigate every 12 days during flowering",
                 "protection": "Apply foliar spray with micronutrients",
                 "harvest": "Monitor pod development closely",
                 "telugu": "పుష్పించే సమయంలో 12 రోజులకొకసారి నీరు పెట్టండి"},
            55: {"irrigation": "Irrigate every 18 days",
                 "protection": "Monitor for pod borer",
                 "harvest": "Normal harvest schedule",
                 "telugu": "18 రోజులకొకసారి నీరు పెట్టండి"},
            35: {"irrigation": "Irrigate every 25 days",
                 "protection": "Standard pest management",
                 "harvest": "Normal harvest schedule",
                 "telugu": "25 రోజులకొకసారి నీరు పెట్టండి"},
        }
    }
    
    crop_data = advisories.get(crop.lower(), {})
    if dsi_score >= 75:   
        return crop_data.get(75, {"irrigation": "Irrigate immediately", "protection": "Monitor stress", "harvest": "Normal", "telugu": "వెంటనే నీరు పెట్టండి"})
    elif dsi_score >= 55: 
        return crop_data.get(55, {"irrigation": "Irrigate frequently", "protection": "Monitor stress", "harvest": "Normal", "telugu": "తరచుగా నీరు పెట్టండి"})
    else:                 
        return crop_data.get(35, {"irrigation": "Normal irrigation", "protection": "Standard care", "harvest": "Normal", "telugu": "సాధారణ నీటి యాజమాన్యం"})

# ============================================================
# DATABASE FUNCTIONS
# ============================================================

def get_or_create_district(name: str) -> Optional[int]:
    """Get or create district in database"""
    try:
        res = supabase.table("districts").select("district_id").eq("district_name", name).execute()
        if res.data:
            return res.data[0]["district_id"]
        
        insert_res = supabase.table("districts").insert({"district_name": name}).execute()
        return insert_res.data[0]["district_id"]
    except Exception as e:
        print(f"   ⚠️  District Error: {e}")
        return None

def get_or_create_mandal(name: str, name_te: str, district_id: int, lat: float, lon: float) -> Optional[int]:
    """Get or create mandal in database"""
    try:
        res = supabase.table("mandals").select("mandal_id").eq("mandal_name", name).eq("district_id", district_id).execute()
        if res.data:
            return res.data[0]["mandal_id"]
        
        # Try to insert with Telugu name first
        try:
            insert_res = supabase.table("mandals").insert({
                "mandal_name": name,
                "mandal_name_te": name_te,  # This may fail if column doesn't exist
                "district_id": district_id,
                "latitude": lat,
                "longitude": lon
            }).execute()
        except Exception as col_error:
            # If mandal_name_te column doesn't exist, try without it
            if "mandal_name_te" in str(col_error):
                print("   ⚠️  mandal_name_te column not found, inserting without Telugu name")
                insert_res = supabase.table("mandals").insert({
                    "mandal_name": name,
                    "district_id": district_id,
                    "latitude": lat,
                    "longitude": lon
                }).execute()
            else:
                raise col_error
        
        return insert_res.data[0]["mandal_id"]
    except Exception as e:
        print(f"   ⚠️  Mandal Error: {e}")
        return None

def upload_to_supabase(data: Dict) -> bool:
    """Upload analysis results to Supabase"""
    try:
        # Handle District & Mandal
        district_id = get_or_create_district(data["district"])
        if not district_id: return False
        
        mandal_id = get_or_create_mandal(data["mandal"], data.get("mandal_te"), district_id, data["lat"], data["lon"])
        if not mandal_id: return False

        # Insert Satellite Data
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

        # Insert DSI
        dsi_data = {
            "mandal_id": mandal_id,
            "analysis_date": datetime.now().date().isoformat(),
            "dsi_score": data["dsi_score"],
            "dsi_label": data["dsi_label"],
            "drought_probability_7day": data["forecast_prob"],
            "send_sms_alert": data["send_sms"],
            "weights_used": str(data["metadata"]["weights"])
        }
        dsi_res = supabase.table("drought_severity_index").insert(dsi_data).execute()
        dsi_id = dsi_res.data[0]["dsi_id"]

        # Insert Weather Forecasts
        if data["metadata"].get("forecast_daily"):
            forecasts = []
            for f in data["metadata"]["forecast_daily"]:
                forecasts.append({
                    "mandal_id": mandal_id,
                    "forecast_date": (datetime.now() + timedelta(days=int(f["day"].split()[1]))).date().isoformat(),
                    "rainfall_mm": f["rain"],
                    "temp_max_c": f["temp"],
                    "rain_probability_pct": f["prob"]
                })
            if forecasts:
                supabase.table("weather_forecasts").insert(forecasts).execute()

        # Insert Crop Advisories
        if data["metadata"].get("advisories"):
            for crop_name, advice in data["metadata"]["advisories"].items():
                crop_res = supabase.table("crops").select("crop_id").eq("crop_name", crop_name).execute()
                if crop_res.data:
                    supabase.table("crop_advisories").insert({
                        "dsi_id": dsi_id, "mandal_id": mandal_id, "crop_id": crop_res.data[0]["crop_id"],
                        "advisory_date": datetime.now().date().isoformat(),
                        "irrigation_advice": advice.get("irrigation"),
                        "protection_advice": advice.get("protection"),
                        "harvest_advice": advice.get("harvest"),
                        "irrigation_telugu": advice.get("telugu"),
                        "advisory_urgency": "critical" if data["dsi_score"] >= 75 else "high" if data["dsi_score"] >= 55 else "moderate"
                    }).execute()

        print(f"   ✅ Data uploaded to Supabase for {data['mandal']}")
        return True
    except Exception as e:
        print(f"❌ Upload Error: {e}")
        return False

# ============================================================
# ANALYSIS FUNCTIONS
# ============================================================

def analyze_mandal(mandal: Dict, start_date: str, end_date: str) -> Dict:
    """Analyze drought for a single mandal"""
    print(f"\n📍 Analyzing: {mandal['name']} ({mandal['lat']}, {mandal['lon']})")
    
    # Get satellite data
    print("   🛰️  Fetching NDVI (Sentinel-2)...")
    ndvi_data = get_ndvi(mandal["lat"], mandal["lon"], start_date, end_date)
    
    print("   💧 Fetching Soil Moisture (SMAP)...")
    sm_data = get_soil_moisture(mandal["lat"], mandal["lon"], start_date, end_date)
    
    print("   🌡️  Fetching Temperature (MODIS)...")
    temp_data = get_temperature(mandal["lat"], mandal["lon"], start_date, end_date)
    
    print("   🌧️  Fetching Rainfall (CHIRPS)...")
    rain_data = get_rainfall(mandal["lat"], mandal["lon"], start_date, end_date)
    
    print("   🌍 Fetching Climate Risk (ENSO/IOD)...")
    climate_risk = combined_climate_risk()
    
    print("   📊 Calculating Drought Severity Index...")
    dsi = calculate_dsi(ndvi_data, sm_data, temp_data, rain_data, climate_risk)
    
    # Get crop advisories
    crop_advisories = {}
    for crop in mandal["crops"]:
        crop_advisories[crop] = get_crop_advisory(crop, dsi["dsi_score"])
    
    # Get forecast
    print("   🌦️  Getting 7-10 day forecast...")
    forecast_data = get_7day_forecast(mandal["lat"], mandal["lon"])
    forecast_prob = forecast_data.get("drought_probability", 50.0)
    forecast_daily = forecast_data.get("forecast_days", [])
    
    # Print results
    print(f"\n   🌿 NDVI:          {ndvi_data.get('val','N/A')} → {ndvi_data.get('status','')}")
    print(f"   💧 Soil Moisture: {sm_data.get('val','N/A')} → {sm_data.get('status','')}")
    print(f"   🌡️  Temperature:   {temp_data.get('val','N/A')}°C → {temp_data.get('status','')}")
    print(f"   🌧️  Rainfall:      {rain_data.get('val','N/A')}mm → {rain_data.get('status','')}")
    print(f"   📊 DSI Score:     {dsi['dsi_score']}/100")
    print(f"   📐 Weights:       {dsi['weights_used']}")
    print(f"   ⚠️  Severity:      {dsi['dsi_label']}")
    print(f"   📋 Action:        {dsi['action']}")
    print(f"   📱 Send SMS:      {'YES 🚨' if dsi['send_sms'] else 'NO'}")
    
    # Send SMS alert if needed
    if dsi['send_sms']:
        print("   📲 Sending SMS alert...")
        # Get farmer phone numbers for this mandal (you'll need to implement this)
        phone_numbers = get_farmer_phone_numbers(mandal["name"])
        for phone in phone_numbers:
            sms_result = send_sms_alert(phone, mandal["name"], dsi["dsi_score"], dsi["dsi_label"])
            if sms_result["success"]:
                print(f"      ✅ SMS sent to {phone}")
            else:
                print(f"      ❌ Failed to send to {phone}: {sms_result['error']}")
    else:
        print("   📱 No SMS required (conditions not severe)")
    
    # Print forecast summary
    print(f"\n   🌦️  7-10 DAY FORECAST:")
    print(f"      Drought Probability: {forecast_prob}%")
    print(f"      Risk Level: {forecast_data.get('risk_level', 'MODERATE')}")
    if forecast_data.get('summary'):
        summary = forecast_data['summary']
        print(f"      Avg Temperature: {summary.get('avg_temp_high', 'N/A')}°C")
        print(f"      Expected Rain: {summary.get('total_expected_rain', 'N/A')}mm")
        print(f"      Drought Days: {summary.get('drought_days', 'N/A')}/{summary.get('total_days', 'N/A')}")
    
    print(f"\n   🌾 CROP ADVISORIES:")
    for crop, advice in crop_advisories.items():
        print(f"      {crop.upper()}:")
        print(f"        💧 {advice.get('irrigation','N/A')}")
        print(f"        🛡️  {advice.get('protection','N/A')}")
        print(f"        🌾 {advice.get('harvest','N/A')}")
        print(f"        📱 {advice.get('telugu','N/A')}")
    
    # Prepare data for upload
    result = {
        "mandal": mandal["name"],
        "mandal_te": mandal["name_te"],
        "district": mandal["district"],
        "lat": mandal["lat"],
        "lon": mandal["lon"],
        "ndvi": ndvi_data.get("val"),
        "ndvi_status": ndvi_data.get("status"),
        "soil_moisture": sm_data.get("val"),
        "sm_status": sm_data.get("status"),
        "sm_source": "SMAP L3 v006",
        "temperature_c": temp_data.get("val"),
        "temp_status": temp_data.get("status"),
        "rainfall_mm": rain_data.get("val"),
        "rain_status": rain_data.get("status"),
        "dsi_score": dsi["dsi_score"],
        "dsi_label": dsi["dsi_label"],
        "forecast_prob": forecast_prob,
        "forecast_risk_level": forecast_data.get("risk_level", "MODERATE"),
        "forecast_summary": forecast_data.get("summary", {}),
        "send_sms": dsi["send_sms"],
        "metadata": {
            "weights": dsi["weights_used"],
            "advisories": crop_advisories,
            "forecast_daily": forecast_daily
        },
        "analysis_date": datetime.now().strftime("%Y-%m-%d %H:%M")
    }
    
    return result

def run_full_pipeline():
    """Run complete drought analysis pipeline"""
    print("=" * 60)
    print("🚀 STARTING AGRI GUARD DROUGHT ANALYSIS PIPELINE")
    print("=" * 60)
    
    # Initialize GEE
    if not initialize_gee():
        print("❌ Cannot proceed without GEE initialization")
        return
    
    # Date range
    end_date = datetime.now().strftime("%Y-%m-%d")
    start_date = (datetime.now() - timedelta(days=30)).strftime("%Y-%m-%d")
    
    print(f"📅 Analysis Period: {start_date} to {end_date}")
    
    # Get mandals from database
    mandals = get_mandals_from_db()
    print(f"📍 Processing {len(mandals)} mandals")
    
    if not mandals:
        print("❌ No mandals available for analysis")
        return []
    
    results = []
    for mandal in mandals:
        try:
            result = analyze_mandal(mandal, start_date, end_date)
            results.append(result)
            
            # Upload to database
            upload_to_supabase(result)
            
        except Exception as e:
            print(f"❌ Error analyzing {mandal['name']}: {e}")
            continue
    
    print("\n" + "=" * 60)
    print("✅ PIPELINE COMPLETE")
    print(f"📊 Successfully analyzed {len(results)} mandals")
    print("=" * 60)
    
    return results

# ============================================================
# FASTAPI APPLICATION
# ============================================================

app = FastAPI(title="AgriGuard AI Unified Backend", version="1.0.0")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    """Root endpoint"""
    return {
        "status": "AgriGuard Unified API Online",
        "time": datetime.now().isoformat(),
        "version": "1.0.0",
        "features": ["Drought Analysis", "Climate Risk", "Crop Advisories", "Real-time Monitoring"]
    }

@app.get("/api/drought-data")
def get_drought_data():
    """Fetch the latest drought analysis results"""
    try:
        response = supabase.table("drought_severity_index") \
            .select("*, mandals(*, districts(*))") \
            .order("analysis_date", desc=True) \
            .limit(20) \
            .execute()
        
        formatted_data = []
        for dsi in response.data:
            mandal = dsi.get("mandals", {})
            district = mandal.get("districts", {})
            
            # Get latest satellite data
            sat_res = supabase.table("satellite_data") \
                .select("*") \
                .eq("mandal_id", dsi["mandal_id"]) \
                .order("observation_date", desc=True) \
                .limit(1) \
                .execute()
            
            sat_data = sat_res.data[0] if sat_res.data else {}
            
            # Get advisories
            try:
                adv_res = supabase.table("crop_advisories") \
                    .select("*, crops(*)") \
                    .eq("dsi_id", dsi["dsi_id"]) \
                    .execute()
                
                advisories = {}
                for adv in adv_res.data:
                    crop_name = adv.get("crops", {}).get("crop_name", "unknown")
                    advisories[crop_name] = {
                        "irrigation": adv.get("irrigation_advice"),
                        "protection": adv.get("protection_advice"),
                        "harvest": adv.get("harvest_advice"),
                        "telugu": adv.get("irrigation_telugu")
                    }
            except Exception as adv_error:
                print(f"Advisory fetch error: {adv_error}")
                advisories = {}

            # Get forecasts
            try:
                wf_res = supabase.table("weather_forecasts") \
                    .select("*") \
                    .eq("mandal_id", dsi["mandal_id"]) \
                    .order("forecast_date") \
                    .limit(7) \
                    .execute()
                
                forecast_daily = []
                for i, wf in enumerate(wf_res.data):
                    forecast_daily.append({
                        "day": f"Day {i+1}",
                        "rain": float(wf.get("rainfall_mm") or 0),
                        "temp": float(wf.get("temp_max_c") or 0),
                        "prob": float(wf.get("rain_probability_pct") or 0)
                    })
            except Exception as forecast_error:
                print(f"Forecast fetch error: {forecast_error}")
                forecast_daily = []

            # Handle missing mandal_name_te gracefully
            mandal_name_te = mandal.get("mandal_name_te")
            if not mandal_name_te:
                # Use English name as fallback
                mandal_name_te = mandal.get("mandal_name", "Unknown")

            formatted_data.append({
                "id": str(dsi["dsi_id"]),
                "mandal_name": mandal.get("mandal_name"),
                "mandal_name_te": mandal_name_te,
                "district_name": district.get("district_name"),
                "lat": float(mandal.get("latitude") or 0),
                "lon": float(mandal.get("longitude") or 0),
                "ndvi": float(sat_data.get("ndvi") or 0),
                "soil_moisture": float(sat_data.get("soil_moisture") or 0),
                "temperature_c": float(sat_data.get("land_surface_temp") or 0),
                "dsi_score": float(dsi["dsi_score"]),
                "dsi_label": dsi["dsi_label"],
                "forecast_prob": float(dsi["drought_probability_7day"] or 0),
                "analysis_date": dsi["analysis_date"],
                "metadata": {
                    "weights": dsi["weights_used"],
                    "advisories": advisories,
                    "forecast_daily": forecast_daily
                }
            })
            
        return formatted_data
    except Exception as e:
        print(f"API Error: {e}")
        return {"error": str(e), "data": []}

@app.get("/api/stats")
def get_summary_stats():
    """Get summary statistics for dashboard"""
    try:
        response = supabase.table("drought_severity_index") \
            .select("dsi_score") \
            .order("analysis_date", desc=True) \
            .limit(20) \
            .execute()
        
        data = response.data
        if not data:
            return {"extreme": 0, "severe": 0, "moderate": 0, "mild": 0}
            
        stats = {
            "extreme": len([d for d in data if d["dsi_score"] >= 75]),
            "severe": len([d for d in data if 55 <= d["dsi_score"] < 75]),
            "moderate": len([d for d in data if 35 <= d["dsi_score"] < 55]),
            "mild": len([d for d in data if d["dsi_score"] < 35])
        }
        return stats
    except Exception as e:
        return {"error": str(e)}

@app.post("/api/run-analysis")
def trigger_analysis(background_tasks: BackgroundTasks):
    """Trigger complete drought analysis pipeline"""
    def run_pipeline():
        try:
            run_full_pipeline()
            print("🚀 Analysis pipeline completed successfully")
        except Exception as e:
            print(f"❌ Pipeline failed: {e}")

    background_tasks.add_task(run_pipeline)
    return {"message": "Drought analysis started in background"}

@app.get("/api/climate-risk")
def get_climate_risk():
    """Get current climate risk assessment"""
    try:
        return combined_climate_risk()
    except Exception as e:
        return {"error": str(e), "oni": 0, "iod": 0, "risk_score": 0}

@app.get("/api/forecast/{lat}/{lon}")
def get_forecast(lat: float, lon: float):
    """Get 7-10 day weather forecast for specific location"""
    try:
        forecast = get_7day_forecast(lat, lon)
        return forecast
    except Exception as e:
        return {"error": str(e), "drought_probability": 50.0, "risk_level": "MODERATE"}

@app.post("/api/send-sms")
def send_sms_endpoint(phone: str, mandal: str, dsi_score: float, severity: str):
    """Send SMS alert endpoint"""
    try:
        result = send_sms_alert(phone, mandal, dsi_score, severity)
        return result
    except Exception as e:
        return {"success": False, "error": str(e)}

@app.get("/api/health")
def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "services": {
            "gee": "initialized" if ee.data._credentials else "not initialized",
            "supabase": "connected" if supabase else "disconnected"
        }
    }

# ============================================================
# UTILITY FUNCTIONS
# ============================================================

def populate_initial_data():
    """Populate database with initial sample data - REMOVED to avoid mock data"""
    print("📝 populate_initial_data() disabled to avoid mock data")
    print("   Please add mandals directly to your database")
    return True

# ============================================================
# MAIN EXECUTION
# ============================================================

if __name__ == "__main__":
    import uvicorn
    
    print("🚀 Starting AgriGuard AI Unified Backend")
    print("=" * 50)
    
    # Auto-initialize GEE on start if possible
    try: 
        initialize_gee()
    except: 
        print("⚠️ GEE not initialized, will try during analysis run")
    
    # Start the API server
    uvicorn.run(app, host="0.0.0.0", port=8000)
