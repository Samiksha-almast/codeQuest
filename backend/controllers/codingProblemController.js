import mongoose from 'mongoose'
import CodingProblem from '../models/codingProblemModel.js'

const LANGUAGES = ['JavaScript', 'Python', 'Java', 'C++']
const DIFFICULTIES = ['Easy', 'Medium', 'Hard']
const MAX_PROBLEMS = 500

function isJsonValue(value, depth = 0) {
    if (depth > 4) return false
    if (value === null || typeof value === 'string' || typeof value === 'boolean') return true
    if (typeof value === 'number') return Number.isFinite(value)
    return Array.isArray(value) && value.every(item => isJsonValue(item, depth + 1))
}

function normalizeCodingProblem(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return { error: 'Provide a coding problem object.' }
    }

    const title = typeof body.title === 'string' ? body.title.trim() : ''
    const difficulty = typeof body.difficulty === 'string' ? body.difficulty.trim() : ''
    const language = typeof body.language === 'string' ? body.language.trim() : ''
    const description = typeof body.description === 'string' ? body.description.trim() : ''
    const functionName = typeof body.functionName === 'string' ? body.functionName.trim() : ''
    const starterCode = typeof body.starterCode === 'string' ? body.starterCode : ''
    const examples = body.examples
    const testCases = body.testCases

    if (title.length < 3 || title.length > 100) {
        return { error: 'Title must be between 3 and 100 characters.' }
    }
    if (!DIFFICULTIES.includes(difficulty)) {
        return { error: 'Choose Easy, Medium, or Hard difficulty.' }
    }
    if (!LANGUAGES.includes(language)) {
        return { error: 'Choose a supported programming language.' }
    }
    if (description.length < 5 || description.length > 2000) {
        return { error: 'Description must be between 5 and 2,000 characters.' }
    }
    if (!/^[A-Za-z_][A-Za-z0-9_]{0,79}$/.test(functionName)) {
        return { error: 'Use a valid function name with letters, numbers, and underscores.' }
    }
    if (!starterCode.trim() || starterCode.length > 6000) {
        return { error: 'Starter code is required and must be 6,000 characters or fewer.' }
    }
    if (
        !Array.isArray(examples)
        || examples.length < 1
        || examples.length > 5
        || examples.some(example => (
            !example
            || typeof example.input !== 'string'
            || typeof example.output !== 'string'
            || !example.input.trim()
            || !example.output.trim()
            || example.input.length > 500
            || example.output.length > 500
        ))
    ) {
        return { error: 'Provide 1 to 5 examples with input and output text (500 characters maximum each).' }
    }
    if (
        !Array.isArray(testCases)
        || testCases.length < 1
        || testCases.length > 20
        || testCases.some(testCase => (
            !testCase
            || !Array.isArray(testCase.args)
            || testCase.args.length > 8
            || !testCase.args.every(value => isJsonValue(value))
            || !Object.hasOwn(testCase, 'expected')
            || !isJsonValue(testCase.expected)
        ))
        || JSON.stringify(testCases).length > 6000
    ) {
        return { error: 'Provide 1 to 20 valid test cases using JSON values for args and expected.' }
    }

    return {
        problemData: {
            title,
            difficulty,
            language,
            description,
            functionName,
            starterCode,
            examples: examples.map(example => ({
                input: example.input.trim(),
                output: example.output.trim(),
            })),
            testCases,
        },
    }
}

export function validateCodingProblemInput(body) {
    return normalizeCodingProblem(body)
}

function publicCodingProblem(problem) {
    return {
        id: problem._id.toString(),
        title: problem.title,
        difficulty: problem.difficulty,
        language: problem.language,
        description: problem.description,
        functionName: problem.functionName,
        starterCode: problem.starterCode,
        examples: problem.examples,
        testCases: problem.testCases,
    }
}

export async function listCodingProblems(_req, res) {
    const problems = await CodingProblem.find({})
        .sort({ createdAt: -1 })
        .limit(MAX_PROBLEMS)
        .lean()

    return res.status(200).json({ problems: problems.map(publicCodingProblem) })
}

export async function createCodingProblem(req, res) {
    const { error, problemData } = normalizeCodingProblem(req.body)
    if (error) return res.status(400).json({ success: false, message: error })

    const problem = await CodingProblem.create(problemData)
    return res.status(201).json({
        success: true,
        problem: publicCodingProblem(problem),
    })
}

export async function updateCodingProblem(req, res) {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ success: false, message: 'Invalid coding problem ID.' })
    }

    const { error, problemData } = normalizeCodingProblem(req.body)
    if (error) return res.status(400).json({ success: false, message: error })

    const problem = await CodingProblem.findByIdAndUpdate(req.params.id, problemData, {
        new: true,
        runValidators: true,
    })
    if (!problem) return res.status(404).json({ success: false, message: 'Coding problem not found.' })

    return res.status(200).json({
        success: true,
        problem: publicCodingProblem(problem),
    })
}

export async function deleteCodingProblem(req, res) {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ success: false, message: 'Invalid coding problem ID.' })
    }

    const problem = await CodingProblem.findByIdAndDelete(req.params.id)
    if (!problem) return res.status(404).json({ success: false, message: 'Coding problem not found.' })

    return res.status(200).json({ success: true })
}
