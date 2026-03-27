# ============================================================
# dashboard.py — Live Streamlit Dashboard
# Reads from: output/gee_drought_results.csv
#             output/forecast_7day.csv
# Run: streamlit run dashboard.py
# ============================================================

import streamlit as st
import pandas as pd
import folium
from streamlit_folium import st_folium
import plotly.express as px
import plotly.graph_objects as go
import requests
from datetime import datetime
import os

st.set_page_config(
    page_title="AP Drought Monitor",
    page_icon="🌾",
    layout="wide",
    initial_sidebar_state="expanded"
)

st.markdown("""
<style>
.main { background-color: #0e1117; }
</style>
""", unsafe_allow_html=True)


# ── LOAD DATA FROM CSV (no mock data) ───────────────────────
@st.cache_data(ttl=1800)
def load_dsi():
    path = "output/gee_drought_results.csv"
    if not os.path.exists(path):
        return None
    return pd.read_csv(path)


@st.cache_data(ttl=1800)
def load_forecast():
    path = "output/forecast_7day.csv"
    if not os.path.exists(path):
        return None
    return pd.read_csv(path)


@st.cache_data(ttl=1800)
def load_historical():
    path = "output/historical_drought.csv"
    if not os.path.exists(path):
        return None
    return pd.read_csv(path)


@st.cache_data(ttl=3600)
def fetch_live_weather(lat, lon):
    url    = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude":  lat, "longitude": lon,
        "current":   ["temperature_2m", "relative_humidity_2m",
                      "precipitation", "windspeed_10m"],
        "daily":     ["precipitation_sum", "temperature_2m_max",
                      "precipitation_probability_max"],
        "forecast_days": 7,
        "timezone":  "Asia/Kolkata"
    }
    try:
        r = requests.get(url, params=params, timeout=10)
        return r.json()
    except:
        return {}


def get_color(dsi):
    if dsi >= 55: return "red"
    if dsi >= 35: return "orange"
    if dsi >= 15: return "yellow"
    return "green"

def get_emoji(dsi):
    if dsi >= 55: return "🔴"
    if dsi >= 35: return "🟠"
    if dsi >= 15: return "🟡"
    return "🟢"


# ── SIDEBAR ───────────────────────────────────────────────────
st.sidebar.title("🌾 AP Drought Monitor")
st.sidebar.markdown(f"**{datetime.now().strftime('%d %b %Y  %H:%M IST')}**")
st.sidebar.divider()

page = st.sidebar.radio("Navigation", [
    "🗺️  Live Map",
    "📊  DSI Dashboard",
    "📅  7-Day Forecast",
    "📈  Historical",
    "📱  SMS Alerts"
])

st.sidebar.divider()
st.sidebar.markdown("**Live Data Sources:**")
st.sidebar.markdown("✅ Sentinel-2 (GEE)")
st.sidebar.markdown("✅ ERA5 Soil Moisture")
st.sidebar.markdown("✅ CHIRPS Rainfall")
st.sidebar.markdown("✅ Planet Labs 3m")
st.sidebar.markdown("✅ Open-Meteo Forecast")
st.sidebar.markdown("✅ NOAA ENSO/IOD")


# ── CHECK DATA ───────────────────────────────────────────────
df_dsi  = load_dsi()
df_fore = load_forecast()
df_hist = load_historical()

if df_dsi is None:
    st.error("❌ output/gee_drought_results.csv not found. Run gee_drought_fixed.py first.")
    st.code("python gee_drought_fixed.py", language="bash")
    st.stop()


# ============================================================
# PAGE 1 — LIVE MAP
# ============================================================
if page == "🗺️  Live Map":
    st.title("🗺️ AP Drought Risk Map")
    st.caption(f"Analysis date: {df_dsi.get('analysis_date', [datetime.now().strftime('%Y-%m-%d')])[0] if 'analysis_date' in df_dsi.columns else datetime.now().strftime('%d %B %Y')}")

    c1, c2, c3, c4 = st.columns(4)
    c1.metric("🔴 Severe",   int((df_dsi["dsi_score"] >= 55).sum()))
    c2.metric("🟠 Moderate", int(((df_dsi["dsi_score"] >= 35) & (df_dsi["dsi_score"] < 55)).sum()))
    c3.metric("🟡 Mild",     int(((df_dsi["dsi_score"] >= 15) & (df_dsi["dsi_score"] < 35)).sum()))
    c4.metric("🟢 Normal",   int((df_dsi["dsi_score"] < 15).sum()))
    st.divider()

    mapcol, tablecol = st.columns([1.6, 1])

    with mapcol:
        m = folium.Map(location=[15.0, 78.2], zoom_start=7,
                       tiles="CartoDB dark_matter")

        for _, row in df_dsi.iterrows():
            color = get_color(row["dsi_score"])
            popup = folium.Popup(
                f"<b>{row['mandal']}</b><br>"
                f"DSI: <b style='color:{color}'>{row['dsi_score']}</b><br>"
                f"{row['dsi_label']}<br>"
                f"Crop: {row.get('crop','N/A')}<br>"
                f"NDVI: {row.get('ndvi','N/A')}<br>"
                f"Rain: {row.get('rainfall_mm','N/A')}mm",
                max_width=200
            )
            folium.CircleMarker(
                location=[row["lat"], row["lon"]],
                radius=25, color=color,
                fill=True, fill_opacity=0.65,
                popup=popup
            ).add_to(m)
            folium.Marker(
                location=[row["lat"], row["lon"]],
                icon=folium.DivIcon(
                    html=f'<div style="color:white;font-weight:bold;'
                         f'font-size:11px;text-shadow:1px 1px 2px black">'
                         f'{row["mandal"][:4]}<br>{row["dsi_score"]}</div>',
                    icon_size=(60, 30)
                )
            ).add_to(m)

        st_folium(m, width=620, height=420)

    with tablecol:
        st.subheader("Mandal Status")
        for _, row in df_dsi.sort_values("dsi_score", ascending=False).iterrows():
            color = get_color(row["dsi_score"])
            emoji = get_emoji(row["dsi_score"])
            st.markdown(
                f"<div style='background:#1e2130;border-radius:8px;"
                f"padding:10px;margin:6px 0;"
                f"border-left:4px solid {color}'>"
                f"<b>{emoji} {row['mandal']}</b><br>"
                f"DSI: <b>{row['dsi_score']}</b> — {row['dsi_label']}<br>"
                f"Crop: {row.get('crop','N/A')} | "
                f"SMS: {'✅' if row.get('send_sms', row.get('send_alert', False)) else '—'}"
                f"</div>",
                unsafe_allow_html=True
            )


# ============================================================
# PAGE 2 — DSI DASHBOARD
# ============================================================
elif page == "📊  DSI Dashboard":
    st.title("📊 Drought Severity Index")

    col1, col2 = st.columns(2)

    with col1:
        fig = px.bar(
            df_dsi.sort_values("dsi_score"),
            x="dsi_score", y="mandal", orientation="h",
            color="dsi_score", text="dsi_score",
            color_continuous_scale=["green","yellow","orange","red"],
            range_color=[0, 80], title="DSI Scores per Mandal"
        )
        fig.add_vline(x=55, line_dash="dash", line_color="red",   annotation_text="Severe")
        fig.add_vline(x=35, line_dash="dash", line_color="orange", annotation_text="Moderate")
        fig.update_layout(paper_bgcolor="rgba(0,0,0,0)",
                          plot_bgcolor="rgba(0,0,0,0)", font_color="white")
        st.plotly_chart(fig, use_container_width=True)

    with col2:
        if "ndvi" in df_dsi.columns and "soil_moisture" in df_dsi.columns:
            fig2 = px.scatter(
                df_dsi, x="ndvi", y="soil_moisture",
                size="dsi_score", color="dsi_score", text="mandal",
                color_continuous_scale=["green","yellow","red"],
                size_max=40, title="NDVI vs Soil Moisture"
            )
            fig2.update_layout(paper_bgcolor="rgba(0,0,0,0)",
                                plot_bgcolor="rgba(0,0,0,0)", font_color="white")
            st.plotly_chart(fig2, use_container_width=True)

    st.subheader("Raw GEE Data")
    st.dataframe(df_dsi, use_container_width=True)


# ============================================================
# PAGE 3 — 7-DAY FORECAST
# ============================================================
elif page == "📅  7-Day Forecast":
    st.title("📅 7–10 Day Drought Forecast")

    mandal_list = df_dsi["mandal"].tolist()
    selected    = st.selectbox("Select Mandal", mandal_list)
    sel_row     = df_dsi[df_dsi["mandal"] == selected].iloc[0]

    c1, c2, c3 = st.columns(3)
    c1.metric("Current DSI",  sel_row["dsi_score"])
    c2.metric("Severity",     sel_row["dsi_label"])
    c3.metric("Crop",         sel_row.get("crop", "N/A"))

    st.divider()

    if df_fore is not None:
        fore = df_fore[df_fore["mandal"] == selected]
        if not fore.empty:
            fig = go.Figure()
            fig.add_trace(go.Scatter(
                x=fore["date"], y=fore["dsi_score"],
                mode="lines+markers", name="Forecast DSI",
                line=dict(color="#ff6b35", width=3),
                marker=dict(size=10)
            ))
            fig.add_hline(y=55, line_dash="dash", line_color="red",
                          annotation_text="Severe threshold (55)")
            fig.add_hline(y=35, line_dash="dash", line_color="orange",
                          annotation_text="Moderate threshold (35)")
            fig.update_layout(
                title=f"{selected} — 10-Day DSI Forecast",
                yaxis=dict(range=[0, 100]),
                paper_bgcolor="rgba(0,0,0,0)",
                plot_bgcolor="rgba(0,0,0,0)", font_color="white"
            )
            st.plotly_chart(fig, use_container_width=True)

            st.subheader("Day-by-Day Details")
            cols = ["day","date","rainfall_mm","temp_max_c",
                    "rain_prob_pct","dsi_score","dsi_label","advisory"]
            disp = fore[[c for c in cols if c in fore.columns]]
            st.dataframe(disp, use_container_width=True)
        else:
            st.warning(f"No forecast data for {selected}")
    else:
        st.info("Run `python forecast_7day.py` first to generate forecast data")
        st.code("python forecast_7day.py", language="bash")

        # Fetch live preview on demand
        if st.button("🔄 Fetch Live Forecast Now"):
            with st.spinner("Calling Open-Meteo API..."):
                data = fetch_live_weather(float(sel_row["lat"]), float(sel_row["lon"]))
                if "daily" in data:
                    d     = data["daily"]
                    df_live = pd.DataFrame({
                        "Date":        d.get("time", []),
                        "Rain(mm)":    d.get("precipitation_sum", []),
                        "Temp Max(°C)":d.get("temperature_2m_max", []),
                        "Rain Prob(%)": d.get("precipitation_probability_max", []),
                    })
                    st.dataframe(df_live, use_container_width=True)


# ============================================================
# PAGE 4 — HISTORICAL
# ============================================================
elif page == "📈  Historical":
    st.title("📈 Historical Drought 2018–2024")

    if df_hist is None:
        st.info("Run `python historical_fetch.py` to load historical data")
        st.code("python historical_fetch.py", language="bash")
    else:
        mandals    = df_hist["mandal"].unique().tolist()
        sel_m      = st.multiselect("Select Mandals", mandals, default=mandals[:2])
        filtered   = df_hist[df_hist["mandal"].isin(sel_m)]

        year_col   = "record_year" if "record_year" in filtered.columns else "year"
        dsi_col    = "dsi_score"   if "dsi_score"   in filtered.columns else "dsi"
        rain_col   = "rainfall_mm" if "rainfall_mm"  in filtered.columns else "rain"

        col1, col2 = st.columns(2)
        with col1:
            fig = px.line(filtered, x=year_col, y=dsi_col,
                          color="mandal", markers=True, title="DSI Trend")
            fig.add_hline(y=55, line_dash="dash", line_color="red")
            fig.add_hline(y=35, line_dash="dash", line_color="orange")
            fig.update_layout(paper_bgcolor="rgba(0,0,0,0)",
                              plot_bgcolor="rgba(0,0,0,0)", font_color="white")
            st.plotly_chart(fig, use_container_width=True)

        with col2:
            fig2 = px.bar(filtered, x=year_col, y=rain_col,
                          color="mandal", barmode="group", title="Annual Rainfall")
            fig2.update_layout(paper_bgcolor="rgba(0,0,0,0)",
                               plot_bgcolor="rgba(0,0,0,0)", font_color="white")
            st.plotly_chart(fig2, use_container_width=True)

        st.dataframe(filtered, use_container_width=True)


# ============================================================
# PAGE 5 — SMS ALERTS
# ============================================================
elif page == "📱  SMS Alerts":
    st.title("📱 SMS Alert Panel")

    alert_df = df_dsi[
        df_dsi.get("send_sms", df_dsi.get("send_alert", pd.Series([False]*len(df_dsi)))) == True
    ] if "send_sms" in df_dsi.columns or "send_alert" in df_dsi.columns \
        else df_dsi[df_dsi["dsi_score"] >= 55]

    if len(alert_df) > 0:
        st.error(f"🚨 {len(alert_df)} Mandal(s) need IMMEDIATE SMS Alert!")
        for _, row in alert_df.iterrows():
            st.error(f"**{row['mandal']}** — DSI {row['dsi_score']} — {row['dsi_label']}")
    else:
        st.success("✅ No emergency alerts at this time")

    st.divider()
    st.subheader("Send SMS via Twilio")

    sel     = st.selectbox("Mandal", df_dsi["mandal"].tolist())
    sel_row = df_dsi[df_dsi["mandal"] == sel].iloc[0]

    sms_msg = (
        f"⚠️ కరువు హెచ్చరిక!\n"
        f"మండలం: {sel_row['mandal']}\n"
        f"తీవ్రత స్కోర్: {sel_row['dsi_score']}/100\n"
        f"పంట: {sel_row.get('crop','')}\n"
        f"వెంటనే నీరు పెట్టండి\n"
        f"AP వ్యవసాయ శాఖ"
    )
    st.text_area("Message Preview:", sms_msg, height=160)

    sid   = st.text_input("Twilio Account SID",  type="password")
    token = st.text_input("Twilio Auth Token",    type="password")
    phone = st.text_input("From Phone (Twilio)",  placeholder="+1XXXXXXXXXX")
    to    = st.text_input("To Phone (Farmer)",    placeholder="+91XXXXXXXXXX")

    if st.button("📱 Send SMS Now"):
        if sid and token and phone and to:
            try:
                from twilio.rest import Client
                c   = Client(sid, token)
                msg = c.messages.create(body=sms_msg, from_=phone, to=to)
                st.success(f"✅ SMS Sent! SID: {msg.sid}")
            except Exception as e:
                st.error(f"❌ Failed: {e}")
        else:
            st.warning("Please fill all Twilio credentials")

    st.divider()
    st.subheader("All Mandals Alert Status")
    st.dataframe(
        df_dsi[["mandal","dsi_score","dsi_label"]].assign(
            Alert=df_dsi["dsi_score"].apply(lambda x: "✅ SEND" if x >= 55 else "—")
        ),
        use_container_width=True
    ) 
