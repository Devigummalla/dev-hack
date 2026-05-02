import math

def calculate_required_run_rate(target: int, current_score: int, overs_bowled: float) -> float:
    """Calculates the Required Run Rate (RRR) for the batting team."""
    runs_needed = target - current_score
    if runs_needed <= 0:
        return 0.0
    
    # Calculate balls bowled from overs
    overs_int = int(overs_bowled)
    balls_in_over = int((overs_bowled - overs_int) * 10)
    total_balls_bowled = overs_int * 6 + balls_in_over
    balls_remaining = 120 - total_balls_bowled
    
    if balls_remaining <= 0:
        return 0.0
    
    overs_remaining = balls_remaining / 6.0
    rrr = runs_needed / overs_remaining
    return round(rrr, 2)

def calculate_current_run_rate(current_score: int, overs_bowled: float) -> float:
    """Calculates the Current Run Rate (CRR)."""
    overs_int = int(overs_bowled)
    balls_in_over = int((overs_bowled - overs_int) * 10)
    total_balls_bowled = overs_int * 6 + balls_in_over
    
    if total_balls_bowled == 0:
        return 0.0
        
    overs = total_balls_bowled / 6.0
    crr = current_score / overs
    return round(crr, 2)

def estimate_win_probability(batting_team: str, target: int, current_score: int, wickets: int, overs: float) -> dict:
    """Provides a rough estimation of win probability based on current state."""
    if target is None or target == 0:
        return {"batting_team": 50, "bowling_team": 50, "reason": "First innings in progress"}
        
    runs_needed = target - current_score
    if runs_needed <= 0:
        return {"batting_team": 100, "bowling_team": 0, "reason": "Target reached"}
        
    if wickets >= 10:
        return {"batting_team": 0, "bowling_team": 100, "reason": "All out"}
        
    rrr = calculate_required_run_rate(target, current_score, overs)
    crr = calculate_current_run_rate(current_score, overs)
    
    # Very rudimentary heuristic
    base_prob = 50
    wickets_in_hand = 10 - wickets
    
    # Adjust for wickets
    base_prob -= (10 - wickets_in_hand) * 4
    
    # Adjust for RRR
    if rrr > 12:
        base_prob -= 20
    elif rrr > 10:
        base_prob -= 10
    elif rrr < 6:
        base_prob += 15
        
    # Boundary constraints
    batting_prob = max(1, min(99, base_prob))
    return {
        "batting_team": batting_prob,
        "bowling_team": 100 - batting_prob,
        "rrr": rrr,
        "crr": crr
    }

def detect_fan_mood(favorite_team: str, batting_team: str, bowling_team: str, target: int, current_score: int, wickets: int, overs: float) -> str:
    """Detects the mood of the fan based on the match situation and their favorite team."""
    is_batting = (favorite_team == batting_team)
    is_bowling = (favorite_team == bowling_team)
    
    if not is_batting and not is_bowling:
        return "neutral"
        
    if target and target > 0:
        rrr = calculate_required_run_rate(target, current_score, overs)
        crr = calculate_current_run_rate(current_score, overs)
        
        if is_batting:
            if wickets > 7 or rrr > 12:
                return "tense"
            if rrr <= 6 and wickets < 4:
                return "excited"
        else: # is_bowling
            if rrr > 12:
                return "excited"
            if rrr <= 6 and wickets < 4:
                return "tense"
    else:
        # First innings
        crr = calculate_current_run_rate(current_score, overs)
        if is_batting:
            if crr > 9 or wickets < 2:
                return "excited"
            if wickets > 5 or crr < 6:
                return "tense"
        else:
            if wickets > 5 or crr < 6:
                return "excited"
            if crr > 9 or wickets < 2:
                return "tense"
                
    return "anxious" # Default for match in progress
