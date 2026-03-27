# ============================================================
# aprtgs_api.py — FastAPI APRTGS Integration
# Reads LIVE from: output/gee_drought_results.csv
#                  output/forecast_7day.csv
# Run: uvicorn aprtgs_api:app --host 0.0.0.0 --port 8000
# Docs: http://localhost:8000/docs
# ============================================================

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import requests
import pandas as pd
from datetime import datetime
import os

app = FastAPI(
    title="AP Drought Forecasting API",
    description="AI Drought Forecasting — APRTGS Integration",
    version="1.0.0"
)
app.add_middleware(CORSMiddleware, allow_origins=["*"],
                   allow_methods=["*"], allow_headers=["*"])

MANDAL_META = {
    "Anantapur": {"lat": 14.68, "lon": 77.60, "crop": "groundnut",
                  "district": "Anantapur", "farmers": 12500},
    "Kurnool":   {"lat": 15.83, "lon": 78.04, "crop": "cotton",
                  "district": "Kurnool",   "farmers": 11200},
    "Prakasam":  {"lat": 15.33, "lon": 79.57, "crop": "red_gram",
                  "district": "Prakasam",  "farmers": 9800},
    "Dhone":     {"lat": 15.39, "lon": 77.87, "crop": "groundnut",
                  "district": "Kurnool",   "farmers": 7600},
    "Nandyal":   {"lat": 15.47, "lon": 78.48, "crop": "paddy",
                  "district": "Nandyal",   "farmers": 8900},
}


# ── Load CSVs ────────────────────────────────────────────────
def load_dsi():
    path = "output/gee_drought_results.csv"
    if not os.path.exists(path):
        raise HTTPException(
            status_code=503,
            detail="DSI data not available. Run gee_drought_fixed.py first."
        )
    return pd.read_csv(path)


def load_forecast():
    path = "output/forecast_7day.csv"
    if not os.path.exists(path):
        raise HTTPException(
            status_code=503,
            detail="Forecast not available. Run forecast_7day.py first."
        )
    return pd.read_csv(path)


# ── Live weather from Open-Meteo ─────────────────────────────
def get_live_weather(lat, lon, days=10):
    url    = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": lat, "longitude": lon,
        "daily": [
            "precipitation_sum", "temperature_2m_max",
            "temperature_2m_min", "precipitation_probability_max",
            "et0_fao_evapotranspiration", "windspeed_10m_max"
        ],
        "current": [
            "temperature_2m", "relative_humidity_2m",
            "precipitation", "windspeed_10m"
        ],
        "forecast_days": days,
        "timezone": "Asia/Kolkata"
    }
    try:
        r = requests.get(url, params=params, timeout=15)
        return r.json()
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Weather API error: {e}")


# ── Live ENSO from NOAA ──────────────────────────────────────
def get_enso():
    try:
        url  = "https://psl.noaa.gov/enso/mei/data/meiv2.data"
        resp = requests.get(url, timeout=15)
        for line in reversed(resp.text.strip().split("\n")):
            parts = line.split()
            if len(parts) == 13:
                vals = [float(v) for v in parts[1:] if float(v) > -999]
                if vals:
                    enso = vals[-1]
                    if   enso >  1.0: cond, boost = "El Nino Strong",  15
                    elif enso >  0.5: cond, boost = "El Nino Weak",     8
                    elif enso < -1.0: cond, boost = "La Nina Strong", -10
                    else:             cond, boost = "Neutral",           0
                    return {"enso": enso, "condition": cond, "dsi_boost": boost}
    except:
        pass
    return {"enso": 0.0, "condition": "Neutral", "dsi_boost": 0}


# ── Advisory ─────────────────────────────────────────────────
def get_advisory(crop, dsi, lang="both"):
    level = "severe" if dsi >= 55 else "moderate" if dsi >= 35 else "mild"
    table = {
        "groundnut": {
            "severe":   ("Irrigate immediately at pod-filling stage",
                         "వేరుశెనగకు వెంటనే నీరు పెట్టండి"),
            "moderate": ("Irrigate twice weekly",
                         "వారానికి 2 సార్లు నీరు పెట్టండి"),
            "mild":     ("Monitor weekly",
                         "వారానికి ఒకసారి తనిఖీ చేయండి"),
        },
        "cotton": {
            "severe":   ("Emergency irrigation for boll formation",
                         "పత్తికి అత్యవసరంగా నీరు పెట్టండి"),
            "moderate": ("Increase drip irrigation",
                         "డ్రిప్ ఇరిగేషన్ పెంచండి"),
            "mild":     ("Normal drip schedule",
                         "సాధారణ డ్రిప్ ఇరిగేషన్"),
        },
        "red_gram": {
            "severe":   ("Urgent irrigation at flowering",
                         "కందికి వెంటనే నీరు పెట్టండి"),
            "moderate": ("Irrigate at flowering stage",
                         "పూత దశలో నీరు పెట్టండి"),
            "mild":     ("Apply mulching",
                         "మల్చింగ్ వేయండి"),
        },
        "paddy": {
            "severe":   ("Flood irrigate to 5cm immediately",
                         "వరికి 5cm నీరు వెంటనే పెట్టండి"),
            "moderate": ("Check water level daily",
                         "నీటి మట్టం రోజూ తనిఖీ చేయండి"),
            "mild":     ("Maintain standard irrigation",
                         "సాధారణ నీటిపారుదల చేయండి"),
        },
    }
    en, te = table.get(crop, {}).get(level, ("Monitor crop", "పంట పర్యవేక్షించండి"))
    return {"en": en, "te": te}


# ============================================================
# ENDPOINTS
# ============================================================

@app.get("/")
def root():
    return {
        "system":    "AP Drought Forecasting API v1.0",
        "status":    "active",
        "timestamp": datetime.now().isoformat(),
        "endpoints": [
            "GET /api/v1/drought/all",
            "GET /api/v1/drought/{mandal}",
            "GET /api/v1/forecast/{mandal}",
            "GET /api/v1/weather/{mandal}",
            "GET /api/v1/climate",
            "GET /api/v1/alerts",
            "GET /api/v1/aprtgs/summary",
            "GET /api/v1/advisory/{mandal}/{crop}",
        ]
    }


@app.get("/api/v1/drought/all")
def all_drought():
    """Current DSI all mandals — for APRTGS map"""
    df   = load_dsi()
    rows = []
    for _, r in df.iterrows():
        meta = MANDAL_META.get(r["mandal"], {})
        rows.append({
            "mandal":    r["mandal"],
            "district":  meta.get("district", ""),
            "lat":       meta.get("lat", r.get("lat")),
            "lon":       meta.get("lon", r.get("lon")),
            "dsi_score": float(r["dsi_score"]),
            "dsi_label": r["dsi_label"],
            "send_alert":bool(r.get("send_sms", r.get("send_alert", False))),
            "crop":      meta.get("crop", r.get("crop", "")),
            "farmers":   meta.get("farmers", 0),
            "map_color": "red"    if r["dsi_score"] >= 55 else
                         "orange" if r["dsi_score"] >= 35 else
                         "yellow" if r["dsi_score"] >= 15 else "green",
            "date":      r.get("analysis_date", datetime.now().strftime("%Y-%m-%d"))
        })
    return {
        "status":      "success",
        "count":       len(rows),
        "severe":      sum(1 for x in rows if x["dsi_score"] >= 55),
        "alert_count": sum(1 for x in rows if x["send_alert"]),
        "data":        rows,
        "timestamp":   datetime.now().isoformat()
    }


@app.get("/api/v1/drought/{mandal_name}")
def one_drought(mandal_name: str):
    """Current DSI single mandal"""
    df   = load_dsi()
    row  = df[df["mandal"] == mandal_name]
    if row.empty:
        raise HTTPException(status_code=404,
            detail=f"Mandal not found. Available: {df['mandal'].tolist()}")
    r    = row.iloc[0]
    meta = MANDAL_META.get(mandal_name, {})
    return {
        "status":    "success",
        "mandal":    mandal_name,
        "district":  meta.get("district", ""),
        "dsi_score": float(r["dsi_score"]),
        "dsi_label": r["dsi_label"],
        "ndvi":      float(r["ndvi"])           if "ndvi"           in r else None,
        "soil":      float(r["soil_moisture"])  if "soil_moisture"  in r else None,
        "rain_mm":   float(r["rainfall_mm"])    if "rainfall_mm"    in r else None,
        "crop":      meta.get("crop", r.get("crop", "")),
        "send_alert":bool(r.get("send_sms", r.get("send_alert", False))),
        "timestamp": datetime.now().isoformat()
    }


@app.get("/api/v1/forecast/{mandal_name}")
def forecast(mandal_name: str):
    """7-10 day forecast from CSV"""
    df  = load_forecast()
    fdf = df[df["mandal"] == mandal_name]
    if fdf.empty:
        raise HTTPException(status_code=404, detail="No forecast for this mandal")

    rows = fdf.to_dict(orient="records")
    return {
        "status":        "success",
        "mandal":        mandal_name,
        "total_days":    len(rows),
        "peak_dsi":      fdf["dsi_score"].max(),
        "alert_days":    int(fdf["send_alert"].sum()),
        "enso_cond":     rows[0].get("enso_cond", "N/A") if rows else "N/A",
        "forecast":      rows,
        "timestamp":     datetime.now().isoformat()
    }


@app.get("/api/v1/weather/{mandal_name}")
def weather(mandal_name: str, days: int = 10):
    """Live weather from Open-Meteo"""
    meta = MANDAL_META.get(mandal_name)
    if not meta:
        raise HTTPException(status_code=404, detail="Mandal not found")

    data    = get_live_weather(meta["lat"], meta["lon"], days)
    current = data.get("current", {})
    daily   = data.get("daily",   {})

    return {
        "status":    "success",
        "mandal":    mandal_name,
        "current": {
            "temp_c":     current.get("temperature_2m"),
            "humidity":   current.get("relative_humidity_2m"),
            "rain_mm":    current.get("precipitation"),
            "wind_kmh":   current.get("windspeed_10m"),
        },
        "forecast":  [
            {
                "date":       daily["time"][i],
                "rain_mm":    daily["precipitation_sum"][i],
                "temp_max":   daily["temperature_2m_max"][i],
                "temp_min":   daily["temperature_2m_min"][i],
                "rain_prob":  daily["precipitation_probability_max"][i],
                "et0_mm":     daily["et0_fao_evapotranspiration"][i],
                "wind_kmh":   daily["windspeed_10m_max"][i],
            }
            for i in range(len(daily.get("time", [])))
        ],
        "source":    "Open-Meteo ECMWF",
        "timestamp": datetime.now().isoformat()
    }


@app.get("/api/v1/climate")
def climate():
    """Live ENSO/IOD from NOAA"""
    enso = get_enso()
    return {
        "status":      "success",
        "enso_index":  enso["enso"],
        "enso_cond":   enso["condition"],
        "dsi_boost":   enso["dsi_boost"],
        "ap_outlook":  "HIGH DROUGHT RISK" if enso["enso"] > 0.5 else "NORMAL",
        "source":      "NOAA MEI v2",
        "timestamp":   datetime.now().isoformat()
    }


@app.get("/api/v1/alerts")
def alerts():
    """Active drought alerts"""
    df   = load_dsi()
    sms_col = "send_sms" if "send_sms" in df.columns else \
              "send_alert" if "send_alert" in df.columns else None

    if sms_col:
        alert_df = df[df[sms_col] == True]
    else:
        alert_df = df[df["dsi_score"] >= 55]

    result = []
    for _, r in alert_df.iterrows():
        meta = MANDAL_META.get(r["mandal"], {})
        result.append({
            "mandal":      r["mandal"],
            "district":    meta.get("district", ""),
            "dsi_score":   float(r["dsi_score"]),
            "severity":    r["dsi_label"],
            "farmers":     meta.get("farmers", 0),
            "crop":        meta.get("crop", ""),
            "message_te":  f"కరువు హెచ్చరిక! మండలం: {r['mandal']} "
                           f"తీవ్రత: {r['dsi_score']}/100",
            "triggered_at":datetime.now().isoformat()
        })

    return {
        "status":      "success",
        "total_alerts":len(result),
        "alerts":      result,
        "timestamp":   datetime.now().isoformat()
    }


@app.get("/api/v1/aprtgs/summary")
def aprtgs_summary():
    """Full APRTGS-compatible summary report"""
    df   = load_dsi()
    sms_col = "send_sms" if "send_sms" in df.columns else \
              "send_alert" if "send_alert" in df.columns else None

    rows = []
    for _, r in df.iterrows():
        meta = MANDAL_META.get(r["mandal"], {})
        rows.append({
            "mandal_name":    r["mandal"],
            "district":       meta.get("district", ""),
            "dsi_value":      float(r["dsi_score"]),
            "drought_cat":    r["dsi_label"],
            "sms_required":   bool(r[sms_col]) if sms_col else r["dsi_score"] >= 55,
            "affected_farmers":meta.get("farmers",0) if r["dsi_score"] >= 55 else 0,
            "crop":           meta.get("crop", ""),
            "lat":            meta.get("lat"),
            "lon":            meta.get("lon"),
        })

    return {
        "module":      "aprtgs_drought",
        "system":      "AP AI Drought Forecasting v1.0",
        "date":        datetime.now().strftime("%Y-%m-%d"),
        "time":        datetime.now().strftime("%H:%M:%S"),
        "summary": {
            "total_mandals":    len(rows),
            "severe":           sum(1 for r in rows if r["dsi_value"] >= 55),
            "moderate":         sum(1 for r in rows if 35 <= r["dsi_value"] < 55),
            "mild":             sum(1 for r in rows if 15 <= r["dsi_value"] < 35),
            "sms_alerts":       sum(1 for r in rows if r["sms_required"]),
            "farmers_affected": sum(r["affected_farmers"] for r in rows),
        },
        "mandals":     rows,
        "sources":     ["Sentinel-2","ERA5","CHIRPS","MODIS","Planet 3m",
                        "Open-Meteo","NOAA ENSO/IOD"],
        "timestamp":   datetime.now().isoformat()
    }


@app.get("/api/v1/advisory/{mandal_name}/{crop}")
def advisory(mandal_name: str, crop: str):
    """Telugu + English crop advisory"""
    df  = load_dsi()
    row = df[df["mandal"] == mandal_name]
    if row.empty:
        raise HTTPException(status_code=404, detail="Mandal not found")

    r   = row.iloc[0]
    dsi = float(r["dsi_score"])
    adv = get_advisory(crop, dsi)

    return {
        "status":    "success",
        "mandal":    mandal_name,
        "crop":      crop,
        "dsi_score": dsi,
        "dsi_label": r["dsi_label"],
        "level":     "SEVERE" if dsi >= 55 else "MODERATE" if dsi >= 35 else "MILD",
        "advice_en": adv["en"],
        "advice_te": adv["te"],
        "urgency":   "CRITICAL" if dsi >= 55 else "HIGH" if dsi >= 35 else "NORMAL",
        "timestamp": datetime.now().isoformat()
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
