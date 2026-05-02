from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from models import ChatRequest, ChatResponse, PredictionRequest, PredictionResponse, MatchState
from agent import run_agent
import cricapi
from dotenv import load_dotenv
import os
import random
import uuid

load_dotenv()

app = FastAPI(title="Personalized IPL AI Agent API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/api/chat", response_model=ChatResponse)
async def chat_with_agent(request: ChatRequest):
    try:
        # Use session_id from request or generate one per-user profile combo
        session_key = f"{request.user_profile.favorite_team}_{request.user_profile.favorite_player}".replace(" ", "_")
        
        response_text, mood = await run_agent(
            session_id=session_key,
            message=request.message,
            user_profile=request.user_profile,
            match_state=request.match_state
        )
        
        return ChatResponse(response=response_text, mood_detected=mood)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/prediction", response_model=PredictionResponse)
async def submit_prediction(request: PredictionRequest):
    outcomes = ["Dot", "1", "2", "3", "4", "6", "Wicket", "Wide", "No Ball"]
    weights  = [0.35, 0.30, 0.05, 0.01, 0.12, 0.07, 0.05, 0.03, 0.02]
    actual   = random.choices(outcomes, weights=weights)[0]

    points = 0
    if request.prediction == actual:
        points = 20 if actual in ["4", "6", "Wicket"] else 10

    message = f"The ball was: {actual}. " + (
        f"🎯 Perfect prediction! +{points} points!" if points else "Better luck next ball!"
    )

    return PredictionResponse(points_awarded=points, message=message)


@app.get("/api/health")
async def health_check():
    return {"status": "ok", "api_key_set": bool(os.getenv("GOOGLE_API_KEY"))}

@app.get("/api/matches")
async def get_live_matches():
    """Fetch current live matches from CricAPI."""
    return await cricapi.get_live_matches()

@app.get("/api/match/{match_id}")
async def get_match_state(match_id: str):
    """Fetch and parse detailed state for a specific match from CricAPI."""
    result = await cricapi.get_match_state(match_id)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result
