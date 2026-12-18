import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import validator from 'validator'
import User from '../models/userModels.js'
import { authCookieName, authCookieOptions, clearAuthCookie } from '../config/authCookie.js'

const TOKEN_EXPIRE_IN = '24h'
const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_BYTES = 72

function getJwtSecret() {
    const secret = process.env.JWT_SECRET
    if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
        throw new Error('JWT_SECRET must be configured with at least 32 bytes')
    }
    return secret
}

function setSessionCookie(res, userId) {
    const token = jwt.sign({ id: userId }, getJwtSecret(), { expiresIn: TOKEN_EXPIRE_IN })
    res.cookie(authCookieName, token, authCookieOptions())
}

function publicUser(user) {
    return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role || 'user',
    }
}

export function validateAccountInput(body) {
    const accountBody = body || {}
    const name = typeof accountBody.name === 'string' ? accountBody.name.trim() : ''
    const email = typeof accountBody.email === 'string' ? accountBody.email.trim().toLowerCase() : ''
    const password = typeof accountBody.password === 'string' ? accountBody.password : ''

    if (!name || !email || !password) {
        return { error: 'Please provide your name, email, and password.' }
    }

    if (name.length > 80) {
        return { error: 'Name must be 80 characters or fewer.' }
    }

    if (!validator.isEmail(email)) {
        return { error: 'Enter a valid email address.' }
    }

    if (password.length < MIN_PASSWORD_LENGTH || Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
        return { error: 'Password must be at least 8 characters and no more than 72 bytes.' }
    }

    return { name, email, password }
}

async function createAccount(req, res, role, createSession = false) {
    const account = validateAccountInput(req.body)
    if (account.error) {
        return res.status(400).json({
            success: false,
            message: account.error,
        })
    }

    try {
        const passwordHash = await bcrypt.hash(account.password, 12)
        const user = await User.create({
            name: account.name,
            email: account.email,
            password: passwordHash,
            role,
        })
        if (createSession) setSessionCookie(res, user._id.toString())

        return res.status(201).json({
            success: true,
            message: role === 'admin'
                ? 'Administrator account created successfully.'
                : 'Account created successfully.',
            user: publicUser(user),
        })
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'An account with this email already exists.',
            })
        }

        console.error('Error creating account:', error)
        return res.status(500).json({
            success: false,
            message: 'Unable to create this account right now.',
        })
    }
}

export function register(req, res) {
    return createAccount(req, res, 'user', true)
}

export function createAdminAccount(req, res) {
    return createAccount(req, res, 'admin')
}

async function authenticate(req, res) {
    const body = req.body || {}
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body.password === 'string' ? body.password : ''

    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: 'Please provide your email and password.',
        })
    }

    if (!validator.isEmail(email)) {
        return res.status(400).json({
            success: false,
            message: 'Enter a valid email address.',
        })
    }

    if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
        return res.status(400).json({
            success: false,
            message: 'Password must be no more than 72 bytes.',
        })
    }

    try {
        const user = await User.findOne({ email }).select('+password')
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.',
            })
        }
        setSessionCookie(res, user._id.toString())
        return res.status(200).json({
            success: true,
            message: 'Login successful.',
            user: publicUser(user),
        })
    } catch (error) {
        console.error('Error logging in:', error)
        return res.status(500).json({
            success: false,
            message: 'Unable to log in right now.',
        })
    }
}

export function login(req, res) {
    return authenticate(req, res)
}

export function getCurrentUser(req, res) {
    return res.status(200).json({
        success: true,
        user: publicUser(req.user),
    })
}

export function logout(_req, res) {
    clearAuthCookie(res)
    return res.status(200).json({
        success: true,
        message: 'Logged out successfully.',
    })
}
