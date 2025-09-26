// controllers/authController.js

require('dotenv').config();
const supabase = require('../config/supabase');


const ACCESS_TOKEN_COOKIE = 'sb_access_token';
const REFRESH_TOKEN_COOKIE = 'sb_refresh_token';
const baseCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.COOKIE_SAME_SITE || 'lax',
    path: '/'
};
if (process.env.COOKIE_DOMAIN) {
    baseCookieOptions.domain = process.env.COOKIE_DOMAIN;
}
const refreshCookieOptions = {
    ...baseCookieOptions,
    // Default 30 days (can override with REFRESH_TOKEN_MAX_AGE_DAYS)
    maxAge: (parseInt(process.env.REFRESH_TOKEN_MAX_AGE_DAYS || '30', 10)) * 24 * 60 * 60 * 1000
};


exports.signup = async (req, res) => {
    const { email, password, fullName, dob, address, phone } = req.body;

    if (!email || !password || !fullName || !dob || !address) {
        return res.status(400).json({ error: 'fullName, email, password, dob, address are required' });
    }

    // Basic DOB format check (YYYY-MM-DD)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
        return res.status(400).json({ error: 'dob must be in format YYYY-MM-DD' });
    }

    try {
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    fullName,
                    dob,
                    address,
                    phone: phone || null
                },

                emailRedirectTo: "https://algo-flow-nine.vercel.app/"
            }
        });
        console.log(data);
        if (error) {
            return res.status(400).json({ error: error.message });
        }

        res.status(201).json({
            message: 'User registered. Check email for confirmation.',
            user: {
                id: data.user.id,
                email: data.user.email,
                user_metadata: data.user.user_metadata
            }
        });
    } catch (err) {
        console.error('Signup error:', err);
        res.status(500).json({ error: 'Internal server error during signup' });
    }
};



exports.login = async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }

    try {
        // Supabase sign-in method
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) {
           
            return res.status(401).json({ error: error.message });
        }

        // Check if email is verified
        if (!data.user.email_confirmed_at) {
            return res.status(403).json({ 
                error: 'Email not verified. Please check your inbox and verify your email before logging in.' 
            });
        }
        // Set access token in HttpOnly cookie instead of returning in body
        const { access_token, expires_in, refresh_token } = data.session;
        res.cookie(
            ACCESS_TOKEN_COOKIE,
            access_token,
            {
                ...baseCookieOptions,
                maxAge: (expires_in || 3600) * 1000 // fallback 1h
            }
        );
        if (refresh_token) {
            res.cookie(
                REFRESH_TOKEN_COOKIE,
                refresh_token,
                refreshCookieOptions
            );
        }
        // Successful login response without exposing token
        res.status(200).json({
            message: 'User logged in successfully',
            user: data.user,
            accessToken: access_token // added: also return token in body
            // access token intentionally not returned; it is in HttpOnly cookie
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Internal server error during login' });
    }
};



exports.requestPasswordReset = async (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });

    try {
        const redirectTo = process.env.PASSWORD_RESET_REDIRECT_URL;
        if (!redirectTo) {
            return res.status(500).json({ error: 'PASSWORD_RESET_REDIRECT_URL not configured' });
        }

        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });

        if (error) return res.status(400).json({ error: error.message });

        return res.status(200).json({
            message: 'Password reset email sent. Check your inbox.',
            redirectTo
        });
    } catch (err) {
        console.error('requestPasswordReset error:', err);
        return res.status(500).json({ error: 'Internal server error initiating password reset' });
    }
};



exports.resetPassword = async (req, res) => {
    const { access_token, refresh_token, new_password } = req.body;

    if (!access_token || !refresh_token || !new_password) {
        return res.status(400).json({ error: 'access_token, refresh_token, new_password are required' });
    }

    if (new_password.length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    try {
        // Set session using recovery tokens from email link
        const { error: sessionError } = await supabase.auth.setSession({
            access_token,
            refresh_token
        });
        if (sessionError) {
            return res.status(401).json({ error: 'Invalid or expired recovery tokens' });
        }

        // Update password
        const { data, error: updateError } = await supabase.auth.updateUser({
            password: new_password
        });

        if (updateError) {
            return res.status(400).json({ error: updateError.message });
        }

        return res.status(200).json({
            message: 'Password updated successfully',
            user_id: data.user.id
        });
    } catch (err) {
        console.error('resetPassword error:', err);
        return res.status(500).json({ error: 'Internal server error resetting password' });
    }
};


