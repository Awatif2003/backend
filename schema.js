const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function createTables() {
  const client = await pool.connect();
  
  try {
    // Start a transaction
    await client.query('BEGIN');
    
    console.log('Creating tables...');
    
    // Create SYSTEMCONTROLLER table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "SYSTEMCONTROLLER" (
        "ControllerID" SERIAL PRIMARY KEY,
        "Username" VARCHAR(50) NOT NULL UNIQUE,
        "PasswordHash" VARCHAR(255) NOT NULL,
        "RegisteredAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('- SYSTEMCONTROLLER table created');
    
    // Create BUOY table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "BUOY" (
        "BuoyID" SERIAL PRIMARY KEY,
        "Location" VARCHAR(100) NOT NULL,
        "InstallationDate" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('- BUOY table created');
    
    // Create BOAT table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "BOAT" (
        "BoatID" SERIAL PRIMARY KEY,
        "LCDStatus" VARCHAR(20) DEFAULT 'ON',
        "BuoyID" INTEGER REFERENCES "BUOY"("BuoyID")
      )
    `);
    console.log('- BOAT table created');
    
    // Create BOATDATA table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "BOATDATA" (
        "DataID" SERIAL PRIMARY KEY,
        "BoatID" INTEGER REFERENCES "BOAT"("BoatID"),
        "Temperature" NUMERIC(5,2),
        "Humidity" NUMERIC(5,2),
        "WindSpeed" NUMERIC(5,2),
        "Timestamp" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('- BOATDATA table created');
    
    // Create GPSDATA table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "GPSDATA" (
        "GPSID" SERIAL PRIMARY KEY,
        "BoatID" INTEGER REFERENCES "BOAT"("BoatID"),
        "Latitude" NUMERIC(10,6),
        "Longitude" NUMERIC(10,6),
        "Timestamp" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('- GPSDATA table created');
    
    // Create ALERT table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "ALERT" (
        "AlertID" SERIAL PRIMARY KEY,
        "BoatID" INTEGER REFERENCES "BOAT"("BoatID"),
        "Message" TEXT NOT NULL,
        "AlertTime" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        "IsAcknowledged" BOOLEAN DEFAULT FALSE,
        "ResponseMessage" TEXT
      )
    `);
    console.log('- ALERT table created');
    
    // Insert default buoy and boat
    await client.query(`
      INSERT INTO "BUOY" ("Location")
      VALUES ('Marina Bay') 
      ON CONFLICT DO NOTHING
    `);
    
    await client.query(`
      INSERT INTO "BOAT" ("BuoyID")
      SELECT "BuoyID" FROM "BUOY" LIMIT 1
      ON CONFLICT DO NOTHING
    `);
    
    // Commit the transaction
    await client.query('COMMIT');
    console.log('All tables created successfully!');
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating tables:', error);
    throw error;
  } finally {
    client.release();
  }
}

createTables()
  .then(() => {
    console.log('Database initialization complete');
    process.exit(0);
  })
  .catch(error => {
    console.error('Failed to initialize database:', error);
    process.exit(1);
  });