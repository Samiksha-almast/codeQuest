export const QUIZ_ROUND_COUNT = 3
export const QUIZ_PASS_PERCENTAGE = 60
export const QUIZ_SECONDS_PER_QUESTION = 24

const difficultyQuestionCounts = {
    Basic: 5,
    Intermediate: 10,
    Advanced: 15,
}

export function getQuizQuestionCount(difficulty, round) {
    const baseCount = difficultyQuestionCounts[difficulty]
    if (!baseCount || !Number.isInteger(round) || round < 1 || round > QUIZ_ROUND_COUNT) {
        return null
    }

    return baseCount + (round - 1) * 5
}

export function isQuizRoundPassed(percentage) {
    return Number.isFinite(percentage) && percentage >= QUIZ_PASS_PERCENTAGE
}
