import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { questionCategories, questionDifficulties } from './data/questionOptions.js'
import { codingLanguages } from './data/codingOptions.js'
import { runCodingSolution } from './lib/codeRunner.js'
import {
  getQuizQuestionCount,
  isQuizRoundPassed,
  QUIZ_PASS_PERCENTAGE,
  QUIZ_ROUND_COUNT,
  QUIZ_SECONDS_PER_QUESTION,
} from '../../shared/quizRules.mjs'
import './App.css'

const AdminQuestions = lazy(() => import('./components/AdminQuestions.jsx'))
const AdminCodingProblems = lazy(() => import('./components/AdminCodingProblems.jsx'))

class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

async function requestApi(url, options = {}) {
  let response
  try {
    response = await fetch(url, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...options.headers },
      ...options,
    })
  } catch {
    throw new Error('Cannot reach the CodeQuest server. Check the backend connection.')
  }

  const contentType = response.headers.get('content-type') || ''
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new Error(
      'The CodeQuest API returned a non-JSON response. Make sure the backend is running and API requests are proxied to it.'
    )
  }

  let body
  try {
    body = await response.json()
  } catch {
    throw new Error('The server returned an invalid response.')
  }

  if (!response.ok) {
    throw new ApiError(body.message || 'Request failed.', response.status)
  }

  return body
}

function requestAuthApi(path, options = {}) {
  return requestApi(`/api/auth${path}`, options)
}

const technologyStyles = {
  HTML: { icon: '🌐', color: 'orange' },
  CSS: { icon: '🎨', color: 'blue' },
  JavaScript: { icon: '〈〉', color: 'yellow' },
  React: { icon: '⚛', color: 'cyan' },
  'Node.js': { icon: '‹ ›', color: 'green' },
  MongoDB: { icon: '▤', color: 'mint' },
  Java: { icon: '☕', color: 'red' },
  Python: { icon: '›_', color: 'purple' },
  'C++': { icon: '‹ ›', color: 'pink' },
  Bootstrap: { icon: '▣', color: 'violet' },
}

const technologies = questionCategories.map(name => ({ name, ...technologyStyles[name] }))

const difficultyDetails = {
  Basic: { icon: '🌱', description: 'Start with fundamental concepts', color: 'green' },
  Intermediate: { icon: '🚀', description: 'Test your developing skills', color: 'blue' },
  Advanced: { icon: '🏆', description: 'Challenge your expertise', color: 'purple' },
}

const difficulties = questionDifficulties.map(name => ({ name, ...difficultyDetails[name] }))

const defaultCodingProblems = [
  {
    id: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Easy',
    description: 'Given an array of numbers and a target, return the indices of the two numbers that add up to the target.',
    functionName: 'twoSum',
    starterCode:
`function twoSum(nums, target) {
  // Write your solution here
}`,
    examples: [
      { input: 'nums = [2, 7, 11, 15], target = 9', output: '[0, 1]' },
      { input: 'nums = [3, 2, 4], target = 6', output: '[1, 2]' },
    ],
    testCases: [
      { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { args: [[3, 2, 4], 6], expected: [1, 2] },
      { args: [[3, 3], 6], expected: [0, 1] },
    ],
  },
  {
    id: 'reverse-string',
    title: 'Reverse String',
    difficulty: 'Easy',
    description: 'Write a function that reverses a string and returns the reversed value.',
    functionName: 'reverseString',
    starterCode:
`function reverseString(text) {
  // Write your solution here
}`,
    examples: [
      { input: 'text = "hello"', output: '"olleh"' },
    ],
    testCases: [
      { args: ['hello'], expected: 'olleh' },
      { args: ['CodeQuest'], expected: 'tseuQedoC' },
      { args: ['a'], expected: 'a' },
    ],
  },
  {
    id: 'maximum-number',
    title: 'Maximum Number',
    difficulty: 'Easy',
    description: 'Given an array of numbers, return the largest number. Return null when the array is empty.',
    functionName: 'findMaximum',
    starterCode:
`function findMaximum(nums) {
  // Write your solution here
}`,
    examples: [
      { input: 'nums = [4, 9, 2, 7]', output: '9' },
    ],
    testCases: [
      { args: [[4, 9, 2, 7]], expected: 9 },
      { args: [[-5, -1, -12]], expected: -1 },
      { args: [[]], expected: null },
    ],
  },
]

const codingLanguageTemplates = {
  Python: {
    twoSum: 'def twoSum(nums, target):\n    # Write your solution here\n    return []',
    reverseString: 'def reverseString(text):\n    # Write your solution here\n    return ""',
    findMaximum: 'def findMaximum(nums):\n    # Write your solution here\n    return None',
  },
  Java: {
    twoSum: 'import java.util.*;\n\nclass Solution {\n    public int[] twoSum(int[] nums, int target) {\n        // Write your solution here\n        return new int[]{};\n    }\n}',
    reverseString: 'class Solution {\n    public String reverseString(String text) {\n        // Write your solution here\n        return "";\n    }\n}',
    findMaximum: 'class Solution {\n    public Integer findMaximum(int[] nums) {\n        // Write your solution here\n        return null;\n    }\n}',
  },
  'C++': {
    twoSum: '#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        // Write your solution here\n        return {};\n    }\n};',
    reverseString: '#include <string>\nusing namespace std;\n\nclass Solution {\npublic:\n    string reverseString(string text) {\n        // Write your solution here\n        return "";\n    }\n};',
    findMaximum: '#include <optional>\n#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    optional<int> findMaximum(vector<int>& nums) {\n        // Write your solution here\n        return nullopt;\n    }\n};',
  },
}

function getCodingStarterCode(problem, language) {
  if (problem.language) {
    return problem.language === language ? problem.starterCode : ''
  }

  return language === 'JavaScript'
    ? problem.starterCode
    : codingLanguageTemplates[language]?.[problem.functionName] || ''
}

function getCodingSupportedLanguages(problem) {
  return problem.language ? [problem.language] : codingLanguages
}

function loadStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) : fallback
  } catch {
    return fallback
  }
}

function getQuizProgressKey(user, technology, difficulty) {
  return `${user?.email?.trim().toLowerCase() || 'guest'}:${technology}:${difficulty}`
}

function App() {
  const [page, setPage] = useState('home')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [currentUser, setCurrentUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authSubmitting, setAuthSubmitting] = useState(false)
  const [results, setResults] = useState(() => loadStorage('cq_results', []))
  const [quizProgress, setQuizProgress] = useState(() => loadStorage('cq_quizProgress', {}))
  const [codingResults, setCodingResults] = useState(() => loadStorage('cq_codingResults', []))
  const [codingProblems, setCodingProblems] = useState(defaultCodingProblems)
  const [codingProblemsError, setCodingProblemsError] = useState('')
  const [codingProblemsLoading, setCodingProblemsLoading] = useState(false)
  const [selectedCodingProblem, setSelectedCodingProblem] = useState(defaultCodingProblems[0])
  const [code, setCode] = useState(defaultCodingProblems[0].starterCode)
  const [codingLanguage, setCodingLanguage] = useState('JavaScript')
  const [codeByLanguage, setCodeByLanguage] = useState({})
  const [codeRun, setCodeRun] = useState(null)
  const [codeStatus, setCodeStatus] = useState('idle')
  const [codeError, setCodeError] = useState('')

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')

  const [selectedTechnology, setSelectedTechnology] = useState('')
  const [selectedDifficulty, setSelectedDifficulty] = useState('Basic')
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [quizRound, setQuizRound] = useState(1)
  const [timeLeft, setTimeLeft] = useState(120)
  const [lastScore, setLastScore] = useState(null)
  const [quizLoading, setQuizLoading] = useState(false)
  const [quizSubmitting, setQuizSubmitting] = useState(false)
  const [quizError, setQuizError] = useState('')
  const quizSubmittingRef = useRef(false)

  useEffect(() => {
    localStorage.removeItem('cq_users')
    localStorage.removeItem('cq_currentUser')
  }, [])

  useEffect(() => {
    localStorage.setItem('cq_results', JSON.stringify(results))
  }, [results])

  useEffect(() => {
    localStorage.setItem('cq_quizProgress', JSON.stringify(quizProgress))
  }, [quizProgress])

  useEffect(() => {
    localStorage.setItem('cq_codingResults', JSON.stringify(codingResults))
  }, [codingResults])

  useEffect(() => {
    if (page !== 'coding') return undefined

    let active = true

    async function loadCodingProblems() {
      try {
        const response = await requestApi('/api/coding-problems')
        if (active) {
          setCodingProblems([...defaultCodingProblems, ...response.problems])
          setCodingProblemsError('')
        }
      } catch (error) {
        if (active) {
          setCodingProblemsError(error instanceof Error ? error.message : 'Unable to load additional coding problems.')
        }
      } finally {
        if (active) setCodingProblemsLoading(false)
      }
    }

    loadCodingProblems()
    return () => { active = false }
  }, [page])

  useEffect(() => {
    let active = true

    async function restoreSession() {
      try {
        const response = await requestAuthApi('/me')
        if (active) setCurrentUser(response.user)
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 401) && active) {
          setAuthError(error instanceof Error ? error.message : 'Unable to restore your session.')
        }
      } finally {
        if (active) setAuthLoading(false)
      }
    }

    restoreSession()
    return () => { active = false }
  }, [])

  const finishQuiz = useCallback(async () => {
    if (page !== 'quiz' || !questions.length || quizSubmittingRef.current) return

    quizSubmittingRef.current = true
    setQuizSubmitting(true)
    setQuizError('')
    try {
      const response = await requestApi('/api/questions/submit', {
        method: 'POST',
        body: JSON.stringify({
          category: selectedTechnology,
          difficulty: selectedDifficulty,
          round: quizRound,
          answers: questions.map((question, index) => ({
            id: question.id,
            answerIndex: answers[index] ?? null,
          })),
        }),
      })
      const result = {
        id: Date.now(),
        name: currentUser?.name || 'Guest',
        email: currentUser?.email || '',
        technology: selectedTechnology,
        difficulty: selectedDifficulty,
        score: response.score,
        total: response.total,
        percentage: response.percentage,
        round: response.round,
        passed: isQuizRoundPassed(response.percentage),
        date: new Date().toLocaleString(),
      }

      if (isQuizRoundPassed(response.percentage) && quizRound < QUIZ_ROUND_COUNT) {
        const progressKey = getQuizProgressKey(currentUser, selectedTechnology, selectedDifficulty)
        setQuizProgress(previous => ({
          ...previous,
          [progressKey]: Math.max(previous[progressKey] || 1, quizRound + 1),
        }))
      }

      setLastScore(result)
      setResults(previous => [result, ...previous])
      setPage('result')
    } catch (error) {
      setQuizError(error instanceof Error ? error.message : 'Unable to submit this quiz.')
    } finally {
      quizSubmittingRef.current = false
      setQuizSubmitting(false)
    }
  }, [answers, currentUser, page, questions, quizRound, selectedDifficulty, selectedTechnology])

  useEffect(() => {
    if (page !== 'quiz') return
    if (timeLeft <= 0) {
      const finishTimeout = setTimeout(finishQuiz, 0)
      return () => clearTimeout(finishTimeout)
    }

    const timer = setInterval(() => {
      setTimeLeft(previous => previous - 1)
    }, 1000)

    return () => clearInterval(timer)
  }, [finishQuiz, page, timeLeft])

  const answeredCount = Object.keys(answers).length
  const quizProgressPercentage = questions.length
    ? Math.round((answeredCount / questions.length) * 100)
    : 0
  const userResults = results.filter(result => result.email === currentUser?.email)

  function openTechnology(technology) {
    setSelectedTechnology(technology)
    setSidebarOpen(false)
    setPage(currentUser ? 'difficulty' : 'auth')
    setAuthMode('login')
  }

  async function handleAuth(event) {
    event.preventDefault()
    setAuthError('')
    setAuthSubmitting(true)

    try {
      const isRegistration = authMode === 'signup'
      const payload = isRegistration
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password }
      const response = await requestAuthApi(
        isRegistration ? '/register' : '/login',
        { method: 'POST', body: JSON.stringify(payload) }
      )

      setCurrentUser(response.user)
      setName('')
      setPassword('')
      setPage(response.user.role === 'admin' ? 'admin' : 'dashboard')
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Authentication failed.')
    } finally {
      setAuthSubmitting(false)
    }
  }

  async function logout() {
    setAuthError('')
    try {
      await requestAuthApi('/logout', { method: 'POST' })
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) {
        setAuthError(error instanceof Error ? error.message : 'Unable to log out.')
        return
      }
    }

    setCurrentUser(null)
    setPage('home')
  }

  async function beginQuiz(difficulty, requestedRound) {
    const progressKey = getQuizProgressKey(currentUser, selectedTechnology, difficulty)
    const unlockedRound = quizProgress[progressKey] || 1
    const round = requestedRound ?? unlockedRound
    if (!Number.isInteger(round) || round < 1 || round > unlockedRound || round > QUIZ_ROUND_COUNT) {
      setQuizError('Complete the previous round with a passing score to unlock this round.')
      return
    }

    setSelectedDifficulty(difficulty)
    setQuizRound(round)
    setQuizError('')
    setQuizLoading(true)
    try {
      const query = new URLSearchParams({
        category: selectedTechnology,
        difficulty,
        round: String(round),
      })
      const response = await requestApi(`/api/questions?${query}`)
      if (!Array.isArray(response.questions) || response.questions.length === 0) {
        setQuizError('There are no questions for this selection yet. Please ask an administrator to add some.')
        return
      }
      const expectedCount = getQuizQuestionCount(difficulty, round)
      if (response.questions.length !== expectedCount) {
        setQuizError(`This round needs ${expectedCount} questions, but only ${response.questions.length} are available. Please ask an administrator to add more.`)
        return
      }

      quizSubmittingRef.current = false
      setQuestions(response.questions)
      setAnswers({})
      setTimeLeft(response.questions.length * QUIZ_SECONDS_PER_QUESTION)
      setLastScore(null)
      setPage('quiz')
    } catch (error) {
      setQuizError(error instanceof Error ? error.message : 'Unable to load quiz questions.')
    } finally {
      setQuizLoading(false)
    }
  }

  function goBack() {
    if (page === 'auth') setPage('home')
    else if (page === 'coding') setPage(currentUser ? 'dashboard' : 'home')
    else if (page === 'dashboard') setPage('home')
    else if (page === 'admin') setPage('dashboard')
    else if (page === 'difficulty') setPage('dashboard')
    else if (page === 'quiz') setPage('difficulty')
    else if (page === 'result') setPage('dashboard')
    else if (page === 'results') setPage('dashboard')
  }

  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60)
    const remaining = seconds % 60
    return `${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`
  }

  function openCodingPractice(problem = codingProblems[0]) {
    if (page !== 'coding') setCodingProblemsLoading(true)
    setCodeByLanguage(previous => ({
      ...previous,
      [`${selectedCodingProblem.id}: ${codingLanguage}`]: code,
    }))
    const language = problem.language || codingLanguage
    setSelectedCodingProblem(problem)
    setCodingLanguage(language)
    setCode(codeByLanguage[`${problem.id}: ${language}`] || getCodingStarterCode(problem, language))
    setCodeRun(null)
    setCodeStatus('idle')
    setCodeError('')
    setPage('coding')
  }

  function changeCodingLanguage(language) {
    setCodeByLanguage(previous => ({
      ...previous,
      [`${selectedCodingProblem.id}: ${codingLanguage}`]: code,
    }))
    setCodingLanguage(language)
    setCode(codeByLanguage[`${selectedCodingProblem.id}: ${language}`]
      || getCodingStarterCode(selectedCodingProblem, language))
    setCodeRun(null)
    setCodeStatus('idle')
    setCodeError('')
  }

  function changeCode(value) {
    setCode(value)
    setCodeByLanguage(previous => ({
      ...previous,
      [`${selectedCodingProblem.id}: ${codingLanguage}`]: value,
    }))
  }

  function resetCode() {
    const starterCode = getCodingStarterCode(selectedCodingProblem, codingLanguage)
    setCode(starterCode)
    setCodeByLanguage(previous => ({
      ...previous,
      [`${selectedCodingProblem.id}: ${codingLanguage}`]: starterCode,
    }))
    setCodeRun(null)
    setCodeStatus('idle')
    setCodeError('')
  }

  async function runCode(submit = false) {
    setCodeStatus('running')
    setCodeRun(null)
    setCodeError('')

    try {
      const testResults = await runCodingSolution(selectedCodingProblem, codingLanguage, code)

      const passedCount = testResults.filter(test => test.passed).length
      const accepted = passedCount === testResults.length
      setCodeRun(testResults)
      setCodeStatus(accepted ? 'accepted' : 'failed')

      if (submit && accepted) {
        const attempt = {
          id: Date.now(),
          problemId: selectedCodingProblem.id,
          title: selectedCodingProblem.title,
          difficulty: selectedCodingProblem.difficulty,
          email: currentUser?.email || '',
          date: new Date().toLocaleString(),
        }
        setCodingResults(previous => [attempt, ...previous])
      }
    } catch (error) {
      setCodeError(error instanceof Error ? error.message : String(error))
      setCodeStatus('failed')
    }
  }

  return (
    <div className="app-shell">
      <header className="top-navbar">
        <button className="brand" onClick={() => setPage('home')}>
          <span className="brand-logo">⌘</span>
          <span>
            <strong>CodeQuest</strong>
            <small>Learn. Practice. Improve.</small>
          </span>
        </button>

        <nav className="nav-links">
          <button onClick={() => openCodingPractice()}>Practice Code</button>
          {authLoading ? (
            <span className="nav-user">Checking session…</span>
          ) : currentUser ? (
            <>
              <button onClick={() => setPage('results')}>My Results</button>
              {currentUser.role === 'admin' && (
                <button className="nav-admin" onClick={() => setPage('admin')}>Question Admin</button>
              )}
              <span className="nav-user">Hi, {currentUser.name.split(' ')[0]}</span>
              <button className="nav-login" onClick={logout}>Logout</button>
            </>
          ) : (
            <>
              <button onClick={() => { setAuthMode('login'); setPage('auth') }}>My Results</button>
              <button className="nav-login" onClick={() => { setAuthMode('login'); setPage('auth') }}>Login</button>
            </>
          )}

          <button className="menu-toggle" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Toggle menu">
            {sidebarOpen ? '✕' : '☰'}
          </button>
        </nav>
      </header>

      {sidebarOpen && (
        <>
          <button className="menu-overlay" onClick={() => setSidebarOpen(false)} aria-label="Close menu" />
          <aside className="technology-sidebar">
            <div className="sidebar-heading">
              <div>
                <h2>Explore Technologies</h2>
                <p>Choose a topic to get started</p>
              </div>
              <button className="sidebar-close" onClick={() => setSidebarOpen(false)}>✕</button>
            </div>

            <div className="technology-list">
              {technologies.map(technology => (
                <button
                  key={technology.name}
                  className={`technology-item ${selectedTechnology === technology.name ? 'active' : ''}`}
                  onClick={() => openTechnology(technology.name)}
                >
                  <span className={`technology-icon ${technology.color}`}>{technology.icon}</span>
                  <span className="technology-name">{technology.name}</span>
                  <span className="technology-arrow">›</span>
                </button>
              ))}
            </div>

            <div className="sidebar-footer">
              <p>Master your skills one quiz at a time</p>
              <strong>Keep Learning, Keep Growing!</strong>
            </div>
          </aside>
        </>
      )}

      <main className="page-container">
        {authError && page !== 'auth' && (
          <p className="form-error auth-global-error" role="alert">{authError}</p>
        )}

        {page === 'home' && (
          <>
            <section className="welcome-section">
              <div className="welcome-decoration">?</div>
              <div className="welcome-content">
                <span className="welcome-label">WELCOME TO CODEQUEST</span>
                <h1>Test Your Knowledge.<br />Level Up Your Skills.</h1>
                <p>Challenge yourself with interactive quizzes across different programming languages and technologies. Learn at your own pace and track your progress.</p>
                <button className="primary-button" onClick={() => setSidebarOpen(true)}>Explore Quizzes →</button>
              </div>
            </section>

            <section className="features-section">
              <h2 className="section-heading-title">✦ Why Choose CodeQuest?</h2>
              <div className="feature-grid">
                <article className="feature-card feature-blue">
                  <span className="feature-icon">🏆</span>
                  <h3>Multiple Technologies</h3>
                  <p>Explore quizzes covering HTML, CSS, JavaScript, React, Python and more.</p>
                </article>
                <article className="feature-card feature-purple">
                  <span className="feature-icon">⚡</span>
                  <h3>Three Difficulty Levels</h3>
                  <p>Start with Basic questions and gradually challenge yourself with advanced topics.</p>
                </article>
                <article className="feature-card feature-green">
                  <span className="feature-icon">◎</span>
                  <h3>Instant Feedback</h3>
                  <p>Get detailed results and performance analysis after completing your quizzes.</p>
                </article>
              </div>
            </section>

            <div className="bottom-message">✧ Select any technology to begin your learning adventure!</div>
          </>
        )}

        {page === 'auth' && (
          <section className="content-card auth-card">
            <div className="large-icon">✦</div>
            <span className="welcome-label">YOUR LEARNING JOURNEY STARTS HERE</span>
            <h1>
              {authMode === 'login' ? 'Welcome Back!' : 'Create Your Account'}
            </h1>
            <p>
              {authMode === 'login'
                ? 'Login to continue your learning journey.'
                : 'Register to start practising and tracking your progress.'}
            </p>

            <form className="auth-form" onSubmit={handleAuth} aria-busy={authSubmitting}>
              {authMode === 'signup' && (
                <label>
                  Full name
                  <input value={name} onChange={event => setName(event.target.value)} placeholder="Enter your name" autoComplete="name" maxLength={80} required />
                </label>
              )}
              <label>
                Email address
                <input type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="Enter your email" autoComplete="email" required />
              </label>
              <label>
                Password
                <input type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Enter your password" autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'} minLength={8} maxLength={72} required />
              </label>

              {authError && <p className="form-error" role="alert">{authError}</p>}

              <button className="primary-button full-button" type="submit" disabled={authSubmitting}>
                {authSubmitting
                  ? 'Please wait…'
                  : authMode === 'login' ? 'Login →' : 'Create Account →'}
              </button>
            </form>

            <p className="auth-switch">
              {authMode === 'login' ? "Don't have an account?" : 'Already have an account?'}
              <button
                type="button"
                onClick={() => {
                  setAuthMode(authMode === 'login' ? 'signup' : 'login')
                  setAuthError('')
                }}
              >
                {authMode === 'login' ? 'Sign Up' : 'Login'}
              </button>
            </p>
            <button className="back-link" onClick={goBack}>← Back to Home</button>
          </section>
        )}

        {page === 'dashboard' && (
          <>
            <section className="dashboard-welcome">
              <span className="welcome-label">STUDENT DASHBOARD</span>
              <h1>Welcome, {currentUser?.name}! 👋</h1>
              <p>Choose a technology and start improving your skills.</p>
              <div className="dashboard-stats">
                <div><strong>{userResults.length}</strong><span>Quizzes completed</span></div>
                <div><strong>{userResults.length ? Math.round(userResults.reduce((sum, item) => sum + item.percentage, 0) / userResults.length) + '%' : '—'}</strong><span>Average score</span></div>
                <div><strong>{technologies.length}</strong><span>Technologies</span></div>
              </div>
            </section>

            <section className="technology-section">
              <h2>Choose Your Technology</h2>
              <p>Select a topic to see its available difficulty levels.</p>
              <div className="technology-grid">
                {technologies.map(technology => (
                  <button className="technology-card" key={technology.name} onClick={() => { setSelectedTechnology(technology.name); setPage('difficulty') }}>
                    <span className={`technology-icon ${technology.color}`}>{technology.icon}</span>
                    <strong>{technology.name}</strong>
                    <span className="card-arrow">Start learning →</span>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {page === 'difficulty' && (
          <section className="content-card">
            <span className="welcome-label">SELECT YOUR CHALLENGE</span>
            <h1>{selectedTechnology} Quiz</h1>
            <p>Choose a difficulty level to begin your quiz.</p>
            <div className="difficulty-grid">
              {difficulties.map(level => {
                const progressKey = getQuizProgressKey(currentUser, selectedTechnology, level.name)
                const round = quizProgress[progressKey] || 1
                const questionCount = getQuizQuestionCount(level.name, round)

                return (
                  <button
                    className={`difficulty-card ${level.color}`}
                    key={level.name}
                    onClick={() => beginQuiz(level.name)}
                    disabled={quizLoading}
                  >
                    <span>{level.icon}</span>
                    <h2>{level.name}</h2>
                    <p>{level.description}</p>
                    <strong>{quizLoading ? 'Loading questions…' : `Round ${round} · ${questionCount} questions`}</strong>
                  </button>
                )
              })}
            </div>
            {quizError && <p className="form-error" role="alert">{quizError}</p>}
          </section>
        )}

        {page === 'admin' && currentUser?.role === 'admin' && (
          <Suspense fallback={<p className="admin-empty-state">Loading administration tools…</p>}>
            <AdminQuestions requestApi={requestApi} onBack={goBack} />
            <AdminCodingProblems requestApi={requestApi} />
          </Suspense>
        )}

        {page === 'coding' && (
          <section className="coding-layout">
            <aside className="problem-sidebar">
              <span className="welcome-label">CODING PRACTICE</span>
              <h2>Problems</h2>
              <div className="problem-list">
                {codingProblems.map(problem => (
                  <button
                    key={problem.id}
                    className={`problem-list-item ${selectedCodingProblem.id === problem.id ? 'active' : ''}`}
                    onClick={() => openCodingPractice(problem)}
                  >
                    <span>
                      <strong>{problem.title}</strong>
                      <small>{problem.difficulty} · {problem.language || 'All languages'}</small>
                    </span>
                    <span>{codingResults.some(result => result.problemId === problem.id) ? '✓' : '›'}</span>
                  </button>
                ))}
              </div>
              {codingProblemsError && (
                <p className="form-error" role="alert">{codingProblemsError}</p>
              )}
              {codingProblemsLoading && (
                <p className="admin-empty-state">Loading coding problems…</p>
              )}
            </aside>

            <article className="problem-card">
              <div className="problem-heading">
                <div>
                  <span className={`difficulty-badge ${selectedCodingProblem.difficulty.toLowerCase()}`}>
                    {selectedCodingProblem.difficulty}
                  </span>
                  <h1>{selectedCodingProblem.title}</h1>
                </div>
                <button className="secondary-button" onClick={resetCode}>
                  Reset Code
                </button>
              </div>

              <p className="problem-description">{selectedCodingProblem.description}</p>

              <div className="examples-list">
                {selectedCodingProblem.examples.map((example, index) => (
                  <div className="example" key={index}>
                    <strong>Example {index + 1}</strong>
                    <code>Input: {example.input}</code>
                    <code>Output: {example.output}</code>
                  </div>
                ))}
              </div>
            </article>

            <article className="editor-card">
              <div className="editor-heading">
                <label htmlFor="coding-language">Language</label>
                <select
                  id="coding-language"
                  className="language-select"
                  value={codingLanguage}
                  onChange={event => changeCodingLanguage(event.target.value)}
                >
                  {getCodingSupportedLanguages(selectedCodingProblem).map(language => (
                    <option key={language} value={language}>{language}</option>
                  ))}
                </select>
                <span>Runs locally in browser</span>
              </div>
              <textarea
                className="code-editor"
                value={code}
                onChange={event => changeCode(event.target.value)}
                spellCheck="false"
                aria-label="Code editor"
              />
              {codeStatus === 'running' && (
                <p className="language-runner-notice" role="status">
                  Compiling and running {codingLanguage} in your browser. The first run may take longer while its runtime is cached.
                </p>
              )}
              <div className="editor-actions">
                <button className="secondary-button" onClick={() => runCode(false)} disabled={codeStatus === 'running'}>Run Code</button>
                <button className="primary-button" onClick={() => runCode(true)} disabled={codeStatus === 'running'}>Submit Solution ✓</button>
              </div>

              {codeError && (
                <div className="test-output failed" role="alert">
                  <strong>Unable to run solution</strong>
                  <pre>{codeError}</pre>
                </div>
              )}

              {codeRun && (
                <div className={`test-output ${codeStatus}`}>
                  <strong>{codeStatus === 'accepted' ? 'Accepted — all test cases passed!' : 'Test result'}</strong>
                  {codeRun.map(test => (
                    <div className="test-row" key={test.index}>
                      <span className={test.passed ? 'test-passed' : 'test-failed'}>
                        {test.passed ? '✓' : '✕'} Test {test.index}
                      </span>
                      {!test.passed && (
                        <code>
                          {typeof test.actual === 'string' ? test.actual : JSON.stringify(test.actual)}
                        </code>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </article>
          </section>
        )}

        {page === 'quiz' && questions.length > 0 && (
          <section className="content-card quiz-card">
            <div className="quiz-topline">
              <div>
                <span className="welcome-label">{selectedTechnology} · {selectedDifficulty} · Round {quizRound}</span>
                <h1>Knowledge Check</h1>
              </div>
              <div className={`timer ${timeLeft <= 20 ? 'timer-warning' : ''}`}>◷ {formatTime(timeLeft)}</div>
            </div>
            {quizError && (
              <div className="quiz-submit-error" role="alert">
                <p className="form-error">{quizError}</p>
                <button className="secondary-button" onClick={finishQuiz} disabled={quizSubmitting}>
                  Retry submission
                </button>
              </div>
            )}

            <div className="quiz-progress-label">
              <span>{answeredCount} of {questions.length} questions answered</span>
              <span>{quizProgressPercentage}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${quizProgressPercentage}%` }} />
            </div>

            <p className="quiz-instructions">All {questions.length} questions are listed below. Choose one answer for each.</p>

            <div className="quiz-questions">
              {questions.map((question, questionNumber) => (
                <article className="quiz-question" key={question.id}>
                  <div className="quiz-question-heading">
                    <span className="quiz-question-number">Question {questionNumber + 1}</span>
                    <h2 className="question-text">{question.question}</h2>
                  </div>
                  <div className="options-list">
                    {question.options.map((option, optionIndex) => (
                      <button
                        key={optionIndex}
                        type="button"
                        className={`option-button ${answers[questionNumber] === optionIndex ? 'selected' : ''}`}
                        onClick={() => setAnswers(previous => ({ ...previous, [questionNumber]: optionIndex }))}
                        disabled={quizSubmitting}
                        aria-pressed={answers[questionNumber] === optionIndex}
                      >
                        <span className="option-letter">{String.fromCharCode(65 + optionIndex)}</span>
                        <span className="option-text">{option}</span>
                      </button>
                    ))}
                  </div>
                </article>
              ))}
            </div>

            <div className="quiz-navigation">
              <button className="primary-button" onClick={finishQuiz} disabled={quizSubmitting}>
                {quizSubmitting ? 'Submitting…' : 'Submit Quiz ✓'}
              </button>
            </div>
            <p className="answered-count" role="status">{answeredCount} of {questions.length} questions answered</p>
          </section>
        )}

        {page === 'result' && lastScore && (
          <section className="content-card result-card">
            <div className="large-icon">{lastScore.passed ? '🎉' : '📘'}</div>
            <span className="welcome-label">{lastScore.passed ? 'ROUND PASSED' : 'KEEP PRACTICING'}</span>
            <h1>{lastScore.passed ? `Great work, ${currentUser?.name || 'learner'}!` : 'You can improve with practice.'}</h1>
            <p>
              {lastScore.passed
                ? `You passed Round ${lastScore.round} with ${lastScore.percentage}%.`
                : `You need at least ${QUIZ_PASS_PERCENTAGE}% to pass Round ${lastScore.round}. Review the questions and try again.`}
            </p>
            {quizError && <p className="form-error" role="alert">{quizError}</p>}
            <div className="score-circle">
              <strong>{lastScore.percentage}%</strong>
              <span>Your Score</span>
            </div>
            <div className="result-stats">
              <div><strong>{lastScore.score}</strong><span>Correct</span></div>
              <div><strong>{lastScore.total - lastScore.score}</strong><span>Incorrect</span></div>
              <div><strong>{lastScore.total}</strong><span>Total</span></div>
            </div>
            <div className="result-actions">
              {lastScore.passed && lastScore.round < QUIZ_ROUND_COUNT ? (
                <button
                  className="primary-button"
                  onClick={() => beginQuiz(selectedDifficulty, lastScore.round + 1)}
                  disabled={quizLoading}
                >
                  {quizLoading ? 'Loading questions…' : `Start Round ${lastScore.round + 1} →`}
                </button>
              ) : !lastScore.passed ? (
                <button
                  className="primary-button"
                  onClick={() => beginQuiz(selectedDifficulty, lastScore.round)}
                  disabled={quizLoading}
                >
                  {quizLoading ? 'Loading questions…' : `Try Round ${lastScore.round} Again`}
                </button>
              ) : (
                <button className="primary-button" onClick={() => setPage('dashboard')}>All rounds complete · Dashboard</button>
              )}
              <button className="secondary-button" onClick={() => setPage('results')}>View My Results</button>
            </div>
          </section>
        )}

        {page === 'results' && (
          <section className="content-card results-card">
            <span className="welcome-label">YOUR LEARNING PROGRESS</span>
            <h1>My Quiz Results</h1>
            <p>Review your previous quiz attempts.</p>

            {userResults.length === 0 ? (
              <div className="empty-state">
                <span>📚</span>
                <h2>No quizzes completed yet</h2>
                <p>Choose a technology and complete your first quiz.</p>
                <button className="primary-button" onClick={() => setPage('dashboard')}>Explore Technologies</button>
              </div>
            ) : (
              <div className="results-list">
                {userResults.map(result => (
                  <article className="result-row" key={result.id}>
                    <div>
                      <strong>{result.technology} · {result.difficulty} · Round {result.round || 1}</strong>
                      <small>{result.date}</small>
                    </div>
                    <span>{result.score}/{result.total}</span>
                    <strong className="result-percentage">{result.percentage}%</strong>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="home-footer">
        <p>CodeQuest © 2026 <span>♥</span></p>
        <p>Learn something new every day.</p>
        <small>Quiz results are saved in this browser.</small>
      </footer>
    </div>
  )
}

export default App











