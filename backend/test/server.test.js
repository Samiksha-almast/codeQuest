import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { once } from 'node:events'
import adminOnly from '../middleware/adminOnly.js'
import { validateAccountInput } from '../controllers/userController.js'
import { validateQuestionInput } from '../controllers/questionController.js'
import { validateCodingProblemInput } from '../controllers/codingProblemController.js'
import CodingProblem from '../models/codingProblemModel.js'
import { codingProblemBank } from '../../frontend/src/data/codingProblemBank.js'
import { questionBank } from '../../frontend/src/data/questionBank.js'
import { QUESTION_CATEGORIES, QUESTION_DIFFICULTIES } from '../constants/questionOptions.js'
import questionKey from '../utils/questionKey.js'

process.env.NODE_ENV = 'test'
process.env.FRONTEND_ORIGINS = 'http://localhost:5173'

const { app } = await import('../server.js')
let server
let baseUrl

before(async () => {
    server = app.listen(0, '127.0.0.1')
    await once(server, 'listening')
    baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
    if (server) {
        await new Promise((resolve, reject) => {
            server.close(error => error ? reject(error) : resolve())
        })
    }
})

test('health endpoints distinguish live from database-ready', async () => {
    const liveResponse = await fetch(`${baseUrl}/health/live`)
    assert.equal(liveResponse.status, 200)
    assert.deepEqual(await liveResponse.json(), { status: 'ok' })
    assert.equal(liveResponse.headers.get('x-powered-by'), null)
    assert.equal(liveResponse.headers.get('cross-origin-embedder-policy'), 'require-corp')

    const readyResponse = await fetch(`${baseUrl}/health/ready`)
    assert.equal(readyResponse.status, 503)
    assert.deepEqual(await readyResponse.json(), { status: 'unavailable' })
})

test('rejects unknown origins and allows the configured frontend origin', async () => {
    const blockedResponse = await fetch(`${baseUrl}/health/live`, {
        headers: { Origin: 'https://untrusted.example' },
    })
    assert.equal(blockedResponse.status, 403)

    const allowedResponse = await fetch(`${baseUrl}/health/live`, {
        headers: { Origin: 'http://localhost:5173' },
    })
    assert.equal(allowedResponse.status, 200)
    assert.equal(allowedResponse.headers.get('access-control-allow-origin'), 'http://localhost:5173')
})

test('limits repeated login attempts', async () => {
    const firstLoginResponse = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
            Origin: 'http://localhost:5173',
            'Content-Type': 'application/json',
        },
        body: '{}',
    })
    assert.equal(firstLoginResponse.status, 400)

    for (let attempt = 0; attempt < 9; attempt += 1) {
        const response = await fetch(`${baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: {
                Origin: 'http://localhost:5173',
                'Content-Type': 'application/json',
            },
            body: '{}',
        })
        assert.equal(response.status, 400)
    }

    const limitedResponse = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
            Origin: 'http://localhost:5173',
            'Content-Type': 'application/json',
        },
        body: '{}',
    })
    assert.equal(limitedResponse.status, 429)
})

test('production rejects insecure frontend origins at startup', () => {
    const serverEntry = new URL('../server.js', import.meta.url).href
    const result = spawnSync(
        process.execPath,
        ['--input-type=module', '-e', `import(${JSON.stringify(serverEntry)})`],
        {
            env: {
                ...process.env,
                NODE_ENV: 'production',
                FRONTEND_ORIGINS: 'http://insecure.example',
                TRUST_PROXY_HOPS: '1',
            },
            encoding: 'utf8',
        }
    )

    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /Production FRONTEND_ORIGINS entries must use HTTPS/)
})

test('question validation accepts the seed bank and rejects malformed options', () => {
    const seedQuestions = QUESTION_CATEGORIES.flatMap(category => {
        const bank = questionBank[category]
        assert.ok(bank, `Missing question bank for ${category}.`)
        return QUESTION_DIFFICULTIES.flatMap(difficulty => {
            const items = bank[difficulty]
            assert.equal(items.length, 50, `${category} ${difficulty} question count.`)
            const keys = new Set()
            return items.map(item => {
                const key = questionKey(item.question)
                assert.equal(keys.has(key), false, `Duplicate question in ${category} ${difficulty}.`)
                keys.add(key)
                return {
                    category,
                    difficulty,
                    question: item.question,
                    options: item.options,
                    answerIndex: item.answer,
                }
            })

            test('coding problem validation accepts supported problems and rejects invalid test cases', async () => {
                const problem = {
                    title: 'Array total',
                    difficulty: 'Easy',
                    language: 'JavaScript',
                    description: 'Return the sum of all numbers in an array.',
                    functionName: 'sumArray',
                    starterCode: 'function sumArray(values) { return 0 }',
                    examples: [{ input: '[1, 2, 3]', output: '6' }],
                    testCases: [
                        { args: [[1, 2, 3]], expected: 6 },
                        { args: [[]], expected: 0 },
                    ],
                }

                const { problemData } = validateCodingProblemInput(problem)
                assert.deepEqual(problemData, problem)
                await assert.doesNotReject(new CodingProblem(problemData).validate())
                assert.equal(codingProblemBank.length, 12)
                for (const starterProblem of codingProblemBank) {
                    const { error, problemData: starterData } = validateCodingProblemInput(starterProblem)
                    assert.equal(error, undefined, `${starterProblem.title}: ${error}`)
                    await assert.doesNotReject(new CodingProblem(starterData).validate())
                }
                assert.match(
                    validateCodingProblemInput({
                        ...problem,
                        testCases: [{ args: [[1]], result: 1 }],
                    }).error,
                    /valid test cases/
                )
                assert.match(
                    validateCodingProblemInput({ ...problem, language: 'Ruby' }).error,
                    /supported programming language/
                )
            })
        })
    })

    assert.equal(seedQuestions.length, 1500)
    const invalidSeedQuestions = seedQuestions.flatMap(question => {
        const { error } = validateQuestionInput(question)
        return error
            ? [`${question.category} ${question.difficulty}: ${question.question} (${error})`]
            : []
    })
    assert.deepEqual(invalidSeedQuestions, [])

    const invalidQuestion = validateQuestionInput({
        ...seedQuestions[0],
        options: ['Same', 'Same', '', 'Other'],
    })
    assert.match(invalidQuestion.error, /four non-empty, distinct options/)
})

test('admin middleware denies regular users and allows administrators', () => {
    let responseStatus
    let advanced = false
    const response = {
        status(status) {
            responseStatus = status
            return this
        },
        json(body) {
            this.body = body
            return this
        },
    }

    adminOnly({ user: { role: 'user' } }, response, () => { advanced = true })
    assert.equal(responseStatus, 403)
    assert.equal(advanced, false)

    adminOnly({ user: { role: 'admin' } }, response, () => { advanced = true })
    assert.equal(advanced, true)
})

test('account input is normalized and client-supplied roles are ignored', () => {
    const account = validateAccountInput({
        name: ' New Admin ',
        email: 'ADMIN@example.com ',
        password: 'valid-password',
        role: 'admin',
    })

    assert.deepEqual(account, {
        name: 'New Admin',
        email: 'admin@example.com',
        password: 'valid-password',
    })
    assert.match(
        validateAccountInput({ name: 'Admin', email: 'admin@example.com', password: 'short' }).error,
        /at least 8 characters/
    )
})

test('admin account creation requires authentication', async () => {
    const dedicatedAdminLogin = await fetch(`${baseUrl}/api/auth/admin-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
    })
    assert.equal(dedicatedAdminLogin.status, 404)

    const response = await fetch(`${baseUrl}/api/auth/admin-users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            name: 'Admin',
            email: 'admin@example.com',
            password: 'valid-password',
        }),
    })

    assert.equal(response.status, 401)
    assert.deepEqual(await response.json(), {
        success: false,
        message: 'Please log in to continue.',
    })

    const publicAdminRegistration = await fetch(`${baseUrl}/api/auth/admin-register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
    })
    assert.equal(publicAdminRegistration.status, 404)
})

test('question routes validate public filters and require authentication for administration', async () => {
    const invalidFilterResponse = await fetch(`${baseUrl}/api/questions?category=Unknown&difficulty=Basic`)
    assert.equal(invalidFilterResponse.status, 400)

    const adminResponse = await fetch(`${baseUrl}/api/questions/admin`)
    assert.equal(adminResponse.status, 401)
})

test('coding problem administration requires authentication', async () => {
    const response = await fetch(`${baseUrl}/api/coding-problems/admin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
    })

    assert.equal(response.status, 401)
    assert.deepEqual(await response.json(), {
        success: false,
        message: 'Please log in to continue.',
    })
})
