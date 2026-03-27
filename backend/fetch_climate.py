import requests
import pandas as pd
import numpy as np
from datetime import datetime

def get_latest_oni():
    """Fetches latest ONI (Oceanic Niño Index) from NOAA — Robust Parsing ✅"""
    primary_url = "https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt"
    try:
        # Using read_csv with whitespace regex is more robust for these ASCII tables
        # Handle leading spaces and potential HTML footers
        df = pd.read_csv(primary_url, sep=r'\s+', engine='python', skipfooter=0)
        
        # Clean column names
        df.columns = [str(c).strip().upper() for c in df.columns]
        
        if 'ANOM' in df.columns:
            # Ensure 'ANOM' column is numeric, convert errors to NaN then drop
            df['ANOM_NUM'] = pd.to_numeric(df['ANOM'], errors='coerce')
            df = df.dropna(subset=['ANOM_NUM'])
            if not df.empty:
                return float(df['ANOM_NUM'].iloc[-1])
        
        print(f"⚠️ 'ANOM' column not readable in ONI data. Columns: {df.columns.tolist()}")
        return 0.0
    except Exception as e:
        print(f"⚠️ Error fetching ONI: {e}")
        return 0.0  # Neutral default

def get_latest_iod():
    """Fetches latest DMI (Dipole Mode Index) — Handles HTML footers & redirects ✅"""
    # Primary PSL URL
    urls = [
        "https://psl.noaa.gov/gcos_wgsp/Timeseries/Data/dmi.had.diff.data",
        "https://psl.noaa.gov/data/correlation/dmi.data"
    ]
    
    headers = {'User-Agent': 'Mozilla/5.0'}
    
    for url in urls:
        try:
            response = requests.get(url, headers=headers, timeout=10)
            text = response.text
            
            # Robust extraction: Standard PSL Format often has Year + 12 monthly values
            # We look for lines starting with a 4-digit year followed by numbers
            lines = text.split('\n')
            data_rows = []
            
            for line in lines:
                parts = line.strip().split()
                # A valid year data line has year + 1-12 monthly numbers
                if len(parts) >= 2 and parts[0].isdigit() and 1870 <= int(parts[0]) <= 2100:
                    nums = []
                    # Try to parse everything after the year as a float
                    for p in parts[1:]:
                        try:
                            val = float(p)
                            # -99.9 or -999.0 are placeholders
                            if val > -90:
                                nums.append(val)
                        except (ValueError, TypeError):
                            continue # Ignore HTML tags like 'disclaimer</a>'
                    if nums:
                        data_rows.append(nums)
            
            if data_rows:
                # The last row has the most recent monthly values
                return data_rows[-1][-1]
        except Exception as e:
            print(f"⚠️ Error with IOD URL {url}: {e}")
            continue
            
    # Final fallback: neutrality
    return 0.0

def combined_climate_risk():
    """
    Calculates a combined climate risk score (0-100)
    Based on ENSO (ONI) and IOD (DMI)
    El Niño (+ONI) increases drought risk in South India.
    Positive IOD (+DMI) typically helps Indian monsoon (decreases drought risk).
    """
    oni = get_latest_oni()
    iod = get_latest_iod()
    
    # ENSO Risk: Positive ONI (El Niño) -> Higher Risk
    # Scale: -2.0 (La Niña) to +2.0 (El Niño)
    # Map -2 to 0, +2 to 100
    enso_risk = np.clip((oni + 1.0) / 2.0 * 100, 0, 100)
    
    # IOD Risk: Negative IOD -> Higher Risk for monsoon
    # Positive IOD helps, Negative IOD hurts.
    # Scale: -1.0 to +1.0
    # Map +1 to 0 (Good), -1 to 100 (Bad)
    iod_risk = np.clip((1.0 - iod) / 2.0 * 100, 0, 100)
    
    # Combined score (weighted)
    # ENSO usually has a stronger impact on long-term drought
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

if __name__ == "__main__":
    print(combined_climate_risk())
