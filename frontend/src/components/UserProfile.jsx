import React from 'react'

const TEAMS = [
  { id: 'CSK', label: 'CSK', emoji: '🦁', cls: 'csk' },
  { id: 'MI',  label: 'MI',  emoji: '🔵', cls: 'mi'  },
  { id: 'RCB', label: 'RCB', emoji: '🔴', cls: 'rcb' },
  { id: 'KKR', label: 'KKR', emoji: '💜', cls: 'kkr' },
]

const PLAYERS = {
  CSK: ['MS Dhoni', 'Ruturaj Gaikwad', 'Ravindra Jadeja', 'Deepak Chahar'],
  MI:  ['Rohit Sharma', 'Jasprit Bumrah', 'Hardik Pandya', 'Suryakumar Yadav'],
  RCB: ['Virat Kohli', 'Faf du Plessis', 'Glenn Maxwell', 'Mohammed Siraj'],
  KKR: ['Shreyas Iyer', 'Andre Russell', 'Sunil Narine', 'Venkatesh Iyer'],
}

export default function UserProfile({ profile, setProfile }) {
  const handleTeamSelect = (teamId) => {
    setProfile(prev => ({
      ...prev,
      favorite_team: teamId,
      favorite_player: PLAYERS[teamId][0]
    }))
  }

  return (
    <div>
      <div className="card-title">
        <span className="icon">👤</span> Fan Profile
      </div>

      {/* Team Selector */}
      <label>Favorite Team</label>
      <div className="team-tabs">
        {TEAMS.map(team => (
          <button
            key={team.id}
            className={`team-tab ${team.cls} ${profile.favorite_team === team.id ? 'active' : ''}`}
            onClick={() => handleTeamSelect(team.id)}
          >
            <span className="team-logo">{team.emoji}</span>
            {team.label}
          </button>
        ))}
      </div>

      {/* Favorite Player */}
      <label>Favorite Player (select or type your own)</label>
      <input
        type="text"
        list="playerList"
        value={profile.favorite_player}
        onChange={e => setProfile(prev => ({ ...prev, favorite_player: e.target.value }))}
        placeholder="Select or enter player name"
      />
      <datalist id="playerList">
        {PLAYERS[profile.favorite_team]?.map(p => (
          <option key={p} value={p} />
        ))}
      </datalist>

      {/* Explanation Style */}
      <label>Explanation Style</label>
      <div className="style-tabs">
        <button
          className={`style-tab ${profile.explanation_style === 'beginner' ? 'active' : ''}`}
          onClick={() => setProfile(prev => ({ ...prev, explanation_style: 'beginner' }))}
        >
          🎓 Beginner
        </button>
        <button
          className={`style-tab ${profile.explanation_style === 'expert' ? 'active' : ''}`}
          onClick={() => setProfile(prev => ({ ...prev, explanation_style: 'expert' }))}
        >
          📊 Expert
        </button>
      </div>
    </div>
  )
}
