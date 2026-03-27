#!/bin/bash

echo "🌾 AP Drought Monitor - Setup Script"
echo "=================================="

# Check Python version
python --version

# Install dashboard requirements
echo "📦 Installing dashboard dependencies..."
pip install -r requirements_dashboard.txt

# Check if backend dependencies are installed
echo "🔍 Checking backend dependencies..."
python -c "import ee, pandas, numpy, requests, supabase" 2>/dev/null && echo "✅ Backend dependencies OK" || echo "⚠️  Some backend dependencies missing"

# Create environment file template
if [ ! -f ".env" ]; then
    echo "📝 Creating .env file template..."
    cat > .env << EOF
# Supabase Configuration
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_key

# Twilio Configuration (Optional - for SMS alerts)
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=your_twilio_phone_number

# Google Earth Engine
# Make sure to run: earthengine authenticate
EOF
    echo "✅ .env file created. Please update with your credentials."
fi

echo ""
echo "🚀 Setup Complete!"
echo ""
echo "Next steps:"
echo "1. Update .env file with your credentials"
echo "2. Run backend: python backend_unified.py"
echo "3. Run dashboard: streamlit run dashboard.py"
echo "4. Open http://localhost:8501 to view dashboard"
echo ""
echo "For SMS alerts:"
echo "1. Install twilio: pip install twilio"
echo "2. Update Twilio credentials in .env"
echo ""
echo "🌾 Happy drought monitoring!"
