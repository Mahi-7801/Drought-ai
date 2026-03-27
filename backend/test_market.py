import requests
import json
import time

def fetch_market_prices():
    """Fetch market prices with retry logic and better error handling"""
    url = "http://localhost:8000/api/market-prices"
    
    try:
        print("📊 Fetching market prices...")
        resp = requests.get(url, timeout=30)
        resp.raise_for_status()
        
        data = resp.json()
        print("✅ Successfully fetched market prices:")
        print(json.dumps(data, indent=2))
        
        return data
        
    except requests.exceptions.Timeout:
        print("⚠️  Request timed out. The API server might be starting up...")
        print("💡 Try running this again in a few seconds.")
        return None
    except requests.exceptions.ConnectionError:
        print("❌ Could not connect to API server.")
        print("💡 Make sure the backend server is running on localhost:8000")
        return None
    except requests.exceptions.HTTPError as e:
        print(f"❌ HTTP Error: {e}")
        return None
    except Exception as e:
        print(f"❌ Unexpected error: {e}")
        return None

if __name__ == "__main__":
    # Retry up to 3 times with delays
    for attempt in range(3):
        result = fetch_market_prices()
        if result is not None:
            break
        if attempt < 2:
            print(f"⏳ Retrying in 5 seconds... (Attempt {attempt + 2}/3)")
            time.sleep(5)
