import 'dotenv/config'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import mongoose from 'mongoose'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { connectDB } from './config/db.js'
import codingProblemRoutes from './routes/codingProblemRoutes.js'
import questionRoutes from './routes/questionRoutes.js'
import userRoutes from './routes/userRoutes.js'

const app = express()
const port = Number(process.env.PORT || 4000)
const host = process.env.HOST || '127.0.0.1'
const isProduction = process.env.NODE_ENV === 'production'
const developmentOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
    'http://127.0.0.1:4173',
]
const configuredOrigins = process.env.FRONTEND_ORIGINS
const allowedOrigins = configuredOrigins
    ? configuredOrigins.split(',').map(origin => origin.trim()).filter(Boolean)
    : isProduction
        ? []
        : developmentOrigins

for (const origin of allowedOrigins) {
    let parsedOrigin
    try {
        parsedOrigin = new URL(origin)
    } catch {
        throw new Error(`FRONTEND_ORIGINS contains an invalid origin: ${origin}`)
    }

    if (parsedOrigin.origin !== origin || !['http:', 'https:'].includes(parsedOrigin.protocol)) {
        throw new Error(`FRONTEND_ORIGINS must contain origins without paths: ${origin}`)
    }
    if (isProduction && parsedOrigin.protocol !== 'https:') {
        throw new Error('Production FRONTEND_ORIGINS entries must use HTTPS.')
    }
}

if (isProduction && allowedOrigins.length === 0) {
    throw new Error('FRONTEND_ORIGINS must contain the HTTPS origin serving the frontend.')
}

const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS || 0)
if (!Number.isInteger(trustProxyHops) || trustProxyHops < 0 || trustProxyHops > 10) {
    throw new Error('TRUST_PROXY_HOPS must be an integer from 0 to 10.')
}
if (isProduction && trustProxyHops === 0) {
    throw new Error('Set TRUST_PROXY_HOPS to the number of trusted reverse proxies in production.')
}

app.disable('x-powered-by')
if (trustProxyHops > 0) app.set('trust proxy', trustProxyHops)

app.use(helmet())
app.use((_req, res, next) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp')
    next()
})
app.use((req, res, next) => {
    const origin = req.get('Origin')
    if (origin && !allowedOrigins.includes(origin)) {
        return res.status(403).json({
            success: false,
            message: 'This frontend origin is not allowed.',
        })
    }
    return next()
})

app.use(cors({
    origin(origin, callback) {
        return callback(null, !origin || allowedOrigins.includes(origin))
    },
    credentials: true,
}))
app.use(express.json({ limit: '16kb' }))
app.use(express.urlencoded({ extended: true, limit: '16kb' }))
app.use(cookieParser())
app.get('/health/live', (_req, res) => {
    res.status(200).json({ status: 'ok' })
})
app.get('/health/ready', (_req, res) => {
    const ready = mongoose.connection.readyState === 1
    res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'unavailable' })
})
app.use('/api/auth', userRoutes)
app.use('/api/questions', questionRoutes)
app.use('/api/coding-problems', codingProblemRoutes)
app.use('/api', (_req, res) => {
    res.status(404).json({ success: false, message: 'API route not found.' })
})
app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error)

    const status = Number(error.status || error.statusCode)
    const isClientError = Number.isInteger(status) && status >= 400 && status < 500
    if (!isClientError) console.error('Unhandled request error:', error)
    return res.status(isClientError ? status : 500).json({
        success: false,
        message: isClientError ? 'Invalid request.' : 'Internal server error.',
    })
})

export async function startServer() {
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('PORT must be a valid TCP port.')
    }

    if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET, 'utf8') < 32) {
        throw new Error('JWT_SECRET must be configured with at least 32 bytes.')
    }

    await connectDB()
    app.listen(port, host, () => {
        console.log(`Server is running on ${host}:${port}.`)
    })
}

export { app }

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    startServer().catch(error => {
        console.error('Unable to start the backend:', error.message)
        process.exitCode = 1
    })
}
