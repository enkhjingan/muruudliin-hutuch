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
} from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const DIMS = ['R', 'I', 'A', 'S', 'E', 'C']
const DIM_COLORS = {
  R: '#e4ae3a',
  I: '#4298b4',
  A: '#88619a',
  S: '#33a474',
  E: '#e06d53',
  C: '#5b687c',
}

export default function App() {
  const [step, setStep] = useState('landing') // 'landing' | 'quiz' | 'results'
  const [quizData, setQuizData] = useState(null)
  const [sectionIdx, setSectionIdx] = useState(0)
  const [answers, setAnswers] = useState({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [prediction, setPrediction] = useState(null)

  const [messages, setMessages] = useState([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)

  const questionRefs = useRef({})

  useEffect(() => {
    fetch(`${API_URL}/questions`)
      .then((r) => r.json())
      .then((data) => setQuizData(data))
      .catch(() =>
        setError('Backend сервертэй холбогдож чадсангүй. FastAPI (port 8000) асаалттай эсэхийг шалгаарай.')
      )
  }, [])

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
      setMessages([
        {
          role: 'bot',
          content: `Сайн байна уу! Таны сорилын үр дүнгээр "${data.archetype}" хэв шинж давамгайлж, "${data.top_careers[0]?.career_group_mn}" чиглэл хамгийн өндөр (${data.top_careers[0]?.probability}%) тохирлоо.\n\nМонголын аль их сургуулийн ямар хөтөлбөр, ЭЕШ болон босго онооны талаар мэдмээр байна вэ? Надаас асуугаарай!`,
          sources: [],
        },
      ])
      setStep('results')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const sendChat = async (textOverride) => {
    const text = (textOverride ?? chatInput).trim()
    if (!text || chatLoading) return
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
    setPrediction(null)
    setMessages([
      {
        role: 'bot',
        content:
          'Сайн байна уу! Би Монголын их, дээд сургуулиудын элсэлтийн журам, хөтөлбөр, ЭЕШ-ын босго онооны талаар бодит эх сурвалжтайгаар зөвлөдөг Мөрөөдлийн Хөтөч байна. Та ямар чиглэл эсвэл сургуулийн талаар асуух вэ?',
        sources: [],
      },
    ])
    setStep('results')
  }

  return (
    <div>
      {/* Top Navbar */}
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand" onClick={() => setStep('landing')}>
            <div className="brand-dot">
              <Compass size={19} />
            </div>
            <span>Мөрөөдлийн Хөтөч</span>
          </div>
          {step !== 'landing' && (
            <button
              className="btn btn-ghost"
              onClick={() => {
                setStep('landing')
                setSectionIdx(0)
              }}
            >
              <RotateCcw size={15} /> Эхлэл рүү
            </button>
          )}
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

      {/* LANDING */}
      {step === 'landing' && (
        <div>
          <section className="hero-banner">
            <h1>Өөрт тохирох мэргэжил ба Монголын их сургуулиа ол</h1>
            <p>
              RIASEC загварт суурилсан 48 асуулттай сорилыг хурдан бөглөөд, ML загвараар тохирох
              чиглэлээ тодорхойлж, Монголын их сургуулиудын бодит эх сурвалжтай AI зөвлөхтэй
              ярилцаарай.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                className="btn btn-white"
                disabled={!quizData}
                onClick={() => {
                  setSectionIdx(0)
                  setStep('quiz')
                }}
              >
                Сорил эхлүүлэх <ArrowRight size={18} />
              </button>
              <button className="btn btn-outline" onClick={openChatOnly}>
                <MessageCircle size={18} /> Шууд AI зөвлөхөөс асуух
              </button>
            </div>
          </section>

          <section className="hero-cards">
            <div className="hero-card">
              <div className="hero-card-icon" style={{ background: '#eaf6f1', color: '#33a474' }}>
                <Clock size={22} />
              </div>
              <h3>Ердөө 4–5 минут</h3>
              <p>48 энгийн асуулт, 6 бүлэгт хуваагдсан тул огт залхаахгүй, хурдан бөглөгдөнө.</p>
            </div>
            <div className="hero-card">
              <div className="hero-card-icon" style={{ background: '#f3edf6', color: '#88619a' }}>
                <Sparkles size={22} />
              </div>
              <h3>ML загварын таамаглал</h3>
              <p>O*NET бодит өгөгдөл дээр сургасан загвар танд тохирох Top-3 чиглэлийг гаргана.</p>
            </div>
            <div className="hero-card">
              <div className="hero-card-icon" style={{ background: '#ebf5f8', color: '#4298b4' }}>
                <GraduationCap size={22} />
              </div>
              <h3>19+ Монгол их сургууль</h3>
              <p>МУИС, ШУТИС, АШУҮИС, СЭЗИС зэрэг сургуулиудын журам, босго оноог эх сурвалжтай өгнө.</p>
            </div>
          </section>
        </div>
      )}

      {/* QUIZ (16Personalities circular Likert style) */}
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

      {/* RESULTS + RAG CHAT */}
      {step === 'results' && (
        <div>
          {prediction && (
            <div className="results-banner">
              <div className="code-pill">Holland Code · {prediction.holland_code}</div>
              <h1>{prediction.archetype}</h1>
              <p style={{ margin: 0, opacity: 0.92 }}>
                Танд хамгийн өндөр тохирох чиглэл: <strong>{prediction.top_careers[0]?.career_group_mn}</strong> ({prediction.top_careers[0]?.probability}%)
              </p>
            </div>
          )}

          <div className="results-container">
            {/* Left column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {prediction ? (
                <>
                  <div className="card">
                    <h3 style={{ margin: '0 0 16px', fontSize: '1.08rem' }}>
                      RIASEC 6 тэнхлэгийн үзүүлэлт
                    </h3>
                    {DIMS.map((d) => {
                      const val = prediction.riasec_5[d] || 0
                      const pct = Math.round((val / 5) * 100)
                      const label = quizData?.dimensions?.[d]?.mn || d
                      return (
                        <div key={d} className="trait-row">
                          <div className="trait-header">
                            <span>
                              {label} ({d})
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

                  <div className="card">
                    <h3 style={{ margin: '0 0 14px', fontSize: '1.08rem' }}>
                      ML загварын санал болгож буй чиглэлүүд
                    </h3>
                    {prediction.top_careers.map((c, idx) => (
                      <div key={idx} className="career-item">
                        <div>
                          <div style={{ fontWeight: 700 }}>{c.career_group_mn}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                            {c.career_group}
                          </div>
                        </div>
                        <span className="career-pct">{c.probability}%</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="card">
                  <h3 style={{ marginTop: 0 }}>Сорил бөглөөгүй байна</h3>
                  <p style={{ color: 'var(--muted)', fontSize: '0.92rem' }}>
                    Та одоо шууд их сургуулиудын талаар асууж болно, эсвэл 48 асуулттай сорилоо
                    бөглөөд өөрт тохирох мэргэжлээ тодорхойлуулаарай.
                  </p>
                  <button
                    className="btn btn-teal"
                    onClick={() => {
                      setSectionIdx(0)
                      setStep('quiz')
                    }}
                  >
                    Сорил бөглөх <ArrowRight size={16} />
                  </button>
                </div>
              )}
            </div>

            {/* Right column: RAG Chatbot */}
            <div className="card chat-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <MessageCircle size={20} color="#33a474" />
                <h3 style={{ margin: 0 }}>Мөрөөдлийн Хөтөч AI (Эх сурвалжтай)</h3>
              </div>

              <div className="chat-messages">
                {messages.map((m, idx) => (
                  <div key={idx} className={`msg ${m.role === 'user' ? 'msg-user' : 'msg-bot'}`}>
                    <div>{m.content}</div>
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
                            <ExternalLink size={12} />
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
                  'Миний профайлд тохирох Монголын их сургуулиуд аль вэ?',
                  'МУИС-ийн тооцоолсон оноог яаж боддог вэ?',
                  'ШУТИС-ийн босго оноо ба IT хөтөлбөрүүд?',
                  'СЭЗИС-ийн элсэлт ба англи хэлний шаардлага?',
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
          </div>
        </div>
      )}
    </div>
  )
}
