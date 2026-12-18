import 'dotenv/config'
import mongoose from 'mongoose'
import validator from 'validator'
import User from '../models/userModels.js'

async function promoteAdmin() {
    const email = process.argv[2]?.trim().toLowerCase()
    if (!email || !validator.isEmail(email)) {
        throw new Error('Provide the email address of an existing account.')
    }
    if (!process.env.MONGODB_URI) {
        throw new Error('MONGODB_URI is not configured.')
    }

    await mongoose.connect(process.env.MONGODB_URI)
    const result = await User.updateOne({ email }, { $set: { role: 'admin' } })
    if (result.matchedCount !== 1) {
        throw new Error('No account exists for that email. Register the account before promoting it.')
    }

    console.log('Administrator role assigned. Sign in again to refresh the account in the app.')
}

promoteAdmin()
    .catch(error => {
        console.error('Unable to promote administrator:', error.message)
        process.exitCode = 1
    })
    .finally(() => mongoose.disconnect())
