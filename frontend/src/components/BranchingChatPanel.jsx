import React, { useState } from 'react'
import { ArrowUp, Check, ChevronDown, ExternalLink, GitFork, Sparkles } from 'lucide-react'

const SUGGESTED_CARDS = [
  {
    tag: 'ЭЕШ тооцоолол',
    title: 'МУИС-ийн тооцоолсон оноо',
    prompt: 'МУИС-ийн тооцоолсон оноог яаж боддог вэ?',
  },
  {
    tag: 'IT & Инженер',
    title: 'ШУТИС-ийн босго оноо',
    prompt: 'ШУТИС-ийн босго оноо ба IT хөтөлбөрүүд?',
  },
  {
    tag: 'Анагаах & Тэтгэлэг',
    title: 'АШУҮИС элсэлт ба тэтгэлэг',
    prompt: 'АШУҮИС-ийн тэтгэлэг ба элсэлтийн шалгалт?',
  },
  {
    tag: 'Англи хэл & Бизнес',
    title: 'СЭЗИС-ийн хэлний шаардлага',
    prompt: 'СЭЗИС-ийн англи хэлний шаардлага?',
  },
]

const REASONING_BRANCHES = [
  { id: 'kw', title: 'Түлхүүр үг шүүлт', note: 'Сургууль, хөтөлбөрийн нэрээр тааруулах', score: 81 },
  { id: 'vec', title: 'Вектор утгын хайлт', note: 'Gemini Embedding-ээр ойр хэсгийг олох', score: 89 },
  { id: 'rag', title: 'Hybrid RAG + Эх сурвалж', note: 'Албан ёсны журам, линкээр баталгаажуулах', score: 96, chosen: true },
]

export default function BranchingChatPanel({
  messages,
  chatInput,
  setChatInput,
  chatLoading,
  onSendChat,
  formatCleanText,
}) {
  const [approachesOpen, setApproachesOpen] = useState(false)
  const hasUserAsked = messages.some((m) => m.role === 'user')
  const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')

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
            <svg viewBox="0 0 176 70" className="branch-svg" fill="none" aria-hidden="true">
              <path
                d="M88 6V22M28 57V42Q28 32 38 32H138Q148 32 148 42V57M88 32V57"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              {[28, 88, 148].map((x) => (
                <circle key={x} cx={x} cy="60" r="5" fill="#ffffff" stroke="#d5daf0" strokeWidth="2" />
              ))}
              <circle cx="88" cy="7" r="6" fill="#4767DB" />
            </svg>
            <div className="branch-empty-title">Нэг асуулт. Олон эх сурвалжтай зам.</div>
            <p className="branch-empty-sub">
              {messages[0]?.content ||
                'Монголын их, дээд сургуулиудын 26 албан ёсны баримтаас шүүж, эх сурвалжтай хариулт өгнө.'}
            </p>
          </div>
        )}

        {hasUserAsked && (
          <div className="branch-reasoning-box">
            <div className="branch-reasoning-head">
              {chatLoading ? (
                <GitFork size={14} color="#4767DB" />
              ) : (
                <Check size={14} color="#4767DB" />
              )}
              <span>
                {chatLoading
                  ? `Асуултыг шинжилж, 3 хайлтын замаас сонгож байна...`
                  : `Сонгосон арга: Hybrid RAG + Эх сурвалж (${lastUserMsg?.content?.slice(0, 42) || ''}...)`}
              </span>
            </div>

            <div className="branch-cards-row">
              {REASONING_BRANCHES.filter((b) => chatLoading || approachesOpen || b.chosen).map((b, idx) => (
                <div key={b.id} className={`branch-mini-card ${b.chosen && !chatLoading ? 'chosen' : ''}`}>
                  <div className="branch-mini-top">
                    <span>{b.chosen && !chatLoading ? 'Сонгосон зам' : `Арга 0${idx + 1}`}</span>
                    {b.chosen && !chatLoading && <Check size={12} />}
                  </div>
                  <div className="branch-mini-title">{b.title}</div>
                  <div className="branch-mini-note">{b.note}</div>
                  <div className="branch-score-row">
                    <div className="branch-score-track">
                      <div className="branch-score-fill" style={{ width: `${chatLoading ? 65 : b.score}%` }} />
                    </div>
                    <span>{chatLoading ? '…' : b.score}</span>
                  </div>
                </div>
              ))}
            </div>

            {!chatLoading && (
              <button
                type="button"
                className="branch-toggle-btn"
                onClick={() => setApproachesOpen((v) => !v)}
              >
                <ChevronDown
                  size={13}
                  style={{ transform: approachesOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}
                />
                {approachesOpen ? 'Бусад аргачлалыг нуух' : 'Өөр 2 хайлтын аргачлал харах'}
              </button>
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

      {/* Suggestion Cards */}
      <div className="suggestion-grid">
        {SUGGESTED_CARDS.map((item) => (
          <button
            key={item.prompt}
            type="button"
            className="suggestion-card"
            disabled={chatLoading}
            onClick={() => onSendChat(item.prompt)}
          >
            <div className="suggestion-card-top">
              <span className="suggestion-tag">
                <Sparkles size={11} /> {item.tag}
              </span>
              <ArrowUp size={13} style={{ transform: 'rotate(45deg)', opacity: 0.6 }} />
            </div>
            <div className="suggestion-title">{item.title}</div>
            <div className="suggestion-prompt">{item.prompt}</div>
          </button>
        ))}
      </div>

      {/* Composer */}
      <form className="branch-composer" onSubmit={handleSubmit}>
        <textarea
          rows={1}
          value={chatInput}
          disabled={chatLoading}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              handleSubmit(e)
            }
          }}
          placeholder="Их сургууль, хөтөлбөр, ЭЕШ-ын талаар асуугаарай..."
        />
        <div className="branch-composer-bar">
          <span className="branch-composer-hint">
            <GitFork size={12} /> 26 албан ёсны баримтаас эх сурвалжтай хариулна
          </span>
          <button
            type="submit"
            className="branch-send-btn"
            disabled={chatLoading || !chatInput.trim()}
            aria-label="Илгээх"
          >
            <ArrowUp size={16} />
          </button>
        </div>
      </form>
    </div>
  )
}
