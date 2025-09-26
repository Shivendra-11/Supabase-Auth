// middleware/authMiddleware.js

const supabase = require('../config/supabase');


exports.protect = async (req, res, next) => {
    // 1. Check for Authorization Header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ 
            error: 'Authorization Required', 
            message: 'Access token not found in Authorization: Bearer header.' 
        });
    }

    // Extract the JWT (token) from the "Bearer <token>" string
    const token = authHeader.split(' ')[1];

    try {
       
        const { data, error } = await supabase.auth.getUser(token);

        if (error) {
            // Token is invalid, expired, or malformed
            return res.status(401).json({ 
                error: 'Unauthorized', 
                message: error.message 
            });
        }

        // 3. Attach user data to the request object and continue
        req.user = data.user;
        next();
    } catch (err) {
        console.error('Authentication Error:', err);
        return res.status(500).json({ error: 'Failed to authenticate token.' });
    }
};