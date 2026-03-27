from fastapi import FastAPI, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from supabase import create_client, Client
import os
import hashlib
from dotenv import load_dotenv
import subprocess
from datetime import datetime

# Load env
load_dotenv()

app = FastAPI(title="AgriPulse Backend API")

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

url = os.environ.get("SUPABASE_URL")
key = os.environ.get("SUPABASE_KEY")
supabase: Client = create_client(url, key)

@app.get("/")
def read_root():
    return {"status": "AgriPulse API is online", "time": datetime.now()}


# ── Auth Models ──────────────────────────────────────────────
class RegisterRequest(BaseModel):
    role: str  # farmer, officer, rsk
    name: str
    phone_or_email: str
    password: str
    district: str = ""
    mandal: str = ""
    department: str = ""


class LoginRequest(BaseModel):
    role: str
    phone_or_email: str
    password: str


def hash_password(pw: str) -> str:
    return hashlib.sha256(pw.encode()).hexdigest()


# ── Register Endpoint ────────────────────────────────────────
@app.post("/api/register")
def register_user(req: RegisterRequest):
    """Register a new user and store in Supabase users table."""
    try:
        pw_hash = hash_password(req.password)

        # Resolve mandal_id and district_id if provided
        mandal_id = None
        district_id = None

        if req.district:
            dist_res = supabase.table("districts") \
                .select("district_id") \
                .eq("district_name", req.district) \
                .execute()
            if dist_res.data:
                district_id = dist_res.data[0]["district_id"]

        if req.mandal and district_id:
            mand_res = supabase.table("mandals") \
                .select("mandal_id") \
                .eq("mandal_name", req.mandal) \
                .eq("district_id", district_id) \
                .execute()
            if mand_res.data:
                mandal_id = mand_res.data[0]["mandal_id"]

        # Check if user already exists
        existing = supabase.table("users") \
            .select("user_id") \
            .eq("phone_number", req.phone_or_email) \
            .execute()
        if existing.data:
            return {"success": False, "error": "User with this phone/email already exists"}

        # Insert new user
        user_data = {
            "user_type": req.role,
            "full_name": req.name,
            "phone_number": req.phone_or_email,
            "email": req.phone_or_email if "@" in req.phone_or_email else None,
            "password_hash": pw_hash,
            "mandal_id": mandal_id,
            "district_id": district_id,
            "employee_id": req.phone_or_email if req.role == "officer" else None,
            "rsk_center_id": req.phone_or_email if req.role == "rsk" else None,
            "is_active": True,
        }

        result = supabase.table("users").insert(user_data).execute()

        if result.data:
            return {
                "success": True,
                "message": "Registration successful",
                "user_id": result.data[0]["user_id"]
            }
        else:
            return {"success": False, "error": "Failed to create user"}
    except Exception as e:
        print(f"Register error: {e}")
        return {"success": False, "error": str(e)}


# ── Login Endpoint ───────────────────────────────────────────
@app.post("/api/login")
def login_user(req: LoginRequest):
    """Authenticate user against Supabase users table."""
    try:
        pw_hash = hash_password(req.password)

        # Query user by phone_number and password_hash
        response = supabase.table("users") \
            .select("*, mandals(mandal_name, districts(district_name))") \
            .eq("phone_number", req.phone_or_email) \
            .eq("password_hash", pw_hash) \
            .eq("user_type", req.role) \
            .execute()

        if response.data and len(response.data) > 0:
            user = response.data[0]
            mandal_info = user.get("mandals", {}) or {}
            district_info = mandal_info.get("districts", {}) or {}

            # Update last_login
            supabase.table("users") \
                .update({"last_login": datetime.now().isoformat()}) \
                .eq("user_id", user["user_id"]) \
                .execute()

            return {
                "success": True,
                "user": {
                    "id": str(user["user_id"]),
                    "name": user["full_name"],
                    "nameTE": user["full_name"],
                    "role": user["user_type"],
                    "mandal": mandal_info.get("mandal_name", ""),
                    "district": district_info.get("district_name", ""),
                    "phone": user["phone_number"],
                }
            }
        else:
            return {"success": False, "error": "Invalid credentials"}
    except Exception as e:
        print(f"Login error: {e}")
        return {"success": False, "error": str(e)}

@app.get("/api/drought-data")
def get_drought_data():
    """Fetch the latest drought analysis results from the relational schema."""
    try:
        # Query joining dsi, mandals, and districts
        # Note: We also need satellite_data for NDVI/Soil Moisture
        # We'll pick the latest entry for each mandal
        
        # Step 1: Get latest DSI records
        response = supabase.table("drought_severity_index") \
            .select("*, mandals(*, districts(*))") \
            .order("analysis_date", desc=True) \
            .limit(20) \
            .execute()
        
        formatted_data = []
        for dsi in response.data:
            mandal = dsi.get("mandals", {})
            district = mandal.get("districts", {})
            
            # Get latest satellite data for this mandal/date
            sat_res = supabase.table("satellite_data") \
                .select("*") \
                .eq("mandal_id", dsi["mandal_id"]) \
                .eq("observation_date", dsi["analysis_date"]) \
                .execute()
            
            sat_data = sat_res.data[0] if sat_res.data else {}
            
            # Get advisories for this DSI run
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

            # Get forecast daily (simulated for now or joined from weather_forecasts)
            wf_res = supabase.table("weather_forecasts") \
                .select("*") \
                .eq("mandal_id", dsi["mandal_id"]) \
                .execute()
            
            forecast_daily = []
            for i, wf in enumerate(wf_res.data[:7]):
                forecast_daily.append({
                    "day": f"Day {i+1}",
                    "rain": float(wf.get("rainfall_mm") or 0),
                    "temp": float(wf.get("temp_max_c") or 0),
                    "prob": float(wf.get("rain_probability_pct") or 0)
                })

            formatted_data.append({
                "id": str(dsi["dsi_id"]),
                "mandal_name": mandal.get("mandal_name"),
                "mandal_name_te": mandal.get("mandal_name_te"),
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
        print(f"Error: {e}")
        return {"error": str(e), "data": []}

@app.get("/api/stats")
def get_summary_stats():
    """Simplified stats for the dashboard overview from DSI table."""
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
    """Manually trigger the GEE forecasting pipeline."""
    def run_gee():
        try:
            script_path = os.path.join(os.path.dirname(__file__), "fjdkfjdk.py")
            subprocess.run(["python", script_path], check=True)
            print("🚀 GEE Pipeline successfully triggered via API")
        except Exception as e:
            print(f"❌ API Trigger Failed: {e}")

    background_tasks.add_task(run_gee)
    return {"message": "Analysis started in background"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
