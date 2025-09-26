
 
exports.accessProtectedData = (req, res) => {
    // req.user contains the authenticated user's data attached by the middleware
    res.status(200).json({
        message: 'Acess Granted: You are successfully logged in.',
        user_id: req.user.id,
        user_email: req.user.email,
        data: 'This is protected  backend data that only authenticated Users can see.'
    });
};