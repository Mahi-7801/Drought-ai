import os
from supabase import create_client
from dotenv import load_dotenv
from datetime import datetime

# Load environment variables
load_dotenv()
url = os.environ.get('SUPABASE_URL')
key = os.environ.get('SUPABASE_KEY')
supabase = create_client(url, key)

def populate_initial_data():
    try:
        # Create a Pilot District
        dist_res = supabase.table('districts').select('district_id').eq('district_name', 'Pilot Area').execute()
        if dist_res.data:
            d_id = dist_res.data[0]['district_id']
        else:
            dist_res = supabase.table('districts').insert({'district_name': 'Pilot Area'}).execute()
            d_id = dist_res.data[0]['district_id']

        
        # Mandal Definitions (Matches Frontend paths exactly)
        mandals = [
            ('Anantapur', 'అనంతపురం', 14.68, 77.60, 0.72, 'severe'),
            ('Rayadurgam', 'రాయదుర్గం', 14.70, 76.85, 0.15, 'low'),
            ('Kurnool', 'కర్నూలు', 15.83, 78.04, 0.55, 'severe'),
            ('Nandyal', 'నంద్యాల', 15.47, 78.48, 0.38, 'moderate'),
            ('Prakasam', 'ప్రకాశం', 15.33, 79.57, 0.82, 'extreme')
        ]
        
        for name, te, lat, lon, dsi, label in mandals:
            # Check if mandal exists
            m_res = supabase.table('mandals').select('mandal_id').eq('mandal_name', name).execute()
            if m_res.data:
                m_id = m_res.data[0]['mandal_id']
            else:
                m_res = supabase.table('mandals').insert({
                    'mandal_name': name,
                    'district_id': d_id,
                    'latitude': lat,
                    'longitude': lon
                }).execute()
                m_id = m_res.data[0]['mandal_id']
            
            # Insert Severity Index
            supabase.table('drought_severity_index').insert({
                'mandal_id': m_id,
                'analysis_date': datetime.now().date().isoformat(),
                'dsi_score': dsi * 100,
                'dsi_label': label.upper(),
                'drought_probability_7day': 78 if 'severe' in label else (88 if 'extreme' in label else (42 if 'moderate' in label else 20)),
                'weights_used': 'NDVI(40%)+SM(40%)+Climate(20%)'
            }).execute()

            # Insert Satellite Data Record
            supabase.table('satellite_data').insert({
                'mandal_id': m_id,
                'observation_date': datetime.now().date().isoformat(),
                'ndvi': 0.18 if 'extreme' in label else (0.28 if 'severe' in label else 0.45),
                'soil_moisture': 0.12 if 'extreme' in label else (0.18 if 'severe' in label else 0.32),
                'land_surface_temp': 39 if 'severe' in label else (41 if 'extreme' in label else 35)
            }).execute()
            
            print(f"Success: Populated {name}")
            
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"Error: {e}")

if __name__ == "__main__":
    populate_initial_data()
