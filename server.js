// server.js

const express = require('express');
require('dotenv').config(); // simplified dotenv loading
const authRoutes = require('./routes/authRoutes');
const testRoutes = require('./routes/testRoutes'); // ⬅️ NEW IMPORT: For the protected route

const app = express();
const port = process.env.PORT || 3000;

// Basic (non-fatal) environment variable sanity check
const requiredEnv = ['SUPABASE_URL', 'SUPABASE_ANON_KEY']; 
const missingEnv = requiredEnv.filter(k => !process.env[k]);
if (missingEnv.length) {
    console.warn('[warn] Missing env vars: ' + missingEnv.join(', '));
}

// Middleware
app.use(express.json());

// (Optional) Uncomment after installing: npm i cors helmet
// const cors = require('cors');
// const helmet = require('helmet');
// app.use(cors());
// app.use(helmet());

// Improved health/root route
app.get('/', (req, res) => {
    res.json({
        status: 'ok',
        service: 'Supabase Auth Backend',
        timestamp: new Date().toISOString()
    });
});

// -------------------------------------------------------------
// Routes
// -------------------------------------------------------------

app.use('/api/auth', authRoutes);

// ⬅️ NEW ROUTE BLOCK: Protected Test Route
// Accessing /api/test/protected will now go through your authentication middleware
app.use('/api/test', testRoutes); 

// -------------------------------------------------------------

// 404 handler (after routes)
app.use((req, res, next) => {
    res.status(404).json({ error: 'Not Found' });
});

// Centralized error handler
// (Make sure next(err) is used inside auth routes on failure)
app.use((err, req, res, next) => {
    console.error('[error]', err);
    const status = err.status || 500;
    res.status(status).json({
        error: err.message || 'Internal Server Error'
    });
});

// Start server only if this file is the entry point
if (require.main === module) {
    app.listen(port, () => {
        console.log(`Server running on http://localhost:${port}`);
    });
}

// Export for testing or integration
module.exports = app;