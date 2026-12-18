import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { createAdminAccount, getCurrentUser, login, logout, register } from '../controllers/userController.js';
import auth from '../middleware/auth.js';
import adminOnly from '../middleware/adminOnly.js';

const userRoutes = express.Router();
const authAttemptLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many authentication attempts. Try again in 15 minutes.',
    },
});
userRoutes.post('/register', authAttemptLimiter, register);
userRoutes.post('/login', authAttemptLimiter, login);
userRoutes.post('/admin-users', auth, adminOnly, createAdminAccount);
userRoutes.get('/me', auth, getCurrentUser);
userRoutes.post('/logout', logout);

export default userRoutes;