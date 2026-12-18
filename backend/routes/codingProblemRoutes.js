import express from 'express'
import {
    createCodingProblem,
    deleteCodingProblem,
    listCodingProblems,
    updateCodingProblem,
} from '../controllers/codingProblemController.js'
import adminOnly from '../middleware/adminOnly.js'
import auth from '../middleware/auth.js'

const codingProblemRoutes = express.Router()

codingProblemRoutes.get('/', listCodingProblems)
codingProblemRoutes.post('/admin', auth, adminOnly, createCodingProblem)
codingProblemRoutes.put('/admin/:id', auth, adminOnly, updateCodingProblem)
codingProblemRoutes.delete('/admin/:id', auth, adminOnly, deleteCodingProblem)

export default codingProblemRoutes
