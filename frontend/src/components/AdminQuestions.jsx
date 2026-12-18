import { useCallback, useEffect, useState } from 'react'
import { questionCategories, questionDifficulties } from '../data/questionOptions.js'

const ADMIN_QUESTIONS_PER_PAGE = 25

const emptyForm = {
  category: questionCategories[0],
  difficulty: questionDifficulties[0],
  question: '',
  options: ['', '', '', ''],
  answerIndex: 0,
}

function filterQuery(category, difficulty) {
  const query = new URLSearchParams()
  if (category) query.set('category', category)
  if (difficulty) query.set('difficulty', difficulty)
  return query.toString()
}

function AdminQuestions({ requestApi, onBack }) {
  const [questions, setQuestions] = useState([])
  const [categoryFilter, setCategoryFilter] = useState('')
  const [difficultyFilter, setDifficultyFilter] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [form, setForm] = useState(emptyForm)
  const [adminAccount, setAdminAccount] = useState({ name: '', email: '', password: '' })
  const [editingId, setEditingId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [creatingAdmin, setCreatingAdmin] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const pageCount = Math.max(1, Math.ceil(questions.length / ADMIN_QUESTIONS_PER_PAGE))
  const visiblePage = Math.min(currentPage, pageCount)
  const visibleQuestions = questions.slice(
    (visiblePage - 1) * ADMIN_QUESTIONS_PER_PAGE,
    visiblePage * ADMIN_QUESTIONS_PER_PAGE
  )

  const loadQuestions = useCallback(async (category = categoryFilter, difficulty = difficultyFilter) => {
    setLoading(true)
    try {
      const query = filterQuery(category, difficulty)
      const response = await requestApi(`/api/questions/admin${query ? `?${query}` : ''}`)
      setQuestions(response.questions)
      setError('')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to load questions.')
    } finally {
      setLoading(false)
    }
  }, [categoryFilter, difficultyFilter, requestApi])

  useEffect(() => {
    let active = true

    async function fetchQuestions() {
      try {
        const query = filterQuery(categoryFilter, difficultyFilter)
        const response = await requestApi(`/api/questions/admin${query ? `?${query}` : ''}`)
        if (active) {
          setQuestions(response.questions)
          setError('')
        }
      } catch (requestError) {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : 'Unable to load questions.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    fetchQuestions()
    return () => { active = false }
  }, [categoryFilter, difficultyFilter, requestApi])

  function resetForm() {
    setForm({ ...emptyForm, options: [...emptyForm.options] })
    setEditingId('')
  }

  function editQuestion(question) {
    setForm({
      category: question.category,
      difficulty: question.difficulty,
      question: question.question,
      options: [...question.options],
      answerIndex: question.answerIndex,
    })
    setEditingId(question.id)
    setNotice('')
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function saveQuestion(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await requestApi(
        editingId ? `/api/questions/admin/${editingId}` : '/api/questions/admin',
        {
          method: editingId ? 'PUT' : 'POST',
          body: JSON.stringify(form),
        }
      )
      setNotice(editingId ? 'Question updated.' : 'Question added.')
      resetForm()
      setCurrentPage(1)
      if (categoryFilter !== form.category || difficultyFilter !== form.difficulty) {
        setLoading(true)
        setCategoryFilter(form.category)
        setDifficultyFilter(form.difficulty)
      } else {
        await loadQuestions()
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to save this question.')
    } finally {
      setSaving(false)
    }
  }

  async function createAdminAccount(event) {
    event.preventDefault()
    setCreatingAdmin(true)
    setError('')
    setNotice('')
    try {
      await requestApi('/api/auth/admin-users', {
        method: 'POST',
        body: JSON.stringify(adminAccount),
      })
      setAdminAccount({ name: '', email: '', password: '' })
      setNotice('Administrator account created. They can now sign in using the regular Login form.')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to create this administrator account.')
    } finally {
      setCreatingAdmin(false)
    }
  }

  async function deleteQuestion(question) {
    if (!window.confirm(`Delete this question?\n\n${question.question}`)) return

    setError('')
    setNotice('')
    try {
      await requestApi(`/api/questions/admin/${question.id}`, { method: 'DELETE' })
      if (editingId === question.id) resetForm()
      setNotice('Question deleted.')
      await loadQuestions()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to delete this question.')
    }
  }

  return (
    <section className="content-card admin-question-card">
      <button className="back-link admin-back-link" onClick={onBack}>← Back to Dashboard</button>
      <span className="welcome-label">ADMINISTRATION</span>
      <h1>Question Bank</h1>
      <p>Add or edit multiple-choice questions for the learning quizzes.</p>

      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="admin-notice" role="status">{notice}</p>}

      <form className="admin-account-form" onSubmit={createAdminAccount}>
        <h2>Create an administrator account</h2>
        <p>Only an existing administrator can create another administrator.</p>
        <div className="admin-form-row">
          <label>
            Name
            <input
              autoComplete="name"
              maxLength={80}
              onChange={event => setAdminAccount(previous => ({ ...previous, name: event.target.value }))}
              required
              value={adminAccount.name}
            />
          </label>
          <label>
            Email address
            <input
              autoComplete="email"
              maxLength={254}
              onChange={event => setAdminAccount(previous => ({ ...previous, email: event.target.value }))}
              required
              type="email"
              value={adminAccount.email}
            />
          </label>
        </div>
        <label>
          Temporary password
          <input
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            onChange={event => setAdminAccount(previous => ({ ...previous, password: event.target.value }))}
            required
            type="password"
            value={adminAccount.password}
          />
        </label>
        <div className="admin-form-actions">
          <button className="primary-button" type="submit" disabled={creatingAdmin}>
            {creatingAdmin ? 'Creating…' : 'Create admin account'}
          </button>
        </div>
      </form>

      <form
        className="admin-question-form"
        onInvalidCapture={() => setError('Enter a question of at least 5 characters and fill in all four answer options.')}
        onSubmit={saveQuestion}
      >
        <h2>{editingId ? 'Edit question' : 'Add a question'}</h2>
        <div className="admin-form-row">
          <label>
            Category
            <select
              value={form.category}
              onChange={event => setForm(previous => ({ ...previous, category: event.target.value }))}
            >
              {questionCategories.map(category => <option key={category}>{category}</option>)}
            </select>
          </label>
          <label>
            Difficulty
            <select
              value={form.difficulty}
              onChange={event => setForm(previous => ({ ...previous, difficulty: event.target.value }))}
            >
              {questionDifficulties.map(difficulty => <option key={difficulty}>{difficulty}</option>)}
            </select>
          </label>
        </div>
        <label>
          Question
          <textarea
            value={form.question}
            onChange={event => setForm(previous => ({ ...previous, question: event.target.value }))}
            minLength={5}
            maxLength={500}
            rows={3}
            required
          />
        </label>

        <div className="admin-options-grid">
          {form.options.map((option, index) => (
            <label key={index}>
              Option {String.fromCharCode(65 + index)}
              <input
                value={option}
                onChange={event => setForm(previous => ({
                  ...previous,
                  options: previous.options.map((item, itemIndex) =>
                    itemIndex === index ? event.target.value : item
                  ),
                }))}
                maxLength={200}
                required
              />
            </label>
          ))}
        </div>
        <label>
          Correct option
          <select
            value={form.answerIndex}
            onChange={event => setForm(previous => ({ ...previous, answerIndex: Number(event.target.value) }))}
          >
            {form.options.map((option, index) => (
              <option value={index} key={index}>
                {String.fromCharCode(65 + index)} · {option.trim() || `Option ${index + 1}`}
              </option>
            ))}
          </select>
        </label>
        <div className="admin-form-actions">
          <button className="primary-button" type="submit" disabled={saving}>
            {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add question'}
          </button>
          {editingId && (
            <button className="secondary-button" type="button" onClick={resetForm} disabled={saving}>
              Cancel edit
            </button>
          )}
        </div>
      </form>

      <div className="admin-question-list">
        <div className="admin-list-heading">
          <div>
            <h2>Existing questions</h2>
            <p>{questions.length} total</p>
          </div>
          <div className="admin-filters">
            <label>
              <span className="sr-only">Filter by category</span>
              <select
                value={categoryFilter}
                onChange={event => {
                  setLoading(true)
                  setError('')
                  setCurrentPage(1)
                  setCategoryFilter(event.target.value)
                }}
              >
                <option value="">All categories</option>
                {questionCategories.map(category => <option key={category}>{category}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">Filter by difficulty</span>
              <select
                value={difficultyFilter}
                onChange={event => {
                  setLoading(true)
                  setError('')
                  setCurrentPage(1)
                  setDifficultyFilter(event.target.value)
                }}
              >
                <option value="">All difficulties</option>
                {questionDifficulties.map(difficulty => <option key={difficulty}>{difficulty}</option>)}
              </select>
            </label>
          </div>
        </div>

        {loading ? (
          <p className="admin-empty-state">Loading questions…</p>
        ) : questions.length === 0 ? (
          <p className="admin-empty-state">
            {categoryFilter || difficultyFilter
              ? 'No questions match these filters.'
              : 'No questions are stored yet. Run npm run seed:questions from the backend folder to load the question bank.'}
          </p>
        ) : (
          <div className="admin-question-items">
            {visibleQuestions.map(question => (
              <article className="admin-question-item" key={question.id}>
                <div className="admin-question-meta">
                  <span>{question.category} · {question.difficulty}</span>
                  <div>
                    <button className="text-button" onClick={() => editQuestion(question)}>Edit</button>
                    <button className="text-button danger-button" onClick={() => deleteQuestion(question)}>Delete</button>
                  </div>
                </div>
                <h3>{question.question}</h3>
                <ol type="A">
                  {question.options.map((option, index) => (
                    <li className={index === question.answerIndex ? 'correct-option' : ''} key={index}>
                      {option}{index === question.answerIndex ? ' · Correct answer' : ''}
                    </li>
                  ))}
                </ol>
              </article>
            ))}
          </div>
        )}
        {questions.length > ADMIN_QUESTIONS_PER_PAGE && (
          <nav className="admin-pagination" aria-label="Question pages">
            <button
              className="secondary-button"
              type="button"
              disabled={visiblePage === 1}
              onClick={() => setCurrentPage(visiblePage - 1)}
            >
              Previous
            </button>
            <span>Page {visiblePage} of {pageCount}</span>
            <button
              className="secondary-button"
              type="button"
              disabled={visiblePage === pageCount}
              onClick={() => setCurrentPage(visiblePage + 1)}
            >
              Next
            </button>
          </nav>
        )}
      </div>
    </section>
  )
}

export default AdminQuestions
