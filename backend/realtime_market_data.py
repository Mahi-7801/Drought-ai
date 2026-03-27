import requests
import json
from datetime import datetime

def fetch_realtime_market_data(limit=10, state_filter=None):
    """
    Fetch real-time market data from Agmarknet API
    """
    base_url = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070"
    api_key = "579b464db66ec23bdd00000146d45ef93b21472d6e84b57456d60d67"
    
    params = {
        "api-key": api_key,
        "format": "json",
        "limit": limit
    }
    
    # Add state filter if specified
    if state_filter:
        params["filters[state]"] = state_filter
    
    try:
        print(f"🔗 Fetching real-time market data...")
        if state_filter:
            print(f"📍 State filter: {state_filter}")
        
        response = requests.get(base_url, params=params, timeout=15)
        response.raise_for_status()
        
        data = response.json()
        records = data.get("records", [])
        
        print(f"✅ SUCCESS - Retrieved {len(records)} records")
        print(f"📅 Fetch time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("=" * 70)
        
        return records
        
    except requests.exceptions.Timeout:
        print("❌ TIMEOUT - API took too long to respond")
        return None
    except requests.exceptions.ConnectionError:
        print("❌ CONNECTION ERROR - Could not reach API")
        return None
    except requests.exceptions.HTTPError as e:
        print(f"❌ HTTP ERROR - {e}")
        return None
    except json.JSONDecodeError:
        print("❌ INVALID JSON - Response not valid JSON")
        return None
    except Exception as e:
        print(f"❌ ERROR - {e}")
        return None

def display_market_data(records, max_display=None):
    """Display market data in a formatted way"""
    if not records:
        return
    
    display_count = min(max_display or len(records), len(records))
    
    for i, item in enumerate(records[:display_count], 1):
        print(f"\n📊 Record {i}:")
        print(f"   🌾 Commodity: {item.get('commodity', 'N/A')}")
        print(f"   📍 State: {item.get('state', 'N/A')}")
        print(f"   🏘️  District: {item.get('district', 'N/A')}")
        print(f"   🏪 Market: {item.get('market', 'N/A')}")
        print(f"   📅 Date: {item.get('arrival_date', 'N/A')}")
        
        modal_price = item.get('modal_price')
        min_price = item.get('min_price')
        max_price = item.get('max_price')
        
        if modal_price:
            print(f"   💰 Modal Price: ₹{modal_price}/quintal")
        if min_price and max_price:
            print(f"   📈 Price Range: ₹{min_price} - ₹{max_price}/quintal")
        
        print("-" * 50)

def save_to_json(records, filename="realtime_market_data.json"):
    """Save market data to JSON file"""
    try:
        with open(filename, 'w') as f:
            json.dump({"records": records, "fetch_time": datetime.now().isoformat()}, f, indent=2)
        print(f"\n💾 Data saved to {filename}")
    except Exception as e:
        print(f"❌ Error saving to file: {e}")

if __name__ == "__main__":
    # Fetch data for Andhra Pradesh (you can change this)
    print("🚀 Real-Time Market Data Fetcher")
    print("=" * 50)
    
    # Option 1: Fetch Andhra Pradesh data
    ap_records = fetch_realtime_market_data(limit=15, state_filter="Andhra Pradesh")
    
    if ap_records:
        print("\n🌾 ANDHRA PRADESH MARKET PRICES:")
        display_market_data(ap_records, max_display=10)
        save_to_json(ap_records, "ap_market_data.json")
    
    print("\n" + "=" * 50)
    
    # Option 2: Fetch all India data (uncomment if needed)
    # print("\n🇮🇳 ALL INDIA MARKET PRICES:")
    # all_records = fetch_realtime_market_data(limit=20)
    # if all_records:
    #     display_market_data(all_records, max_display=15)
    #     save_to_json(all_records, "all_india_market_data.json")
