import 'dotenv/config'
import mongoose from 'mongoose'
import { codingProblemBank } from '../../frontend/src/data/codingProblemBank.js'
import { connectDB } from '../config/db.js'
import CodingProblem from '../models/codingProblemModel.js'

async function seedCodingProblems() {
    await connectDB()

    const result = await CodingProblem.bulkWrite(codingProblemBank.map(problem => ({
        updateOne: {
            filter: {
                title: problem.title,
                language: problem.language,
            },
            update: { $setOnInsert: problem },
            upsert: true,
        },
    })))

    console.log(`Coding problem seed complete: ${result.upsertedCount} new problems added.`)
}

seedCodingProblems()
    .catch(error => {
        console.error('Unable to seed coding problems:', error.message)
        process.exitCode = 1
    })
    .finally(() => mongoose.disconnect())
