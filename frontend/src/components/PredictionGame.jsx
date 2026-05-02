import React from 'react'

const OUTCOMES = [
  { id: 'Dot',    label: 'Dot',  icon: '•',  sel: 'sel-dot'    },
  { id: '1',      label: '1',    icon: '1',  sel: 'sel-1'      },
  { id: '2',      label: '2',    icon: '2',  sel: 'sel-2'      },
  { id: '3',      label: '3',    icon: '3',  sel: 'sel-3'      },
  { id: '4',      label: 'Four', icon: '4️⃣',  sel: 'sel-4'      },
  { id: '6',      label: 'Six',  icon: '6️⃣',  sel: 'sel-6'      },
  { id: 'Wicket', label: 'Out!', icon: '🎯',  sel: 'sel-wicket' },
]

export default function PredictionGame({ matchState, score, setScore }) {
  const [selected, setSelected] = React.useState('')
  const [feedback, setFeedback] = React.useState(null)
  const [loading, setLoading] = React.useState(false)
  const [streak, setStreak] = React.useState(0)

  const handlePredict = async () => {
    if (!selected || loading) return
    setLoading(true)
    setFeedback(null)

    try {
      const res = await fetch('http://localhost:8000/api/prediction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prediction: selected, match_state: matchState })
      })
      const data = await res.json()

      const won = data.points_awarded > 0
      setFeedback({ text: data.message, won })
      if (won) {
        setScore(prev => prev + data.points_awarded)
        setStreak(prev => prev + 1)
      } else {
        setStreak(0)
      }
    } catch {
      setFeedback({ text: '⚠️ Server not reachable.', won: false })
    } finally {
      setLoading(false)
      setSelected('')
      setTimeout(() => setFeedback(null), 5000)
    }
  }

  return (
    <div>
      <div className="card-title">
        <span className="icon">🎮</span> Prediction Game
      </div>

      <div className="score-banner">
        <div className="score-banner-num">{score}</div>
        <div className="score-banner-label">pts {streak > 1 ? `· 🔥 ${streak} streak!` : ''}</div>
      </div>

      <p className="text-sm text-muted" style={{ marginBottom: '0.75rem' }}>
        Predict the outcome of the next ball!
      </p>

      <div className="predict-grid">
        {OUTCOMES.map(o => (
          <button
            key={o.id}
            className={`predict-btn ${selected === o.id ? o.sel : ''}`}
            onClick={() => setSelected(o.id)}
          >
            <span className="p-icon">{o.icon}</span>
            <span className="p-label">{o.label}</span>
          </button>
        ))}
      </div>

      <button
        className="btn btn-primary btn-full"
        onClick={handlePredict}
        disabled={!selected || loading}
      >
        {loading ? 'Submitting...' : selected ? `Lock: ${selected}` : 'Pick an outcome'}
      </button>

      {feedback && (
        <div className={`feedback-box ${feedback.won ? 'feedback-win' : 'feedback-miss'}`}>
          {feedback.text}
        </div>
      )}
    </div>
  )
}
