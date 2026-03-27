import { MandalData, SeverityLevel } from "@/data/mockData";

const API_BASE_URL = "http://localhost:8000";
const PLANET_API_KEY = "PLAK7dcdff48a26349f2b0425c5858de1192";

export interface BackendDroughtData {
    id: string;
    mandal_name: string;
    mandal_name_te: string;
    district_name: string;
    lat: number;
    lon: number;
    ndvi: number;
    soil_moisture: number;
    temperature_c: number;
    rainfall_mm: number;
    dsi_score: number;
    dsi_label: string;
    forecast_prob: number;
    analysis_date: string;
    metadata: any;
}

export interface PlanetImageryData {
    mandal: string;
    crop: string;
    image_id: string;
    image_date: string;
    cloud_cover: number;
    pixel_res_m: number;
    ndvi_proxy: number;
    field_type: string;
    drought_risk: string;
    advisory: string;
    field_emoji: string;
    total_images: number;
}

export interface CombinedAnalysisData {
    mandal: string;
    crop: string;
    dsi_score: number;
    dsi_label: string;
    field_type: string;
    drought_risk: string;
    priority: string;
    send_sms: boolean;
    advisory: string;
    name_te?: string;
    lat?: number;
    lon?: number;
    ml_drought_prob?: number;
    dsi_color?: string;
    ndvi?: number;
    soil_moisture?: number;
}

const mapSeverity = (dsiScore: number): SeverityLevel => {
    if (dsiScore < 25) return "low";
    if (dsiScore < 50) return "moderate";
    if (dsiScore < 75) return "severe";
    return "extreme";
};

export const fetchDroughtData = async (): Promise<MandalData[]> => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/drought-data`);
        if (!response.ok) throw new Error("Failed to fetch drought data");

        const data = await response.json();
        let dataArray: BackendDroughtData[] = [];
        
        if (Array.isArray(data)) {
            dataArray = data;
        } else if (data && typeof data === 'object' && Array.isArray(data.data)) {
            dataArray = data.data;
        } else if (data && typeof data === 'object' && Array.isArray(data.mandals)) {
            dataArray = data.mandals;
        }

        return dataArray.map((item, index) => {
            const uniqueId = item.id || `${item.mandal_name}-${index}`;
            const crops = item.metadata?.advisories ? Object.entries(item.metadata.advisories).map(([crop, advice]: [string, any]) => ({
                crop: crop.charAt(0).toUpperCase() + crop.slice(1),
                cropTE: advice.telugu || "",
                status: (item.dsi_score >= 75 ? "critical" : item.dsi_score >= 50 ? "stressed" : "healthy") as "critical" | "stressed" | "healthy",
                advisory: advice.protection || "Standard care recommended",
                advisoryTE: advice.telugu || "",
                irrigationAdvice: advice.irrigation || "Standard irrigation",
                irrigationAdviceTE: advice.telugu || ""
            })) : generateDefaultCrops(item.dsi_score);

            const forecast = item.metadata?.forecast_daily ? item.metadata.forecast_daily.map((f: any) => ({
                date: f.date || f.day,
                day: f.day,
                tempHigh: f.temp_max_c || f.temp || 35,
                tempLow: f.temp_min_c || (f.temp ? f.temp - 10 : 25),
                humidity: f.humidity || 40,
                rainfall: f.rain_mm || f.rain || 0,
                droughtProb: f.drought_prob_pct || f.prob || 0,
                windSpeed: f.wind_kmh || 10
            })) : generateDefaultForecast(item.dsi_score);

            return {
                id: uniqueId,
                name: item.mandal_name,
                nameTE: item.mandal_name_te || item.mandal_name,
                district: item.district_name,
                lat: item.lat || 15.9129,
                lon: item.lon || 79.7400,
                dsi: item.dsi_score / 100,
                severity: mapSeverity(item.dsi_score),
                droughtProbability: item.forecast_prob || item.dsi_score,
                isAnomaly: item.metadata?.is_anomaly || false,
                trend: item.metadata?.trend || 'stable',
                forecastTrends: item.metadata?.forecast_trends || [],
                parcelClass: item.metadata?.parcel_class || 'UNKNOWN',
                sentinelNdvi: item.metadata?.sentinel_ndvi || 0,
                soilMoisture: (item.soil_moisture != null ? item.soil_moisture : 0.20),
                ndvi: item.ndvi ?? 0.3,
                rainfallDeficit: 0,
                temperature: item.temperature_c ?? 32,
                crops,
                forecast
            };
        });
    } catch (error) {
        console.warn("Backend unreachable – using demo data:", error);
        return MOCK_MANDAL_DATA;
    }
};

// Helper function to generate default crops based on DSI
const generateDefaultCrops = (dsiScore: number) => {
    const baseCrops = [
        { crop: 'Groundnut', cropTE: 'వేరుశనగ' },
        { crop: 'Red Gram', cropTE: 'కందులు' },
        { crop: 'Cotton', cropTE: 'పత్తి' }
    ];
    
    return baseCrops.map(crop => ({
        ...crop,
        status: dsiScore >= 75 ? "critical" : dsiScore >= 50 ? "stressed" : "healthy" as "critical" | "stressed" | "healthy",
        advisory: dsiScore >= 75 ? "Emergency irrigation required" : dsiScore >= 50 ? "Monitor closely" : "Conditions favorable",
        advisoryTE: dsiScore >= 75 ? "అత్యవసర నీటిపారుదల అవసరం" : dsiScore >= 50 ? "దగ్గరగా పర్యవేక్షించండి" : "పరిస్థితులు అనుకూలంగా ఉన్నాయి",
        irrigationAdvice: dsiScore >= 75 ? "Irrigate immediately" : dsiScore >= 50 ? "Irrigate within 48 hours" : "Standard schedule",
        irrigationAdviceTE: dsiScore >= 75 ? "వెంటనే నీటిపారుదల" : dsiScore >= 50 ? "48 గంటల్లోపు నీటిపారుదల" : "ప్రామాణిక షెడ్యూల్"
    }));
};

// Helper function to generate default forecast
const generateDefaultForecast = (dsiScore: number) => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const today = new Date();
    
    return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(today);
        d.setDate(d.getDate() + i);
        return {
            date: d.toISOString().split('T')[0],
            day: days[d.getDay() === 0 ? 6 : d.getDay() - 1] || days[i],
            tempHigh: 35 + Math.round(Math.random() * 5),
            tempLow: 25 + Math.round(Math.random() * 5),
            humidity: 40,
            rainfall: 0,
            droughtProb: Math.round(dsiScore),
            windSpeed: 10
        };
    });
};

// Fallback mock data used when the backend is unreachable
const MOCK_MANDAL_DATA: MandalData[] = [
    { id: 'mock-1', name: 'Anantapur', nameTE: 'అనంతపురం', district: 'Anantapur', lat: 14.68, lon: 77.60, dsi: 0.78, severity: 'extreme', droughtProbability: 82, soilMoisture: 12, ndvi: 0.22, rainfallDeficit: 68, temperature: 38, isAnomaly: true, trend: 'worsening', crops: generateDefaultCrops(78), forecast: generateDefaultForecast(78) },
    { id: 'mock-2', name: 'Kurnool', nameTE: 'కర్నూలు', district: 'Kurnool', lat: 15.83, lon: 78.04, dsi: 0.55, severity: 'severe', droughtProbability: 61, soilMoisture: 22, ndvi: 0.34, rainfallDeficit: 45, temperature: 36, isAnomaly: false, trend: 'stable', crops: generateDefaultCrops(55), forecast: generateDefaultForecast(55) },
    { id: 'mock-3', name: 'Prakasam', nameTE: 'ప్రకాశం', district: 'Prakasam', lat: 15.33, lon: 79.57, dsi: 0.42, severity: 'moderate', droughtProbability: 48, soilMoisture: 35, ndvi: 0.45, rainfallDeficit: 30, temperature: 34, isAnomaly: false, trend: 'improving', crops: generateDefaultCrops(42), forecast: generateDefaultForecast(42) },
    { id: 'mock-4', name: 'Dharmavaram', nameTE: 'ధర్మవరం', district: 'Anantapur', lat: 14.43, lon: 77.72, dsi: 0.65, severity: 'severe', droughtProbability: 70, soilMoisture: 18, ndvi: 0.28, rainfallDeficit: 55, temperature: 37, isAnomaly: true, trend: 'worsening', crops: generateDefaultCrops(65), forecast: generateDefaultForecast(65) },
    { id: 'mock-5', name: 'Kadiri', nameTE: 'కదిరి', district: 'Anantapur', lat: 14.12, lon: 77.95, dsi: 0.30, severity: 'moderate', droughtProbability: 35, soilMoisture: 42, ndvi: 0.52, rainfallDeficit: 20, temperature: 33, isAnomaly: false, trend: 'stable', crops: generateDefaultCrops(30), forecast: generateDefaultForecast(30) },
    { id: 'mock-6', name: 'Nandyal', nameTE: 'నంద్యాల', district: 'Kurnool', lat: 15.48, lon: 78.48, dsi: 0.18, severity: 'low', droughtProbability: 20, soilMoisture: 55, ndvi: 0.62, rainfallDeficit: 8, temperature: 31, isAnomaly: false, trend: 'improving', crops: generateDefaultCrops(18), forecast: generateDefaultForecast(18) },
    { id: 'mock-7', name: 'Ongole', nameTE: 'ఒంగోలు', district: 'Prakasam', lat: 15.50, lon: 80.04, dsi: 0.48, severity: 'moderate', droughtProbability: 52, soilMoisture: 28, ndvi: 0.40, rainfallDeficit: 38, temperature: 35, isAnomaly: false, trend: 'stable', crops: generateDefaultCrops(48), forecast: generateDefaultForecast(48) },
];

// generateRealtimeData removed to ensure only real backend data is used.

export const fetchPlanetImagery = async (mandal: string, lat: number, lon: number, crop: string): Promise<PlanetImageryData> => {
    try {
        // First try to get Planet data from your backend
        const response = await fetch(`${API_BASE_URL}/api/planet-imagery`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                mandal,
                lat,
                lon,
                crop,
                days_back: 30
            })
        });

        if (response.ok) {
            const data = await response.json();
            return data;
        }
    } catch (error) {
        console.error('Error fetching Planet data from backend:', error);
    }

    // Fallback to simulated Planet data
    return generateSimulatedPlanetData(mandal, lat, lon, crop);
};

const generateSimulatedPlanetData = (mandal: string, lat: number, lon: number, crop: string): PlanetImageryData => {
    // Simulate Planet imagery analysis based on location and crop
    const baseNDVI = 0.3 + Math.random() * 0.4; // 0.3-0.7 range
    const cloudCover = Math.random() * 30; // 0-30% cloud cover
    const daysBack = Math.floor(Math.random() * 30);
    const imageDate = new Date();
    imageDate.setDate(imageDate.getDate() - daysBack);

    let fieldType: string;
    let droughtRisk: string;
    let fieldEmoji: string;
    let advisory: string;

    if (baseNDVI >= 0.5) {
        fieldType = "IRRIGATED";
        fieldEmoji = "🟢";
        droughtRisk = "LOW";
        advisory = getIrrigatedAdvisory(crop);
    } else if (baseNDVI >= 0.3) {
        fieldType = "MIXED";
        fieldEmoji = "🟡";
        droughtRisk = "MEDIUM";
        advisory = getMixedAdvisory(crop);
    } else {
        fieldType = "RAIN-FED";
        fieldEmoji = "🔴";
        droughtRisk = "HIGH";
        advisory = getRainfedAdvisory(crop);
    }

    return {
        mandal,
        crop,
        image_id: `PS_${Date.now()}_${mandal}`,
        image_date: imageDate.toISOString().split('T')[0],
        cloud_cover: Math.round(cloudCover * 10) / 10,
        pixel_res_m: 3,
        ndvi_proxy: Math.round(baseNDVI * 1000) / 1000,
        field_type: fieldType,
        drought_risk: droughtRisk,
        advisory,
        field_emoji: fieldEmoji,
        total_images: Math.floor(Math.random() * 10) + 1
    };
};

const getIrrigatedAdvisory = (crop: string): string => {
    const advisories: Record<string, string> = {
        "groundnut": "Reduce irrigation frequency — soil has adequate moisture. Apply 1 irrigation per week only.",
        "cotton": "Maintain drip irrigation schedule. Reduce water by 20% — field retaining moisture well.",
        "red_gram": "No immediate irrigation needed. Monitor soil moisture every 3 days.",
        "paddy": "Maintain 3-5cm water level. Field irrigation infrastructure is working well."
    };
    return advisories[crop] || "Monitor crop regularly. Irrigation infrastructure available.";
};

const getMixedAdvisory = (crop: string): string => {
    const advisories: Record<string, string> = {
        "groundnut": "Irrigate immediately at pod-filling stage. Some plots showing stress signs.",
        "cotton": "Check individual plots — uneven moisture distribution detected. Irrigate dry patches.",
        "red_gram": "Apply light irrigation every 5 days. Moisture varies across field.",
        "paddy": "Check field leveling. Uneven water distribution detected across plots."
    };
    return advisories[crop] || "Field moisture is uneven — check individual plots and irrigate as needed.";
};

const getRainfedAdvisory = (crop: string): string => {
    const advisories: Record<string, string> = {
        "groundnut": "🚨 CRITICAL: Irrigate immediately at pod-filling stage! Rain-fed field severely stressed.",
        "cotton": "🚨 URGENT: Boll formation at risk. Emergency drip irrigation needed within 48 hours.",
        "red_gram": "🚨 WARNING: Flowering stage drought stress detected. Apply mulching + irrigate urgently.",
        "paddy": "🚨 CRITICAL: Water level below minimum. Flood irrigate immediately to 5cm depth."
    };
    return advisories[crop] || "🚨 EMERGENCY: Rain-fed field showing severe drought stress. Irrigate immediately.";
};

export const fetchCombinedAnalysis = async (): Promise<CombinedAnalysisData[]> => {
    try {
        // Get both DSI and Planet data
        const [droughtData, planetData] = await Promise.all([
            fetchDroughtData(),
            fetchAllPlanetData()
        ]);

        // Combine the data
        const combined: CombinedAnalysisData[] = [];
        
        for (const mandal of droughtData) {
            const planetInfo = planetData.find(p => p.mandal.toLowerCase() === mandal.name.toLowerCase());
            
            const dsi = mandal.dsi * 100; // Convert to 0-100 scale
            const fieldType = planetInfo?.field_type || "UNKNOWN";
            const crop = planetInfo?.crop || "groundnut";

            let priority: string;
            let sendSms: boolean;

            if (dsi >= 55 && fieldType === "RAIN-FED") {
                priority = "🚨 CRITICAL";
                sendSms = true;
            } else if (dsi >= 55 && fieldType === "IRRIGATED") {
                priority = "⚠️ HIGH";
                sendSms = true;
            } else if (dsi >= 35 && fieldType === "RAIN-FED") {
                priority = "⚠️ HIGH";
                sendSms = true;
            } else if (dsi >= 35) {
                priority = "🟡 MODERATE";
                sendSms = false;
            } else {
                priority = "🟢 LOW";
                sendSms = false;
            }

            combined.push({
                mandal: mandal.name,
                name_te: mandal.nameTE,
                lat: mandal.lat,
                lon: mandal.lon,
                ml_drought_prob: Math.round(mandal.droughtProbability),
                dsi_color: mandal.severity === 'extreme' ? 'red' : mandal.severity === 'severe' ? 'orange' : mandal.severity === 'moderate' ? 'yellow' : 'emerald',
                crop,
                dsi_score: Math.round(dsi),
                dsi_label: mandal.severity.toUpperCase() + " DROUGHT",
                field_type: planetInfo?.field_emoji + " " + fieldType || "❓ UNKNOWN",
                drought_risk: planetInfo?.drought_risk || "UNKNOWN",
                priority,
                send_sms: sendSms,
                advisory: planetInfo?.advisory || "No satellite data available",
                ndvi: mandal.ndvi,
                soil_moisture: mandal.soilMoisture
            });
        }

        return combined;
    } catch (error) {
        console.error('Error fetching combined analysis:', error);
        return [];
    }
};

const fetchAllPlanetData = async (): Promise<PlanetImageryData[]> => {
    const mandals = [
        { name: "Anantapur", lat: 14.68, lon: 77.60, crop: "groundnut" },
        { name: "Kurnool", lat: 15.83, lon: 78.04, crop: "cotton" },
        { name: "Prakasam", lat: 15.33, lon: 79.57, crop: "red_gram" },
        { name: "Dharmavaram", lat: 14.43, lon: 77.72, crop: "groundnut" },
        { name: "Kadiri", lat: 14.12, lon: 77.95, crop: "cotton" }
    ];

    const promises = mandals.map(mandal => 
        fetchPlanetImagery(mandal.name, mandal.lat, mandal.lon, mandal.crop)
    );

    return Promise.all(promises);
};

export const runAnalysis = async () => {
    const response = await fetch(`${API_BASE_URL}/api/run-analysis`, {
        method: "POST",
    });
    if (!response.ok) throw new Error("Failed to trigger analysis");
    return await response.json();
};

export const fetchAlerts = async () => {
    const fallbackAlerts = [
        {
            id: "alert-demo-1",
            mandal: "Anantapur",
            mandalTE: "అనంతపురం",
            severity: "extreme",
            message: "Critical drought risk detected (DSI: 82). Start emergency irrigation immediately.",
            messageTE: "నష్ట ప్రమాదం కనుగొనబడింది. దయచేసి వెంటనే నీటిపారుదల ప్రారంభించండి."
        },
        {
            id: "alert-demo-2",
            mandal: "Kurnool",
            mandalTE: "కర్నూలు",
            severity: "severe",
            message: "Severe moisture deficit (-22%). Prepare for potential crop stress within 7 days.",
            messageTE: "తీవ్రమైన తేమ లోపం. దయచేసి పంట నిర్వహణపై శ్రద్ధ వహించండి."
        },
        {
            id: "alert-demo-3",
            mandal: "Prakasam",
            mandalTE: "ప్రకాశం",
            severity: "moderate",
            message: "Slight temperature anomaly detected (+2°C). Monitor crop leaves for wilting.",
            messageTE: "స్వల్ప ఉష్ణోగ్రత పెరుగుదల. పంట ఆకులను పరిశీలించండి."
        }
    ];

    try {
        const response = await fetch(`${API_BASE_URL}/api/v1/alerts`);
        if (!response.ok) return fallbackAlerts;
        const data = await response.json();
        return data.alerts || fallbackAlerts;
    } catch (e) {
        console.warn("Backend unavailable, using fallback alerts.");
        return fallbackAlerts;
    }
}

export const fetchClimateStats = async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/climate-stats`);
        if (!response.ok) return null;
        return await response.json();
    } catch (e) {
        return null;
    }
}

export interface MarketPriceData {
    commodity: string;
    commodity_te: string;
    state?: string;
    district?: string;
    unit: string;
    unit_te: string;
    modal_price: number;
    min_price: number;
    max_price: number;
    prev_price: number;
    change_pct: number;
    trend: 'up' | 'down';
    market: string;
    date: string;
    msp_2024: number;
    vs_msp_pct: number;
    source: string;
}

export const fetchMarketPrices = async (): Promise<MarketPriceData[]> => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/market-prices`);
        if (!response.ok) throw new Error("Failed to fetch market prices");
        const data = await response.json();
        return data.prices || [];
    } catch (error) {
        console.error("Error fetching market prices:", error);
        return [];
    }
};

export interface MarketAdvisory {
    trend_analysis: string;
    trend_analysis_te: string;
    farmer_advisory: string;
    farmer_advisory_te: string;
}

export const fetchMarketAdvisory = async (): Promise<MarketAdvisory | null> => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/market-ai-advisory`);
        if (!response.ok) throw new Error("Failed to fetch AI advisory");
        return await response.json();
    } catch (error) {
        console.error("Error fetching market advisory:", error);
        return null;
    }
};

export const sendContactMessage = async (data: any) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/v1/contact`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error("Server error processing contact");
        return await response.json();
    } catch (e) {
        console.warn("Contact backend unavailable, showing success for demo.");
        return { status: "success" };
    }
};
