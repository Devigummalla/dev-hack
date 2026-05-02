import React, { useState, useEffect } from 'react'

const IPL_TEAMS = [
  { id: 'CSK', label: 'Chennai Super Kings',      short: 'CSK', emoji: '🦁' },
  { id: 'MI',  label: 'Mumbai Indians',           short: 'MI',  emoji: '🔵' },
  { id: 'RCB', label: 'Royal Challengers',        short: 'RCB', emoji: '🔴' },
  { id: 'KKR', label: 'Kolkata Knight Riders',    short: 'KKR', emoji: '💜' },
  { id: 'SRH', label: 'Sunrisers Hyderabad',      short: 'SRH', emoji: '🟠' },
  { id: 'DC',  label: 'Delhi Capitals',           short: 'DC',  emoji: '🔷' },
  { id: 'PBKS',label: 'Punjab Kings',             short: 'PBKS',emoji: '🔑' },
  { id: 'RR',  label: 'Rajasthan Royals',         short: 'RR',  emoji: '💗' },
  { id: 'GT',  label: 'Gujarat Titans',           short: 'GT',  emoji: '🔶' },
  { id: 'LSG', label: 'Lucknow Super Giants',     short: 'LSG', emoji: '🟡' },
]

function getBallClass(ball) {
  if (ball === '6') return 'ball-six'
  if (ball === '4') return 'ball-four'
  if (ball === 'W') return 'ball-wicket'
  if (ball === '0') return 'ball-dot'
  return 'ball-run'
}

function calcRRR(target, score, overs) {
  if (!target) return null
  const oversInt  = Math.floor(overs)
  const ballsFrac = Math.round((overs - oversInt) * 10)
  const totalBalls = oversInt * 6 + ballsFrac
  const ballsLeft  = 120 - totalBalls
  if (ballsLeft <= 0) return null
  const needed = target - score
  if (needed <= 0) return '0.00'
  return (needed / (ballsLeft / 6)).toFixed(2)
}

function calcCRR(score, overs) {
  const oversInt  = Math.floor(overs)
  const ballsFrac = Math.round((overs - oversInt) * 10)
  const totalBalls = oversInt * 6 + ballsFrac
  if (!totalBalls) return '0.00'
  return (score / (totalBalls / 6)).toFixed(2)
}

export default function MatchDashboard({ matchState, setMatchState }) {
  const [editMode, setEditMode] = useState(true)
  const [liveMatches, setLiveMatches] = useState([])
  const [selectedMatchId, setSelectedMatchId] = useState('')
  const [liveLoading, setLiveLoading] = useState(false)
  const [liveError, setLiveError] = useState('')

  useEffect(() => {
    if (!selectedMatchId) return
    setLiveError('')
  }, [selectedMatchId])

  const fetchLiveMatches = async () => {
    setLiveLoading(true)
    setLiveError('')

    try {
      const res = await fetch('http://localhost:8000/api/matches')
      const data = await res.json()
      if (data.error) {
        throw new Error(data.error)
      }
      setLiveMatches(data.matches || [])
    } catch (err) {
      setLiveError(err.message || 'Unable to load live matches.')
    } finally {
      setLiveLoading(false)
    }
  }

  const loadMatchState = async (matchId) => {
    if (!matchId) return
    setLiveLoading(true)
    setLiveError('')

    try {
      const res = await fetch(`http://localhost:8000/api/match/${matchId}`)
      const data = await res.json()
      if (data.error) {
        throw new Error(data.error)
      }

      setSelectedMatchId(matchId)
      setMatchState({
        batting_team: data.batting_team,
        bowling_team: data.bowling_team,
        current_score: data.current_score,
        wickets: data.wickets,
        overs: data.overs,
        target: data.target,
        last_ball: data.last_ball,
        striker: data.striker,
        non_striker: data.non_striker,
        bowler: data.bowler,
      })
    } catch (err) {
      setLiveError(err.message || 'Unable to load match state.')
    } finally {
      setLiveLoading(false)
    }
  }

  // Local form state
  const [form, setForm] = useState({
    batting_team:    matchState.batting_team,
    bowling_team:    matchState.bowling_team,
    current_score:   matchState.current_score,
    wickets:         matchState.wickets,
    overs:           matchState.overs,
    innings:         matchState.target ? '2nd' : '1st',
    target:          matchState.target || '',
    striker:         matchState.striker  || '',
    non_striker:     matchState.non_striker || '',
    bowler:          matchState.bowler   || '',
  })

  const handleFormChange = (field, value) => {
    setForm(prev => {
      const updated = { ...prev, [field]: value }
      // Auto-switch bowling team when batting team changes
      if (field === 'batting_team' && value === prev.bowling_team) {
        const other = IPL_TEAMS.find(t => t.id !== value)
        updated.bowling_team = other?.id || value
      }
      return updated
    })
  }

  const applyMatch = () => {
    setMatchState({
      batting_team:  form.batting_team,
      bowling_team:  form.bowling_team,
      current_score: Number(form.current_score) || 0,
      wickets:       Math.min(Number(form.wickets) || 0, 10),
      overs:         Number(form.overs) || 0,
      target:        form.innings === '2nd' ? (Number(form.target) || null) : null,
      last_ball:     null,
      striker:       form.striker,
      non_striker:   form.non_striker,
      bowler:        form.bowler,
    })
    setEditMode(false)
  }

  // Simulate next ball
  const simulateBall = () => {
    const outcomes = ['0','1','1','1','2','4','6','W']
    const weights  = [0.35,0.30,0.05,0.05,0.05,0.10,0.05,0.05]
    let r = Math.random(), cum = 0, result = '0'
    for (let i = 0; i < outcomes.length; i++) {
      cum += weights[i]
      if (r < cum) { result = outcomes[i]; break }
    }
    setMatchState(prev => {
      const oi = Math.floor(prev.overs)
      const bf = Math.round((prev.overs - oi) * 10)
      let nb = bf + 1, noi = oi
      if (nb >= 6) { nb = 0; noi += 1 }
      return {
        ...prev,
        current_score: result !== 'W' ? prev.current_score + parseInt(result) : prev.current_score,
        wickets: result === 'W' ? Math.min(prev.wickets + 1, 10) : prev.wickets,
        overs: parseFloat(`${noi}.${nb}`),
        last_ball: result,
      }
    })
  }

  const rrr = calcRRR(matchState.target, matchState.current_score, matchState.overs)
  const crr = calcCRR(matchState.current_score, matchState.overs)
  const needed = matchState.target ? matchState.target - matchState.current_score : null

  return (
    <div>
      <div className="flex-between" style={{ marginBottom: '1.25rem' }}>
        <div className="card-title" style={{ marginBottom: 0 }}>
          <span className="icon">🏟️</span> Live Match
        </div>
        <button
          className={`btn btn-ghost`}
          style={{ fontSize: '0.78rem', padding: '4px 12px' }}
          onClick={() => setEditMode(e => !e)}
        >
          {editMode ? '✕ Cancel' : '✏️ Edit'}
        </button>
      </div>

      <div className="match-live-panel" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
          <button
            className="btn btn-ghost"
            onClick={fetchLiveMatches}
            disabled={liveLoading}
          >
            {liveLoading ? 'Refreshing…' : 'Load Live Matches'}
          </button>
          <select
            value={selectedMatchId}
            onChange={(e) => loadMatchState(e.target.value)}
            disabled={liveLoading || !liveMatches.length}
            style={{ flex: '1 1 240px', minWidth: '180px' }}
          >
            <option value="">Select a live match</option>
            {liveMatches.map(match => (
              <option key={match.id} value={match.id}>
                {match.name} {match.status ? `(${match.status})` : ''}
              </option>
            ))}
          </select>
        </div>
        {liveError && (
          <div className="feedback-box feedback-miss" style={{ marginBottom: '0.75rem' }}>
            {liveError}
          </div>
        )}
      </div>

      {/* ── EDIT FORM ── */}
      {editMode ? (
        <div className="match-form">
          {/* Innings toggle */}
          <label>Innings</label>
          <div className="style-tabs" style={{ marginBottom: '1rem' }}>
            <button
              className={`style-tab ${form.innings === '1st' ? 'active' : ''}`}
              onClick={() => handleFormChange('innings', '1st')}
            >
              1st Innings
            </button>
            <button
              className={`style-tab ${form.innings === '2nd' ? 'active' : ''}`}
              onClick={() => handleFormChange('innings', '2nd')}
            >
              2nd Innings
            </button>
          </div>

          {/* Batting / Bowling team */}
          <div className="grid-2col">
            <div>
              <label>Batting Team</label>
              <select
                value={form.batting_team}
                onChange={e => handleFormChange('batting_team', e.target.value)}
              >
                {IPL_TEAMS.map(t => (
                  <option key={t.id} value={t.id}>{t.emoji} {t.short}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Bowling Team</label>
              <select
                value={form.bowling_team}
                onChange={e => handleFormChange('bowling_team', e.target.value)}
              >
                {IPL_TEAMS.filter(t => t.id !== form.batting_team).map(t => (
                  <option key={t.id} value={t.id}>{t.emoji} {t.short}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Score / Wickets */}
          <div className="grid-2col">
            <div>
              <label>Score (runs)</label>
              <input
                type="number"
                min="0"
                max="720"
                value={form.current_score}
                onChange={e => handleFormChange('current_score', e.target.value)}
                placeholder="e.g. 145"
              />
            </div>
            <div>
              <label>Wickets fallen</label>
              <input
                type="number"
                min="0"
                max="10"
                value={form.wickets}
                onChange={e => handleFormChange('wickets', e.target.value)}
                placeholder="0–10"
              />
            </div>
          </div>

          {/* Overs */}
          <div className="grid-2col">
            <div>
              <label>Overs (e.g. 16.4)</label>
              <input
                type="number"
                min="0"
                max="20"
                step="0.1"
                value={form.overs}
                onChange={e => handleFormChange('overs', e.target.value)}
                placeholder="e.g. 16.4"
              />
            </div>
            {form.innings === '2nd' && (
              <div>
                <label>Target score</label>
                <input
                  type="number"
                  min="1"
                  value={form.target}
                  onChange={e => handleFormChange('target', e.target.value)}
                  placeholder="e.g. 180"
                />
              </div>
            )}
          </div>

          {/* On-field players (optional) */}
          <div className="section-divider">On-field players (optional)</div>

          <div className="grid-2col">
            <div>
              <label>Striker</label>
              <input
                type="text"
                value={form.striker}
                onChange={e => handleFormChange('striker', e.target.value)}
                placeholder="e.g. MS Dhoni"
              />
            </div>
            <div>
              <label>Non-striker</label>
              <input
                type="text"
                value={form.non_striker}
                onChange={e => handleFormChange('non_striker', e.target.value)}
                placeholder="e.g. Jadeja"
              />
            </div>
          </div>

          <div>
            <label>Bowler</label>
            <input
              type="text"
              value={form.bowler}
              onChange={e => handleFormChange('bowler', e.target.value)}
              placeholder="e.g. Jasprit Bumrah"
            />
          </div>

          <button className="btn btn-primary btn-full" onClick={applyMatch}>
            ✅ Apply Match State
          </button>
        </div>
      ) : (
        /* ── LIVE VIEW ── */
        <>
          {/* Main scoreboard */}
          <div className="score-main">
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
              {matchState.batting_team}
              <span style={{ color: 'var(--text-muted)', margin: '0 6px' }}>vs</span>
              {matchState.bowling_team}
              <span className="innings-badge">
                {matchState.target ? '2nd Inn' : '1st Inn'}
              </span>
            </div>
            <div className="score-value">
              {matchState.current_score}
              <span style={{ opacity: 0.45, fontWeight: 400 }}>/{matchState.wickets}</span>
            </div>
            <div className="score-label">
              {matchState.overs} overs
              {matchState.target && ` · Need ${needed} off ${
                (() => {
                  const oi = Math.floor(matchState.overs)
                  const bf = Math.round((matchState.overs - oi) * 10)
                  return 120 - (oi * 6 + bf)
                })()
              } balls`}
            </div>
          </div>

          {/* Stats */}
          <div className="stat-row">
            <div className="stat-box">
              <div className="stat-box-label">CRR</div>
              <div className="stat-box-value">{crr}</div>
            </div>
            {rrr ? (
              <div className="stat-box">
                <div className="stat-box-label">RRR</div>
                <div
                  className="stat-box-value"
                  style={{
                    color: parseFloat(rrr) > 12
                      ? 'var(--danger)'
                      : parseFloat(rrr) > 9
                      ? 'var(--warn)'
                      : 'var(--success)'
                  }}
                >
                  {rrr}
                </div>
              </div>
            ) : (
              <div className="stat-box">
                <div className="stat-box-label">Target</div>
                <div className="stat-box-value">—</div>
              </div>
            )}
          </div>

          {/* On-field */}
          <div className="flex-between" style={{ marginBottom: '1rem' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.8 }}>
              {matchState.striker && <>🏏 <span style={{ color: 'var(--text-secondary)' }}>{matchState.striker}</span><br /></>}
              {matchState.bowler  && <>🎳 <span style={{ color: 'var(--text-secondary)' }}>{matchState.bowler}</span></>}
            </div>
            {matchState.last_ball && (
              <div className={`last-ball-badge ${getBallClass(matchState.last_ball)}`}>
                {matchState.last_ball}
              </div>
            )}
          </div>

          <button className="btn btn-ghost btn-full" onClick={simulateBall}>
            ▶ Simulate Next Ball
          </button>
        </>
      )}
    </div>
  )
}
