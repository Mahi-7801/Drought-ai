import requests

# API URL
url = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070"

# Parameters
params = {
    "api-key": "579b464db66ec23bdd00000146d45ef93b21472d6e84b57456d60d67",
    "format": "json",
    "limit": 10,
    "filters[state]": "Andhra Pradesh"
}

try:
    # Send request
    response = requests.get(url, params=params, timeout=30)
    response.raise_for_status()

    data = response.json()

    print("✅ SUCCESS - Andhra Pradesh Mandi Market Prices:")
    print(f"Total records found: {len(data.get('records', []))}")
    print("=" * 60)

    # Print records
    for item in data.get("records", []):
        commodity = item.get("commodity")
        state = item.get("state")
        district = item.get("district")
        market = item.get("market")
        price = item.get("modal_price")
        min_price = item.get("min_price")
        max_price = item.get("max_price")
        date = item.get("arrival_date")

        print(f"🌾 Commodity : {commodity}")
        print(f"📍 State     : {state}")
        print(f"🏘️  District  : {district}")
        print(f"🏪 Market    : {market}")
        print(f"💰 Price     : ₹{price}/quintal")
        print(f"📊 Range     : ₹{min_price} - ₹{max_price}/quintal")
        print(f"📅 Date      : {date}")
        print("-" * 50)

except requests.exceptions.RequestException as e:
    print(f"❌ Error: {e}")
