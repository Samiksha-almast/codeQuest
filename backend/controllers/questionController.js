import mongoose from 'mongoose'
import Question from '../models/questionModel.js'
import { QUESTION_CATEGORIES, QUESTION_DIFFICULTIES } from '../constants/questionOptions.js'
import questionKey from '../utils/questionKey.js'
import { getQuizQuestionCount, isQuizRoundPassed } from '../../shared/quizRules.mjs'

const MAX_QUIZ_ANSWERS = 25
const ADMIN_LIST_LIMIT = 2000

function isValidCategory(category) {
    return QUESTION_CATEGORIES.includes(category)
}

function isValidDifficulty(difficulty) {
    return QUESTION_DIFFICULTIES.includes(difficulty)
}

function adminQuestion(question) {
    return {
        id: question._id.toString(),
        category: question.category,
        difficulty: question.difficulty,
        question: question.question,
        options: question.options,
        answerIndex: question.answerIndex,
    }
}

function normalizeQuestion(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return { error: 'Provide a question object.' }
    }

    const category = typeof body.category === 'string' ? body.category.trim() : ''
    const difficulty = typeof body.difficulty === 'string' ? body.difficulty.trim() : ''
    const question = typeof body.question === 'string' ? body.question.trim() : ''
    const options = Array.isArray(body.options)
        ? body.options.map(option => typeof option === 'string' ? option.trim() : '')
        : []
    const answerIndex = body.answerIndex

    if (!isValidCategory(category)) return { error: 'Choose a supported question category.' }
    if (!isValidDifficulty(difficulty)) return { error: 'Choose a supported difficulty.' }
    if (question.length < 5 || question.length > 500) {
        return { error: 'Question text must be between 5 and 500 characters.' }
    }
    if (
        options.length !== 4
        || options.some(option => !option || option.length > 200)
        || new Set(options.map(option => option.toLowerCase())).size !== 4
    ) {
        return { error: 'Provide four non-empty, distinct options of at most 200 characters each.' }
    }
    if (!Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex > 3) {
        return { error: 'Choose which of the four options is correct.' }
    }

    return {
        questionData: {
            category,
            difficulty,
            question,
            questionKey: questionKey(question),
            options,
            answerIndex,
        },
    }
}

export function validateQuestionInput(body) {
    return normalizeQuestion(body)
}

export async function listQuizQuestions(req, res) {
    const { category, difficulty } = req.query
    const round = req.query.round === undefined ? 1 : Number(req.query.round)
    const questionCount = getQuizQuestionCount(difficulty, round)
    if (!isValidCategory(category) || !isValidDifficulty(difficulty)) {
        return res.status(400).json({
            success: false,
            message: 'Choose a supported category and difficulty.',
        })
    }
    if (!questionCount) {
        return res.status(400).json({
            success: false,
            message: 'Choose a valid quiz round.',
        })
    }

    const questions = await Question.aggregate([
        { $match: { category, difficulty } },
        { $sample: { size: questionCount } },
        { $project: { answerIndex: 0, questionKey: 0 } },
    ])

    return res.status(200).json({
        round,
        questions: questions.map(({ _id, ...question }) => ({
            id: _id.toString(),
            ...question,
        })),
    })
}

export async function submitQuiz(req, res) {
    const { category, difficulty, answers } = req.body || {}
    const round = req.body?.round === undefined ? 1 : req.body.round
    const expectedQuestionCount = getQuizQuestionCount(difficulty, round)
    if (!isValidCategory(category) || !isValidDifficulty(difficulty)) {
        return res.status(400).json({ success: false, message: 'Invalid quiz category or difficulty.' })
    }
    if (!expectedQuestionCount) {
        return res.status(400).json({ success: false, message: 'Choose a valid quiz round.' })
    }
    if (
        !Array.isArray(answers)
        || answers.length !== expectedQuestionCount
        || answers.length > MAX_QUIZ_ANSWERS
    ) {
        return res.status(400).json({
            success: false,
            message: `Submit all ${expectedQuestionCount} answers for this round.`,
        })
    }

    const questionIds = []
    const submittedAnswers = new Map()
    for (const answer of answers) {
        if (
            !answer
            || typeof answer.id !== 'string'
            || !/^[a-f\d]{24}$/i.test(answer.id)
            || (answer.answerIndex !== null
                && (!Number.isInteger(answer.answerIndex) || answer.answerIndex < 0 || answer.answerIndex > 3))
        ) {
            return res.status(400).json({ success: false, message: 'One or more submitted answers are invalid.' })
        }
        if (submittedAnswers.has(answer.id)) {
            return res.status(400).json({ success: false, message: 'A quiz question was submitted more than once.' })
        }
        questionIds.push(new mongoose.Types.ObjectId(answer.id))
        submittedAnswers.set(answer.id, answer.answerIndex)
    }

    const questions = await Question.find({
        _id: { $in: questionIds },
        category,
        difficulty,
    }).select('_id answerIndex').lean()

    if (questions.length !== questionIds.length) {
        return res.status(400).json({ success: false, message: 'The submitted quiz questions are no longer available.' })
    }

    const score = questions.reduce(
        (total, question) => total + (submittedAnswers.get(question._id.toString()) === question.answerIndex ? 1 : 0),
        0
    )
    const percentage = Math.round((score / questions.length) * 100)
    return res.status(200).json({
        success: true,
        round,
        score,
        total: questions.length,
        percentage,
        passed: isQuizRoundPassed(percentage),
    })
}

export async function listAdminQuestions(req, res) {
    const { category, difficulty } = req.query
    const filter = {}

    if (category !== undefined) {
        if (!isValidCategory(category)) {
            return res.status(400).json({ success: false, message: 'Choose a supported question category.' })
        }
        filter.category = category
    }
    if (difficulty !== undefined) {
        if (!isValidDifficulty(difficulty)) {
            return res.status(400).json({ success: false, message: 'Choose a supported difficulty.' })
        }
        filter.difficulty = difficulty
    }

    const questions = await Question.find(filter)
        .sort({ category: 1, difficulty: 1, createdAt: -1 })
        .limit(ADMIN_LIST_LIMIT)
        .lean()

    return res.status(200).json({
        questions: questions.map(adminQuestion),
        limit: ADMIN_LIST_LIMIT,
    })
}

export async function createQuestion(req, res) {
    const { error, questionData } = normalizeQuestion(req.body)
    if (error) return res.status(400).json({ success: false, message: error })

    try {
        const question = await Question.create(questionData)
        return res.status(201).json({
            success: true,
            question: adminQuestion(question),
        })
    } catch (createError) {
        if (createError.code === 11000) {
            return res.status(409).json({ success: false, message: 'This question already exists in that category and difficulty.' })
        }
        throw createError
    }
}

export async function updateQuestion(req, res) {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ success: false, message: 'Invalid question ID.' })
    }

    const { error, questionData } = normalizeQuestion(req.body)
    if (error) return res.status(400).json({ success: false, message: error })

    try {
        const question = await Question.findByIdAndUpdate(req.params.id, questionData, {
            new: true,
            runValidators: true,
        })
        if (!question) return res.status(404).json({ success: false, message: 'Question not found.' })

        return res.status(200).json({
            success: true,
            question: adminQuestion(question),
        })
    } catch (updateError) {
        if (updateError.code === 11000) {
            return res.status(409).json({ success: false, message: 'This question already exists in that category and difficulty.' })
        }
        throw updateError
    }
}

export async function deleteQuestion(req, res) {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ success: false, message: 'Invalid question ID.' })
    }

    const question = await Question.findByIdAndDelete(req.params.id)
    if (!question) return res.status(404).json({ success: false, message: 'Question not found.' })

    return res.status(200).json({ success: true })
}
