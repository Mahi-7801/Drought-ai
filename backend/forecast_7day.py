# ============================================================
# forecast_7day.py — 7-10 Day Live Drought Forecast
# APIs Used: Open-Meteo (weather) + NOAA (ENSO/IOD)
# Run: python forecast_7day.py
# ============================================================

import requests
import pandas as pd
import os
from datetime import datetime

AP_MANDALS = [
    {"name": "Anantapur", "lat": 14.68, "lon": 77.60, "crop": "groundnut"},
    {"name": "Kurnool",   "lat": 15.83, "lon": 78.04, "crop": "cotton"},
    {"name": "Prakasam",  "lat": 15.33, "lon": 79.57, "crop": "red_gram"},
    {"name": "Dhone",     "lat": 15.39, "lon": 77.87, "crop": "groundnut"},
    {"name": "Nandyal",   "lat": 15.47, "lon": 78.48, "crop": "paddy"},
]


# ── ENSO from NOAA ───────────────────────────────────────────
def fetch_enso():
    print("🌊 Fetching ENSO from NOAA...")
    try:
        url  = "https://psl.noaa.gov/enso/mei/data/meiv2.data"
        resp = requests.get(url, timeout=15)
        for line in reversed(resp.text.strip().split("\n")):
            parts = line.split()
            if len(parts) == 13:
                vals = [float(v) for v in parts[1:] if float(v) > -999]
                if vals:
                    enso = vals[-1]
                    if   enso >  1.0: boost, cond = 15, "El Nino Strong"
                    elif enso >  0.5: boost, cond =  8, "El Nino Weak"
                    elif enso < -1.0: boost, cond = -10,"La Nina Strong"
                    else:             boost, cond =  0, "Neutral"
                    print(f"   ENSO={enso:.2f} → {cond} → boost {boost:+d}")
                    return enso, boost, cond
    except Exception as e:
        print(f"   ENSO failed: {e}")
    return 0.0, 0, "Neutral"


# ── IOD from NOAA ────────────────────────────────────────────
def fetch_iod():
    print("🌊 Fetching IOD from NOAA...")
    try:
        url  = "https://psl.noaa.gov/gcos_wgsp/Timeseries/Data/dmi.had.long.data"
        resp = requests.get(url, timeout=15)
        for line in reversed(resp.text.strip().split("\n")):
            parts = line.split()
            if len(parts) >= 2:
                try:
                    iod = float(parts[-1])
                    if -5 < iod < 5:
                        cond = "Positive" if iod > 0.4 else \
                               "Negative" if iod < -0.4 else "Neutral"
                        print(f"   IOD={iod:.3f} → {cond}")
                        return iod, cond
                except:
                    continue
    except Exception as e:
        print(f"   IOD failed: {e}")
    return 0.0, "Neutral"


# ── Weather from Open-Meteo ──────────────────────────────────
def fetch_weather(lat, lon, name):
    print(f"\n📡 Weather → {name}")
    url    = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude":  lat,
        "longitude": lon,
        "daily": [
            "precipitation_sum",
            "temperature_2m_max",
            "temperature_2m_min",
            "precipitation_probability_max",
            "et0_fao_evapotranspiration",
            "windspeed_10m_max"
        ],
        "current": [
            "temperature_2m",
            "relative_humidity_2m",
            "precipitation",
            "windspeed_10m"
        ],
        "forecast_days": 10,
        "timezone":      "Asia/Kolkata"
    }
    resp = requests.get(url, params=params, timeout=15)
    data = resp.json()
    df   = pd.DataFrame(data["daily"])
    print(f"   {len(df)} days fetched")
    return df, data.get("current", {})


# ── DSI calculation from forecast data ──────────────────────
def calc_dsi(row, enso_boost):
    rain = row.get("precipitation_sum")             or 0
    temp = row.get("temperature_2m_max")            or 30
    prob = row.get("precipitation_probability_max") or 0
    et0  = row.get("et0_fao_evapotranspiration")    or 5

    rain_s = 85 if rain < 2  else 55 if rain < 5  else 30 if rain < 10 else 10
    temp_s = 90 if temp >= 40 else 65 if temp >= 35 else 40 if temp >= 30 else 15
    prob_s = 85 if prob < 20  else 60 if prob < 40  else 35 if prob < 70  else 10
    et0_s  = min(100, et0 * 12)

    return round(min(100,
        rain_s * 0.35 + temp_s * 0.20 +
        prob_s * 0.30 + et0_s  * 0.15 + enso_boost
    ), 2)


def get_label(dsi):
    if dsi >= 75: return "EXTREME DROUGHT",  "🔴🔴"
    if dsi >= 55: return "SEVERE DROUGHT",   "🔴"
    if dsi >= 35: return "MODERATE DROUGHT", "🟠"
    if dsi >= 15: return "MILD DROUGHT",     "🟡"
    return "NO DROUGHT", "🟢"


def get_advisory(crop, dsi):
    level = "severe" if dsi >= 55 else "moderate" if dsi >= 35 else "mild"
    table = {
        "groundnut": {
            "severe":   "వేరుశెనగకు వెంటనే నీరు పెట్టండి | Irrigate immediately",
            "moderate": "వారానికి 2 సార్లు నీరు | Irrigate twice weekly",
            "mild":     "పంట సాధారణం | Monitor weekly",
        },
        "cotton": {
            "severe":   "పత్తికి అత్యవసరంగా నీరు | Emergency irrigation",
            "moderate": "డ్రిప్ పెంచండి | Increase drip irrigation",
            "mild":     "సాధారణ సేద్యం | Normal schedule",
        },
        "red_gram": {
            "severe":   "కందికి వెంటనే నీరు | Urgent irrigation",
            "moderate": "పూత దశలో నీరు | Irrigate at flowering",
            "mild":     "మల్చింగ్ చేయండి | Apply mulching",
        },
        "paddy": {
            "severe":   "వరికి 5cm నీరు | Flood irrigate 5cm",
            "moderate": "నీటి మట్టం తనిఖీ | Check water level",
            "mild":     "సాధారణ నీటిపారుదల | Standard irrigation",
        },
    }
    return table.get(crop, {}).get(level, "Monitor crop condition")


# ── Load GEE DSI output ──────────────────────────────────────
def load_gee_dsi():
    path = "output/gee_drought_results.csv"
    if os.path.exists(path):
        df = pd.read_csv(path)
        return dict(zip(df["mandal"], df["dsi_score"]))
    print("⚠️  Run gee_drought_fixed.py first to get current DSI scores")
    return {}


# ── MAIN ─────────────────────────────────────────────────────
def run():
    print("\n" + "="*65)
    print("📅  AP 7-10 DAY DROUGHT FORECAST  —  LIVE API")
    print(f"    {datetime.now().strftime('%d %B %Y  %H:%M IST')}")
    print("="*65)

    enso_val, enso_boost, enso_cond = fetch_enso()
    iod_val,  iod_cond              = fetch_iod()
    gee_dsi                         = load_gee_dsi()

    os.makedirs("output", exist_ok=True)
    rows = []

    for m in AP_MANDALS:
        name, crop = m["name"], m["crop"]
        df_w, curr = fetch_weather(m["lat"], m["lon"], name)
        curr_dsi   = gee_dsi.get(name, 0)

        print(f"\n{'='*65}")
        print(f"📍 {name}  |  Crop: {crop}  |  GEE DSI: {curr_dsi}")
        print(f"   Now → Temp:{curr.get('temperature_2m','?')}°C  "
              f"Humidity:{curr.get('relative_humidity_2m','?')}%  "
              f"Rain:{curr.get('precipitation',0)}mm")
        print(f"{'─'*65}")
        print(f"{'Day':<5}{'Date':<13}{'Rain':>8}{'Temp':>7}"
              f"{'Prob':>6}{'DSI':>8}  Severity")
        print("─"*65)

        for i, row in df_w.iterrows():
            raw          = calc_dsi(row.to_dict(), enso_boost)
            weight       = max(0.3, 1.0 - i * 0.07)
            final_dsi    = round(
                (curr_dsi * weight + raw * (1 - weight)), 2
            ) if curr_dsi > 0 else raw

            label, emoji = get_label(final_dsi)

            print(
                f"Day{i+1:<3}"
                f"{row['time']:<13}"
                f"{row['precipitation_sum']:>7.1f}mm"
                f"{row['temperature_2m_max']:>6.1f}°C"
                f"{row['precipitation_probability_max']:>5.0f}%"
                f"{final_dsi:>8.2f}  {emoji} {label}"
            )

            rows.append({
                "mandal":        name,
                "crop":          crop,
                "day":           i + 1,
                "date":          row["time"],
                "rainfall_mm":   round(row["precipitation_sum"], 2),
                "temp_max_c":    round(row["temperature_2m_max"], 1),
                "temp_min_c":    round(row["temperature_2m_min"], 1),
                "rain_prob_pct": int(row["precipitation_probability_max"]),
                "et0_mm":        round(row["et0_fao_evapotranspiration"], 2),
                "wind_kmh":      round(row["windspeed_10m_max"], 1),
                "dsi_score":     final_dsi,
                "dsi_label":     label,
                "send_alert":    final_dsi >= 55,
                "advisory":      get_advisory(crop, final_dsi),
                "enso":          enso_val,
                "enso_cond":     enso_cond,
                "iod":           iod_val,
                "iod_cond":      iod_cond,
            })

    df_out = pd.DataFrame(rows)
    df_out.to_csv("output/forecast_7day.csv", index=False)
    print(f"\n✅ Saved → output/forecast_7day.csv  ({len(df_out)} records)")
    print(f"   Alert days: {df_out['send_alert'].sum()}")
    return df_out


if __name__ == "__main__":
    run()
