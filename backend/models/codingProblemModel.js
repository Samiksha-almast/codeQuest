import mongoose from 'mongoose'

const codingProblemSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true, maxlength: 100 },
    difficulty: { type: String, required: true, enum: ['Easy', 'Medium', 'Hard'] },
    language: { type: String, required: true, enum: ['JavaScript', 'Python', 'Java', 'C++'] },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    functionName: { type: String, required: true, trim: true, maxlength: 80 },
    starterCode: { type: String, required: true, maxlength: 6000 },
    examples: { type: [mongoose.Schema.Types.Mixed], required: true },
    testCases: { type: [mongoose.Schema.Types.Mixed], required: true },
}, {
    timestamps: true,
})

export default mongoose.models.CodingProblem
    || mongoose.model('CodingProblem', codingProblemSchema)
