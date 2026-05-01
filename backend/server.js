const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = express();
const configuredOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
const localOriginPatterns = [
    /^http:\/\/localhost(?::\d+)?$/,
    /^http:\/\/127\.0\.0\.1(?::\d+)?$/
];

const isAllowedOrigin = (origin = '') =>
    configuredOrigins.includes(origin) ||
    localOriginPatterns.some(pattern => pattern.test(origin));

app.use(cors({
    origin(origin, callback) {
        if (!origin || isAllowedOrigin(origin)) {
            return callback(null, true);
        }

        return callback(new Error(`CORS blocked for origin ${origin}`));
    }
}));
app.use(express.json());

// DB Connection — skip if URI still has placeholder credentials
const mongoUri = process.env.MONGODB_URI || '';
const hasRealMongoUri = mongoUri.length > 0 && !mongoUri.includes('<');
global.USE_DB = false;

if (hasRealMongoUri) {
    mongoose.connect(mongoUri)
        .then(() => {
            global.USE_DB = true;
            console.log('MongoDB connected');
        })
        .catch(err => {
            global.USE_DB = false;
            console.error('MongoDB connection error, continuing in mock mode:', err);
        });
} else {
    console.log('⚠️  No valid MONGODB_URI — running in mock (no-DB) mode.');
}

// Helpful local status endpoints so the backend root does not return a 404.
app.get('/', (req, res) => {
    res.json({
        message: 'Sahara backend is running.',
        frontendUrl: configuredOrigins[0] || 'http://localhost:3000',
        apiBase: '/api',
        health: '/health',
        dbEnabled: global.USE_DB
    });
});

app.get('/health', (req, res) => {
    res.json({
        ok: true,
        dbEnabled: global.USE_DB
    });
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/documents', require('./routes/documents'));
app.use('/api/guidance', require('./routes/guidance'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/users', require('./routes/users'));
app.use('/api/accounts', require('./routes/accounts'));


// Error Handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: err.message || 'Internal Server Error' });
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
