import React, { useState, useRef, useEffect } from 'react'

const QUICK_ASKS = [
  'What are the win chances?',
  'How is the required run rate?',
  `How can my team win?`,
]

export default function ChatInterface({ userProfile, matchState }) {
  const [messages, setMessages] = useState([
    {
      role: 'agent',
      content: `Hey! 👋 I'm your IPL AI Agent — tuned in for ${userProfile.favorite_team} fans. Ask me anything about the match!`
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [mood, setMood] = useState('neutral')
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const sendMessage = async (text) => {
    const userText = text || input.trim()
    if (!userText) return
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: userText }])
    setLoading(true)

    try {
      const res = await fetch('http://localhost:8000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          user_profile: userProfile,
          match_state: matchState
        })
      })
      const data = await res.json()
      setMessages(prev => [...prev, { role: 'agent', content: data.response }])
      if (data.mood_detected) setMood(data.mood_detected)
    } catch {
      setMessages(prev => [...prev, {
        role: 'agent',
        content: '⚠️ Cannot reach the backend. Make sure the FastAPI server is running on port 8000 and your GOOGLE_API_KEY is set.'
      }])
    } finally {
      setLoading(false)
    }
  }

  const moodClass = `mood-pill mood-${mood}`

  return (
    <div className="chat-wrap">
      {/* Header */}
      <div className="chat-header">
        <div className="card-title" style={{ marginBottom: 0 }}>
          <span className="icon">💬</span> Agent Insights
        </div>
        <span className={moodClass}>
          {mood === 'excited' ? '🔥' : mood === 'tense' ? '😰' : '😊'} {mood}
        </span>
      </div>

      {/* Quick-ask chips */}
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
        {QUICK_ASKS.map(q => (
          <button
            key={q}
            className="btn btn-ghost"
            style={{ fontSize: '0.75rem', padding: '4px 10px' }}
            onClick={() => sendMessage(q)}
          >
            {q}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="chat-messages">
        {messages.map((msg, i) => (
          <div key={i} className={`msg ${msg.role}`}>
            {msg.content}
          </div>
        ))}

        {loading && (
          <div className="msg thinking">
            Thinking
            <span className="thinking-dots">
              <span /><span /><span />
            </span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input row */}
      <div className="chat-input-row">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !loading && sendMessage()}
          placeholder={`Ask about ${userProfile.favorite_team} or ${userProfile.favorite_player}…`}
          disabled={loading}
        />
        <button className="btn btn-primary" onClick={() => sendMessage()} disabled={loading || !input.trim()}>
          Send
        </button>
      </div>
    </div>
  )
}
