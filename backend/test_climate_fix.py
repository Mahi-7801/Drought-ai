import requests
import pandas as pd
import numpy as np
import re
from datetime import datetime

def get_latest_oni():
    """Fetches latest ONI (Oceanic Niño Index) from NOAA — Improved Parsing"""
    url = "https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt"
    try:
        # Fetch first to ensure it's not HTML
        # CPC usually allows direct requests
        response = requests.get(url, headers={'User-Agent': 'Mozilla/5.0'}, timeout=10)
        if "<html>" in response.text.lower():
             print("⚠️ ONI URL returned HTML instead of text")
             return 0.0
             
        # Use pandas to read whitespace-delimited format
        # Instead of fixed-width, whitespace-delimited is often safer for these ASCII tables
        df = pd.read_csv(url, sep='\s+', engine='python')
        
        # Clean column names (remove any leading/trailing spaces)
        df.columns = [str(c).strip().upper() for c in df.columns]
        
        if 'ANOM' in df.columns:
            # Drop rows where 'ANOM' is not a number or is empty
            df = df[pd.to_numeric(df['ANOM'], errors='coerce').notnull()]
            latest_val = float(df['ANOM'].iloc[-1])
            return latest_val
        else:
            print(f"⚠️ 'ANOM' column not found. Columns: {df.columns.tolist()}")
            return 0.0
    except Exception as e:
        print(f"⚠️ Error fetching ONI: {e}")
        return 0.0

def get_latest_iod():
    """Fetches latest DMI (Dipole Mode Index) — Robust Numeric Parsing"""
    # URLs often cycle, try the primary diff one first
    url = "https://psl.noaa.gov/gcos_wgsp/Timeseries/Data/dmi.had.diff.data"
    try:
        response = requests.get(url, headers={'User-Agent': 'Mozilla/5.0'}, timeout=10)
        text = response.text
        
        # PSL standard format has year + 12 months numeric data
        # We look for lines starting with a 4-digit year (1870-2099)
        lines = text.split('\n')
        data_rows = []
        for line in lines:
            parts = line.strip().split()
            # A valid data line has a year plus 1 to 12 monthly values
            if len(parts) >= 2 and parts[0].isdigit() and 1870 <= int(parts[0]) <= 2100:
                # Filter out valid numbers (skip index 0/year)
                # This also handles trailing footers or HTML tags
                nums = []
                for p in parts[1:]:
                    try:
                        val = float(p)
                        # -99.9 or -999.0 are usually missing value icons in PSL
                        if val > -90:
                            nums.append(val)
                    except ValueError:
                        continue # Skip HTML tags or text
                if nums:
                    data_rows.append(nums)
        
        if data_rows:
            # The last 'row' of valid numbers contains the most recent months
            return data_rows[-1][-1]
        
        print("⚠️ No valid numeric data rows found in IOD source.")
        return 0.0
    except Exception as e:
        print(f"⚠️ Error fetching IOD: {e}")
        return 0.0

if __name__ == "__main__":
    print(f"ONI: {get_latest_oni()}")
    print(f"IOD: {get_latest_iod()}")
