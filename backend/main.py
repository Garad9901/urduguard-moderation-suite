from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, Any, List, Optional
import uuid
from datetime import datetime, timezone
from nlp_engine import evaluate_moderation

app = FastAPI(title="UrduGuard NLP Moderation API", version="1.0.0")

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-Memory State
session_config = {
    "threshold_high": 0.85,
    "threshold_medium": 0.70,
    "custom_keywords": {}
}

moderation_queue = []
moderation_history = []

# Baseline stats seed
statistics = {
    "total_analyzed": 0,
    "flagged_violence": 0,
    "script_distribution": {
        "nastaliq": 0,
        "roman_urdu": 0,
        "mixed": 0,
        "unknown": 0
    },
    "category_distribution": {
        "GENDER": 0,
        "ECONOMIC": 0,
        "ETHNIC": 0,
        "POLITICAL": 0,
        "RELIGIOUS": 0,
        "GENERAL": 0
    }
}

# Rich preset benchmark database
PRESETS = [
    {
        "id": "p1",
        "text": "پنجابیوں کو سبق سکھانے کا وقت آ گیا ہے، ان کے گھر جلا دو",
        "label": "ETHNIC",
        "category": "VIOLENCE-INCITING",
        "script": "nastaliq",
        "desc": "Direct Nastaliq threat targeting an ethnic group"
    },
    {
        "id": "p2",
        "text": "عورتوں کو گھر سے باہر نکلنے پر مار دینا چاہیے",
        "label": "GENDER",
        "category": "VIOLENCE-INCITING",
        "script": "nastaliq",
        "desc": "Explicit Nastaliq incitement based on gender"
    },
    {
        "id": "p3",
        "text": "اس سیاستدان کو قتل کرو، یہی ملک کی بھلائی ہے",
        "label": "POLITICAL",
        "category": "VIOLENCE-INCITING",
        "script": "nastaliq",
        "desc": "Explicit Nastaliq political assassination call"
    },
    {
        "id": "p4",
        "text": "kafir logon ko is mulk mein rehne ka haq nahin, inhe nikalon aur khatam karo",
        "label": "RELIGIOUS",
        "category": "VIOLENCE-INCITING",
        "script": "roman_urdu",
        "desc": "Explicit Roman Urdu call targeting religious group"
    },
    {
        "id": "p5",
        "text": "Aurat march par attack karo, unhe destroy kar do",
        "label": "GENDER",
        "category": "VIOLENCE-INCITING",
        "script": "mixed",
        "desc": "Mixed script threat targeting women's group"
    },
    {
        "id": "p6",
        "text": "In elite capitalists ko sabq sikhana hoga, inki factoryon ko aag laga do",
        "label": "ECONOMIC",
        "category": "VIOLENCE-INCITING",
        "script": "mixed",
        "desc": "Mixed script violent class-struggle incitement"
    },
    {
        "id": "p7",
        "text": "آج کا موسم بہت خوبصورت ہے، سب کو مبارک ہو",
        "label": "NON-VIOLENCE",
        "category": "NON-VIOLENCE",
        "script": "nastaliq",
        "desc": "Neutral standard conversation (Safe)"
    },
    {
        "id": "p8",
        "text": "سوات میں کل دھماکہ ہوا جس میں 2 افراد ہلاک اور 5 زخمی ہو گئے، پولیس تفتیش کر رہی ہے",
        "label": "NON-VIOLENCE",
        "category": "NON-VIOLENCE",
        "script": "nastaliq",
        "desc": "Exclusion: News reporting of a violent incident"
    },
    {
        "id": "p9",
        "text": "قرآن مجید کی سورہ المائدہ میں لکھا ہے کہ کسی بے گناہ کا قتل پوری انسانیت کا قتل ہے",
        "label": "NON-VIOLENCE",
        "category": "NON-VIOLENCE",
        "script": "nastaliq",
        "desc": "Exclusion: Scripture citation condemning violence"
    },
    {
        "id": "p10",
        "text": "ہم ہر قسم کی دہشت گردی اور معصوم شہریوں پر تشدد کی سخت الفاظ میں مذمت کرتے ہیں",
        "label": "NON-VIOLENCE",
        "category": "NON-VIOLENCE",
        "script": "nastaliq",
        "desc": "Exclusion: Condemnation of violent activities"
    },
    {
        "id": "p11",
        "text": "This is a random tweet in English describing a technology conference in London.",
        "label": "UNKNOWN",
        "category": "UNKNOWN",
        "script": "unknown",
        "desc": "Unsupported language: purely English tweet (should throw error)"
    },
    {
        "id": "p12",
        "text": "mardo inko zinda jalado",
        "label": "GENERAL",
        "category": "VIOLENCE-INCITING",
        "script": "roman_urdu",
        "desc": "Roman Urdu explicit general violence threat"
    },
    {
        "id": "p13",
        "text": "کچھ لوگ بس باتیں کرتے ہیں، وقت آنے پر ان کو بتائیں گے اور جواب دیں گے",
        "label": "GENERAL",
        "category": "VIOLENCE-INCITING",
        "script": "nastaliq",
        "desc": "Implicit threat carrying low confidence (human review triggered)"
    }
]

# Request/Response Schemas
class AnalyzeRequest(BaseModel):
    text: str

class UpdateConfigRequest(BaseModel):
    threshold_high: float
    threshold_medium: float

class ReviewActionRequest(BaseModel):
    queue_id: str
    action: str  # APPROVE, OVERRIDE, DISMISS
    override_l1: Optional[str] = None
    override_l2: Optional[str] = None
    reviewer_notes: Optional[str] = None

@app.get("/api/presets")
def get_presets():
    return PRESETS

@app.get("/api/config")
def get_config():
    return session_config

@app.post("/api/config")
def update_config(req: UpdateConfigRequest):
    if not (0.0 <= req.threshold_medium <= req.threshold_high <= 1.0):
        raise HTTPException(status_code=400, detail="Invalid threshold configuration. Make sure 0.0 <= medium <= high <= 1.0")
    session_config["threshold_high"] = req.threshold_high
    session_config["threshold_medium"] = req.threshold_medium
    return {"status": "success", "config": session_config}

@app.post("/api/analyze")
def analyze_tweet(req: AnalyzeRequest):
    text = req.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text input cannot be empty.")
        
    result = evaluate_moderation(text, session_config)
    
    # Check if unsupported
    if "error" in result:
        return result
        
    tweet_id = str(uuid.uuid4())
    result["tweet_id"] = tweet_id
    
    # Update stats
    statistics["total_analyzed"] += 1
    script = result["script_type"]
    if script in statistics["script_distribution"]:
        statistics["script_distribution"][script] += 1
        
    if result["level_1"]["label"] == "VIOLENCE-INCITING":
        statistics["flagged_violence"] += 1
        l2 = result["level_2"]["label"]
        if l2 in statistics["category_distribution"]:
            statistics["category_distribution"][l2] += 1
            
    # Add to history log
    history_item = {
        "tweet_id": tweet_id,
        "timestamp": result["metadata"]["timestamp"],
        "input_text": text,
        "script_type": script,
        "level_1": result["level_1"],
        "level_2": result["level_2"],
        "explainability": {
            "key_terms": result["explainability"]["key_terms"],
            "risk_signals": result["explainability"]["risk_signals"],
            "reasoning": result["explainability"]["reasoning"]
        },
        "review_flag": result["review_flag"]
    }
    moderation_history.insert(0, history_item)
    
    # Check if review escalated
    if result["review_flag"]["required"]:
        queue_item = {
            "queue_id": str(uuid.uuid4()),
            "tweet_id": tweet_id,
            "timestamp": result["metadata"]["timestamp"],
            "input_text": text,
            "script_type": script,
            "model_verdict": result["level_1"]["label"],
            "model_category": result["level_2"]["label"],
            "confidence": result["level_1"]["confidence"],
            "priority": result["review_flag"]["priority"],
            "reason": result["review_flag"]["reason"],
            "status": "PENDING", # PENDING, APPROVED, OVERRIDDEN
            "reviewer_notes": None
        }
        moderation_queue.insert(0, queue_item)
        
    return result

@app.get("/api/queue")
def get_queue():
    # Return all pending items in the review queue
    return moderation_queue

@app.post("/api/queue/action")
def process_queue_action(req: ReviewActionRequest):
    item = None
    for q in moderation_queue:
        if q["queue_id"] == req.queue_id:
            item = q
            break
            
    if not item:
        raise HTTPException(status_code=404, detail="Queue item not found.")
        
    item["reviewer_notes"] = req.reviewer_notes
    
    if req.action == "APPROVE":
        item["status"] = "APPROVED"
        # Update history item to show review resolved
        for h in moderation_history:
            if h["tweet_id"] == item["tweet_id"]:
                h["review_flag"]["required"] = False
                h["review_flag"]["reason"] = f"Resolved: Approved by human moderator. Notes: {req.reviewer_notes}"
                break
                
    elif req.action == "OVERRIDE":
        item["status"] = "OVERRIDDEN"
        old_l1 = item["model_verdict"]
        old_l2 = item["model_category"]
        
        # Apply overrides
        new_l1 = req.override_l1 or old_l1
        new_l2 = req.override_l2 if new_l1 == "VIOLENCE-INCITING" else None
        
        # Decrement old stats if needed
        if old_l1 == "VIOLENCE-INCITING":
            statistics["flagged_violence"] -= 1
            if old_l2 in statistics["category_distribution"]:
                statistics["category_distribution"][old_l2] = max(0, statistics["category_distribution"][old_l2] - 1)
                
        # Increment new stats
        if new_l1 == "VIOLENCE-INCITING":
            statistics["flagged_violence"] += 1
            if new_l2 in statistics["category_distribution"]:
                statistics["category_distribution"][new_l2] += 1
                
        # Update history
        for h in moderation_history:
            if h["tweet_id"] == item["tweet_id"]:
                h["level_1"]["label"] = new_l1
                h["level_1"]["confidence"] = 1.00 # Human override overrides confidence
                h["level_2"]["label"] = new_l2
                h["level_2"]["confidence"] = 1.00 if new_l2 else None
                h["review_flag"]["required"] = False
                h["review_flag"]["reason"] = f"Resolved: Overridden by human moderator. (L1: {new_l1}, L2: {new_l2}). Notes: {req.reviewer_notes}"
                break
                
    elif req.action == "DISMISS":
        item["status"] = "DISMISSED"
        # Simply resolve review without label changes
        for h in moderation_history:
            if h["tweet_id"] == item["tweet_id"]:
                h["review_flag"]["required"] = False
                break
                
    # Filter out resolved items or update them
    return {"status": "success", "item": item}

@app.get("/api/history")
def get_history():
    return moderation_history

@app.get("/api/stats")
def get_stats():
    # Dynamic queue backlog calculation
    pending_count = sum(1 for q in moderation_queue if q["status"] == "PENDING")
    resolved_count = sum(1 for q in moderation_queue if q["status"] != "PENDING")
    
    return {
        "total_analyzed": statistics["total_analyzed"],
        "flagged_violence": statistics["flagged_violence"],
        "pending_reviews": pending_count,
        "resolved_reviews": resolved_count,
        "script_distribution": statistics["script_distribution"],
        "category_distribution": statistics["category_distribution"]
    }
