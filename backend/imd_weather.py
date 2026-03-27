# ============================================================
# imd_weather.py — Live IMD Weather Integration
# API: Open-Meteo (ECMWF model = IMD-equivalent quality)
# Run: python imd_weather.py
# ============================================================

import requests
import pandas as pd
import os
from datetime import datetime

AP_STATIONS = {
    "Anantapur": {"lat": 14.68, "lon": 77.60, "district": "Anantapur"},
    "Kurnool":   {"lat": 15.83, "lon": 78.04, "district": "Kurnool"},
    "Prakasam":  {"lat": 15.33, "lon": 79.57, "district": "Prakasam"},
    "Dhone":     {"lat": 15.39, "lon": 77.87, "district": "Kurnool"},
    "Nandyal":   {"lat": 15.47, "lon": 78.48, "district": "Nandyal"},
}

# ── IMD Rainfall Classification (official scale) ─────────────
def classify_rain(mm):
    if   mm is None or mm == 0: return "NIL 🔴"
    elif mm < 2.5:              return "TRACE 🟠"
    elif mm < 15.6:             return "LIGHT 🟡"
    elif mm < 64.5:             return "MODERATE 🟢"
    else:                       return "HEAVY 🔵"


# ── Daily drought risk from weather ─────────────────────────
def daily_risk(rain, temp, prob, et0):
    r = 85 if rain < 2  else 55 if rain < 5  else 30 if rain < 10 else 10
    t = 70 if temp > 38 else 40 if temp > 34 else 15
    p = 80 if prob < 20 else 40 if prob < 50 else 10
    e = min(80, (et0 or 5) * 10)
    s = r * 0.4 + t * 0.2 + p * 0.3 + e * 0.1
    if s >= 65: return "HIGH 🔴"
    if s >= 40: return "MEDIUM 🟡"
    return "LOW 🟢"


# ── Fetch one station ────────────────────────────────────────
def fetch_station(lat, lon, name):
    print(f"\n🌤️  {name}  ({lat}N, {lon}E)")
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
            "windspeed_10m_max",
            "sunshine_duration"
        ],
        "current": [
            "temperature_2m",
            "relative_humidity_2m",
            "apparent_temperature",
            "precipitation",
            "windspeed_10m",
            "winddirection_10m"
        ],
        "forecast_days": 10,
        "timezone":      "Asia/Kolkata"
    }

    resp    = requests.get(url, params=params, timeout=15)
    data    = resp.json()
    current = data.get("current", {})
    daily   = data.get("daily",   {})

    print(f"   Temp:{current.get('temperature_2m','?')}°C  "
          f"Humidity:{current.get('relative_humidity_2m','?')}%  "
          f"Rain:{current.get('precipitation',0)}mm  "
          f"Wind:{current.get('windspeed_10m','?')}km/h")

    rows = []
    for i in range(len(daily.get("time", []))):
        rain = daily["precipitation_sum"][i]              or 0
        temp = daily["temperature_2m_max"][i]             or 30
        prob = daily["precipitation_probability_max"][i]  or 0
        et0  = daily["et0_fao_evapotranspiration"][i]     or 5
        sun  = (daily["sunshine_duration"][i] or 0) / 3600  # seconds → hours

        rows.append({
            "station":         name,
            "date":            daily["time"][i],
            "day":             i + 1,
            "rain_mm":         round(rain, 2),
            "temp_max_c":      round(temp, 1),
            "temp_min_c":      round(daily["temperature_2m_min"][i] or 20, 1),
            "rain_prob_pct":   int(prob),
            "et0_mm":          round(et0, 2),
            "wind_kmh":        round(daily["windspeed_10m_max"][i] or 0, 1),
            "sunshine_hrs":    round(sun, 1),
            "imd_rain_cat":    classify_rain(rain),
            "daily_risk":      daily_risk(rain, temp, prob, et0),
        })

    df = pd.DataFrame(rows)
    print(f"   {len(df)} days loaded")
    return df, current


# ── Print forecast table ─────────────────────────────────────
def print_table(df):
    print(f"\n{'='*72}")
    print(f"  {'Date':<12}{'Rain':>8}{'Tmax':>7}{'Prob':>6}"
          f"{'ET0':>7}  {'IMD Category':<16}{'Risk'}")
    print(f"{'─'*72}")
    for _, r in df.iterrows():
        print(
            f"  Day{r['day']:<3}"
            f"{r['date']:<10}"
            f"{r['rain_mm']:>7.1f}mm"
            f"{r['temp_max_c']:>6.1f}°"
            f"{r['rain_prob_pct']:>5}%"
            f"{r['et0_mm']:>6.1f}"
            f"  {r['imd_rain_cat']:<16}"
            f"{r['daily_risk']}"
        )


# ── Integrate with GEE DSI ───────────────────────────────────
def integrate_with_dsi(imd_df):
    """Adjust DSI outlook based on upcoming IMD forecast"""
    dsi_path = "output/gee_drought_results.csv"
    if not os.path.exists(dsi_path):
        print("⚠️  Run gee_drought_fixed.py first for DSI integration")
        return None

    dsi_df   = pd.read_csv(dsi_path)
    dsi_map  = dict(zip(dsi_df["mandal"], dsi_df["dsi_score"]))

    results  = []
    for station in imd_df["station"].unique():
        sdf      = imd_df[imd_df["station"] == station]
        curr_dsi = dsi_map.get(station, 0)

        rain_7d   = sdf.head(7)["rain_mm"].sum()
        hi_risk_d = len(sdf[sdf["daily_risk"].str.startswith("HIGH")])
        avg_temp  = sdf.head(7)["temp_max_c"].mean()

        if   rain_7d < 10: adj, outlook = +10, "WORSENING 📈"
        elif rain_7d < 30: adj, outlook =  +5, "SLIGHT RISK 📊"
        elif rain_7d > 80: adj, outlook = -15, "IMPROVING 📉"
        else:              adj, outlook =   0, "STABLE ➡️"

        adj_dsi = round(min(100, max(0, curr_dsi + adj)), 2)
        label   = ("EXTREME"  if adj_dsi >= 75 else
                   "SEVERE"   if adj_dsi >= 55 else
                   "MODERATE" if adj_dsi >= 35 else
                   "MILD"     if adj_dsi >= 15 else "NONE")

        results.append({
            "Mandal":         station,
            "Current DSI":    curr_dsi,
            "7d Rain(mm)":    round(rain_7d, 1),
            "High Risk Days": hi_risk_d,
            "Avg Temp(°C)":   round(avg_temp, 1),
            "Adjusted DSI":   adj_dsi,
            "Label":          label,
            "Outlook":        outlook,
        })

    df_res = pd.DataFrame(results)
    print("\n" + "="*65)
    print("🔗  IMD + DSI INTEGRATED OUTLOOK")
    print("="*65)
    print(df_res.to_string(index=False))
    df_res.to_csv("output/imd_dsi_integrated.csv", index=False)
    print("\n✅ Saved → output/imd_dsi_integrated.csv")
    return df_res


# ── MAIN ─────────────────────────────────────────────────────
def run():
    print("\n" + "="*65)
    print("🌤️   IMD WEATHER — AP MANDALS  (Open-Meteo/ECMWF)")
    print(f"    {datetime.now().strftime('%d %B %Y  %H:%M IST')}")
    print("="*65)

    all_dfs = []

    for name, cfg in AP_STATIONS.items():
        df, _ = fetch_station(cfg["lat"], cfg["lon"], name)
        df["district"] = cfg["district"]
        all_dfs.append(df)
        print_table(df.head(7))

    combined = pd.concat(all_dfs, ignore_index=True)

    os.makedirs("output", exist_ok=True)
    combined.to_csv("output/imd_weather.csv", index=False)
    print(f"\n✅ Saved → output/imd_weather.csv  ({len(combined)} records)")

    # Integrate with DSI
    integrate_with_dsi(combined)

    return combined


if __name__ == "__main__":
    run()
