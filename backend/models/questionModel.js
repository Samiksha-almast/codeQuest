import mongoose from 'mongoose'
import { QUESTION_CATEGORIES, QUESTION_DIFFICULTIES } from '../constants/questionOptions.js'

const questionSchema = new mongoose.Schema({
    category: {
        type: String,
        required: true,
        enum: QUESTION_CATEGORIES,
    },
    difficulty: {
        type: String,
        required: true,
        enum: QUESTION_DIFFICULTIES,
    },
    question: {
        type: String,
        required: true,
        trim: true,
        minlength: 5,
        maxlength: 500,
    },
    questionKey: {
        type: String,
        required: true,
        select: false,
    },
    options: {
        type: [String],
        required: true,
        validate: {
            validator: values => values.length === 4 && values.every(value => value.length <= 200),
            message: 'A question must have exactly four options, each 200 characters or fewer.',
        },
    },
    answerIndex: {
        type: Number,
        required: true,
        min: 0,
        max: 3,
        validate: Number.isInteger,
    },
}, {
    timestamps: true,
})

questionSchema.index({ category: 1, difficulty: 1, questionKey: 1 }, { unique: true })

export default mongoose.models.Question || mongoose.model('Question', questionSchema)
