import socket
import requests
import os
from dotenv import load_dotenv

load_dotenv()

url = os.environ.get("SUPABASE_URL")
print(f"DEBUG: SUPABASE_URL from env: {url}")

if url:
    hostname = url.replace("https://", "").replace("http://", "").split("/")[0]
    print(f"DEBUG: Attempting to resolve hostname: {hostname}")
    try:
        ip = socket.gethostbyname(hostname)
        print(f"DEBUG: Resolved to IP: {ip}")
        
        print("DEBUG: Attempting simple GET request...")
        r = requests.get(url, timeout=5)
        print(f"DEBUG: Status Code: {r.status_code}")
    except Exception as e:
        print(f"DEBUG: FAILED: {e}")
else:
    print("DEBUG: No SUPABASE_URL found in .env")
