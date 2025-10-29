// const express = require('express');
// const sql = require('mssql');
// const cors = require('cors');
// const authController = require('./Controller/authController');
// const auditorController = require('./Controller/auditorController');
// const userController = require('./Controller/userController');
// const bookingController = require('./Controller/bookingController');


// const app = express();
// app.use(cors());
// app.use(express.json());

// const config = {
//   user: 'sa',
//   password: 'Yovel@2025Secure',
//   server: 'localhost',
//   database: 'SimpleDB',
//   port: 1433,
//   options: { encrypt: false, trustServerCertificate: true }
// };

// let pool;
// async function getPool() {
//   if (pool) return pool;
//   pool = await sql.connect(config);
//   console.log('✅ Connected to SQL Server');
//   return pool;
// }
// app.locals.getPool = getPool;


// // adminlogin
// app.post('/signup', authController.signup);
// app.post('/login', authController.login);
// app.post('/forgot-password', authController.forgotPassword);

// // auditor routes admin pannel
// app.get('/auditors', auditorController.getAll);
// app.get('/auditors/byEmail', auditorController.getByEmail);
// app.post('/auditors', auditorController.create);
// app.put('/auditors/:id', auditorController.update);
// app.delete('/auditors/:id', auditorController.delete);

// app.post('/auditors/signup', authController.auditorSignup);
// app.post('/auditors/login', authController.auditorLogin);

// app.post('/users/register', userController.registerUser);
// app.post('/users/login', userController.loginUser);
// app.get('/users/:id', userController.getUserById);

// app.get('/bookings', bookingController.getBookings);
// app.post('/bookings', bookingController.createBooking);
// app.get('/bookings/byUser', bookingController.getUserBookings);
// app.get('/bookings/byAuditor', bookingController.getBookings);
// app.get('/bookings/byAuditor', bookingController.getBookingsByAuditor);
// app.put('/booking/status', bookingController.updateBookingStatus);
// app.put('/booking/reject', bookingController.rejectBooking);
// app.put('/booking/reject-multiple', bookingController.rejectMultipleBookings);



// app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// const PORT = process.env.PORT || 5001;
// // const HOST = process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1';
// const HOST = '0.0.0.0';
// app.listen(PORT, HOST, () => {
//   console.log(`🚀 Server running on http://${HOST}:${PORT}`);
// }).on('error', err => {
//   console.error('Server error:', err);
// });





const express = require('express');
const sql = require('mssql');
const cors = require('cors');

// Import Controllers
const authController = require('./Controller/authController');
const auditorController = require('./Controller/auditorController');
const userController = require('./Controller/userController');
const bookingController = require('./Controller/bookingController');

const app = express();
app.use(cors());
app.use(express.json());

// SQL Server Configuration
const config = {
  user: 'sa',
  password: 'Yovel@2025Secure',
  server: 'localhost',
  database: 'SimpleDB',
  port: 1433,
  options: { encrypt: false, trustServerCertificate: true },
};

let pool;

// Reusable Pool Connection
async function getPool() {
  if (pool) return pool;
  pool = await sql.connect(config);
  console.log('✅ Connected to SQL Server');
  await createTables(pool);
  return pool;
}

app.locals.getPool = getPool;

// 🏗️ Auto Table Creation (if not exists)
async function createTables(pool) {
  try {
    // Create Users
    await pool.request().query(`
      IF OBJECT_ID('Users', 'U') IS NULL
      CREATE TABLE Users (
        id VARCHAR(255) PRIMARY KEY,         
        email VARCHAR(255) NOT NULL UNIQUE,
        name VARCHAR(255) NOT NULL,
        password VARCHAR(255) NOT NULL
      );
    `);

    // Create Admins
    await pool.request().query(`
      IF OBJECT_ID('Admins', 'U') IS NULL
      CREATE TABLE Admins (
        email VARCHAR(255) PRIMARY KEY,
        password VARCHAR(255) NOT NULL
      );
    `);

    // Create Auditors
    await pool.request().query(`
      IF OBJECT_ID('Auditors', 'U') IS NULL
      CREATE TABLE Auditors (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NULL,          
        startTime VARCHAR(10) NOT NULL,      
        endTime VARCHAR(10) NOT NULL,        
        slotDurationMax VARCHAR(10) NOT NULL,
        slotDurationMinutes VARCHAR(10) NOT NULL
      );
    `);

    // Create Bookings without FK constraints first
    await pool.request().query(`
      IF OBJECT_ID('Bookings', 'U') IS NULL
      CREATE TABLE Bookings (
        id INT IDENTITY(1,1) PRIMARY KEY,
        auditorId VARCHAR(255) NOT NULL,
        auditorName VARCHAR(255) NOT NULL,
        userId VARCHAR(255) NOT NULL,
        userName VARCHAR(255) NOT NULL,
        date VARCHAR(20) NOT NULL,
        startTime VARCHAR(10) NULL,
        endTime VARCHAR(10) NULL,
        slot VARCHAR(50) NULL,
        duration INT NOT NULL,
        status VARCHAR(50) NOT NULL,
        meetingDescription VARCHAR(MAX) NULL,
        meeting_link VARCHAR(255) NULL,
        rejectionReason VARCHAR(MAX) NULL
      );
    `);

    // Add Foreign Keys separately (use TRY-CATCH to avoid errors if already exist)
    try {
      await pool.request().query(`
        ALTER TABLE Bookings
        ADD CONSTRAINT FK_BookingAuditor FOREIGN KEY (auditorId) REFERENCES Auditors(id);
      `);
    } catch (err) {
      console.log('Foreign key FK_BookingAuditor may already exist or error:', err.message);
    }

    try {
      await pool.request().query(`
        ALTER TABLE Bookings
        ADD CONSTRAINT FK_BookingUser FOREIGN KEY (userId) REFERENCES Users(id);
      `);
    } catch (err) {
      console.log('Foreign key FK_BookingUser may already exist or error:', err.message);
    }

    console.log('✅ All tables verified or created successfully');
  } catch (err) {
    console.error('❌ Table creation error:', err.message);
  }
}

// 🧩 Routes

// Auth Routes
app.post('/signup', authController.signup);
app.post('/login', authController.login);
app.post('/forgot-password', authController.forgotPassword);

// Auditor Routes
app.get('/auditors', auditorController.getAll);
app.get('/auditors/byEmail', auditorController.getByEmail);
app.post('/auditors', auditorController.create);
app.put('/auditors/:id', auditorController.update);
app.delete('/auditors/:id', auditorController.delete);

// Auditor Auth
app.post('/auditors/signup', authController.auditorSignup);
app.post('/auditors/login', authController.auditorLogin);

// User Routes
app.post('/users/register', userController.registerUser);
app.post('/users/login', userController.loginUser);
app.get('/users/:id', userController.getUserById);

// Booking Routes
app.get('/bookings', bookingController.getBookings);
app.post('/bookings', bookingController.createBooking);
app.get('/bookings/byUser', bookingController.getUserBookings);
app.get('/bookings/byAuditor', bookingController.getBookingsByAuditor);
app.put('/booking/status', bookingController.updateBookingStatus);
app.put('/booking/reject', bookingController.rejectBooking);
app.put('/booking/reject-multiple', bookingController.rejectMultipleBookings);

// 404 Fallback
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// Server Setup
const PORT = process.env.PORT || 5001;
const HOST = '0.0.0.0';

app.listen(PORT, HOST, async () => {
  try {
    await getPool();
    console.log(`🚀 Server running on http://${HOST}:${PORT}`);
  } catch (err) {
    console.error('❌ Database connection failed:', err.message);
  }
});
