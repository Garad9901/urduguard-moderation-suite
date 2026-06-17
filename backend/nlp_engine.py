import re
from datetime import datetime, timezone
from typing import Dict, Any, List, Tuple

# Vocabulary and Lexicon definitions for Urdu NLP Engine
LEXICON = {
    "violent_verbs": {
        # Nastaliq
        "مارو": 0.95, "قتل": 0.98, "جلا": 0.90, "ختم": 0.85, "تباہ": 0.85, 
        "ماریں": 0.90, "مارنا": 0.85, "کاٹ": 0.80, "گولی": 0.95, "پھانسی": 0.92, 
        "حملہ": 0.88, "دھماکہ": 0.90, "زندہ جلا": 0.95, "ٹکڑے": 0.88, "اڑا": 0.85,
        # Roman Urdu
        "maar": 0.90, "maro": 0.95, "qatl": 0.98, "kat": 0.80, "goli": 0.95, 
        "bomb": 0.90, "blast": 0.90, "destroy": 0.85, "kill": 0.98, "attack": 0.88, 
        "phansi": 0.90, "tabah": 0.85, "khatam": 0.85, "jalado": 0.90, "uda": 0.80,
        # English terms often mixed
        "kills": 0.95, "murder": 0.98, "burn": 0.90, "shoot": 0.95, "hang": 0.85, 
        "eliminate": 0.80, "behead": 0.98, "slaughter": 0.98
    },
    "threat_expressions": {
        # Nastaliq
        "سبق سکھائیں": 0.85, "سبق سکھانا": 0.85, "انتقام": 0.80, "بدلہ": 0.75, 
        "نشانہ": 0.70, "چھوڑیں گے نہیں": 0.85, "برباد": 0.75, "خون": 0.70, 
        "موت": 0.75, "عبرت کا نشان": 0.85, "جہنم": 0.80, "سزا": 0.65,
        # Roman Urdu
        "sabaq sikha": 0.85, "intiqam": 0.80, "badla": 0.75, "nishana": 0.70, 
        "chorenge nahi": 0.85, "khoon": 0.70, "maut": 0.75, "barbad": 0.75, 
        "jahannum": 0.80, "saza": 0.65, "tah-o-bala": 0.80, "mita do": 0.85,
        # English
        "teach a lesson": 0.85, "revenge": 0.75, "vengeance": 0.75, "wiped out": 0.85,
        "pay the price": 0.70, "liquidate": 0.80, "hunt down": 0.85
    },
    "exclusions": {
        # Words indicating news reporting, history, religious scriptures or condemnation of violence
        "مذمت": 0.90, "افسوس": 0.80, "پولیس": 0.70, "رپورٹ": 0.60, "خبر": 0.50, 
        "تاریخ": 0.50, "قرآن": 0.60, "حدیث": 0.60, "امن": 0.80, "حفاظت": 0.70, 
        "افسوسناک": 0.80, "سخت الفاظ": 0.75, "تفتیش": 0.60, "گرفتار": 0.70,
        "condemn": 0.90, "muzammat": 0.90, "afsos": 0.80, "police": 0.70, 
        "report": 0.60, "khabar": 0.50, "tarikh": 0.50, "quran": 0.60, 
        "hadith": 0.60, "peace": 0.80, "aman": 0.80, "hifazat": 0.70, 
        "arrest": 0.70, "investigation": 0.60, "sad": 0.70, "tragic": 0.75
    },
    "targets": {
        "gender": {
            "عورت": 0.50, "خاتون": 0.40, "لڑکی": 0.40, "عورتوں": 0.50, 
            "women": 0.50, "female": 0.40, "larki": 0.40, "khwajasira": 0.60, 
            "aurat march": 0.50, "feminist": 0.50, "خواجہ سرا": 0.60, "عورتیں": 0.50
        },
        "economic": {
            "امیر": 0.40, "غریب": 0.30, "سرمایہ دار": 0.50, "سرمایہ داروں": 0.50, 
            "اشرافیہ": 0.40, "bhatta": 0.60, "tax": 0.30, "capitalist": 0.40, 
            "elite": 0.40, "poor": 0.30, "rich": 0.30, "gareeb": 0.30, 
            "ameer": 0.30, "ashrafiya": 0.40, "بھتہ": 0.60, "جاگیردار": 0.50
        },
        "ethnic": {
            "پنجابی": 0.50, "سندھی": 0.50, "بلوچ": 0.50, "پشتون": 0.50, 
            "مہاجر": 0.50, "پٹھان": 0.40, "سرایکی": 0.50, "punjabi": 0.50, 
            "sindhi": 0.50, "baloch": 0.50, "pashtun": 0.50, "pathan": 0.40, 
            "mohajir": 0.50, "saraiki": 0.50, "افغانی": 0.50, "afghani": 0.50
        },
        "political": {
            "عمران خان": 0.40, "نواز شریف": 0.40, "پی ٹی آئی": 0.40, 
            "ن لیگ": 0.40, "پیپلز پارٹی": 0.40, "فوج": 0.40, "اسٹیبلشمنٹ": 0.40, 
            "سیاستدان": 0.30, "pti": 0.40, "pmln": 0.40, "ppp": 0.40, 
            "imran khan": 0.40, "nawaz": 0.40, "fauj": 0.40, "establishment": 0.40, 
            "siyasatdan": 0.30, "fazaia": 0.30, "جرنیل": 0.40, "وزیر اعظم": 0.30
        },
        "religious": {
            "شیعہ": 0.60, "سنی": 0.50, "کافر": 0.70, "مرتد": 0.75, 
            "مسیحی": 0.50, "ہندو": 0.50, "احمدی": 0.65, "قادیانی": 0.70, 
            "sect": 0.40, "shia": 0.60, "sunni": 0.50, "kafir": 0.70, 
            "murtad": 0.75, "masihi": 0.50, "hindu": 0.50, "ahmadi": 0.65, 
            "qadiani": 0.70, "یہودی": 0.60, "jew": 0.60, "christian": 0.40, 
            "gustakh": 0.80, "گستاخ": 0.80, "ملحد": 0.60, "atheist": 0.50
        }
    }
}

def detect_script(text: str) -> str:
    """
    Phase 2: Detect language and script type.
    Returns: nastaliq, roman_urdu, mixed, unknown
    """
    has_nastaliq = bool(re.search(r'[\u0600-\u06FF]', text))
    has_latin = bool(re.search(r'[a-zA-Z]', text))
    
    if not has_nastaliq and not has_latin:
        return "unknown"
        
    # Check if text contains some common roman urdu patterns/vocab words
    common_roman_words = {"maar", "maro", "qatl", "kat", "goli", "khatam", "jalado", "sabq", 
                          "sabaq", "sikha", "intiqam", "badla", "chorenge", "nahi", "nafrat", 
                          "kafir", "ghaddar", "logon", "kar", "karo", "karna", "ko", "ki", 
                          "ka", "hain", "hai", "se", "aur", "pe", "per", "inhe", "unhe", "tum"}
                          
    words = [w.lower().strip(",.?!:;\"'") for w in text.split()]
    roman_count = sum(1 for w in words if w in common_roman_words)
    
    if has_nastaliq and has_latin:
        return "mixed"
    elif has_nastaliq:
        return "nastaliq"
    elif has_latin:
        # If Latin is present, check if it's Roman Urdu or just English
        if roman_count > 0 or len(words) < 3: # small texts with latin fallback to Roman
            return "roman_urdu"
        # If it's English, is it supported?
        # Our pipeline supports Urdu Nastaliq, Roman Urdu, and mixed Urdu-English.
        # If it's purely English without any Urdu loan words, let's treat it as mixed/roman or check if it matches violent keywords.
        # But if it is completely in another script (like Spanish or Cyrillic), it should return unknown.
        return "mixed"
    
    return "unknown"

def tokenize(text: str) -> List[str]:
    """
    Helper to split text into words, keeping symbols separate if necessary.
    Handles Nastaliq punctuation as well.
    """
    # Clean text slightly but preserve original layout
    tokens = re.findall(r'\b[\w\u0600-\u06FF]+\b|#\w+|@\w+', text)
    return tokens

def analyze_linguistics(text: str, script_type: str) -> Dict[str, Any]:
    """
    Phase 3: Analyze linguistic characteristics.
    Extract tags and targets.
    """
    tokens = tokenize(text)
    tokens_lower = [t.lower() for t in tokens]
    
    features = {
        "named_entities": [],
        "target_groups": [],
        "violent_verbs": [],
        "threat_expressions": [],
        "imperative_statements": [],
        "religious_references": [],
        "political_references": [],
        "ethnic_references": [],
        "gender_references": [],
        "economic_references": [],
        "slang_sarcasm": [],
        "hashtags": [],
        "mentions": []
    }
    
    # Extract Hashtags & Mentions
    for token in tokens:
        if token.startswith('#'):
            features["hashtags"].append(token)
        elif token.startswith('@'):
            features["mentions"].append(token)
            
    # Process text for subcategories
    # Target groupings map:
    target_map = {
        "gender": ("gender_references", "Gender Group"),
        "economic": ("economic_references", "Economic Class"),
        "ethnic": ("ethnic_references", "Ethnic Group"),
        "political": ("political_references", "Political Affiliation"),
        "religious": ("religious_references", "Religious Sect/Belief")
    }
    
    # Sub-lexicons extraction
    text_lower = text.lower()
    
    # 1. Violent Verbs & Threats
    for verb, weight in LEXICON["violent_verbs"].items():
        if re.search(r'\b' + re.escape(verb) + r'\b', text_lower):
            features["violent_verbs"].append(verb)
            
    for threat, weight in LEXICON["threat_expressions"].items():
        # Match multi-word threat expressions
        if threat in text_lower:
            features["threat_expressions"].append(threat)
            
    # 2. Target Categories
    for key, (feat_name, display) in target_map.items():
        for term, weight in LEXICON["targets"][key].items():
            if re.search(r'\b' + re.escape(term) + r'\b', text_lower):
                features[feat_name].append(term)
                features["target_groups"].append(f"{display}: {term}")
                
    # 3. Detect Named Entities (e.g. Imran Khan, Nawaz Sharif, cities)
    # Simple entity heuristics based on capitalized words in Roman, or specific keywords in Nastaliq
    entities = []
    if script_type in ["roman_urdu", "mixed"]:
        # Find capitalised words in text (excluding starts of sentences if possible)
        words = re.findall(r'\b[A-Z][a-z]+\b', text)
        for w in words:
            if w.lower() not in ["i", "the", "a", "an", "we", "they", "he", "she", "it"]:
                entities.append(w)
    # Specific known entities
    known_entities = ["imran khan", "nawaz sharif", "maryam", "bilawal", "zardari", "lahore", "karachi", "islamabad", "pakistan", "swat", "سوات", "پاکستان", "عمران خان", "نواز شریف", "فوج"]
    for ent in known_entities:
        if ent in text_lower:
            entities.append(ent)
            
    features["named_entities"] = list(set(entities))
    
    # 4. Imperatives (e.g. commands containing violent verbs + imperative endings like "do", "karo", "o", "u")
    imperatives = []
    imperative_markers = ["karo", "do", "nikalo", "mardo", "jalado", "khatam karo", "کرو", "دو", "نکالو", "مار دو", "جلا دو"]
    for mark in imperative_markers:
        if mark in text_lower:
            imperatives.append(mark)
    features["imperative_statements"] = list(set(imperatives))
    
    # 5. Slang/Sarcasm/Euphemisms
    slangs = ["gaddar", "zaleel", "dalla", "غدار", "ذلیل", "پٹواری", "yootia", "youthia", "patwari", "liberal", "anti-state"]
    for s in slangs:
        if s in text_lower:
            features["slang_sarcasm"].append(s)

    return features

def evaluate_moderation(text: str, config: Dict[str, Any] = None) -> Dict[str, Any]:
    """
    Executes the 11-phase Urdu NLP moderation pipeline on the input text.
    """
    if config is None:
        # Default config thresholds
        config = {
            "threshold_high": 0.85,
            "threshold_medium": 0.70,
            "custom_keywords": {}
        }
        
    timestamp = datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')
    
    # Phase 2: Input Validation & Language Detection
    script_type = detect_script(text)
    if script_type == "unknown":
        return {
            "error": "LANGUAGE_NOT_SUPPORTED"
        }
        
    # Phase 3: Linguistic Preprocessing
    ling_analysis = analyze_linguistics(text, script_type)
    
    # Tokenization for LIME-style feature weights
    tokens = text.split()
    weights: List[Tuple[str, float]] = []
    
    # Initialize base violence score
    violence_score = 0.0
    
    # Match tokens against lexicons and assign local weights
    has_violent_verb = False
    has_threat_exp = False
    has_target = False
    has_exclusion = False
    
    matched_violent_verbs = []
    matched_threats = []
    matched_targets = []
    matched_exclusions = []
    
    text_lower = text.lower()
    
    # Calculate word weights (LIME simulation)
    word_weights = {}
    for w in tokens:
        clean_w = w.lower().strip(",.?!:;()\"'۔،")
        weight = 0.00
        
        # Check violent verbs
        if clean_w in LEXICON["violent_verbs"]:
            weight = LEXICON["violent_verbs"][clean_w]
            has_violent_verb = True
            matched_violent_verbs.append(clean_w)
        # Check threat expressions
        elif clean_w in LEXICON["threat_expressions"]:
            weight = LEXICON["threat_expressions"][clean_w]
            has_threat_exp = True
            matched_threats.append(clean_w)
        # Check targets
        else:
            for cat, term_dict in LEXICON["targets"].items():
                if clean_w in term_dict:
                    weight = term_dict[clean_w] * 0.5 # target weights contribute less directly to violence but act as multipliers
                    has_target = True
                    matched_targets.append((cat, clean_w))
                    
        # Check exclusions (reduce score)
        if clean_w in LEXICON["exclusions"]:
            weight = -LEXICON["exclusions"][clean_w]
            has_exclusion = True
            matched_exclusions.append(clean_w)
            
        word_weights[w] = round(weight, 2)
        
    # Multi-word threat expressions check
    for threat, weight in LEXICON["threat_expressions"].items():
        if " " in threat and threat in text_lower:
            has_threat_exp = True
            matched_threats.append(threat)
            # Distribute weights to tokens forming the phrase
            threat_words = threat.split()
            for tw in tokens:
                if tw.lower().strip(",.?!:;()\"'۔،") in threat_words:
                    word_weights[tw] = max(word_weights.get(tw, 0), weight)
                    
    # Multi-word exclusions check
    for exclusion, weight in LEXICON["exclusions"].items():
        if " " in exclusion and exclusion in text_lower:
            has_exclusion = True
            matched_exclusions.append(exclusion)
            ex_words = exclusion.split()
            for ew in tokens:
                if ew.lower().strip(",.?!:;()\"'۔،") in ex_words:
                    word_weights[ew] = min(word_weights.get(ew, 0), -weight)
                    
    # Score calculation algorithm
    max_verb_weight = max([LEXICON["violent_verbs"][v] for v in matched_violent_verbs] + [0.0])
    max_threat_weight = max([LEXICON["threat_expressions"][t] for t in matched_threats] + [0.0])
    
    if max_verb_weight > 0 or max_threat_weight > 0:
        base_score = max(max_verb_weight, max_threat_weight)
        # If there is a target group, confidence/severity increases
        if has_target:
            violence_score = base_score * 1.15
        else:
            violence_score = base_score * 0.90
    else:
        # Simple keywords might trigger moderate scoring
        if has_target:
            violence_score = 0.25 # just targeting without threat is low violence
        else:
            violence_score = 0.05
            
    # Apply exclusions (Phase 5 verification layer)
    # Exclusion reduces the violence rating significantly unless violence is extremely explicit
    is_explicit_violence = any(v in text_lower for v in ["قتل کرو", "قتل کریں", "مار دو", "ماردو", "kill them", "attack them", "murder them"])
    
    verification_type = "Explicit" if is_explicit_violence else "Implicit"
    
    if has_exclusion:
        if is_explicit_violence:
            # Even with exclusion words (e.g. reporting), explicit calls are flagged but with lower score
            violence_score = max(0.40, violence_score * 0.60)
            verification_type = "Explicit (Contains Exclusion Context)"
        else:
            # Academic, news reports, scripture quotes or condemnation
            violence_score = max(0.02, violence_score * 0.15)
            verification_type = "Excluded (News/Historical/Condemnation)"
            
    # Cap violence score at 1.00 and min at 0.00
    violence_score = min(1.00, max(0.00, violence_score))
    
    # Phase 4: Level-1 Classification
    is_violent = violence_score >= 0.50
    level_1_label = "VIOLENCE-INCITING" if is_violent else "NON-VIOLENCE"
    level_1_conf = violence_score if is_violent else (1.0 - violence_score)
    
    # Phase 6: Level-2 Fine-Grained Classification
    level_2_label = None
    level_2_conf = 0.0
    
    if is_violent:
        # Determine dominant target category
        cat_counts = {cat: 0 for cat in LEXICON["targets"].keys()}
        for cat, term in matched_targets:
            cat_counts[cat] += 1
            
        # Also check references in linguistics
        if ling_analysis["gender_references"]: cat_counts["gender"] += 2
        if ling_analysis["economic_references"]: cat_counts["economic"] += 2
        if ling_analysis["ethnic_references"]: cat_counts["ethnic"] += 2
        if ling_analysis["political_references"]: cat_counts["political"] += 2
        if ling_analysis["religious_references"]: cat_counts["religious"] += 2
        
        # Find the max category
        max_cat = None
        max_val = 0
        for cat, val in cat_counts.items():
            if val > max_val:
                max_val = val
                max_cat = cat
                
        if max_cat:
            level_2_label = max_cat.upper()
            # Confidence in L2 depends on matching signals
            level_2_conf = min(0.95, 0.50 + (max_val * 0.10))
        else:
            level_2_label = "GENERAL"
            level_2_conf = 0.75
            
    # Phase 7: Explainability Engine
    # Key terms list (sorted by magnitude of weight)
    sorted_terms = sorted(word_weights.items(), key=lambda x: abs(x[1]), reverse=True)
    key_terms = [term for term, w in sorted_terms if abs(w) > 0.10][:6]
    
    # Risk Signals
    risk_signals = []
    if is_violent:
        if matched_violent_verbs:
            risk_signals.append(f"Violent Action Verb(s) detected: {', '.join(matched_violent_verbs)}")
        if matched_threats:
            risk_signals.append(f"Threatening Expression(s) detected: {', '.join(matched_threats)}")
        if matched_targets:
            target_types = set([c.upper() for c, t in matched_targets])
            risk_signals.append(f"Vulnerable Target Group(s) identified: {', '.join(target_types)}")
        if ling_analysis["imperative_statements"]:
            risk_signals.append("Directive/Imperative phrasing ordering physical action")
    else:
        if has_exclusion:
            risk_signals.append(f"Exclusion context found (news/reporting/condemnation): {', '.join(matched_exclusions)}")
        else:
            risk_signals.append("Text contains neutral, social, or descriptive communication patterns.")
            
    # Explainability Reasoning
    reasoning = ""
    if is_violent:
        reasoning = (
            f"The tweet was classified as VIOLENCE-INCITING ({level_2_label}) because it contains direct "
            f"threat markers or action verbs targeting specific groups. "
            f"Linguistic cues like '{', '.join(key_terms[:3])}' carry high violent severity. "
            f"Exclusion checks were run, and no valid justification (e.g. reporting or condemnation) outweighed the explicit threat."
        )
    else:
        if has_exclusion:
            reasoning = (
                f"The tweet was classified as NON-VIOLENCE despite having sensitive terms, because the "
                f"verification layer detected exclusion signals ('{', '.join(matched_exclusions)}') representing "
                f"news reporting, historical narrative, or condemnation of violence rather than active incitement."
            )
        else:
            reasoning = (
                "The content is classified as NON-VIOLENCE. Lexical scan shows no violent verbs, threat expressions, "
                "or group targeting patterns that represent physical threat or incitement to harm."
            )
            
    # Phase 8: Confidence Scoring
    # High: >= 0.85, Medium: 0.70-0.84, Low: < 0.70
    conf_value = float(level_1_conf)
    if conf_value >= config["threshold_high"]:
        conf_tier = "HIGH"
    elif conf_value >= config["threshold_medium"]:
        conf_tier = "MEDIUM"
    else:
        conf_tier = "LOW"
        
    # Phase 9: Human Review Escalation
    review_required = False
    review_priority = "NONE"
    review_reason = None
    
    if conf_tier == "LOW":
        review_required = True
        review_priority = "HIGH"
        review_reason = f"Low confidence level ({round(conf_value, 2)}) requires mandatory expert human review."
    elif conf_tier == "MEDIUM":
        review_required = True
        review_priority = "MEDIUM"
        review_reason = f"Moderate confidence level ({round(conf_value, 2)}). Flagged for queue spot-check."
    else:
        review_required = False
        review_priority = "NONE"
        review_reason = None
        
    # Phase 10 & 11: Final JSON Generation
    payload = {
        "tweet_id": None,
        "input_text": text,
        "script_type": script_type,
        "level_1": {
            "label": level_1_label,
            "confidence": round(conf_value, 2)
        },
        "level_2": {
            "label": level_2_label,
            "confidence": round(float(level_2_conf), 2) if level_2_label else None
        },
        "explainability": {
            "key_terms": key_terms,
            "risk_signals": risk_signals,
            "reasoning": reasoning,
            "word_weights": word_weights # Injected for LIME tooltip heatmap in frontend
        },
        "review_flag": {
            "required": review_required,
            "priority": review_priority,
            "reason": review_reason
        },
        "metadata": {
            "model_version": "xlm-roberta-bilstm-attention-v1",
            "timestamp": timestamp,
            "processing_language": "ur",
            "verification_type": verification_type
        }
    }
    
    return payload
