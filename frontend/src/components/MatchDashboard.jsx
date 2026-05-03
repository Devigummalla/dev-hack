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

function normalizeMatchState(state) {
  return {
    batting_team: state.batting_team,
    bowling_team: state.bowling_team,
    current_score: state.current_score,
    wickets: state.wickets,
    overs: state.overs,
    target: state.target,
    last_ball: state.last_ball || null,
    striker: state.striker || '',
    non_striker: state.non_striker || '',
    bowler: state.bowler || '',
  }
}

function getBallNote(ball) {
  if (ball === '6') return 'Huge six! Momentum swings big.'
  if (ball === '4') return 'Boundary taken. Good intent.'
  if (ball === 'W') return 'Wicket falls — batting side under pressure.'
  if (ball === '0') return 'Dot ball. Pressure builds on the chase.'
  return 'Single rotated to keep the strike moving.'
}

function getStrategyText(state) {
  if (!state.target) {
    return 'First innings: build a strong foundation with low risk and steady scoring.'
  }

  const needed = state.target - state.current_score
  const rrr = calcRRR(state.target, state.current_score, state.overs)
  const wickets = state.wickets

  if (needed <= 0) {
    return 'Target reached — finish the chase smartly and preserve wickets.'
  }

  if (wickets >= 8) {
    return 'Wicket danger. Prioritize singles and wait for a loose ball before attacking.'
  }

  if (rrr > 10) {
    return 'Aggressive chase required. Look for boundaries but avoid risky dismissals.'
  }

  if (rrr > 8) {
    return 'Good position. Keep the scoreboard moving with twos and occasional boundaries.'
  }

  return 'Comfortable chase. Rotate strike, reduce dot balls, and control the middle overs.'
}

function getHighlightText(state) {
  if (!state.target) {
    return 'Live highlight: building an innings before the big chase.'
  }

  const needed = state.target - state.current_score
  const rrr = calcRRR(state.target, state.current_score, state.overs)

  if (needed <= 0) {
    return 'Live highlight: the chase is complete. Great execution!'
  }

  if (rrr > 12) {
    return 'Live highlight: steep run rate — this is a high-pressure finish.'
  }

  if (rrr > 9) {
    return 'Live highlight: chase is challenging but within reach if the partnership lasts.'
  }

  return 'Live highlight: well-paced chase with control in the middle overs.'
}

export default function MatchDashboard({ matchState, setMatchState }) {
  const [editMode, setEditMode] = useState(true)
  const [liveMatches, setLiveMatches] = useState([])
  const [selectedMatchId, setSelectedMatchId] = useState('')
  const [liveLoading, setLiveLoading] = useState(false)
  const [liveError, setLiveError] = useState('')
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [lastRefreshed, setLastRefreshed] = useState(null)
  const [simState, setSimState] = useState(() => normalizeMatchState(matchState))
  const [ballHistory, setBallHistory] = useState([])

  useEffect(() => {
    if (!selectedMatchId) return
    setLiveError('')
  }, [selectedMatchId])

  useEffect(() => {
    setSimState(normalizeMatchState(matchState))
    setBallHistory([])
  }, [
    matchState.batting_team,
    matchState.bowling_team,
    matchState.current_score,
    matchState.wickets,
    matchState.overs,
    matchState.target,
    matchState.striker,
    matchState.non_striker,
    matchState.bowler,
  ])

  useEffect(() => {
    if (!selectedMatchId || !autoRefresh) return
    const interval = setInterval(() => loadMatchState(selectedMatchId, true), 30000)
    return () => clearInterval(interval)
  }, [selectedMatchId, autoRefresh])

  const fetchLiveMatches = async () => {
    setLiveLoading(true)
    setLiveError('')

    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 10000) // 10 second timeout

      const res = await fetch('http://localhost:8000/api/matches', {
        signal: controller.signal
      })
      clearTimeout(timeoutId)

      const data = await res.json()
      if (data.error) {
        throw new Error(data.error)
      }
      setLiveMatches(data.matches || [])
    } catch (err) {
      if (err.name === 'AbortError') {
        setLiveError('Request timed out. Please try again.')
      } else {
        setLiveError(err.message || 'Unable to load live matches.')
      }
    } finally {
      setLiveLoading(false)
    }
  }

  const loadMatchState = async (matchId, silent = false) => {
    if (!matchId) return
    if (!silent) {
      setLiveLoading(true)
      setLiveError('')
    }

    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 10000)

      const res = await fetch(`http://localhost:8000/api/match/${matchId}`, {
        signal: controller.signal
      })
      clearTimeout(timeoutId)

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
      setLastRefreshed(new Date())
      if (!silent) {
        setEditMode(false)
      }
    } catch (err) {
      if (!silent) {
        if (err.name === 'AbortError') {
          setLiveError('Request timed out. Please try again.')
        } else {
          setLiveError(err.message || 'Unable to load match state.')
        }
      }
    } finally {
      if (!silent) {
        setLiveLoading(false)
      }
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

  // Simulate next ball using a separate simulated state
  const simulateBall = () => {
    const outcomes = ['0','1','1','1','2','4','6','W']
    const weights  = [0.35,0.30,0.05,0.05,0.05,0.10,0.05,0.05]
    let r = Math.random(), cum = 0, result = '0'
    for (let i = 0; i < outcomes.length; i++) {
      cum += weights[i]
      if (r < cum) { result = outcomes[i]; break }
    }

    const oi = Math.floor(simState.overs)
    const bf = Math.round((simState.overs - oi) * 10)
    let nb = bf + 1, noi = oi
    if (nb >= 6) { nb = 0; noi += 1 }

    const nextScore = result !== 'W' ? simState.current_score + Number(result) : simState.current_score
    const nextWickets = result === 'W' ? Math.min(simState.wickets + 1, 10) : simState.wickets
    const nextOvers = parseFloat(`${noi}.${nb}`)
    const nextSimState = {
      ...simState,
      current_score: nextScore,
      wickets: nextWickets,
      overs: nextOvers,
      last_ball: result,
    }

    setSimState(nextSimState)
    setBallHistory(prev => [
      {
        ball: result,
        description: getBallNote(result),
        score: nextScore,
        wickets: nextWickets,
        overs: nextOvers.toFixed(1),
      },
      ...prev,
    ])
  }

  const liveRrr = calcRRR(matchState.target, matchState.current_score, matchState.overs)
  const liveCrr = calcCRR(matchState.current_score, matchState.overs)
  const liveNeeded = matchState.target ? matchState.target - matchState.current_score : null
  const simRrr = calcRRR(simState.target, simState.current_score, simState.overs)
  const simCrr = calcCRR(simState.current_score, simState.overs)
  const simNeeded = simState.target ? simState.target - simState.current_score : null
  const liveStrategy = getStrategyText(matchState)
  const simStrategy = getStrategyText(simState)
  const liveHighlight = getHighlightText(matchState)
  const simHighlight = getHighlightText(simState)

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
          <button
            className="btn btn-ghost"
            onClick={() => loadMatchState(selectedMatchId)}
            disabled={!selectedMatchId || liveLoading}
          >
            Refresh Live Score
          </button>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={e => setAutoRefresh(e.target.checked)}
            />
            Auto refresh 30s
          </label>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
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
          <div style={{ minWidth: '180px', fontSize: '0.85rem', color: 'var(--text-secondary)', alignSelf: 'center' }}>
            {lastRefreshed ? `Last refresh: ${new Date(lastRefreshed).toLocaleTimeString()}` : 'Live score not loaded yet'}
          </div>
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
              {matchState.overs.toFixed(1)} overs
              {matchState.target && ` · Need ${liveNeeded} off ${(() => {
                const oi = Math.floor(matchState.overs)
                const bf = Math.round((matchState.overs - oi) * 10)
                return 120 - (oi * 6 + bf)
              })()} balls`}
            </div>
          </div>

          {/* Stats */}
          <div className="stat-row">
            <div className="stat-box">
              <div className="stat-box-label">CRR</div>
              <div className="stat-box-value">{liveCrr}</div>
            </div>
            {liveRrr ? (
              <div className="stat-box">
                <div className="stat-box-label">RRR</div>
                <div
                  className="stat-box-value"
                  style={{
                    color: parseFloat(liveRrr) > 12
                      ? 'var(--danger)'
                      : parseFloat(liveRrr) > 9
                      ? 'var(--warn)'
                      : 'var(--success)'
                  }}
                >
                  {liveRrr}
                </div>
              </div>
            ) : (
              <div className="stat-box">
                <div className="stat-box-label">Target</div>
                <div className="stat-box-value">—</div>
              </div>
            )}
          </div>

          <div className="feedback-box feedback-win" style={{ margin: '1rem 0' }}>
            {liveHighlight}
          </div>

          <div className="card-title" style={{ marginBottom: '0.75rem' }}>
            <span className="icon">🧠</span> Strategy
          </div>
          <p style={{ marginBottom: '1rem', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
            {liveStrategy}
          </p>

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

      <div>
        <div className="card-title" style={{ marginBottom: '1rem' }}>
          <span className="icon">⚡</span> Simulation Panel
        </div>

        <div className="score-main">
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
            Simulated {simState.batting_team} innings
          </div>
          <div className="score-value">
            {simState.current_score}
            <span style={{ opacity: 0.45, fontWeight: 400 }}>/{simState.wickets}</span>
          </div>
          <div className="score-label">
            {simState.overs.toFixed(1)} overs
            {simState.target && ` · Need ${simNeeded} off ${(() => {
              const oi = Math.floor(simState.overs)
              const bf = Math.round((simState.overs - oi) * 10)
              return 120 - (oi * 6 + bf)
            })()} balls`}
          </div>
        </div>

        <div className="stat-row">
          <div className="stat-box">
            <div className="stat-box-label">CRR</div>
            <div className="stat-box-value">{simCrr}</div>
          </div>
          {simRrr ? (
            <div className="stat-box">
              <div className="stat-box-label">RRR</div>
              <div
                className="stat-box-value"
                style={{
                  color: parseFloat(simRrr) > 12
                    ? 'var(--danger)'
                    : parseFloat(simRrr) > 9
                    ? 'var(--warn)'
                    : 'var(--success)'
                }}
              >
                {simRrr}
              </div>
            </div>
          ) : (
            <div className="stat-box">
              <div className="stat-box-label">Target</div>
              <div className="stat-box-value">—</div>
            </div>
          )}
        </div>

        <div className="feedback-box feedback-win" style={{ margin: '1rem 0' }}>
          {simHighlight}
        </div>

        <button className="btn btn-primary btn-full" onClick={simulateBall} style={{ marginBottom: '1rem' }}>
          ▶ Simulate Next Ball
        </button>

        <div className="card-title" style={{ marginBottom: '0.75rem' }}>
          <span className="icon">🎯</span> Simulation Strategy
        </div>
        <p style={{ marginBottom: '1rem', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
          {simStrategy}
        </p>

        <div className="card-title" style={{ marginBottom: '0.75rem' }}>
          <span className="icon">🧾</span> Ball-by-ball history
        </div>
        {ballHistory.length === 0 ? (
          <p className="text-sm text-muted">Simulate a ball to build the list.</p>
        ) : (
          <div className="ball-history-list">
            {ballHistory.map((ball, index) => (
              <div key={`${ball.ball}-${index}`} className="ball-history-item" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', padding: '0.8rem', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', marginBottom: '0.6rem' }}>
                <span className={`ball-tag ${getBallClass(ball.ball)}`} style={{ width: '42px', height: '42px', display: 'grid', placeItems: 'center', borderRadius: '50%', fontWeight: 700, background: '#f4f4f4', color: '#111' }}>{ball.ball}</span>
                <div>
                  <div style={{ fontWeight: 600 }}>{ball.description}</div>
                  <div className="text-sm text-muted">
                    Score: {ball.score}/{ball.wickets} · {ball.overs} overs
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
