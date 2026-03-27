import requests
import json

url = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=579b464db66ec23bdd00000146d45ef93b21472d6e84b57456d60d67&format=json&limit=5"

try:
    print("🔗 Testing direct API URL...")
    response = requests.get(url, timeout=30)
    response.raise_for_status()
    
    data = response.json()
    
    print("✅ SUCCESS - API responded!")
    print(f"Total records: {len(data.get('records', []))}")
    print("=" * 50)
    
    for i, item in enumerate(data.get("records", []), 1):
        print(f"\n📄 Record {i}:")
        print("   Commodity:", item.get("commodity"))
        print("   Market:", item.get("market"))
        print("   District:", item.get("district"))
        print("   State:", item.get("state"))
        print("   Price:", item.get("modal_price"))
        print("   Date:", item.get("arrival_date"))

except requests.exceptions.Timeout:
    print("❌ TIMEOUT - API took too long to respond")
except requests.exceptions.ConnectionError:
    print("❌ CONNECTION ERROR - Could not reach API")
except requests.exceptions.HTTPError as e:
    print(f"❌ HTTP ERROR - {e}")
except json.JSONDecodeError:
    print("❌ INVALID JSON - Response not valid JSON")
except Exception as e:
    print(f"❌ ERROR - {e}")
