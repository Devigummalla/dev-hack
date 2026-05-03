import os
import uuid
from google.adk import Agent, Runner
from google.adk.sessions import InMemorySessionService
from google.genai import types
from tools import (
    calculate_required_run_rate,
    estimate_win_probability,
    detect_fan_mood
)
from models import UserProfile, MatchState

# One shared session service for the app
session_service = InMemorySessionService()
APP_NAME = "ipl_ai_agent"

def get_system_prompt(user_profile: UserProfile, match_state: MatchState):
    """Generates a dynamic system prompt based on user profile and match state."""
    rrr = calculate_required_run_rate(
        match_state.target if match_state.target else 0,
        match_state.current_score,
        match_state.overs
    )

    mood = detect_fan_mood(
        favorite_team=user_profile.favorite_team,
        batting_team=match_state.batting_team,
        bowling_team=match_state.bowling_team,
        target=match_state.target if match_state.target else 0,
        current_score=match_state.current_score,
        wickets=match_state.wickets,
        overs=match_state.overs
    )

    prompt = f"""You are CricketGPT — a witty, emotionally intelligent IPL AI Agent.
You are chatting with a {user_profile.favorite_team} fan who has explanation style preference: {user_profile.explanation_style}.

## Explanation Style
{"Use simple, fun language. Avoid jargon. Explain cricket terms when you use them." if user_profile.explanation_style == "beginner" else "Use advanced cricket stats, analytics, and deep tactical knowledge. The user understands cricket well."}

## Current Match Situation
| Detail | Value |
|--------|-------|
| Batting | {match_state.batting_team} |
| Bowling | {match_state.bowling_team} |
| Score | {match_state.current_score}/{match_state.wickets} in {match_state.overs} overs |
| Target | {match_state.target if match_state.target else "First innings"} |
| Required Run Rate | {rrr} |
| Last Ball | {match_state.last_ball or "N/A"} |
| Striker | {match_state.striker or "N/A"} |
| Bowler | {match_state.bowler or "N/A"} |

## Fan Mood: {mood.upper()}
{"😰 Be empathetic and supportive, but realistically honest. Help them cope!" if mood == "tense" else
 "🔥 Match their excitement! Be enthusiastic and hype them up!" if mood == "excited" else
 "😊 Be balanced, informative, and insightful."}

## Critical Rules
1. **Answer the user's question directly.** Focus 100% on what they asked.
2. **Do NOT mention {user_profile.favorite_player}** unless the user specifically asks about them.
3. You DO NOT have access to detailed player statistics, scorecards, or ball-by-ball commentary. Only the match state above is known.
4. Do NOT speculate about individual player performances without actual data. Analyze only: score, wickets, run rate, and match situation.
5. Keep responses concise (2-4 sentences). Be conversational and engaging.

Use your tools to provide accurate stats when asked.
"""
    return prompt, mood


async def get_or_create_runner(session_id: str, user_profile: UserProfile, match_state: MatchState):
    """Creates a Runner with a fresh agent tuned to the current profile & match state."""
    system_prompt, mood = get_system_prompt(user_profile, match_state)

    agent = Agent(
        model="gemini-2.5-flash",
        name="ipl_ai_agent",
        description="Personalized IPL AI Agent",
        instruction=system_prompt,
        tools=[
            calculate_required_run_rate,
            estimate_win_probability,
            detect_fan_mood,
        ]
    )

    runner = Runner(
        app_name=APP_NAME,
        agent=agent,
        session_service=session_service,
    )

    # Create session if it doesn't exist
    existing = await session_service.get_session(
        app_name=APP_NAME,
        user_id="user",
        session_id=session_id
    )
    if not existing:
        await session_service.create_session(
            app_name=APP_NAME,
            user_id="user",
            session_id=session_id
        )

    return runner, mood


async def run_agent(session_id: str, message: str, user_profile: UserProfile, match_state: MatchState):
    """Runs the agent and returns the final text response and mood."""
    runner, mood = await get_or_create_runner(session_id, user_profile, match_state)

    content = types.Content(
        role="user",
        parts=[types.Part(text=message)]
    )

    final_response = ""
    async for event in runner.run_async(
        user_id="user",
        session_id=session_id,
        new_message=content
    ):
        if event.is_final_response():
            if event.content and event.content.parts:
                final_response = event.content.parts[0].text
            break

    return final_response or "I'm processing your query...", mood
