require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('./db');
const setupSwagger = require('./swagger');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// Health Check Endpoints
/**
 * @swagger
 * /:
 *   get:
 *     summary: Check API status
 *     tags: [General]
 *     responses:
 *       200:
 *         description: API is running
 */
app.get('/', (req, res) => {
  res.json({ status: 'running', message: 'SafeSea Backend API' });
});

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check
 *     tags: [General]
 *     responses:
 *       200:
 *         description: Service is healthy
 */
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'SafeSea Backend', timestamp: new Date().toISOString() });
});

/**
 * @swagger
 * /login:
 *   post:
 *     summary: Login a user
 *     tags: [General]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Successful login, returns a JWT token
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 user:
 *                   type: object
 *                   properties:
 *                     username:
 *                       type: string
 *       401:
 *         description: Invalid username or password
 */
app.post('/login', async (req, res) => {
  const { username, password } = req.body;

  try {
    const userQuery = await pool.query(
      'SELECT * FROM "SYSTEMCONTROLLER" WHERE "Username" = $1',
      [username]
    );

    if (userQuery.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password'
      });
    }

    const user = userQuery.rows[0];
    const validPassword = await bcrypt.compare(password, user.PasswordHash);

    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password'
      });
    }

    // For successful login, return user details without the token
    res.status(200).json({
      success: true,
      user: {
        username: user.Username,
        // Add other user details you want to expose to the frontend, e.g., user.Email, user.Role
        // Make sure not to expose sensitive information like password hashes
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Middleware to authenticate JWT
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.sendStatus(401);

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
}

/**
 * @swagger
 * /weather:
 *   get:
 *     summary: Get weather data
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Weather data
 *       500:
 *         description: Error fetching weather data
 */
app.get('/weather', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT bd."Temperature", bd."Humidity", bd."WindSpeed", bd."Timestamp",
             b."BoatID", b."LCDStatus", bu."Location" AS "BuoyLocation"
      FROM "BOATDATA" bd
      JOIN "BOAT" b ON bd."BoatID" = b."BoatID"
      JOIN "BUOY" bu ON b."BuoyID" = bu."BuoyID"
      WHERE bd."Timestamp" = (
        SELECT MAX("Timestamp") FROM "BOATDATA" bd2 WHERE bd2."BoatID" = b."BoatID"
      )
    `);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Weather fetch error:', error);
    res.status(500).json({ success: false, message: 'Error fetching weather data' });
  }
});

/**
 * @swagger
 * /locations:
 *   get:
 *     summary: Get boat locations
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Boat locations
 *       500:
 *         description: Error fetching locations
 */
app.get('/locations', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT g."Latitude", g."Longitude", g."Timestamp", b."BoatID"
      FROM "GPSDATA" g
      JOIN "BOAT" b ON g."BoatID" = b."BoatID"
      WHERE g."Timestamp" = (
        SELECT MAX("Timestamp") FROM "GPSDATA" g2 WHERE g2."BoatID" = b."BoatID"
      )
    `);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Location fetch error:', error);
    res.status(500).json({ success: false, message: 'Error fetching locations' });
  }
});

/**
 * @swagger
 * /alerts:
 *   get:
 *     summary: Get active alerts
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Active alerts
 *       500:
 *         description: Error fetching alerts
 */
app.get('/alerts', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT a."AlertID", a."Message", a."AlertTime", a."BoatID", b."LCDStatus"
      FROM "ALERT" a
      JOIN "BOAT" b ON a."BoatID" = b."BoatID"
      WHERE a."IsAcknowledged" = FALSE
      ORDER BY a."AlertTime" DESC
    `);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Alert fetch error:', error);
    res.status(500).json({ success: false, message: 'Error fetching alerts' });
  }
});

/**
 * @swagger
 * /alerts/{id}/acknowledge:
 *   post:
 *     summary: Acknowledge an alert
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               responseMessage:
 *                 type: string
 *     responses:
 *       200:
 *         description: Alert acknowledged
 *       500:
 *         description: Error acknowledging alert
 */
app.post('/alerts/:id/acknowledge', authenticateToken, async (req, res) => {
  const alertId = req.params.id;
  const { responseMessage } = req.body;
  try {
    await pool.query(
      `UPDATE "ALERT" SET "IsAcknowledged" = TRUE, "ResponseMessage" = $1 WHERE "AlertID" = $2`,
      [responseMessage || null, alertId]
    );
    res.json({ success: true });
  } catch (error) {
    console.error('Acknowledge alert error:', error);
    res.status(500).json({ success: false, message: 'Error acknowledging alert' });
  }
});

/**
 * @swagger
 * /create-user:
 *   post:
 *     summary: Create a new user (temporary)
 *     tags: [Admin]
 *     responses:
 *       200:
 *         description: User created
 *       400:
 *         description: User already exists
 *       500:
 *         description: Error creating user
 */
app.post('/create-user', authenticateToken, async (req, res) => {
  const { username, password } = req.body; // Get username and password from request body
  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Username and password are required' });
  }
  try {
    // Check if user already exists
    const userQuery = await pool.query(
      'SELECT * FROM "SYSTEMCONTROLLER" WHERE "Username" = $1',
      [username]
    );
    if (userQuery.rows.length > 0) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }
    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);
    // Insert user
    await pool.query(
      'INSERT INTO "SYSTEMCONTROLLER" ("Username", "PasswordHash") VALUES ($1, $2)',
      [username, passwordHash]
    );
    res.json({ success: true, message: 'User created', username });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ success: false, message: 'Error creating user' });
  }
});

/**
 * @swagger
 * /iot/data:
 *   post:
 *     summary: Submit IoT data from device
 *     tags: [IoT]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               boatId:
 *                 type: integer
 *               temperature:
 *                 type: number
 *               humidity:
 *                 type: number
 *               windSpeed:
 *                 type: number
 *     responses:
 *       200:
 *         description: Data submitted successfully
 *       500:
 *         description: Error submitting data
 */
app.post('/iot/data', authenticateToken, async (req, res) => {
  const { boatId, temperature, humidity, windSpeed } = req.body;

  try {
    await pool.query(
      'INSERT INTO "BOATDATA" ("BoatID", "Temperature", "Humidity", "WindSpeed") VALUES ($1, $2, $3, $4)',
      [boatId, temperature, humidity, windSpeed]
    );
    res.json({ success: true, message: 'Data submitted successfully' });
  } catch (error) {
    console.error('IoT data submission error:', error);
    res.status(500).json({ success: false, message: 'Error submitting data' });
  }
});

/**
 * @swagger
 * /iot/health:
 *   get:
 *     summary: Check IoT endpoint status
 *     tags: [IoT]
 *     responses:
 *       200:
 *         description: IoT endpoint is running
 */
app.get('/iot/health', (req, res) => {
  res.json({ status: 'running', message: 'IoT endpoint is healthy' });
});

// Setup Swagger
setupSwagger(app);

// Start Server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚢 SafeSea Backend running on http://0.0.0.0:${PORT}`);
  console.log(`Swagger docs available at http://localhost:${PORT}/api-docs`);
  console.log(`🌐 Available on your network at http://192.168.43.143:${PORT}`);
});
