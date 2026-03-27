-- ============================================================
-- AP DROUGHT FORECASTING SYSTEM — COMPLETE SQL DATABASE
-- Project: drought-forecast-ap
-- Author: Kornepati Mahankali
-- Database: PostgreSQL (recommended) / MySQL compatible
-- ============================================================


-- ============================================================
-- SECTION 1: CREATE ALL TABLES
-- ============================================================

-- 1. Districts Table
CREATE TABLE IF NOT EXISTS districts (
    district_id     SERIAL PRIMARY KEY,
    district_name   VARCHAR(100) NOT NULL UNIQUE,
    state           VARCHAR(100) DEFAULT 'Andhra Pradesh',
    total_mandals   INTEGER,
    total_area_sqkm DECIMAL(10,2),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Mandals Table
CREATE TABLE IF NOT EXISTS mandals (
    mandal_id       SERIAL PRIMARY KEY,
    mandal_name     VARCHAR(100) NOT NULL,
    district_id     INTEGER REFERENCES districts(district_id),
    latitude        DECIMAL(9,6) NOT NULL,
    longitude       DECIMAL(9,6) NOT NULL,
    total_area_ha   DECIMAL(10,2),
    total_farmers   INTEGER,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(mandal_name, district_id)
);

-- 3. Users Table (Farmer / Officer / RSK)
CREATE TABLE IF NOT EXISTS users (
    user_id         SERIAL PRIMARY KEY,
    user_type       VARCHAR(20) NOT NULL CHECK (user_type IN ('farmer','officer','rsk')),
    full_name       VARCHAR(150) NOT NULL,
    phone_number    VARCHAR(15) UNIQUE,
    aadhaar_last4   VARCHAR(4),
    email           VARCHAR(150),
    mandal_id       INTEGER REFERENCES mandals(mandal_id),
    district_id     INTEGER REFERENCES districts(district_id),
    employee_id     VARCHAR(50),
    rsk_center_id   VARCHAR(50),
    language_pref   VARCHAR(20) DEFAULT 'telugu',
    is_active       BOOLEAN DEFAULT TRUE,
    password_hash   VARCHAR(255),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login      TIMESTAMP
);

-- 4. Farmers Table (extends users)
CREATE TABLE IF NOT EXISTS farmers (
    farmer_id       SERIAL PRIMARY KEY,
    user_id         INTEGER REFERENCES users(user_id),
    mandal_id       INTEGER REFERENCES mandals(mandal_id),
    village_name    VARCHAR(100),
    land_area_acres DECIMAL(8,2),
    primary_crop    VARCHAR(50),
    secondary_crop  VARCHAR(50),
    irrigation_type VARCHAR(50),
    soil_type       VARCHAR(50),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Crops Table
CREATE TABLE IF NOT EXISTS crops (
    crop_id              SERIAL PRIMARY KEY,
    crop_name            VARCHAR(100) NOT NULL UNIQUE,
    crop_name_telugu     VARCHAR(100),
    crop_season          VARCHAR(20) CHECK (crop_season IN ('kharif','rabi','both')),
    water_requirement_mm INTEGER,
    drought_tolerance    VARCHAR(20) CHECK (drought_tolerance IN ('low','medium','high')),
    critical_stages      VARCHAR(255)
);

-- 6. Satellite Data Table (NDVI, Soil Moisture from GEE)
CREATE TABLE IF NOT EXISTS satellite_data (
    satellite_id      SERIAL PRIMARY KEY,
    mandal_id         INTEGER REFERENCES mandals(mandal_id),
    observation_date  DATE NOT NULL,
    ndvi              DECIMAL(6,4),
    ndvi_status       VARCHAR(50),
    soil_moisture     DECIMAL(6,4),
    sm_status         VARCHAR(50),
    sm_source         VARCHAR(50),
    land_surface_temp DECIMAL(6,2),
    temp_status       VARCHAR(50),
    sentinel_source   VARCHAR(50) DEFAULT 'Sentinel-2',
    cloud_cover_pct   DECIMAL(5,2),
    created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Weather Forecast Table (Open-Meteo)
CREATE TABLE IF NOT EXISTS weather_forecasts (
    forecast_id          SERIAL PRIMARY KEY,
    mandal_id            INTEGER REFERENCES mandals(mandal_id),
    forecast_date        DATE NOT NULL,
    generated_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    rainfall_mm          DECIMAL(8,2),
    rain_probability_pct INTEGER,
    temp_max_c           DECIMAL(5,2),
    temp_min_c           DECIMAL(5,2),
    wind_speed_kmh       DECIMAL(6,2),
    evapotranspiration   DECIMAL(6,2),
    sunshine_hours       DECIMAL(4,1),
    data_source          VARCHAR(50) DEFAULT 'Open-Meteo'
);

-- 8. Climate Indices Table (ENSO/IOD from NOAA)
CREATE TABLE IF NOT EXISTS climate_indices (
    index_id            SERIAL PRIMARY KEY,
    recorded_year       INTEGER NOT NULL,
    recorded_month      INTEGER NOT NULL,
    enso_index          DECIMAL(6,3),
    enso_condition      VARCHAR(50),
    iod_index           DECIMAL(6,3),
    iod_condition       VARCHAR(50),
    combined_risk_score INTEGER,
    ap_drought_outlook  VARCHAR(100),
    data_source         VARCHAR(50) DEFAULT 'NOAA',
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(recorded_year, recorded_month)
);

-- 9. Drought Severity Index Table (DSI)
CREATE TABLE IF NOT EXISTS drought_severity_index (
    dsi_id                   SERIAL PRIMARY KEY,
    mandal_id                INTEGER REFERENCES mandals(mandal_id),
    analysis_date            DATE NOT NULL,
    ndvi_score               DECIMAL(6,2),
    soil_moisture_score      DECIMAL(6,2),
    rainfall_score           DECIMAL(6,2),
    temp_score               DECIMAL(6,2),
    enso_boost               DECIMAL(6,2) DEFAULT 0,
    dsi_score                DECIMAL(6,2) NOT NULL,
    dsi_label                VARCHAR(50),
    drought_probability_7day DECIMAL(5,2),
    send_sms_alert           BOOLEAN DEFAULT FALSE,
    weights_used             VARCHAR(150),
    created_at               TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 10. Crop Advisories Table
CREATE TABLE IF NOT EXISTS crop_advisories (
    advisory_id       SERIAL PRIMARY KEY,
    dsi_id            INTEGER REFERENCES drought_severity_index(dsi_id),
    mandal_id         INTEGER REFERENCES mandals(mandal_id),
    crop_id           INTEGER REFERENCES crops(crop_id),
    advisory_date     DATE NOT NULL,
    irrigation_advice TEXT,
    protection_advice TEXT,
    harvest_advice    TEXT,
    irrigation_telugu TEXT,
    advisory_urgency  VARCHAR(20) CHECK (advisory_urgency IN ('low','moderate','high','critical')),
    created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 11. SMS Alerts Table
CREATE TABLE IF NOT EXISTS sms_alerts (
    alert_id        SERIAL PRIMARY KEY,
    farmer_id       INTEGER REFERENCES farmers(farmer_id),
    mandal_id       INTEGER REFERENCES mandals(mandal_id),
    dsi_id          INTEGER REFERENCES drought_severity_index(dsi_id),
    phone_number    VARCHAR(15) NOT NULL,
    message_text    TEXT NOT NULL,
    message_telugu  TEXT,
    alert_type      VARCHAR(30) CHECK (alert_type IN ('drought','irrigation','harvest','forecast')),
    severity        VARCHAR(20),
    sent_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    delivery_status VARCHAR(20) DEFAULT 'pending' CHECK (delivery_status IN ('pending','sent','delivered','failed')),
    twilio_sid      VARCHAR(100)
);

-- 12. Historical Drought Records (2018-2024 validation data)
CREATE TABLE IF NOT EXISTS historical_drought (
    history_id               SERIAL PRIMARY KEY,
    mandal_id                INTEGER REFERENCES mandals(mandal_id),
    record_year              INTEGER NOT NULL,
    dsi_score                DECIMAL(6,2),
    dsi_label                VARCHAR(50),
    ndvi                     DECIMAL(6,4),
    rainfall_mm              DECIMAL(8,2),
    declared_drought         BOOLEAN DEFAULT FALSE,
    drought_declaration_date DATE,
    created_at               TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(mandal_id, record_year)
);

-- 13. Ground Truth Reports (RSK field surveys)
CREATE TABLE IF NOT EXISTS ground_truth_reports (
    report_id               SERIAL PRIMARY KEY,
    rsk_user_id             INTEGER REFERENCES users(user_id),
    mandal_id               INTEGER REFERENCES mandals(mandal_id),
    report_date             DATE NOT NULL,
    observed_soil_condition VARCHAR(50),
    observed_crop_condition VARCHAR(50),
    water_availability      VARCHAR(50),
    farmer_feedback         TEXT,
    photo_url               VARCHAR(255),
    verified_dsi            DECIMAL(6,2),
    created_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 14. Model Accuracy Tracking
CREATE TABLE IF NOT EXISTS model_accuracy (
    accuracy_id     SERIAL PRIMARY KEY,
    evaluation_date DATE NOT NULL,
    mandal_id       INTEGER REFERENCES mandals(mandal_id),
    predicted_dsi   DECIMAL(6,2),
    actual_dsi      DECIMAL(6,2),
    predicted_label VARCHAR(50),
    actual_label    VARCHAR(50),
    hit             BOOLEAN,
    false_alarm     BOOLEAN,
    model_version   VARCHAR(20),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- SECTION 4: INDEXES FOR PERFORMANCE
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_dsi_mandal_date    ON drought_severity_index(mandal_id, analysis_date);
CREATE INDEX IF NOT EXISTS idx_sat_mandal_date    ON satellite_data(mandal_id, observation_date);
CREATE INDEX IF NOT EXISTS idx_weather_mandal     ON weather_forecasts(mandal_id, forecast_date);
CREATE INDEX IF NOT EXISTS idx_sms_farmer         ON sms_alerts(farmer_id, sent_at);
CREATE INDEX IF NOT EXISTS idx_historical_year    ON historical_drought(record_year, mandal_id);
CREATE INDEX IF NOT EXISTS idx_advisory_mandal    ON crop_advisories(mandal_id, advisory_date);
CREATE INDEX IF NOT EXISTS idx_users_phone        ON users(phone_number);
CREATE INDEX IF NOT EXISTS idx_climate_year_month ON climate_indices(recorded_year, recorded_month);
