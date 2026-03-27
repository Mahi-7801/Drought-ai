import requests

url = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070"

params = {
    "api-key": "579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b",
    "format": "json",
    "limit": 10
}

try:
    response = requests.get(url, params=params, timeout=30)
    data = response.json()

    print("✅ Successfully fetched Agmarknet data:")
    print(f"Total records: {len(data.get('records', []))}")
    print("\nMarket Data:")
    print("=" * 50)
    
    for item in data["records"]:
        print("Commodity:", item.get("commodity"))
        print("Market:", item.get("market"))
        print("State:", item.get("state"))
        print("Price:", item.get("modal_price"))
        print("----------------------")

except Exception as e:
    print("Error:", e)
