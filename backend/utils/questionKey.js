import { createHash } from 'node:crypto'

export default function questionKey(question) {
    return createHash('sha256')
        .update(question.normalize('NFKC').trim().toLowerCase())
        .digest('hex')
}
