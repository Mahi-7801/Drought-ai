import requests

api_key = "TMWo5ltD435mw5NmLOcK1tQHFsceMcAVyN1ZdZPe"
url = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070"
params = {"api-key": api_key, "format": "json", "limit": 10}

print("Fetching...")
try:
    response = requests.get(url, params=params, timeout=10)
    print("Status code:", response.status_code)
    print("Response text:", response.text[:200])
except Exception as e:
    print("Error:", e)
