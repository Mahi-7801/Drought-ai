import streamlit as st
import pandas as pd
import requests
import folium
from streamlit_folium import st_folium
import plotly.express as px
import plotly.graph_objects as go
from datetime import datetime
import json

# Page configuration
st.set_page_config(
    page_title="🌾 AP Drought Monitor",
    page_icon="🌾",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Custom CSS
st.markdown("""
<style>
    .main-header {
        font-size: 2.5rem;
        color: #2E7D32;
        text-align: center;
        margin-bottom: 2rem;
    }
    .metric-card {
        background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
        padding: 1rem;
        border-radius: 10px;
        margin: 0.5rem 0;
    }
    .severity-extreme { color: #d32f2f; }
    .severity-severe { color: #f57c00; }
    .severity-moderate { color: #fbc02d; }
    .severity-low { color: #388e3c; }
</style>
""", unsafe_allow_html=True)

# API Base URL
API_BASE = "http://localhost:8000"

def load_drought_data():
    """Load drought data from API"""
    try:
        response = requests.get(f"{API_BASE}/api/drought-data")
        if response.status_code == 200:
            return response.json()
        else:
            st.error(f"Failed to load data: {response.status_code}")
            return []
    except Exception as e:
        st.error(f"Error connecting to API: {e}")
        return []

def load_climate_risk():
    """Load climate risk data"""
    try:
        response = requests.get(f"{API_BASE}/api/climate-risk")
        if response.status_code == 200:
            return response.json()
        return {"oni": 0, "iod": 0, "risk_score": 0}
    except:
        return {"oni": 0, "iod": 0, "risk_score": 0}

def create_map(df):
    """Create interactive map"""
    if df.empty:
        return folium.Map(location=[15.0, 78.5], zoom_start=7)
    
    # Calculate center
    center_lat = df['lat'].mean()
    center_lon = df['lon'].mean()
    
    m = folium.Map(location=[center_lat, center_lon], zoom_start=7)
    
    # Add mandal markers
    for _, row in df.iterrows():
        dsi = row.get('dsi_score', 0)
        
        # Determine color based on DSI
        if dsi >= 75:
            color = "red"
            icon_color = "red"
        elif dsi >= 55:
            color = "orange"
            icon_color = "orange"
        elif dsi >= 35:
            color = "yellow"
            icon_color = "yellow"
        else:
            color = "green"
            icon_color = "green"
        
        # Create popup content
        popup_content = f"""
        <b>{row.get('mandal', 'Unknown')}</b><br>
        DSI: {dsi}/100<br>
        Severity: {row.get('dsi_label', 'Unknown')}<br>
        Soil Moisture: {row.get('soil_moisture', 'N/A')}%<br>
        NDVI: {row.get('ndvi', 'N/A')}<br>
        Temperature: {row.get('temperature_c', 'N/A')}°C<br>
        Rainfall: {row.get('rainfall_mm', 'N/A')}mm
        """
        
        # Add marker
        folium.CircleMarker(
            location=[row['lat'], row['lon']],
            radius=15,
            popup=folium.Popup(popup_content, max_width=250),
            color=color,
            fill=True,
            fillColor=color,
            fillOpacity=0.7,
            tooltip=f"{row.get('mandal', 'Unknown')}: DSI={dsi}"
        ).add_to(m)
    
    return m

def main():
    # Header
    st.markdown('<h1 class="main-header">🌾 Andhra Pradesh Drought Monitoring Dashboard</h1>', unsafe_allow_html=True)
    
    # Sidebar
    st.sidebar.title("📊 Dashboard Controls")
    
    # Refresh button
    if st.sidebar.button("🔄 Refresh Data"):
        st.rerun()
    
    # Load data
    with st.spinner("Loading drought data..."):
        drought_data = load_drought_data()
        climate_data = load_climate_risk()
    
    if not drought_data:
        st.error("No data available. Please ensure the backend is running.")
        return
    
    # Convert to DataFrame
    df = pd.DataFrame(drought_data)
    
    # Top Metrics
    st.markdown("### 📈 Drought Overview")
    
    col1, col2, col3, col4 = st.columns(4)
    
    with col1:
        extreme_count = len(df[df['dsi_score'] >= 75])
        st.markdown(f"""
        <div class="metric-card">
            <h3 style="color: #d32f2f;">🔴 Extreme Drought</h3>
            <h2>{extreme_count}</h2>
            <small>Mandals affected</small>
        </div>
        """, unsafe_allow_html=True)
    
    with col2:
        severe_count = len(df[df['dsi_score'].between(55, 74)])
        st.markdown(f"""
        <div class="metric-card">
            <h3 style="color: #f57c00;">🟠 Severe Drought</h3>
            <h2>{severe_count}</h2>
            <small>Mandals affected</small>
        </div>
        """, unsafe_allow_html=True)
    
    with col3:
        moderate_count = len(df[df['dsi_score'].between(35, 54)])
        st.markdown(f"""
        <div class="metric-card">
            <h3 style="color: #fbc02d;">🟡 Moderate Drought</h3>
            <h2>{moderate_count}</h2>
            <small>Mandals affected</small>
        </div>
        """, unsafe_allow_html=True)
    
    with col4:
        mild_count = len(df[df['dsi_score'] < 35])
        st.markdown(f"""
        <div class="metric-card">
            <h3 style="color: #388e3c;">🟢 Mild/No Drought</h3>
            <h2>{mild_count}</h2>
            <small>Mandals normal</small>
        </div>
        """, unsafe_allow_html=True)
    
    # Climate Risk Panel
    st.markdown("### 🌍 Climate Risk Indicators")
    col1, col2, col3 = st.columns(3)
    
    with col1:
        st.metric("ENSO (ONI)", f"{climate_data.get('oni', 0):.2f}")
    
    with col2:
        st.metric("IOD (DMI)", f"{climate_data.get('iod', 0):.2f}")
    
    with col3:
        st.metric("Climate Risk Score", f"{climate_data.get('risk_score', 0):.1f}/100")
    
    # Map and Chart Section
    col1, col2 = st.columns([2, 1])
    
    with col1:
        st.markdown("### 🗺️ Mandal-wise Drought Map")
        m = create_map(df)
        st_folium(m, width=700, height=400)
    
    with col2:
        st.markdown("### 📊 DSI Distribution")
        
        # Create bar chart
        fig = px.bar(
            df,
            x='mandal',
            y='dsi_score',
            color='dsi_score',
            color_continuous_scale=['green', 'yellow', 'orange', 'red'],
            title="Drought Severity Index by Mandal"
        )
        fig.update_layout(
            xaxis_title="Mandal",
            yaxis_title="DSI Score",
            height=400
        )
        st.plotly_chart(fig, use_container_width=True)
    
    # Detailed Data Table
    st.markdown("### 📋 Detailed Analysis Results")
    
    # Prepare data for display
    display_df = df[[
        'mandal', 'district', 'dsi_score', 'dsi_label',
        'soil_moisture', 'ndvi', 'temperature_c', 'rainfall_mm',
        'forecast_prob', 'forecast_risk_level'
    ]].copy()
    
    # Rename columns for better display
    display_df.columns = [
        'Mandal', 'District', 'DSI Score', 'Severity',
        'Soil Moisture (%)', 'NDVI', 'Temperature (°C)', 'Rainfall (mm)',
        'Forecast Prob (%)', 'Forecast Risk'
    ]
    
    # Add styling
    st.dataframe(display_df, use_container_width=True)
    
    # Export functionality
    st.markdown("### 📥 Export Data")
    col1, col2 = st.columns(2)
    
    with col1:
        csv = display_df.to_csv(index=False)
        st.download_button(
            label="📄 Download CSV",
            data=csv,
            file_name=f"drought_data_{datetime.now().strftime('%Y%m%d')}.csv",
            mime="text/csv"
        )
    
    with col2:
        json_data = df.to_json(indent=2)
        st.download_button(
            label="📄 Download JSON",
            data=json_data,
            file_name=f"drought_data_{datetime.now().strftime('%Y%m%d')}.json",
            mime="application/json"
        )
    
    # Footer
    st.markdown("---")
    st.markdown("""
    <div style="text-align: center; color: #666;">
        <p>🌾 AP Drought Monitoring System | Real-time satellite-based drought analysis</p>
        <p>Data sources: Sentinel-2, SMAP, MODIS, CHIRPS, Open-Meteo</p>
        <p>Last updated: {}</p>
    </div>
    """.format(datetime.now().strftime("%Y-%m-%d %H:%M:%S")), unsafe_allow_html=True)

if __name__ == "__main__":
    main()
