import jwt from 'jsonwebtoken'
import User from '../models/userModels.js'
import { authCookieName } from '../config/authCookie.js'

export default async function auth(req, res, next) {
    const authHeader = req.headers.authorization
    const token = req.cookies?.[authCookieName]
        || (authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null)

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Please log in to continue.',
        })
    }

    const secret = process.env.JWT_SECRET
    if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
        return res.status(500).json({
            success: false,
            message: 'Authentication is not configured.',
        })
    }

    let payload
    try {
        payload = jwt.verify(token, secret)
    } catch {
        return res.status(401).json({
            success: false,
            message: 'Your session has expired. Please log in again.',
        })
    }

    if (typeof payload !== 'object' || !payload.id) {
        return res.status(401).json({
            success: false,
            message: 'Invalid session. Please log in again.',
        })
    }

    const user = await User.findById(payload.id).select('-password')
    if (!user) {
        return res.status(401).json({
            success: false,
            message: 'Account not found. Please log in again.',
        })
    }

    req.user = user
    return next()
}
