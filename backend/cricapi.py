import os
import httpx
from dotenv import load_dotenv

load_dotenv()

CRICAPI_KEY = os.getenv("CRICAPI_KEY")
BASE_URL = "https://api.cricapi.com/v1"

async def get_live_matches():
    """Fetches a list of current live matches."""
    if not CRICAPI_KEY or CRICAPI_KEY == "your_cricapi_key_here":
        return {"error": "CRICAPI_KEY is not configured in .env"}
        
    url = f"{BASE_URL}/currentMatches?apikey={CRICAPI_KEY}&offset=0"
    
    async with httpx.AsyncClient() as client:
        response = await client.get(url)
        if response.status_code != 200:
            return {"error": f"API Error: {response.status_code}"}
            
        data = response.json()
        if data.get("status") != "success":
            return {"error": data.get("reason", "Unknown API Error")}
            
        matches = data.get("data", [])
        
        # Filter for live or recent matches
        live_matches = [
            {
                "id": m.get("id"),
                "name": m.get("name"),
                "status": m.get("status"),
                "matchType": m.get("matchType")
            }
            for m in matches
        ]
        
        return {"matches": live_matches}

async def get_match_state(match_id: str):
    """Fetches details for a specific match and converts it into our MatchState format."""
    if not CRICAPI_KEY or CRICAPI_KEY == "your_cricapi_key_here":
        return {"error": "CRICAPI_KEY is not configured in .env"}
        
    # We can fetch match info directly from match_info endpoint
    url = f"{BASE_URL}/match_info?apikey={CRICAPI_KEY}&id={match_id}"
    
    async with httpx.AsyncClient() as client:
        response = await client.get(url)
        if response.status_code != 200:
            return {"error": f"API Error: {response.status_code}"}
            
        data = response.json()
        if data.get("status") != "success":
            return {"error": data.get("reason", "Unknown API Error")}
            
        m = data.get("data", {})
        
        # Parse into our MatchState
        # Note: CricAPI teams array usually has [teamA, teamB]
        teams = m.get("teams", [])
        score_info = m.get("score", [])
        
        if not teams:
            return {"error": "Match data incomplete"}
            
        # Try to figure out who is batting
        batting_team = teams[0]
        bowling_team = teams[1] if len(teams) > 1 else "Unknown"
        
        current_score = 0
        wickets = 0
        overs = 0.0
        target = None
        
        if score_info and len(score_info) > 0:
            # The last score entry is usually the current inning
            current_inning = score_info[-1]
            inning_name = current_inning.get("inning", "")
            
            # Match inning name to team if possible
            for team in teams:
                if team in inning_name:
                    batting_team = team
                    bowling_team = next((t for t in teams if t != team), teams[0])
                    break
                    
            current_score = current_inning.get("r", 0)
            wickets = current_inning.get("w", 0)
            overs = float(current_inning.get("o", 0.0))
            
            # If there's more than 1 inning, we can infer target from previous inning
            if len(score_info) > 1:
                prev_inning = score_info[-2]
                target = prev_inning.get("r", 0) + 1
        
        match_state = {
            "batting_team": batting_team,
            "bowling_team": bowling_team,
            "current_score": current_score,
            "wickets": wickets,
            "overs": overs,
            "target": target,
            "last_ball": None,
            "striker": "",
            "non_striker": "",
            "bowler": ""
        }
        
        return match_state
