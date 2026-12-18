import { useCallback, useEffect, useState } from 'react'
import { codingDifficulties, codingLanguages, codingStarterTemplates } from '../data/codingOptions.js'

function createEmptyForm() {
  return {
    title: '',
    difficulty: 'Easy',
    language: 'JavaScript',
    description: '',
    functionName: 'solve',
    starterCode: codingStarterTemplates.JavaScript,
    examplesJson: JSON.stringify([{ input: '[1, 2, 3]', output: '6' }], null, 2),
    testCasesJson: JSON.stringify([
      { args: [[1, 2, 3]], expected: 6 },
      { args: [[]], expected: 0 },
    ], null, 2),
  }
}

function AdminCodingProblems({ requestApi }) {
  const [problems, setProblems] = useState([])
  const [form, setForm] = useState(createEmptyForm)
  const [editingId, setEditingId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadProblems = useCallback(async () => {
    try {
      const response = await requestApi('/api/coding-problems')
      setProblems(response.problems)
      setError('')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to load coding problems.')
    } finally {
      setLoading(false)
    }
  }, [requestApi])

  useEffect(() => {
    let active = true

    async function fetchProblems() {
      try {
        const response = await requestApi('/api/coding-problems')
        if (active) {
          setProblems(response.problems)
          setError('')
        }
      } catch (requestError) {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : 'Unable to load coding problems.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    fetchProblems()
    return () => { active = false }
  }, [requestApi])

  function updateForm(event) {
    const { name, value } = event.target
    setForm(previous => ({ ...previous, [name]: value }))
  }

  function resetForm() {
    setForm(createEmptyForm())
    setEditingId('')
  }

  function editProblem(problem) {
    setForm({
      title: problem.title,
      difficulty: problem.difficulty,
      language: problem.language,
      description: problem.description,
      functionName: problem.functionName,
      starterCode: problem.starterCode,
      examplesJson: JSON.stringify(problem.examples, null, 2),
      testCasesJson: JSON.stringify(problem.testCases, null, 2),
    })
    setEditingId(problem.id)
    setError('')
    setNotice('')
  }

  async function saveProblem(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')

    try {
      const payload = {
        title: form.title,
        difficulty: form.difficulty,
        language: form.language,
        description: form.description,
        functionName: form.functionName,
        starterCode: form.starterCode,
        examples: JSON.parse(form.examplesJson),
        testCases: JSON.parse(form.testCasesJson),
      }
      await requestApi(
        editingId ? `/api/coding-problems/admin/${editingId}` : '/api/coding-problems/admin',
        {
          method: editingId ? 'PUT' : 'POST',
          body: JSON.stringify(payload),
        }
      )
      setNotice(editingId ? 'Coding problem updated.' : 'Coding problem added.')
      resetForm()
      setLoading(true)
      await loadProblems()
    } catch (requestError) {
      const message = requestError instanceof SyntaxError
        ? 'Examples and test cases must be valid JSON.'
        : requestError instanceof Error
          ? requestError.message
          : 'Unable to save this coding problem.'
      setError(message)
    } finally {
      setSaving(false)
    }
  }

  async function deleteProblem(problem) {
    if (!window.confirm(`Delete "${problem.title}"?`)) return

    setError('')
    setNotice('')
    try {
      await requestApi(`/api/coding-problems/admin/${problem.id}`, { method: 'DELETE' })
      if (editingId === problem.id) resetForm()
      setNotice('Coding problem deleted.')
      setLoading(true)
      await loadProblems()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to delete this coding problem.')
    }
  }

  return (
    <section className="content-card admin-question-card admin-coding-card">
      <span className="welcome-label">CODING PRACTICE ADMINISTRATION</span>
      <h1>Practice Code Problems</h1>
      <p>Add, edit, or remove coding challenges available from the Practice Code page.</p>

      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="admin-notice" role="status">{notice}</p>}

      <form className="admin-question-form" onSubmit={saveProblem}>
        <h2>{editingId ? 'Edit coding problem' : 'Add a coding problem'}</h2>
        <div className="admin-form-row">
          <label>
            Title
            <input name="title" value={form.title} onChange={updateForm} minLength={3} maxLength={100} required />
          </label>
          <label>
            Difficulty
            <select name="difficulty" value={form.difficulty} onChange={updateForm}>
              {codingDifficulties.map(difficulty => <option key={difficulty}>{difficulty}</option>)}
            </select>
          </label>
        </div>
        <div className="admin-form-row">
          <label>
            Programming language
            <select
              name="language"
              value={form.language}
              onChange={event => {
                setForm(previous => ({
                  ...previous,
                  language: event.target.value,
                  starterCode: codingStarterTemplates[event.target.value],
                }))
              }}
            >
              {codingLanguages.map(language => <option key={language}>{language}</option>)}
            </select>
          </label>
          <label>
            Function name
            <input
              name="functionName"
              value={form.functionName}
              onChange={updateForm}
              pattern="[A-Za-z_][A-Za-z0-9_]*"
              maxLength={80}
              required
            />
          </label>
        </div>
        <label>
          Problem description
          <textarea name="description" value={form.description} onChange={updateForm} minLength={5} maxLength={2000} rows={4} required />
        </label>
        <label>
          Starter code
          <textarea name="starterCode" className="coding-admin-code" value={form.starterCode} onChange={updateForm} maxLength={6000} rows={8} required />
        </label>
        <div className="admin-form-row">
          <label>
            Examples (JSON)
            <textarea name="examplesJson" value={form.examplesJson} onChange={updateForm} rows={7} required />
          </label>
          <label>
            Test cases (JSON)
            <textarea name="testCasesJson" value={form.testCasesJson} onChange={updateForm} rows={7} required />
          </label>
        </div>
        <p className="coding-admin-help">
          Each test case uses <code>{'{"args":[[1,2,3]],"expected":6}'}</code>. Arguments are passed to the named function in order.
        </p>
        <div className="admin-form-actions">
          <button className="primary-button" type="submit" disabled={saving}>
            {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add coding problem'}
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
            <h2>Coding problem library</h2>
            <p>{problems.length} total</p>
          </div>
        </div>
        {loading ? (
          <p className="admin-empty-state">Loading coding problems…</p>
        ) : problems.length === 0 ? (
          <p className="admin-empty-state">No admin-created coding problems yet.</p>
        ) : (
          <div className="admin-question-items">
            {problems.map(problem => (
              <article className="admin-question-item" key={problem.id}>
                <div className="admin-question-meta">
                  <span>{problem.language} · {problem.difficulty}</span>
                  <div>
                    <button className="text-button" onClick={() => editProblem(problem)}>Edit</button>
                    <button className="text-button danger-button" onClick={() => deleteProblem(problem)}>Delete</button>
                  </div>
                </div>
                <h3>{problem.title}</h3>
                <p>{problem.description}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default AdminCodingProblems
