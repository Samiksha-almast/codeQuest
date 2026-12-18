import 'dotenv/config'
import mongoose from 'mongoose'
import { questionBank } from '../../frontend/src/data/questionBank.js'
import { QUESTION_CATEGORIES, QUESTION_DIFFICULTIES } from '../constants/questionOptions.js'
import Question from '../models/questionModel.js'
import questionKey from '../utils/questionKey.js'

async function seedQuestions() {
    if (!process.env.MONGODB_URI) {
        throw new Error('MONGODB_URI is not configured.')
    }

    const seed = QUESTION_CATEGORIES.flatMap(category => {
        const categoryQuestions = questionBank[category]
        if (!categoryQuestions) {
            throw new Error(`Question bank data is missing for ${category}.`)
        }
        return QUESTION_DIFFICULTIES.flatMap(difficulty =>
            categoryQuestions[difficulty].map(item => ({
                category,
                difficulty,
                question: item.question,
                questionKey: questionKey(item.question),
                options: item.options,
                answerIndex: item.answer,
            }))
        )
    })

    await mongoose.connect(process.env.MONGODB_URI)
    const result = await Question.bulkWrite(seed.map(question => ({
        updateOne: {
            filter: {
                category: question.category,
                difficulty: question.difficulty,
                question: question.question,
            },
            update: { $setOnInsert: question },
            upsert: true,
        },
    })))
    console.log(`Question seed complete: ${result.upsertedCount} new questions added.`)
}

seedQuestions()
    .catch(error => {
        console.error('Unable to seed questions:', error.message)
        process.exitCode = 1
    })
    .finally(() => mongoose.disconnect())
