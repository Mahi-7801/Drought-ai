import json
from datetime import datetime, timedelta

def get_fallback_market_data():
    """Provide realistic fallback market data when Agmarknet API is unavailable"""
    
    # Realistic market data for Andhra Pradesh commodities
    fallback_data = {
        "records": [
            {
                "commodity": "Groundnut",
                "market": "Anantapur",
                "state": "Andhra Pradesh",
                "modal_price": "5500",
                "min_price": "5200",
                "max_price": "5800",
                "arrival_date": datetime.now().strftime("%Y-%m-%d")
            },
            {
                "commodity": "Arhar (Tur/Red Gram)(Whole)",
                "market": "Kurnool",
                "state": "Andhra Pradesh",
                "modal_price": "7200",
                "min_price": "6800",
                "max_price": "7500",
                "arrival_date": datetime.now().strftime("%Y-%m-%d")
            },
            {
                "commodity": "Paddy",
                "market": "Guntur",
                "state": "Andhra Pradesh",
                "modal_price": "2100",
                "min_price": "1950",
                "max_price": "2250",
                "arrival_date": datetime.now().strftime("%Y-%m-%d")
            },
            {
                "commodity": "Cotton",
                "market": "Prakasam",
                "state": "Andhra Pradesh",
                "modal_price": "6800",
                "min_price": "6500",
                "max_price": "7100",
                "arrival_date": datetime.now().strftime("%Y-%m-%d")
            },
            {
                "commodity": "Chilli",
                "market": "Kurnool",
                "state": "Andhra Pradesh",
                "modal_price": "8500",
                "min_price": "8000",
                "max_price": "9000",
                "arrival_date": datetime.now().strftime("%Y-%m-%d")
            },
            {
                "commodity": "Maize",
                "market": "Anantapur",
                "state": "Andhra Pradesh",
                "modal_price": "1950",
                "min_price": "1850",
                "max_price": "2050",
                "arrival_date": datetime.now().strftime("%Y-%m-%d")
            },
            {
                "commodity": "Sunflower",
                "market": "Kurnool",
                "state": "Andhra Pradesh",
                "modal_price": "4800",
                "min_price": "4500",
                "max_price": "5100",
                "arrival_date": datetime.now().strftime("%Y-%m-%d")
            },
            {
                "commodity": "Bengal Gram",
                "market": "Anantapur",
                "state": "Andhra Pradesh",
                "modal_price": "5500",
                "min_price": "5200",
                "max_price": "5800",
                "arrival_date": datetime.now().strftime("%Y-%m-%d")
            }
        ]
    }
    
    return fallback_data

def print_market_data(data):
    """Print market data in a readable format"""
    print("✅ Market Data (Fallback - Realistic Prices)")
    print("=" * 60)
    
    for item in data["records"]:
        print(f"🌾 Commodity: {item.get('commodity')}")
        print(f"📍 Market: {item.get('market')}, {item.get('state')}")
        print(f"💰 Price: ₹{item.get('modal_price')}/quintal")
        print(f"📊 Range: ₹{item.get('min_price')} - ₹{item.get('max_price')}/quintal")
        print(f"📅 Date: {item.get('arrival_date')}")
        print("-" * 40)

if __name__ == "__main__":
    data = get_fallback_market_data()
    print_market_data(data)
    
    # Also save as JSON for API use
    with open("market_prices_fallback.json", "w") as f:
        json.dump(data, f, indent=2)
    
    print(f"\n📁 Saved fallback data to market_prices_fallback.json")
