-- SafeSea Database Schema Setup
-- Run this script to create the necessary tables

-- Create SYSTEMCONTROLLER table
CREATE TABLE IF NOT EXISTS "SYSTEMCONTROLLER" (
    "ControllerID" SERIAL PRIMARY KEY,
    "Username" VARCHAR(255) UNIQUE NOT NULL,
    "PasswordHash" VARCHAR(255) NOT NULL,
    "RegisteredAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create BUOY table
CREATE TABLE IF NOT EXISTS "BUOY" (
    "BuoyID" SERIAL PRIMARY KEY,
    "Location" VARCHAR(255) NOT NULL,
    "InstallationDate" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create BOAT table
CREATE TABLE IF NOT EXISTS "BOAT" (
    "BoatID" SERIAL PRIMARY KEY,
    "BuoyID" INTEGER REFERENCES "BUOY"("BuoyID"),
    "LCDStatus" VARCHAR(50) DEFAULT 'Active'
);

-- Create GPSDATA table
CREATE TABLE IF NOT EXISTS "GPSDATA" (
    "GPSID" SERIAL PRIMARY KEY,
    "BoatID" INTEGER REFERENCES "BOAT"("BoatID"),
    "Latitude" DECIMAL(10, 8) NOT NULL,
    "Longitude" DECIMAL(11, 8) NOT NULL,
    "Timestamp" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create BOATDATA table
CREATE TABLE IF NOT EXISTS "BOATDATA" (
    "DataID" SERIAL PRIMARY KEY,
    "BoatID" INTEGER REFERENCES "BOAT"("BoatID"),
    "Temperature" DECIMAL(5, 2),
    "Humidity" DECIMAL(5, 2),
    "WindSpeed" DECIMAL(5, 2),
    "Timestamp" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create ALERT table
CREATE TABLE IF NOT EXISTS "ALERT" (
    "AlertID" SERIAL PRIMARY KEY,
    "BoatID" INTEGER REFERENCES "BOAT"("BoatID"),
    "Message" TEXT NOT NULL,
    "AlertTime" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "IsAcknowledged" BOOLEAN DEFAULT FALSE,
    "ResponseMessage" TEXT
);

-- Insert sample data
-- Insert a sample buoy
INSERT INTO "BUOY" ("Location") VALUES ('Harbor Bay') ON CONFLICT DO NOTHING;

-- Insert a sample boat
INSERT INTO "BOAT" ("BuoyID", "LCDStatus") VALUES (1, 'Active') ON CONFLICT DO NOTHING;

-- Insert sample GPS data
INSERT INTO "GPSDATA" ("BoatID", "Latitude", "Longitude") 
VALUES (1, 25.2760, 55.2962) ON CONFLICT DO NOTHING;

-- Insert sample boat data
INSERT INTO "BOATDATA" ("BoatID", "Temperature", "Humidity", "WindSpeed") 
VALUES (1, 28.5, 65.0, 12.3) ON CONFLICT DO NOTHING;

-- Insert sample alert
INSERT INTO "ALERT" ("BoatID", "Message", "IsAcknowledged") 
VALUES (1, 'High wind speed detected', FALSE) ON CONFLICT DO NOTHING;
