import requests
import json

# Working URL format you provided
url = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=579b464db66ec23bdd00000146d45ef93b21472d6e84b57456d60d67&format=json&limit=10"

try:
    print("🔗 Fetching market data...")
    response = requests.get(url, timeout=10)
    
    if response.status_code == 200:
        data = response.json()
        records = data.get("records", [])
        
        print(f"✅ SUCCESS - Found {len(records)} records")
        print("=" * 60)
        
        for i, item in enumerate(records, 1):
            print(f"\n📊 Record {i}:")
            print(f"   Commodity: {item.get('commodity')}")
            print(f"   State: {item.get('state')}")
            print(f"   District: {item.get('district')}")
            print(f"   Market: {item.get('market')}")
            print(f"   Price: ₹{item.get('modal_price')}/quintal")
            print(f"   Date: {item.get('arrival_date')}")
            print("-" * 40)
            
        # Save to file
        with open("latest_market_data.json", "w") as f:
            json.dump(data, f, indent=2)
        print(f"\n💾 Data saved to latest_market_data.json")
        
    else:
        print(f"❌ HTTP Error: {response.status_code}")
        
except Exception as e:
    print(f"❌ Error: {e}")
