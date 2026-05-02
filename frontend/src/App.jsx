import { useState } from 'react'
import './index.css'
import UserProfile from './components/UserProfile'
import MatchDashboard from './components/MatchDashboard'
import ChatInterface from './components/ChatInterface'
import PredictionGame from './components/PredictionGame'

const TEAM_META = {
  CSK: { emoji: '🦁', color: '#f5c518' },
  MI:  { emoji: '🔵', color: '#00b4f0' },
  RCB: { emoji: '🔴', color: '#c0392b' },
  KKR: { emoji: '💜', color: '#9d4ff7' },
}

function App() {
  const [userProfile, setUserProfile] = useState({
    favorite_team: 'CSK',
    favorite_player: 'MS Dhoni',
    explanation_style: 'beginner'
  })

  const [matchState, setMatchState] = useState({
    batting_team: 'CSK',
    bowling_team: 'MI',
    current_score: 145,
    wickets: 3,
    overs: 16.4,
    target: 180,
    last_ball: '4',
    striker: 'MS Dhoni',
    non_striker: 'Ravindra Jadeja',
    bowler: 'Jasprit Bumrah'
  })

  const [score, setScore] = useState(0)

  return (
    <div className="app-wrapper">
      {/* Header */}
      <header className="app-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '1.6rem' }}>🏏</span>
          <h1>IPL AI Agent</h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {TEAM_META[userProfile.favorite_team]?.emoji} {userProfile.favorite_team} Fan · {userProfile.favorite_player}
          </span>
          <div className="live-badge">
            <div className="live-dot" />
            Live
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <div className="app-grid">
        {/* Left: Chat */}
        <div className="card">
          <ChatInterface
            userProfile={userProfile}
            matchState={matchState}
          />
        </div>

        {/* Right: Sidebar */}
        <div className="sidebar">
          <div className="card">
            <UserProfile profile={userProfile} setProfile={setUserProfile} />
          </div>
          <div className="card">
            <MatchDashboard matchState={matchState} setMatchState={setMatchState} />
          </div>
          <div className="card">
            <PredictionGame matchState={matchState} score={score} setScore={setScore} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
