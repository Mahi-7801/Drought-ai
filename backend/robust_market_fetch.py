import requests
import json
import time
from datetime import datetime

def fetch_with_retry(url, max_retries=3, delays=[5, 10, 15]):
    """
    Fetch data with retry logic and increasing delays
    """
    for attempt in range(max_retries):
        try:
            print(f"🔗 Attempt {attempt + 1}/{max_retries}...")
            response = requests.get(url, timeout=20)
            
            if response.status_code == 200:
                data = response.json()
                records = data.get("records", [])
                print(f"✅ SUCCESS - Found {len(records)} records")
                return data
            else:
                print(f"⚠️  HTTP {response.status_code}")
                
        except requests.exceptions.Timeout:
            print(f"⏰ Timeout (attempt {attempt + 1})")
        except Exception as e:
            print(f"❌ Error (attempt {attempt + 1}): {e}")
        
        if attempt < max_retries - 1:
            delay = delays[attempt]
            print(f"⏳ Waiting {delay} seconds before retry...")
            time.sleep(delay)
    
    print("❌ All attempts failed")
    return None

def main():
    print("🚀 Robust Market Data Fetcher")
    print("=" * 50)
    
    # Working URL
    url = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=579b464db66ec23bdd00000146d45ef93b21472d6e84b57456d60d67&format=json&limit=15"
    
    # Fetch data with retry
    data = fetch_with_retry(url)
    
    if data:
        records = data.get("records", [])
        print(f"\n📊 MARKET DATA SUMMARY:")
        print(f"   Total Records: {len(records)}")
        print(f"   Fetch Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        
        # Show Andhra Pradesh records first
        ap_records = [r for r in records if r.get('state') == 'Andhra Pradesh']
        if ap_records:
            print(f"\n🌾 ANDHRA PRADESH ({len(ap_records)} records):")
            for i, item in enumerate(ap_records[:5], 1):
                print(f"   {i}. {item.get('commodity')} - ₹{item.get('modal_price')}/quintal ({item.get('market')})")
        
        # Show other states
        other_records = [r for r in records if r.get('state') != 'Andhra Pradesh']
        if other_records:
            print(f"\n🇮🇳 OTHER STATES ({len(other_records)} records):")
            states = {}
            for item in other_records:
                state = item.get('state', 'Unknown')
                if state not in states:
                    states[state] = []
                states[state].append(item)
            
            for state, items in list(states.items())[:3]:
                print(f"   {state}: {len(items)} records")
        
        # Save complete data
        output_file = f"market_data_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        with open(output_file, 'w') as f:
            json.dump(data, f, indent=2)
        print(f"\n💾 Complete data saved to: {output_file}")
        
        # Also save latest
        with open("latest_market_data.json", 'w') as f:
            json.dump(data, f, indent=2)
        print("💾 Latest data saved to: latest_market_data.json")

if __name__ == "__main__":
    main()
