from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class UserProfile(BaseModel):
    favorite_team: str = Field(..., description="The user's favorite IPL team")
    favorite_player: str = Field(..., description="The user's favorite IPL player")
    explanation_style: str = Field(..., description="Either 'beginner' or 'expert'")

class MatchState(BaseModel):
    batting_team: str
    bowling_team: str
    current_score: int
    wickets: int
    overs: float
    target: Optional[int] = None
    last_ball: Optional[str] = None
    striker: Optional[str] = None
    non_striker: Optional[str] = None
    bowler: Optional[str] = None

class ChatRequest(BaseModel):
    message: str
    user_profile: UserProfile
    match_state: MatchState

class ChatResponse(BaseModel):
    response: str
    mood_detected: str

class PredictionRequest(BaseModel):
    prediction: str # "Dot", "1", "2", "3", "4", "6", "Wicket", "Wide", "No Ball"
    match_state: MatchState

class PredictionResponse(BaseModel):
    points_awarded: int
    message: str
