import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
    getQuizQuestionCount,
    isQuizRoundPassed,
    QUIZ_PASS_PERCENTAGE,
    QUIZ_ROUND_COUNT,
} from '../../shared/quizRules.mjs'
import { listQuizQuestions, submitQuiz } from '../controllers/questionController.js'

function createResponse() {
    return {
        statusCode: 200,
        status(statusCode) {
            this.statusCode = statusCode
            return this
        },
        json(body) {
            this.body = body
            return this
        },
    }
}

test('question counts increase across difficulties and rounds', () => {
    assert.equal(getQuizQuestionCount('Basic', 1), 5)
    assert.equal(getQuizQuestionCount('Basic', 2), 10)
    assert.equal(getQuizQuestionCount('Intermediate', 1), 10)
    assert.equal(getQuizQuestionCount('Advanced', 3), 25)
})

test('round progression rejects invalid rounds and uses the passing threshold', () => {
    assert.equal(QUIZ_ROUND_COUNT, 3)
    assert.equal(QUIZ_PASS_PERCENTAGE, 60)
    assert.equal(isQuizRoundPassed(59), false)
    assert.equal(isQuizRoundPassed(60), true)
    assert.equal(isQuizRoundPassed(0), false)
    assert.equal(getQuizQuestionCount('Basic', 0), null)
    assert.equal(getQuizQuestionCount('Basic', 4), null)
    assert.equal(getQuizQuestionCount('Expert', 1), null)
})

test('quiz routes reject invalid rounds and incomplete answer sets', async () => {
    const invalidRoundResponse = createResponse()
    await listQuizQuestions({
        query: { category: 'JavaScript', difficulty: 'Basic', round: '4' },
    }, invalidRoundResponse)
    assert.equal(invalidRoundResponse.statusCode, 400)
    assert.match(invalidRoundResponse.body.message, /valid quiz round/)

    const incompleteSubmissionResponse = createResponse()
    await submitQuiz({
        body: { category: 'JavaScript', difficulty: 'Basic', round: 1, answers: [] },
    }, incompleteSubmissionResponse)
    assert.equal(incompleteSubmissionResponse.statusCode, 400)
    assert.match(incompleteSubmissionResponse.body.message, /all 5 answers/)
})
