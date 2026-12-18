import express from 'express'
import {
    createQuestion,
    deleteQuestion,
    listAdminQuestions,
    listQuizQuestions,
    submitQuiz,
    updateQuestion,
} from '../controllers/questionController.js'
import adminOnly from '../middleware/adminOnly.js'
import auth from '../middleware/auth.js'

const questionRoutes = express.Router()

questionRoutes.get('/', listQuizQuestions)
questionRoutes.post('/submit', auth, submitQuiz)
questionRoutes.get('/admin', auth, adminOnly, listAdminQuestions)
questionRoutes.post('/admin', auth, adminOnly, createQuestion)
questionRoutes.put('/admin/:id', auth, adminOnly, updateQuestion)
questionRoutes.delete('/admin/:id', auth, adminOnly, deleteQuestion)

export default questionRoutes
