import React, { useState } from 'react'
import { ArrowUp, Check, ChevronDown, ExternalLink, GitFork, Sparkles } from 'lucide-react'

function getDynamicSuggestions(messages, prediction) {
  const userMsgs = messages.filter((m) => m.role === 'user')
  const lastUser = userMsgs[userMsgs.length - 1]?.content?.toLowerCase() || ''
  const lastBot = [...messages].reverse().find((m) => m.role === 'bot')?.content?.toLowerCase() || ''
  const context = `${lastUser} ${lastBot}`

  if (!userMsgs.length) {
    const topField = prediction?.top_3?.[0]?.career_group_mn
    const firstPrompt = topField
      ? `${topField} чиглэлээр Монголын аль их сургуулиуд сайн бэ?`
      : 'МУИС-ийн тооцоолсон оноог яаж боддог вэ?'
    return [
      { tag: 'Зөвлөгөө', prompt: firstPrompt },
      { tag: 'IT & Инженер', prompt: 'ШУТИС-ийн босго оноо ба IT хөтөлбөрүүд?' },
      { tag: 'Анагаах', prompt: 'АШУҮИС-ийн тэтгэлэг ба элсэлтийн шалгалт?' },
      { tag: 'Бизнес', prompt: 'СЭЗИС-ийн англи хэлний шаардлага?' },
    ]
  }

  if (context.includes('шутис') || context.includes('must')) {
    return [
      { tag: 'Харьцуулалт', prompt: 'ШУТИС болон МУИС-ийн IT хөтөлбөрийн ялгаа юу вэ?' },
      { tag: 'Босго оноо', prompt: 'ШУТИС-ийн элсэлтэд ямар ЭЕШ-ын хичээл шаарддаг вэ?' },
      { tag: 'Тэтгэлэг', prompt: 'ШУТИС болон БЗС-ийн сургалтын төлбөрийн зээл яаж авдаг вэ?' },
    ]
  }

  if (context.includes('муис') || context.includes('num')) {
    return [
      { tag: 'Хөтөлбөр', prompt: 'МУИС-ийн Компьютерийн ухаан, Програм хангамжийн босго оноо хэд вэ?' },
      { tag: 'Тэтгэлэг', prompt: 'МУИС-д ямар тэтгэлгүүд байдаг вэ?' },
      { tag: 'Харьцуулалт', prompt: 'МУИС ба СЭЗИС-ийн бизнесийн хөтөлбөр аль нь дээр вэ?' },
    ]
  }

  if (context.includes('ашуүис') || context.includes('анагаах')) {
    return [
      { tag: 'Шалгалт', prompt: 'АШУҮИС-ийн Анагаахын элсэлтэд Хими, Биологийн босго оноо хэд вэ?' },
      { tag: 'Төлбөр', prompt: 'АШУҮИС-ийн оюутнууд ямар тэтгэлэгт хамрагдах боломжтой вэ?' },
      { tag: 'Хувилбар', prompt: 'Этүгэн их сургуулийн анагаахын хөтөлбөр ямар вэ?' },
    ]
  }

  if (context.includes('сэзис') || context.includes('ufe')) {
    return [
      { tag: 'Шалгалт', prompt: 'СЭЗИС-д элсэхэд Математик, Англи хэлний босго оноо хэд вэ?' },
      { tag: 'Хөтөлбөр', prompt: 'СЭЗИС-ийн Санхүү, Нягтлан бодох бүртгэлийн онцлог?' },
      { tag: 'Тэтгэлэг', prompt: 'СЭЗИС-ийн элсэгчдэд олгодог тэтгэлгүүд юу вэ?' },
    ]
  }

  return [
    { tag: 'ЭЕШ', prompt: 'Элсэлтийн ерөнхий шалгалтын тооцоолсон оноог яаж боддог вэ?' },
    { tag: 'Зээл & Тэтгэлэг', prompt: 'Боловсролын зээлийн сан (БЗС)-гийн шаардлага юу вэ?' },
    { tag: 'Сургууль', prompt: 'Миний сонирхолд тохирох хөтөлбөр аль сургуульд байгаа вэ?' },
  ]
}

export default function BranchingChatPanel({
  messages,
  chatInput,
  setChatInput,
  chatLoading,
  onSendChat,
  formatCleanText,
  prediction,
}) {
  const [detailsOpen, setDetailsOpen] = useState(false)
  const hasUserAsked = messages.some((m) => m.role === 'user')
  const suggestions = getDynamicSuggestions(messages, prediction)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!chatInput.trim() || chatLoading) return
    onSendChat()
  }

  return (
    <div className="branch-chat-shell">
      <div className="branch-chat-scroll">
        {!hasUserAsked && (
          <div className="branch-empty-state">
            <svg viewBox="0 0 176 56" className="branch-svg" fill="none" aria-hidden="true">
              <path
                d="M88 6V18M34 46V34Q34 26 42 26H134Q142 26 142 34V46M88 26V46"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              {[34, 88, 142].map((x) => (
                <circle key={x} cx={x} cy="49" r="4.5" fill="#ffffff" stroke="#d5daf0" strokeWidth="2" />
              ))}
              <circle cx="88" cy="7" r="5" fill="#4767DB" />
            </svg>
            <div className="branch-empty-title">Албан ёсны эх сурвалжтай AI зөвлөх</div>
            <p className="branch-empty-sub">
              {messages[0]?.content ||
                'Монголын их сургуулиудын 26 албан ёсны баримтаас шүүж хариулна.'}
            </p>
          </div>
        )}

        {hasUserAsked && (
          <div className="branch-status-bar">
            <button
              type="button"
              className="branch-status-btn"
              onClick={() => setDetailsOpen((v) => !v)}
            >
              {chatLoading ? <GitFork size={14} color="#4767DB" /> : <Check size={14} color="#4767DB" />}
              <span>
                {chatLoading
                  ? '26 албан ёсны баримтаас хайж байна...'
                  : '26 баримтаас Hybrid RAG (Түлхүүр үг + Gemini Embedding)-ээр шүүж хариуллаа'}
              </span>
              {!chatLoading && (
                <ChevronDown
                  size={14}
                  style={{ marginLeft: 'auto', transform: detailsOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}
                />
              )}
            </button>
            {detailsOpen && !chatLoading && (
              <div className="branch-status-details">
                <span>1. Түлхүүр үгээр сургууль/хөтөлбөр тааруулах</span>
                <span>2. Gemini Embedding вектор хайлт</span>
                <span>3. Эх сурвалжийн линкээр баталгаажуулах</span>
              </div>
            )}
          </div>
        )}

        <div className="chat-messages">
          {messages
            .filter((_, idx) => hasUserAsked || idx > 0)
            .map((m, idx) => (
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
            <div className="msg msg-bot" style={{ opacity: 0.78 }}>
              Эх сурвалжуудаас хайж хариулт бэлдэж байна...
            </div>
          )}
        </div>
      </div>

      {/* Dynamic Follow-up Suggestions */}
      <div className="suggestion-strip">
        {suggestions.map((item) => (
          <button
            key={item.prompt}
            type="button"
            className="suggestion-pill"
            disabled={chatLoading}
            onClick={() => onSendChat(item.prompt)}
          >
            <span className="suggestion-pill-tag">
              <Sparkles size={11} /> {item.tag}
            </span>
            <span className="suggestion-pill-text">{item.prompt}</span>
          </button>
        ))}
      </div>

      {/* Compact Composer */}
      <form className="branch-composer" onSubmit={handleSubmit}>
        <input
          type="text"
          value={chatInput}
          disabled={chatLoading}
          onChange={(e) => setChatInput(e.target.value)}
          placeholder="Их сургууль, хөтөлбөр, ЭЕШ-ын талаар асуугаарай..."
        />
        <button
          type="submit"
          className="branch-send-btn"
          disabled={chatLoading || !chatInput.trim()}
          aria-label="Илгээх"
        >
          <ArrowUp size={16} />
        </button>
      </form>
    </div>
  )
}
