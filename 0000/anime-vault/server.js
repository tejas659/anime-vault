require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const path = require('path');
console.log('MONGO_URI is', process.env.MONGO_URI ? '[set]' : 'undefined');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());
app.use(rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Routes
const animeRouter = require('./routes/animeRoutes');
app.use('/api', animeRouter);

// Health route
app.get('/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState;
  const dbStates = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };
  res.status(200).json({ 
    status: 'ok',
    database: {
      state: dbStates[dbStatus] || 'unknown',
      connected: dbStatus === 1,
      dbName: mongoose.connection.db?.databaseName || 'unknown'
    }
  });
});

// Test route
app.get('/test', (req, res) => {
  res.status(200).json({ message: 'Server is working!' });
});

// MongoDB connection
async function connectToDatabase() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('❌ Missing MONGO_URI in .env');
    process.exit(1);
  }
  try {
    // Remove quotes if present
    const cleanUri = mongoUri.replace(/^["']|["']$/g, '');
    const dbName = process.env.DB_NAME || 'animevault';
    
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(cleanUri, { 
      dbName: dbName,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });
    
    console.log(`✅ Connected to MongoDB`);
    console.log(`📊 Database: ${dbName}`);
    console.log(`🔗 Connection state: ${mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'}`);
    
    // Handle connection events
    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err);
    });
    
    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️  MongoDB disconnected');
    });
    
    mongoose.connection.on('reconnected', () => {
      console.log('✅ MongoDB reconnected');
    });
    
    return true;
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message);
    console.error('💡 Please check:');
    console.error('   1. Your internet connection');
    console.error('   2. MongoDB Atlas IP whitelist (should allow 0.0.0.0/0 for testing)');
    console.error('   3. Your MONGO_URI in .env file');
    process.exit(1);
  }
}

// Start server first, then try to connect to database
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📝 API endpoints available at http://localhost:${PORT}/api`);
  console.log(`🌐 Open your browser: http://localhost:${PORT}`);
});

// Try to connect to database in the background
connectToDatabase().then(() => {
  console.log('✅ Database connection established');
}).catch((err) => {
  console.error('⚠️  Database connection failed, but server is still running');
  console.error('   The app will work, but database features may not function');
});


