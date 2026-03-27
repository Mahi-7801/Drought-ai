import requests

API_KEY = "579b464db66ec23bdd00000146d45ef93b21472d6e84b57456d60d67"

url = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070"

params = {
    "api-key": API_KEY,
    "format": "json",
    "limit": 10,
    "filters[state]": "Andhra Pradesh"
}

try:
    response = requests.get(url, params=params, timeout=30)
    response.raise_for_status()
    
    data = response.json()
    
    print("✅ Successfully fetched Agmarknet data for Andhra Pradesh:")
    print(f"Total records: {len(data.get('records', []))}")
    print("=" * 60)
    
    for item in data["records"]:
        print("Commodity:", item["commodity"])
        print("Market:", item["market"])
        print("District:", item["district"])
        print("Price:", item["modal_price"])
        print("-------------------")

except Exception as e:
    print("Error:", e)
