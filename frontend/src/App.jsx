import React, { useEffect, useRef, useState } from 'react'
import {
  Compass,
  Sparkles,
  MessageCircle,
  ExternalLink,
  ArrowRight,
  ArrowLeft,
  Send,
  GraduationCap,
  Check,
  Clock,
  RotateCcw,
  Star,
  Map,
  Scale,
  Search,
  Database,
  ChevronDown,
  BarChart3,
  BookOpen,
} from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const DIMS = ['R', 'I', 'A', 'S', 'E', 'C']
const DIM_COLORS = {
  R: '#7692FF',
  I: '#4767DB',
  A: '#3A3A7B',
  S: '#161E38',
  E: '#A3B1E4',
  C: '#5c6584',
}

const EESH_SUBJECTS = ['Математик', 'Физик', 'Англи хэл', 'Нийгэм судлал', 'Биологи', 'Хими', 'Монгол хэл']

const INTERACTIVE_FIELDS = [
  {
    id: 'I',
    title: 'IT & Дата',
    sub: 'Програм, AI, Шинжлэх ухаан',
    color: '#4767DB',
    soft: '#eaeefe',
    group: 'Computer & Math',
    eesh: 'Математик · Физик',
    schools: ['МУИС', 'ШУТИС', 'СЭЗИС'],
    stats: { R: 55, I: 95, A: 60, S: 45, E: 50, C: 75 },
  },
  {
    id: 'A',
    title: 'Урлаг & Дизайн',
    sub: 'График, Медиа, Архитектур',
    color: '#3A3A7B',
    soft: '#ececf8',
    group: 'Arts, Media & Entertainment',
    eesh: 'Ур чадвар · Монгол хэл',
    schools: ['СУИС', 'СИТИ', 'ШУТИС'],
    stats: { R: 45, I: 60, A: 96, S: 65, E: 55, C: 40 },
  },
  {
    id: 'E',
    title: 'Бизнес & Санхүү',
    sub: 'Санхүү, Маркетинг, Менежмент',
    color: '#161E38',
    soft: '#e8ecf6',
    group: 'Business & Financial',
    eesh: 'Математик · Англи хэл',
    schools: ['СЭЗИС', 'МУИС', 'Мандах'],
    stats: { R: 35, I: 65, A: 50, S: 70, E: 95, C: 85 },
  },
  {
    id: 'S',
    title: 'Боловсрол & Нийгэм',
    sub: 'Багш, Сэтгэл судлал, Харилцаа',
    color: '#4767DB',
    soft: '#eaeefe',
    group: 'Education',
    eesh: 'Нийгэм судлал · Монгол хэл',
    schools: ['МУБИС', 'МУИС', 'ОТИС'],
    stats: { R: 35, I: 60, A: 70, S: 96, E: 65, C: 55 },
  },
  {
    id: 'R',
    title: 'Инженер & Техник',
    sub: 'Барилга, Эрчим хүч, Уул уурхай',
    color: '#3A3A7B',
    soft: '#ececf8',
    group: 'Architecture & Engineering',
    eesh: 'Математик · Физик',
    schools: ['ШУТИС', 'МГТИС', 'МУИС'],
    stats: { R: 94, I: 82, A: 50, S: 40, E: 50, C: 70 },
  },
  {
    id: 'C',
    title: 'Анагаах & Эрүүл мэнд',
    sub: 'Эмч, Эм зүй, Био-анагаах',
    color: '#161E38',
    soft: '#e8ecf6',
    group: 'Healthcare Practitioners',
    eesh: 'Биологи · Хими',
    schools: ['АШУҮИС', 'Этүгэн', 'МУИС'],
    stats: { R: 65, I: 90, A: 35, S: 88, E: 45, C: 75 },
  },
]

const RIASEC_GROUPS_GUIDE = [
  {
    code: 'I',
    tone: 'purple',
    bandClass: 'band-purple',
    title: 'Судлаач ба Шинжлэх ухаан',
    desc: 'Логик сэтгэлгээ, өгөгдөл шинжилгээ, код бичих болон судалгааны ажилд дуртай хүмүүс.',
    fields: [
      { label: 'IT & Програм', code: 'Computer & Math', riasec: 'I · C · R', short: 'Код, AI, систем бүтээх сэтгэлгээтэй шинжээч.' },
      { label: 'Шинжлэх ухаан', code: 'Science', riasec: 'I · R · S', short: 'Учир шалтгааныг судалж, баримтаар нотлогч.' },
      { label: 'Инженерчлэл', code: 'Architecture & Engineering', riasec: 'R · I · A', short: 'Бодит бүтэц, техник шийдэл зохион бүтээгч.' },
    ],
  },
  {
    code: 'A',
    tone: 'teal',
    bandClass: 'band-blue',
    title: 'Бүтээлч ба Нийгэм',
    desc: 'Уран сэтгэмж, дизайн, багшлах болон бусдад туслах харилцааны чадвар өндөртэй хүмүүс.',
    fields: [
      { label: 'Урлаг & Дизайн', code: 'Arts, Media & Entertainment', riasec: 'A · I · S', short: 'Гоо зүй, дүрслэл, шинэ санааг бүтээгч.' },
      { label: 'Боловсрол', code: 'Education', riasec: 'S · A · I', short: 'Бусдыг сургаж, чиглүүлж хөгжүүлэгч.' },
      { label: 'Нийгмийн ажил', code: 'Community & Social Service', riasec: 'S · E · A', short: 'Хүмүүсийг ойлгож, дэмжлэг үзүүлэгч.' },
    ],
  },
  {
    code: 'E',
    tone: 'blue',
    bandClass: 'band-cream',
    title: 'Удирдагч ба Бизнес',
    desc: 'Төсөл удирдах, санхүүгийн тооцоолол хийх, бизнес эхлүүлэх сонирхолтой хүмүүс.',
    fields: [
      { label: 'Бизнес & Санхүү', code: 'Business & Financial', riasec: 'C · E · I', short: 'Тооцоолол, хөрөнгө оруулалт, эдийн засагч.' },
      { label: 'Менежмент', code: 'Management', riasec: 'E · C · S', short: 'Багийг манлайлж, зорилгод хүргэгч.' },
      { label: 'Борлуулалт', code: 'Sales', riasec: 'E · S · A', short: 'Харилцаа тогтоож, үнэ цэнэ хүргэгч.' },
    ],
  },
  {
    code: 'R',
    tone: 'amber',
    bandClass: 'band-white',
    title: 'Бодит ба Эрүүл мэнд',
    desc: 'Эмнэлзүй, практик техник, байгаль орчин болон эрх зүйн тодорхой чиглэлд дуртай хүмүүс.',
    fields: [
      { label: 'Анагаах ухаан', code: 'Healthcare Practitioners', riasec: 'I · S · R', short: 'Хүний эрүүл мэндийг хамгаалах эмч, судлаач.' },
      { label: 'Хууль & Аюулгүй', code: 'Protective Service', riasec: 'E · C · R', short: 'Шударга ёс, дүрэм журмыг сахиулагч.' },
      { label: 'ХАА & Байгаль', code: 'Farming & Fishing', riasec: 'R · I · C', short: 'Байгаль орчин, хөдөө аж ахуйн бүтээгч.' },
    ],
  },
]

const formatCleanText = (text) =>
  (text || '')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/^\s*\*\s+/gm, '• ')
    .replace(/\*/g, '')

function RiasecRadar({ stats, activeDim }) {
  const cx = 130
  const cy = 120
  const rMax = 84
  const angles = DIMS.map((_, i) => (-90 + i * 60) * (Math.PI / 180))

  const getPoint = (valPct, idx) => {
    const r = (valPct / 100) * rMax
    return [cx + r * Math.cos(angles[idx]), cy + r * Math.sin(angles[idx])]
  }

  const polyPoints = DIMS.map((d, i) => getPoint(stats[d] || 50, i).join(',')).join(' ')

  return (
    <svg viewBox="0 0 260 245" style={{ width: '100%', maxWidth: 260, display: 'block', margin: '0 auto' }}>
      {[0.33, 0.66, 1].map((scale, sIdx) => {
        const ring = DIMS.map((_, i) => getPoint(scale * 100, i).join(',')).join(' ')
        return (
          <polygon
            key={sIdx}
            points={ring}
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1"
          />
        )
      })}
      {DIMS.map((d, i) => {
        const [x, y] = getPoint(100, i)
        const [lx, ly] = getPoint(122, i)
        return (
          <g key={d}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
            <text
              x={lx}
              y={ly + 4}
              textAnchor="middle"
              fill={d === activeDim ? '#A3B1E4' : 'rgba(255,255,255,0.78)'}
              fontSize="12"
              fontWeight={d === activeDim ? '900' : '600'}
            >
              {d}
            </text>
          </g>
        )
      })}
      <polygon
        points={polyPoints}
        fill="rgba(118, 146, 255, 0.38)"
        stroke="#A3B1E4"
        strokeWidth="2.5"
      />
      {DIMS.map((d, i) => {
        const [px, py] = getPoint(stats[d] || 50, i)
        return (
          <circle
            key={d}
            cx={px}
            cy={py}
            r={d === activeDim ? 5.5 : 3.5}
            fill={d === activeDim ? '#ffffff' : '#A3B1E4'}
          />
        )
      })}
    </svg>
  )
}

export default function App() {
  const [step, setStep] = useState('landing') // 'landing' | 'quiz' | 'results' | 'types' | 'universities' | 'advisor' | 'about'
  const [menuOpen, setMenuOpen] = useState(false)
  const [selectedFieldGroup, setSelectedFieldGroup] = useState('')
  const [activeFieldIdx, setActiveFieldIdx] = useState(0)
  const [groupedPrograms, setGroupedPrograms] = useState([])
  const [quizData, setQuizData] = useState(null)
  const [sectionIdx, setSectionIdx] = useState(0)
  const [answers, setAnswers] = useState({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [prediction, setPrediction] = useState(null)

  // 1. Program filter & EESH state
  const [programs, setPrograms] = useState([])
  const [programsTotal, setProgramsTotal] = useState(0)
  const [programsPage, setProgramsPage] = useState(1)
  const PROGRAMS_PAGE_SIZE = 12
  const [ownershipFilter, setOwnershipFilter] = useState('Бүгд')
  const [cityFilter, setCityFilter] = useState('Бүгд')
  const [searchText, setSearchText] = useState('')
  const [eeshScores, setEeshScores] = useState({})
  const [showEeshPanel, setShowEeshPanel] = useState(false)

  // 2. Side-by-side comparison state (max 3)
  const [compareList, setCompareList] = useState([])

  // 3. AI Roadmap state
  const [roadmap, setRoadmap] = useState(null)
  const [roadmapLoading, setRoadmapLoading] = useState(false)

  // 4. Stats & Research submission state
  const [stats, setStats] = useState(null)
  const [actualMajor, setActualMajor] = useState('')
  const [isAdult, setIsAdult] = useState(false)
  const [submittedSample, setSubmittedSample] = useState(false)

  // Chat state
  const [messages, setMessages] = useState([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)

  const questionRefs = useRef({})
  const chatSectionRef = useRef(null)
  const roadmapRef = useRef(null)

  useEffect(() => {
    fetch(`${API_URL}/questions`)
      .then((r) => r.json())
      .then((data) => setQuizData(data))
      .catch(() =>
        setError('Backend сервертэй холбогдож чадсангүй. FastAPI (port 8000) асаалттай эсэхийг шалгаарай.')
      )
    fetch(`${API_URL}/stats`)
      .then((r) => r.json())
      .then((d) => setStats(d))
      .catch(() => {})
  }, [])

  const fetchFilteredPrograms = async (groupsOverride = null, pageOverride = 1) => {
    setProgramsPage(pageOverride)
    const groups =
      groupsOverride !== null
        ? groupsOverride
        : selectedFieldGroup
        ? [selectedFieldGroup]
        : prediction?.all_top_5?.map((c) => c.career_group) ?? []
    const cleanEesh = {}
    Object.entries(eeshScores).forEach(([k, v]) => {
      const num = parseInt(v, 10)
      if (!Number.isNaN(num) && num > 0) cleanEesh[k] = num
    })
    try {
      const res = await fetch(`${API_URL}/programs/filter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          career_groups: groups,
          eesh_scores: cleanEesh,
          ownership: ownershipFilter,
          city: cityFilter,
          search: searchText,
          limit: PROGRAMS_PAGE_SIZE,
          offset: (pageOverride - 1) * PROGRAMS_PAGE_SIZE,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        setPrograms(data.programs || [])
        setProgramsTotal(data.total || 0)
      }
    } catch {
      // ignore transient error
    }
  }

  useEffect(() => {
    if (step === 'results' || step === 'universities') {
      fetchFilteredPrograms()
    }
  }, [step, ownershipFilter, cityFilter, selectedFieldGroup])

  useEffect(() => {
    if (step === 'landing') {
      const grp = INTERACTIVE_FIELDS[activeFieldIdx].group
      fetch(`${API_URL}/programs/grouped?career_group=${encodeURIComponent(grp)}&limit=9`)
        .then((r) => r.json())
        .then((d) => setGroupedPrograms(d.items || []))
        .catch(() => setGroupedPrograms([]))
    }
  }, [step, activeFieldIdx])

  const currentDim = DIMS[sectionIdx]
  const currentQuestions = quizData
    ? quizData.questions.filter((q) => q.dimension === currentDim)
    : []

  const answeredCount = Object.keys(answers).length
  const totalCount = quizData ? quizData.questions.length : 48
  const progressPct = Math.round((answeredCount / totalCount) * 100)
  const sectionComplete =
    currentQuestions.length > 0 && currentQuestions.every((q) => answers[q.id] !== undefined)

  const handleSelect = (qid, val, indexInSection) => {
    setAnswers((prev) => ({ ...prev, [qid]: val }))
    const nextQ = currentQuestions[indexInSection + 1]
    if (nextQ && questionRefs.current[nextQ.id]) {
      setTimeout(() => {
        questionRefs.current[nextQ.id]?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        })
      }, 120)
    }
  }

  const fillDemoAnswers = () => {
    if (!quizData) return
    const demo = {}
    quizData.questions.forEach((q) => {
      if (q.dimension === 'I') demo[q.id] = 5
      else if (q.dimension === 'A') demo[q.id] = 4
      else if (q.dimension === 'C') demo[q.id] = 4
      else demo[q.id] = 2 + (q.id % 2)
    })
    setAnswers(demo)
    setSectionIdx(5)
  }

  const submitQuiz = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`${API_URL}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      })
      if (!res.ok) throw new Error('Таамаглал хийхэд алдаа гарлаа')
      const data = await res.json()
      setPrediction(data)
      setRoadmap(null)
      setSubmittedSample(false)
      setMessages([
        {
          role: 'bot',
          content: `Сайн байна уу! Таны сорилын үр дүнгээр "${data.archetype}" хэв шинж давамгайлж, "${data.top_careers[0]?.career_group_mn}" чиглэл хамгийн өндөр (${data.top_careers[0]?.probability}%) тохирлоо.\n\nДээрх хөтөлбөрүүдээс сонирхсоноо харьцуулах, замын зураг үүсгэх эсвэл надаас элсэлтийн мэдээллийг асуугаарай!`,
          sources: [],
        },
      ])
      setStep('results')
      await fetchFilteredPrograms(data.all_top_5?.map((c) => c.career_group))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const toggleCompare = (prog) => {
    setCompareList((prev) => {
      const exists = prev.some((p) => p.id === prog.id)
      if (exists) return prev.filter((p) => p.id !== prog.id)
      if (prev.length >= 3) return [...prev.slice(1), prog]
      return [...prev, prog]
    })
  }

  const handleGenerateRoadmap = async (prog = null) => {
    setRoadmapLoading(true)
    if (roadmapRef.current) {
      roadmapRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
    try {
      const res = await fetch(`${API_URL}/roadmap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          career_group_mn: prediction?.top_careers?.[0]?.career_group_mn || 'IT, Програм хангамж',
          program_name: prog?.program_name || null,
          school: prog?.school || null,
          riasec_scores: prediction?.riasec_5 || null,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        setRoadmap(data)
      }
    } finally {
      setRoadmapLoading(false)
    }
  }

  const handleSaveSubmission = async (e) => {
    e.preventDefault()
    if (!prediction || !isAdult) return
    const res = await fetch(`${API_URL}/submissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        riasec_5: prediction.riasec_5,
        holland_code: prediction.holland_code,
        predicted_group: prediction.top_careers?.[0]?.career_group || 'Other',
        actual_major_or_interest: actualMajor,
        is_adult_18_plus: isAdult,
      }),
    })
    if (res.ok) {
      const d = await res.json()
      setSubmittedSample(true)
      setStats((prev) => ({ ...(prev || {}), total_submissions: d.total_submissions }))
    }
  }

  const sendChat = async (textOverride, scrollToChat = false) => {
    const text = (textOverride ?? chatInput).trim()
    if (!text || chatLoading) return
    if (scrollToChat && chatSectionRef.current) {
      chatSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
    setChatInput('')
    setMessages((prev) => [...prev, { role: 'user', content: text }])
    setChatLoading(true)

    try {
      const res = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          riasec_scores: prediction?.riasec_5 || null,
          top_careers: prediction?.top_careers?.map((c) => c.career_group_mn) || null,
          top_k: 5,
        }),
      })
      if (!res.ok) throw new Error('Чатбот хариулахад алдаа гарлаа')
      const data = await res.json()
      setMessages((prev) => [
        ...prev,
        { role: 'bot', content: data.answer, sources: data.sources || [] },
      ])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'bot', content: `Уучлаарай, алдаа гарлаа: ${err.message}`, sources: [] },
      ])
    } finally {
      setChatLoading(false)
    }
  }

  const openChatOnly = () => {
    if (messages.length === 0) {
      setMessages([
        {
          role: 'bot',
          content:
            'Сайн байна уу! Би Монголын 13+ их, дээд сургуулийн 660 хөтөлбөр, элсэлтийн журам, ЭЕШ-ын босго онооны талаар бодит эх сурвалжтайгаар зөвлөдөг Мөрөөдлийн Хөтөч байна.',
          sources: [],
        },
      ])
    }
    setMenuOpen(false)
    setStep('advisor')
  }

  const navigateTo = (targetStep) => {
    setMenuOpen(false)
    setStep(targetStep)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div>
      {/* Top Navbar (16Personalities multi-page + mega-dropdown style) */}
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand" onClick={() => navigateTo('landing')}>
            <div className="brand-dot" style={{ background: 'transparent', padding: 0 }}>
              <img src="/logo.svg" alt="Мөрөөдлийн Хөтөч" style={{ width: 34, height: 34, display: 'block' }} />
            </div>
            <span>Мөрөөдлийн Хөтөч</span>
          </div>

          <nav className="nav-links">
            <div className="nav-item">
              <button
                className={`nav-btn ${step === 'quiz' ? 'active' : ''}`}
                onClick={() => navigateTo('quiz')}
              >
                Мэргэжлийн сорил
              </button>
            </div>

            <div
              className="nav-item"
              onMouseEnter={() => setMenuOpen(true)}
              onMouseLeave={() => setMenuOpen(false)}
            >
              <button
                className={`nav-btn ${step === 'types' ? 'active' : ''}`}
                onClick={() => navigateTo('types')}
              >
                Хэв шинж & Чиглэл <ChevronDown size={15} />
              </button>

              {menuOpen && (
                <div className="mega-menu">
                  {RIASEC_GROUPS_GUIDE.map((grp) => (
                    <div key={grp.code} className="mega-group">
                      <div className="mega-group-title">{grp.title}</div>
                      <div className="mega-pills">
                        {grp.fields.map((f) => (
                          <button
                            key={f.code}
                            className={`mega-pill ${grp.tone}`}
                            onClick={() => {
                              setSelectedFieldGroup(f.code)
                              navigateTo('universities')
                            }}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="nav-item">
              <button
                className={`nav-btn ${step === 'universities' ? 'active' : ''}`}
                onClick={() => {
                  setSelectedFieldGroup('')
                  navigateTo('universities')
                }}
              >
                Их сургуулиуд
              </button>
            </div>

            <div className="nav-item">
              <button
                className={`nav-btn ${step === 'advisor' ? 'active' : ''}`}
                onClick={openChatOnly}
              >
                AI Зөвлөх
              </button>
            </div>

            <div className="nav-item">
              <button
                className={`nav-btn ${step === 'about' ? 'active' : ''}`}
                onClick={() => navigateTo('about')}
              >
                Төслийн тухай
              </button>
            </div>
          </nav>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {prediction ? (
              <button
                className="btn btn-teal btn-sm"
                style={{ borderRadius: 999, padding: '8px 16px' }}
                onClick={() => navigateTo('results')}
              >
                Миний үр дүн ({prediction.holland_code})
              </button>
            ) : (
              <button
                className="btn btn-teal btn-sm"
                style={{ borderRadius: 999, padding: '8px 16px' }}
                onClick={() => navigateTo('quiz')}
              >
                Сорил өгөх
              </button>
            )}
          </div>
        </div>
      </header>

      {error && (
        <div style={{ maxWidth: 800, margin: '16px auto 0', padding: '0 16px' }}>
          <div
            className="card"
            style={{ background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}
          >
            {error}
          </div>
        </div>
      )}

      {/* LANDING (SpecialtyCoffee-inspired: minimal text, visual, interactive scroll) */}
      {step === 'landing' && (
        <div>
          <section className="ed-hero">
            <div>
              <div className="ed-kicker">
                <Sparkles size={14} /> AI МЭРГЭЖЛИЙН ЧИГ БАРИМЖАА
              </div>
              <h1>
                Ирээдүйн мэргэжлээ <span>ухаалгаар</span> сонго.
              </h1>
              <p className="ed-sub">
                48 асуулттай RIASEC сорил, ML таамаглал болон Монголын 13 их сургуулийн 660
                хөтөлбөрийг нэг дор.
              </p>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <button
                  className="btn btn-teal"
                  disabled={!quizData}
                  onClick={() => navigateTo('quiz')}
                >
                  Сорил эхлүүлэх <ArrowRight size={18} />
                </button>
                <button className="btn btn-ghost" onClick={() => navigateTo('universities')}>
                  Хөтөлбөрүүд шүүх
                </button>
              </div>
            </div>

            {/* Visual Interactive Radar Preview Card */}
            <div className="ed-visual-orb">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: '0.76rem', fontWeight: 700, opacity: 0.85, letterSpacing: '0.06em' }}>
                  RIASEC ПРОФАЙЛ
                </span>
                <span
                  style={{
                    background: '#A3B1E4',
                    color: '#161E38',
                    padding: '4px 10px',
                    borderRadius: 999,
                    fontSize: '0.74rem',
                    fontWeight: 800,
                  }}
                >
                  {INTERACTIVE_FIELDS[activeFieldIdx].title}
                </span>
              </div>

              <RiasecRadar
                stats={INTERACTIVE_FIELDS[activeFieldIdx].stats}
                activeDim={INTERACTIVE_FIELDS[activeFieldIdx].id}
              />
            </div>
          </section>

          {/* Visual Big Numbers Strip */}
          <section className="ed-stat-strip">
            <div className="ed-stat-box">
              <div className="ed-stat-num">48</div>
              <div className="ed-stat-lbl">RIASEC асуулт</div>
            </div>
            <div className="ed-stat-box">
              <div className="ed-stat-num" style={{ color: 'var(--teal)' }}>660</div>
              <div className="ed-stat-lbl">Бодит хөтөлбөр</div>
            </div>
            <div className="ed-stat-box">
              <div className="ed-stat-num" style={{ color: 'var(--blue)' }}>13+</div>
              <div className="ed-stat-lbl">Монгол их сургууль</div>
            </div>
            <div className="ed-stat-box">
              <div className="ed-stat-num">923</div>
              <div className="ed-stat-lbl">O*NET профайл</div>
            </div>
          </section>

          {/* Interactive Career Explorer Showcase */}
          <section className="ed-explorer">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h2 className="ce-section-title" style={{ fontSize: '1.65rem' }}>
                  Чиглэлүүдээ дарж сонирхоод үз
                </h2>
                <p className="ce-section-sub" style={{ marginBottom: 0 }}>
                  Салбар бүрийн онцлог, шаардах ЭЕШ болон гол сургуулиудыг шууд харна уу
                </p>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => navigateTo('types')}>
                Бүх чиглэлүүд <ArrowRight size={14} />
              </button>
            </div>

            <div className="ed-cards-grid">
              {INTERACTIVE_FIELDS.map((f, idx) => (
                <button
                  key={f.id}
                  type="button"
                  className={`ed-field-card ${activeFieldIdx === idx ? 'active' : ''}`}
                  onClick={() => setActiveFieldIdx(idx)}
                >
                  <div
                    className="ed-field-icon"
                    style={{
                      background: activeFieldIdx === idx ? '#4767DB' : f.soft,
                      color: activeFieldIdx === idx ? '#ffffff' : f.color,
                    }}
                  >
                    {f.id}
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1.02rem' }}>{f.title}</div>
                    <div className="ed-field-sub">{f.sub}</div>
                  </div>
                </button>
              ))}
            </div>

            {/* Interactive Spotlight Details (Program -> Universities) */}
            {(() => {
              const cur = INTERACTIVE_FIELDS[activeFieldIdx]
              return (
                <div className="ed-spotlight">
                  <div className="ed-spotlight-top">
                    <div>
                      <span className="step-badge" style={{ background: cur.soft, color: cur.color }}>
                        {cur.id} ТӨРӨЛ · {cur.group}
                      </span>
                      <h3 style={{ margin: '4px 0 4px', fontSize: '1.45rem' }}>{cur.title}</h3>
                      <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.92rem' }}>
                        {cur.sub} · Гол ЭЕШ: <strong>{cur.eesh}</strong>
                      </p>
                    </div>

                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <button
                        className="btn btn-ghost"
                        onClick={() => {
                          setSelectedFieldGroup(cur.group)
                          navigateTo('universities')
                        }}
                      >
                        Бүх хөтөлбөрийг шүүх <ArrowRight size={16} />
                      </button>
                      <button className="btn btn-teal" onClick={() => navigateTo('quiz')}>
                        Сорил өгөх
                      </button>
                    </div>
                  </div>

                  <div className="ed-grouped-grid">
                    {groupedPrograms.map((item) => (
                      <div key={item.program_name} className="ed-grouped-row">
                        <div className="ed-grouped-name">{item.program_name}</div>
                        <div className="ed-school-pills">
                          {item.schools.map((sc) => (
                            <button
                              key={sc.school}
                              type="button"
                              className="ed-school-pill"
                              title={`Босго: ${sc.min_score || '—'}`}
                              onClick={() => {
                                openChatOnly()
                                sendChat(
                                  `${sc.school}-ийн "${item.program_name}" хөтөлбөрийн элсэлтийн журам, ЭЕШ ба босго оноог хэлж өгөөч?`
                                )
                              }}
                            >
                              {sc.school} {sc.min_score ? `(${sc.min_score}+)` : ''}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })()}
          </section>
        </div>
      )}

      {/* DEDICATED PAGE: 16Personalities-style Personality & Career Types */}
      {step === 'types' && (
        <div>
          <section className="pt-hero">
            <h1>Мэргэжлийн Хэв Шинж ба Чиглэлүүд</h1>
            <p>
              Өөрт ойр санагдах хэв шинж дээр дараад Монголын их сургуулиудын холбогдох
              хөтөлбөрүүдийг шууд хараарай.
            </p>
          </section>

          {RIASEC_GROUPS_GUIDE.map((grp, gIdx) => (
            <section key={grp.code} className={`pt-band ${grp.bandClass}`}>
              <div className="pt-band-inner">
                <h2 className="pt-band-title">{grp.title}</h2>
                <div className="pt-cards-row">
                  {grp.fields.map((f, fIdx) => {
                    const colors = ['#3A3A7B', '#4767DB', '#7692FF']
                    const c = colors[(gIdx + fIdx) % colors.length]
                    return (
                      <button
                        key={f.code}
                        type="button"
                        className="pt-card"
                        onClick={() => {
                          setSelectedFieldGroup(f.code)
                          navigateTo('universities')
                        }}
                      >
                        <div className="pt-avatar">
                          <svg viewBox="0 0 80 80" width="68" height="68" fill="none">
                            <circle cx="40" cy="40" r="32" fill={c} fillOpacity="0.12" />
                            <path
                              d="M40 16 C42 26 46 30 56 32 C46 34 42 38 40 48 C38 38 34 34 24 32 C34 30 38 26 40 16 Z"
                              fill={c}
                            />
                            <circle cx="40" cy="58" r="7" fill={c} fillOpacity="0.7" />
                          </svg>
                        </div>
                        <h3 className="pt-card-title">{f.label}</h3>
                        <div className="pt-card-code">{f.riasec}</div>
                        <p className="pt-card-sub">{f.short}</p>
                      </button>
                    )
                  })}
                </div>
              </div>
            </section>
          ))}
        </div>
      )}

      {/* DEDICATED PAGE: UNIVERSITIES & 660 PROGRAMS (Clean, airy, 16Personalities-matching layout) */}
      {step === 'universities' && (
        <div>
          <section className="pt-hero">
            <h1>Монголын Их, Дээд Сургуулиуд</h1>
            <p>
              {selectedFieldGroup
                ? `Сонгосон чиглэл: ${selectedFieldGroup} · `
                : ''}
              Нийт {stats?.schools_count || 13} сургуулийн {stats?.programs_count || 660} хөтөлбөрөөс
              өөрт тохирохыг нь шүүж, харьцуулаарай.
            </p>
          </section>

          <div className="ce-section" style={{ marginTop: 32 }}>
            <div className="uni-toolbar">
              <div className="filter-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 220 }}>
                  <Search size={16} color="#5c6584" />
                  <input
                    className="filter-input"
                    style={{ width: '100%', border: 'none', background: 'transparent', padding: '6px 4px' }}
                    placeholder="Сургууль эсвэл хөтөлбөр хайх (ж.нь МУИС, програм)..."
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && fetchFilteredPrograms()}
                  />
                </div>
                <select
                  className="filter-select"
                  value={ownershipFilter}
                  onChange={(e) => setOwnershipFilter(e.target.value)}
                >
                  <option value="Бүгд">Өмч: Бүгд</option>
                  <option value="Төрийн өмчит">Төрийн өмчит</option>
                  <option value="Хувийн">Хувийн</option>
                </select>
                <select
                  className="filter-select"
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                >
                  <option value="Бүгд">Байршил: Бүгд</option>
                  <option value="Улаанбаатар">Улаанбаатар</option>
                  <option value="Орон нутаг">Орон нутаг</option>
                </select>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowEeshPanel((v) => !v)}
                >
                  ЭЕШ оноо {showEeshPanel ? '▲' : '▾'}
                </button>
                <button
                  className="btn btn-teal btn-sm"
                  style={{ borderRadius: 10, padding: '9px 18px' }}
                  onClick={() => fetchFilteredPrograms()}
                >
                  Шүүх
                </button>
              </div>

              {showEeshPanel && (
                <div className="eesh-grid" style={{ paddingTop: 14, marginTop: 14, borderTop: '1px solid var(--border)' }}>
                  {EESH_SUBJECTS.map((sub) => (
                    <div key={sub} className="eesh-item">
                      <span>{sub}</span>
                      <input
                        type="number"
                        min="200"
                        max="800"
                        placeholder="Оноо"
                        value={eeshScores[sub] || ''}
                        onChange={(e) =>
                          setEeshScores((prev) => ({ ...prev, [sub]: e.target.value }))
                        }
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <span style={{ fontSize: '0.88rem', color: 'var(--muted)', fontWeight: 600 }}>
                Олдсон хөтөлбөр: <strong style={{ color: 'var(--text)' }}>{programsTotal}</strong>
              </span>
              {selectedFieldGroup && (
                <button className="uni-link-btn" onClick={() => setSelectedFieldGroup('')}>
                  Бүх чиглэлийг харах →
                </button>
              )}
            </div>

            <div className="uni-grid-clean">
              {programs.map((p) => {
                const isCompared = compareList.some((c) => c.id === p.id)
                const subSummary = (p.subjects || []).slice(0, 2).join(', ') || 'Ерөнхий'
                return (
                  <div key={p.id} className="uni-card-clean">
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                        <span className="uni-school-badge">{p.school}</span>
                        {p.eligible === true && <span className="elig-badge elig-yes">✓ Тэнцэнэ</span>}
                        {p.eligible === false && <span className="elig-badge elig-no">Оноо дутуу</span>}
                        {p.eligible === null && (
                          <span style={{ fontSize: '0.76rem', color: 'var(--muted)', fontWeight: 600 }}>
                            {p.ownership}
                          </span>
                        )}
                      </div>

                      <div style={{ fontWeight: 800, fontSize: '1.08rem', color: '#161E38', lineHeight: 1.35, marginBottom: 8 }}>
                        {p.program_name}
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                        Босго: <strong>{p.min_score ? `${p.min_score}+` : 'Шалгах'}</strong> · {subSummary}
                      </div>
                    </div>

                    <div className="uni-card-actions">
                      <button
                        className={`uni-link-btn ${isCompared ? 'active' : ''}`}
                        onClick={() => toggleCompare(p)}
                      >
                        <Scale size={14} /> {isCompared ? 'Сонгосон' : 'Харьцуулах'}
                      </button>
                      <button
                        className="uni-link-btn"
                        style={{ color: '#4767DB' }}
                        onClick={() => {
                          openChatOnly()
                          sendChat(`${p.school}-ийн "${p.program_name}" хөтөлбөрийн элсэлтийн журам, босго оноог тайлбарлаач?`)
                        }}
                      >
                        AI-аас асуух <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            {programsTotal > PROGRAMS_PAGE_SIZE && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 28, flexWrap: 'wrap' }}>
                <button
                  className="btn-secondary"
                  disabled={programsPage <= 1}
                  onClick={() => {
                    const nextP = Math.max(1, programsPage - 1)
                    fetchFilteredPrograms(null, nextP)
                    window.scrollTo({ top: 180, behavior: 'smooth' })
                  }}
                  style={{ padding: '8px 16px', opacity: programsPage <= 1 ? 0.45 : 1, cursor: programsPage <= 1 ? 'not-allowed' : 'pointer' }}
                >
                  ← Өмнөх
                </button>
                <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#161E38', padding: '0 8px' }}>
                  Хуудас {programsPage} / {Math.ceil(programsTotal / PROGRAMS_PAGE_SIZE)}
                </span>
                <button
                  className="btn-secondary"
                  disabled={programsPage >= Math.ceil(programsTotal / PROGRAMS_PAGE_SIZE)}
                  onClick={() => {
                    const maxP = Math.ceil(programsTotal / PROGRAMS_PAGE_SIZE)
                    const nextP = Math.min(maxP, programsPage + 1)
                    fetchFilteredPrograms(null, nextP)
                    window.scrollTo({ top: 180, behavior: 'smooth' })
                  }}
                  style={{ padding: '8px 16px', opacity: programsPage >= Math.ceil(programsTotal / PROGRAMS_PAGE_SIZE) ? 0.45 : 1, cursor: programsPage >= Math.ceil(programsTotal / PROGRAMS_PAGE_SIZE) ? 'not-allowed' : 'pointer' }}
                >
                  Дараах →
                </button>
              </div>
            )}

            {compareList.length > 0 && (
              <div className="compare-table-wrap" style={{ marginTop: 28 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', borderBottom: '1px solid var(--border)' }}>
                  <strong style={{ color: '#3A3A7B' }}>Хөтөлбөр харьцуулалт ({compareList.length}/3)</strong>
                  <button className="quick-btn" onClick={() => setCompareList([])} style={{ padding: '4px 10px' }}>Цэвэрлэх</button>
                </div>
                <table className="compare-table">
                  <tbody>
                    <tr><th>Сургууль</th>{compareList.map((c) => <td key={c.id}><strong>{c.school}</strong> ({c.city})</td>)}</tr>
                    <tr><th>Хөтөлбөр</th>{compareList.map((c) => <td key={c.id}>{c.program_name}</td>)}</tr>
                    <tr><th>Босго оноо</th>{compareList.map((c) => <td key={c.id}>{c.min_score ? `${c.min_score}+` : 'Албан сайтаас'}</td>)}</tr>
                    <tr><th>Шаардах ЭЕШ</th>{compareList.map((c) => <td key={c.id}>{(c.subjects || []).join(', ') || '—'}</td>)}</tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* DEDICATED PAGE: AI ADVISOR & ROADMAP */}
      {step === 'advisor' && (
        <div className="ce-section">
          <h1 className="ce-section-title" style={{ fontSize: '1.8rem' }}>
            Мөрөөдлийн Хөтөч AI — Зөвлөх & Замын Зураг
          </h1>
          <p className="ce-section-sub">
            Монголын их сургуулиудын албан ёсны баримт бичгээс эх сурвалжтай хариулт авч,
            өөрийн хөгжлийн замын зургаа үүсгээрэй.
          </p>

          <div className="chat-card" style={{ marginBottom: 24 }}>
            <div className="chat-messages">
              {messages.map((m, idx) => (
                <div key={idx} className={`msg ${m.role === 'user' ? 'msg-user' : 'msg-bot'}`}>
                  <div>{m.role === 'bot' ? formatCleanText(m.content) : m.content}</div>
                  {m.sources && m.sources.length > 0 && (
                    <div className="sources-wrap">
                      {m.sources.map((s, sIdx) => (
                        <a key={sIdx} href={s.source_url || '#'} target="_blank" rel="noreferrer" className="source-chip">
                          <span>[{sIdx + 1}] {s.school}</span>
                          <ExternalLink size={11} />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {chatLoading && <div className="msg msg-bot" style={{ opacity: 0.7 }}>Эх сурвалжуудаас хайж хариулт бэлдэж байна...</div>}
            </div>

            <div className="quick-prompts">
              {[
                'МУИС-ийн тооцоолсон оноог яаж боддог вэ?',
                'ШУТИС-ийн босго оноо ба IT хөтөлбөрүүд?',
                'АШУҮИС-ийн тэтгэлэг ба элсэлтийн шалгалт?',
                'СЭЗИС-ийн англи хэлний шаардлага?',
              ].map((q) => (
                <button key={q} className="quick-btn" onClick={() => sendChat(q)}>{q}</button>
              ))}
            </div>

            <form className="chat-input-row" onSubmit={(e) => { e.preventDefault(); sendChat() }}>
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Их сургууль, хөтөлбөр, ЭЕШ-ын талаар асуугаарай..."
              />
              <button className="btn btn-teal" type="submit" style={{ padding: '12px 18px' }} disabled={chatLoading || !chatInput.trim()}>
                <Send size={17} />
              </button>
            </form>
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ margin: '0 0 4px' }}>AI Хөгжлийн Замын Зураг</h3>
                <div style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>
                  {roadmap ? `Сонгосон чиглэл: ${roadmap.target}` : '4 шатлалт хөгжлийн төлөвлөгөө үүсгэх'}
                </div>
              </div>
              <button className="btn btn-teal btn-sm" style={{ borderRadius: 999, padding: '10px 18px' }} disabled={roadmapLoading} onClick={() => handleGenerateRoadmap(null)}>
                <Map size={15} /> {roadmapLoading ? 'Үүсгэж байна...' : 'Замын зураг гаргах'}
              </button>
            </div>
            {roadmap && (
              <div className="roadmap-grid">
                {roadmap.steps.map((st, idx) => (
                  <div key={idx} className="roadmap-card">
                    <div style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--teal-dark)' }}>{st.step}</div>
                    <h4 style={{ margin: '6px 0 0' }}>{st.title}</h4>
                    <ul>{(st.items || []).map((it, i) => <li key={i}>{it}</li>)}</ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* DEDICATED PAGE: ABOUT, ML METRICS & ETHICS */}
      {step === 'about' && (
        <div className="ce-section">
          <h1 className="ce-section-title" style={{ fontSize: '1.9rem' }}>
            Төслийн тухай: Архитектур, Өгөгдөл ба Ёс зүй
          </h1>
          <p className="ce-section-sub">
            AI Changemakers 100x100 · 6-р баг (Түвшин C: ML + GenAI)
          </p>

          <div className="ce-match-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', marginBottom: 24 }}>
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <BarChart3 size={20} color="#4767DB" />
                <h3 style={{ margin: 0 }}>ML Загварын Үнэлгээ</h3>
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--muted)', lineHeight: 1.5 }}>
                O*NET (923 бодит мэргэжлийн RIASEC профайл, 21 салбар) дээр 3 загвар харьцуулсан:
              </p>
              <ul style={{ fontSize: '0.88rem', paddingLeft: 18, lineHeight: 1.7 }}>
                <li><strong>Random Forest (Шилдэг):</strong> Accuracy 61.1%, F1 60.0%</li>
                <li><strong>Logistic Regression:</strong> Accuracy 57.3%, F1 57.9%</li>
                <li><strong>MLP (Neural Net):</strong> Accuracy 53.5%, F1 47.2%</li>
              </ul>
            </div>

            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <BookOpen size={20} color="#4298b4" />
                <h3 style={{ margin: 0 }}>GenAI + RAG Шалгалт</h3>
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--muted)', lineHeight: 1.5 }}>
                Монголын 19 их сургуулийн болон албан ёсны 26 баримтаас 77 хэсэг (Gemini Embedding API) үүсгэсэн.
              </p>
              <ul style={{ fontSize: '0.88rem', paddingLeft: 18, lineHeight: 1.7 }}>
                <li><strong>20 тест асуултын шалгалт:</strong> 20/20 (100%) эх сурвалж оноолт</li>
                <li><strong>Хөтөлбөрийн сан:</strong> 13 сургуулийн 660 хөтөлбөр</li>
              </ul>
            </div>

            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <Database size={20} color="#88619a" />
                <h3 style={{ margin: 0 }}>Ёс зүй ба Хариуцлагатай AI</h3>
              </div>
              <ul style={{ fontSize: '0.88rem', paddingLeft: 18, lineHeight: 1.6, color: 'var(--muted)' }}>
                <li>Нэр, утас, регистрийн дугаар зэрэг хувийн мэдээлэл цуглуулдаггүй.</li>
                <li>Судалгааны түүврийг зөвхөн 18+ насны зөвшөөрлөөр хадгална.</li>
                <li>Гадаад өгөгдлийн bias-ийг Монголын албан ёсны эх сурвалжтай RAG-аар тэнцвэржүүлсэн.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* QUIZ */}
      {step === 'quiz' && quizData && (
        <div className="quiz-container">
          <div className="quiz-progress-box">
            <div className="progress-top">
              <span>
                {sectionIdx + 1}/6-р хэсэг: {quizData.dimensions[currentDim].mn} ({currentDim}) —{' '}
                {quizData.dimensions[currentDim].desc}
              </span>
              <span style={{ color: 'var(--teal-dark)' }}>{progressPct}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 8,
                fontSize: '0.8rem',
                color: 'var(--muted)',
              }}
            >
              <span>
                {answeredCount}/{totalCount} асуулт хариулсан
              </span>
              <button
                type="button"
                className="quick-btn"
                onClick={fillDemoAnswers}
                style={{ padding: '3px 10px', fontSize: '0.75rem' }}
              >
                Demo хариу бөглөх
              </button>
            </div>
          </div>

          {currentQuestions.map((q, idx) => {
            const selected = answers[q.id]
            return (
              <div
                key={q.id}
                ref={(el) => (questionRefs.current[q.id] = el)}
                className={`question-card ${selected ? 'answered' : ''}`}
              >
                <div className="question-title">
                  {q.id}. {q.text}
                </div>

                <div className="likert-row">
                  <span className="likert-label-left">Тохирохгүй</span>
                  <div className="circles-wrap">
                    {[1, 2, 3, 4, 5].map((val) => (
                      <button
                        key={val}
                        type="button"
                        aria-label={`${val}`}
                        className={`circle-btn circle-${val} ${selected === val ? 'active' : ''}`}
                        onClick={() => handleSelect(q.id, val, idx)}
                      >
                        {selected === val && <Check size={val === 3 ? 14 : 18} strokeWidth={3} />}
                      </button>
                    ))}
                  </div>
                  <span className="likert-label-right">Тохирно</span>
                </div>

                <div className="mobile-likert-labels">
                  <span style={{ color: 'var(--purple)' }}>Тохирохгүй</span>
                  <span style={{ color: 'var(--teal)' }}>Тохирно</span>
                </div>
              </div>
            )
          })}

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24 }}>
            <button
              className="btn btn-ghost"
              disabled={sectionIdx === 0}
              onClick={() => {
                setSectionIdx((i) => i - 1)
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            >
              <ArrowLeft size={17} /> Өмнөх хэсэг
            </button>

            {sectionIdx < 5 ? (
              <button
                className="btn btn-teal"
                disabled={!sectionComplete}
                onClick={() => {
                  setSectionIdx((i) => i + 1)
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
              >
                Дараагийн хэсэг <ArrowRight size={17} />
              </button>
            ) : (
              <button
                className="btn btn-teal"
                disabled={answeredCount < totalCount || loading}
                onClick={submitQuiz}
              >
                {loading ? 'Тооцоолж байна...' : 'Үр дүнгээ харах'} <Sparkles size={17} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* RESULTS */}
      {step === 'results' && (
        <div>
          {/* 1. Dark Gradient Hero */}
          {prediction && (
            <section className="ce-hero">
              <div className="ce-hero-inner">
                <div className="ce-eyebrow">ТАНЫ СОРИЛЫН ҮР ДҮН</div>
                <h1>
                  Танд <span className="highlight">{prediction.archetype}</span> хэв шинж давамгайлж
                  байна.
                </h1>
                <div className="ce-archetype-tile">
                  <div className="ce-tile-badge">{prediction.holland_code}</div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{prediction.archetype}</div>
                    <div style={{ fontSize: '0.84rem', opacity: 0.9 }}>
                      Хамгийн өндөр тохирол: {prediction.top_careers[0]?.career_group_mn} (
                      {prediction.top_careers[0]?.probability}%)
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 2. Career Matches Grid */}
          {prediction && (
            <section className="ce-section">
              <h2 className="ce-section-title">Танд хамгийн сайн тохирох мэргэжлийн чиглэлүүд</h2>
              <p className="ce-section-sub">
                O*NET бодит өгөгдөл дээр сургасан ML загварын таамагласан таны шилдэг чиглэлүүд
              </p>

              <div className="ce-match-grid">
                {prediction.all_top_5.slice(0, 4).map((c, idx) => (
                  <div key={idx} className={`ce-match-card tone-${idx % 4}`}>
                    <div>
                      <div className="ce-match-pill">
                        <Star size={13} fill="#ffffff" /> {c.probability}% тохирол
                      </div>
                      <h3>{c.career_group_mn}</h3>
                    </div>
                    <p>{c.career_group} чиглэлийн хөтөлбөрүүдтэй доор танилцаарай</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 3. EESH Filter + 660 Programs + Side-by-Side Comparison */}
          <section className="ce-section">
            <div className="ce-uni-box">
              <div style={{ marginBottom: 14 }}>
                <h2 className="ce-section-title" style={{ marginBottom: 4 }}>
                  ЭЕШ-ын оноогоор Монголын их сургуулийн хөтөлбөр шүүх
                </h2>
                <p className="ce-section-sub" style={{ marginBottom: 0 }}>
                  Нийт {stats?.schools_count || 13} сургуулийн {stats?.programs_count || 660}{' '}
                  хөтөлбөрөөс таны профайлд тохирох болон тэнцэх боломжтойг харуулж байна (Олдсон:{' '}
                  <strong>{programsTotal}</strong>)
                </p>
              </div>

              <div className="filter-panel">
                <div className="filter-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 200 }}>
                    <Search size={16} color="#6c7782" />
                    <input
                      className="filter-input"
                      style={{ width: '100%' }}
                      placeholder="Сургууль эсвэл хөтөлбөр хайх (ж.нь МУИС, програм)..."
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                    />
                  </div>
                  <select
                    className="filter-select"
                    value={ownershipFilter}
                    onChange={(e) => setOwnershipFilter(e.target.value)}
                  >
                    <option value="Бүгд">Өмч: Бүгд</option>
                    <option value="Төрийн өмчит">Төрийн өмчит</option>
                    <option value="Хувийн">Хувийн</option>
                  </select>
                  <select
                    className="filter-select"
                    value={cityFilter}
                    onChange={(e) => setCityFilter(e.target.value)}
                  >
                    <option value="Бүгд">Байршил: Бүгд</option>
                    <option value="Улаанбаатар">Улаанбаатар</option>
                    <option value="Орон нутаг">Орон нутаг</option>
                  </select>
                  <button
                    className="btn btn-teal btn-sm"
                    style={{ borderRadius: 10, padding: '9px 16px' }}
                    onClick={() => fetchFilteredPrograms()}
                  >
                    Шүүх
                  </button>
                </div>

                <div className="eesh-grid">
                  {EESH_SUBJECTS.map((sub) => (
                    <div key={sub} className="eesh-item">
                      <span>{sub} (ЭЕШ)</span>
                      <input
                        type="number"
                        min="200"
                        max="800"
                        placeholder="ж.нь 600"
                        value={eeshScores[sub] || ''}
                        onChange={(e) =>
                          setEeshScores((prev) => ({ ...prev, [sub]: e.target.value }))
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="ce-uni-grid">
                {programs.map((p) => {
                  const isCompared = compareList.some((c) => c.id === p.id)
                  return (
                    <div key={p.id} className="ce-uni-card">
                      <div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            marginBottom: 4,
                          }}
                        >
                          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--teal-dark)' }}>
                            {p.school} · {p.ownership}
                          </span>
                          {p.eligible === true && (
                            <span className="elig-badge elig-yes">✓ Тэнцэнэ</span>
                          )}
                          {p.eligible === false && (
                            <span className="elig-badge elig-no">Оноо/хичээл дутуу</span>
                          )}
                        </div>
                        <div style={{ fontWeight: 800, fontSize: '1rem', marginBottom: 4 }}>
                          {p.program_name}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                          {p.career_group_mn} · Босго: {p.min_score ? `${p.min_score}+` : 'Шалгах'}
                        </div>
                        <div className="ce-uni-tags">
                          {(p.subjects || []).slice(0, 4).map((s) => (
                            <span key={s} className="ce-uni-tag">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{
                            borderColor: isCompared ? 'var(--teal)' : undefined,
                            background: isCompared ? 'var(--teal-soft)' : undefined,
                          }}
                          onClick={() => toggleCompare(p)}
                        >
                          <Scale size={13} /> {isCompared ? 'Сонгосон' : 'Харьцуулах'}
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleGenerateRoadmap(p)}
                        >
                          <Map size={13} /> Замын зураг
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() =>
                            sendChat(
                              `${p.school}-ийн "${p.program_name}" хөтөлбөрийн элсэлтийн журам, босго оноо болон онцлогийг тайлбарлаач?`,
                              true
                            )
                          }
                        >
                          <MessageCircle size={13} /> Асуух
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Side-by-side Comparison Table */}
              {compareList.length > 0 && (
                <div className="compare-table-wrap">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '12px 16px',
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    <strong>Хөтөлбөр харьцуулалт ({compareList.length}/3)</strong>
                    <button
                      className="quick-btn"
                      onClick={() => setCompareList([])}
                      style={{ padding: '4px 10px' }}
                    >
                      Цэвэрлэх
                    </button>
                  </div>
                  <table className="compare-table">
                    <tbody>
                      <tr>
                        <th>Сургууль</th>
                        {compareList.map((c) => (
                          <td key={c.id}>
                            <strong>{c.school}</strong> ({c.city})
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <th>Хөтөлбөр</th>
                        {compareList.map((c) => (
                          <td key={c.id}>{c.program_name}</td>
                        ))}
                      </tr>
                      <tr>
                        <th>Өмч</th>
                        {compareList.map((c) => (
                          <td key={c.id}>{c.ownership}</td>
                        ))}
                      </tr>
                      <tr>
                        <th>Босго оноо</th>
                        {compareList.map((c) => (
                          <td key={c.id}>{c.min_score ? `${c.min_score}+` : 'Албан сайтаас'}</td>
                        ))}
                      </tr>
                      <tr>
                        <th>Шаардах ЭЕШ</th>
                        {compareList.map((c) => (
                          <td key={c.id}>{(c.subjects || []).join(', ') || '—'}</td>
                        ))}
                      </tr>
                      <tr>
                        <th>Таны тэнцэл</th>
                        {compareList.map((c) => (
                          <td key={c.id}>
                            {c.eligible === true
                              ? '✓ Тэнцэнэ'
                              : c.eligible === false
                              ? 'Оноо/хичээл дутуу'
                              : 'ЭЕШ оноо оруулна уу'}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          {/* 4. AI Career Roadmap */}
          <section className="ce-section" ref={roadmapRef}>
            <div className="card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <div>
                  <h2 className="ce-section-title" style={{ marginBottom: 4 }}>
                    Хувь хүнд зориулсан Хөгжлийн Замын Зураг (AI Roadmap)
                  </h2>
                  <p className="ce-section-sub" style={{ marginBottom: 0 }}>
                    {roadmap
                      ? `Сонгосон чиглэл: ${roadmap.target}`
                      : 'Дээрх хөтөлбөрүүдээс "Замын зураг" дарах эсвэл товчоор ерөнхий төлөвлөгөө үүсгэнэ үү'}
                  </p>
                </div>
                <button
                  className="btn btn-teal btn-sm"
                  style={{ borderRadius: 999, padding: '10px 18px' }}
                  disabled={roadmapLoading}
                  onClick={() => handleGenerateRoadmap(null)}
                >
                  <Map size={15} /> {roadmapLoading ? 'Үүсгэж байна...' : 'Миний замын зургийг гаргах'}
                </button>
              </div>

              {roadmap && (
                <div className="roadmap-grid">
                  {roadmap.steps.map((st, idx) => (
                    <div key={idx} className="roadmap-card">
                      <div style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--teal-dark)' }}>
                        {st.step}
                      </div>
                      <h4 style={{ margin: '6px 0 0' }}>{st.title}</h4>
                      <ul>
                        {(st.items || []).map((it, i) => (
                          <li key={i}>{it}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* 5. Personality Explained (RIASEC 6-axis) */}
          {prediction && (
            <section className="ce-section">
              <div className="ce-explained-grid">
                <div>
                  <h2 className="ce-section-title">Таны сонирхол, хэв шинжийн тайлан</h2>
                  <p className="ce-section-sub">
                    Жон Холландын RIASEC 6 тэнхлэгээр таны давуу тал болон сонирхлын хувийг харуулж
                    байна.
                  </p>
                </div>

                <div className="card">
                  {DIMS.map((d) => {
                    const val = prediction.riasec_5[d] || 0
                    const pct = Math.round((val / 5) * 100)
                    const label = quizData?.dimensions?.[d]?.mn || d
                    return (
                      <div key={d} className="trait-row">
                        <div className="trait-header">
                          <span>
                            {label} ({d}) — {quizData?.dimensions?.[d]?.desc}
                          </span>
                          <span style={{ color: DIM_COLORS[d] }}>{pct}%</span>
                        </div>
                        <div className="trait-track">
                          <div
                            className="trait-fill"
                            style={{ width: `${pct}%`, background: DIM_COLORS[d] }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </section>
          )}

          {/* 6. Interactive RAG Chatbot */}
          <section className="ce-section" ref={chatSectionRef}>
            <div className="chat-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <MessageCircle size={22} color="#4767DB" />
                <div>
                  <h3 style={{ margin: 0 }}>Мөрөөдлийн Хөтөч AI — Эх сурвалжтай зөвлөх</h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                    Албан ёсны их сургуулийн журам болон 19+ сургуулийн мэдээллээс хариулна
                  </div>
                </div>
              </div>

              <div className="chat-messages">
                {messages.map((m, idx) => (
                  <div key={idx} className={`msg ${m.role === 'user' ? 'msg-user' : 'msg-bot'}`}>
                    <div>{m.role === 'bot' ? formatCleanText(m.content) : m.content}</div>
                    {m.sources && m.sources.length > 0 && (
                      <div className="sources-wrap">
                        {m.sources.map((s, sIdx) => (
                          <a
                            key={sIdx}
                            href={s.source_url || '#'}
                            target="_blank"
                            rel="noreferrer"
                            className="source-chip"
                            title={s.title}
                          >
                            <span>
                              [{sIdx + 1}] {s.school}
                            </span>
                            <ExternalLink size={11} />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {chatLoading && (
                  <div className="msg msg-bot" style={{ opacity: 0.7 }}>
                    Эх сурвалжуудаас хайж хариулт бэлдэж байна...
                  </div>
                )}
              </div>

              <div className="quick-prompts">
                {[
                  'МУИС-ийн тооцоолсон оноог яаж боддог вэ?',
                  'ШУТИС-ийн босго оноо ба IT хөтөлбөрүүд?',
                  'АШУҮИС-ийн тэтгэлэг ба элсэлтийн шалгалт?',
                  'СЭЗИС-ийн англи хэлний шаардлага?',
                ].map((q) => (
                  <button key={q} className="quick-btn" onClick={() => sendChat(q)}>
                    {q}
                  </button>
                ))}
              </div>

              <form
                className="chat-input-row"
                onSubmit={(e) => {
                  e.preventDefault()
                  sendChat()
                }}
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Их сургууль, хөтөлбөр, ЭЕШ-ын талаар асуугаарай..."
                />
                <button
                  className="btn btn-teal"
                  type="submit"
                  style={{ padding: '12px 18px' }}
                  disabled={chatLoading || !chatInput.trim()}
                >
                  <Send size={17} />
                </button>
              </form>
            </div>
          </section>

          {/* 7. Anonymous 18+ Research Sample & Live Stats */}
          {prediction && (
            <section className="ce-section">
              <div className="card" style={{ background: '#fafbfd' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <Database size={18} color="#4298b4" />
                  <h3 style={{ margin: 0, fontSize: '1.05rem' }}>
                    Судалгааны түүвэр ба Статистик (Нийт оролцогч: {stats?.total_submissions ?? 0})
                  </h3>
                </div>
                <p style={{ fontSize: '0.86rem', color: 'var(--muted)', margin: '0 0 12px' }}>
                  Бид загварын нарийвчлалыг Монгол оюутнууд дээр шалгахын тулд нэр, утас зэрэг хувийн
                  мэдээлэлгүйгээр зөвхөн сорилын оноог хадгалж байна.
                </p>
                {submittedSample ? (
                  <div style={{ color: 'var(--teal-dark)', fontWeight: 700, fontSize: '0.9rem' }}>
                    ✓ Баярлалаа! Таны нэр хаяггүй хариулт судалгааны санд амжилттай хадгалагдлаа.
                  </div>
                ) : (
                  <form
                    onSubmit={handleSaveSubmission}
                    style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}
                  >
                    <input
                      className="filter-input"
                      style={{ minWidth: 240, flex: 1 }}
                      placeholder="Таны одоо сурч буй / сонирхдог мэргэжил..."
                      value={actualMajor}
                      onChange={(e) => setActualMajor(e.target.value)}
                    />
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem' }}>
                      <input
                        type="checkbox"
                        checked={isAdult}
                        onChange={(e) => setIsAdult(e.target.checked)}
                      />
                      Би 18+ настай бөгөөд зөвшөөрч байна
                    </label>
                    <button
                      type="submit"
                      className="btn btn-teal btn-sm"
                      disabled={!isAdult}
                      style={{ borderRadius: 10, padding: '9px 16px' }}
                    >
                      Хадгалах
                    </button>
                  </form>
                )}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
