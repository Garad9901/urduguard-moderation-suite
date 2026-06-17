import React, { useState, useEffect, useRef } from 'react';
import { Copy, CheckCircle, Search, HelpCircle, Keyboard, RefreshCw } from 'lucide-react';

export default function Playground({ onNewModeration, showToast }) {
  const [inputText, setInputText] = useState('عورتوں کو گھر سے باہر نکلنے پر مار دینا چاہیے');
  const [loading, setLoading] = useState(false);
  const [pipelineStep, setPipelineStep] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [presets, setPresets] = useState([]);
  const [copied, setCopied] = useState(false);
  
  // Retro & Keyboard States
  const [agentSpeech, setAgentSpeech] = useState("Assalam-o-Alaikum! Welcome to the Mutakallim Moderation Suite. Use the Virtual Urdu Keyboard below to type.");
  const [activeInspectorStep, setActiveInspectorStep] = useState(null);
  const [jsonSearchQuery, setJsonSearchQuery] = useState('');
  const [presetFilter, setPresetFilter] = useState('ALL');
  const [showUrduKeyboard, setShowUrduKeyboard] = useState(true); // Default open to show the new UI
  
  const textareaRef = useRef(null);

  // Urdu keyboard characters (alphabetically grouped rows)
  const urduKeysRow1 = ['آ', 'ا', 'ب', 'پ', 'ت', 'ٹ', 'ث', 'ج', 'چ', 'ح', 'خ'];
  const urduKeysRow2 = ['د', 'ڈ', 'ذ', 'ر', 'ڑ', 'ز', 'ژ', 'س', 'ش', 'ص', 'ض'];
  const urduKeysRow3 = ['ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ک', 'گ', 'ل', 'م', 'ن'];
  const urduKeysRow4 = ['و', 'ہ', 'ھ', 'ء', 'ی', 'ے'];

  const CAT_COLORS = {
    GENDER: '#f43f5e',
    ECONOMIC: '#f59e0b',
    ETHNIC: '#06b6d4',
    POLITICAL: '#e879f9',
    RELIGIOUS: '#a855f7',
    GENERAL: '#6366f1'
  };

  useEffect(() => {
    fetch('/api/presets')
      .then(res => res.json())
      .then(data => setPresets(data))
      .catch(e => console.error("Error loading presets:", e));
  }, []);

  const runAnalysis = async (textToAnalyze = inputText) => {
    const text = textToAnalyze.trim();
    if (!text) {
      setError("Text area cannot be empty.");
      setAgentSpeech("Excuse me, you must write some Urdu text in the CRT box first!");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    setPipelineStep(0);
    setActiveInspectorStep(null);
    setAgentSpeech("I am executing the 11-phase NLP pipeline. Simulating XLM-RoBERTa transformer embeddings...");

    const interval = setInterval(() => {
      setPipelineStep(prev => {
        if (prev >= 11) {
          clearInterval(interval);
          return 11;
        }
        return prev + 1;
      });
    }, 150);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });

      if (res.ok) {
        const data = await res.json();
        
        setTimeout(() => {
          clearInterval(interval);
          setPipelineStep(11);
          
          if (data.error === "LANGUAGE_NOT_SUPPORTED") {
            setError("LANGUAGE_NOT_SUPPORTED");
            setAgentSpeech("Warning! Script analyzer returned LANGUAGE_NOT_SUPPORTED. This content contains invalid scripts.");
            if (showToast) showToast("Language script unsupported", "warning");
          } else {
            setResult(data);
            if (onNewModeration) onNewModeration();
            
            const isV = data.level_1.label === 'VIOLENCE-INCITING';
            if (isV) {
              setAgentSpeech(`Incitement identified! Motivation: ${data.level_2.label}. Confidence: ${(data.level_1.confidence * 100).toFixed(0)}%. Escalating case to review queue.`);
            } else {
              setAgentSpeech(`Content verified safe. Decision: NON-VIOLENT (Confidence: ${(data.level_1.confidence * 100).toFixed(0)}%). Excluded report filters passed.`);
            }
            if (showToast) showToast("Execution completed");
          }
          setLoading(false);
        }, 500);

      } else {
        clearInterval(interval);
        setError("HTTP error");
        setAgentSpeech("An execution fault occurred while fetching predictions from the backend host.");
        setLoading(false);
      }
    } catch (e) {
      clearInterval(interval);
      setError("Connection Failure");
      setAgentSpeech("System Error: Moderation API is unreachable.");
      setLoading(false);
    }
  };

  const loadPreset = (presetText) => {
    setInputText(presetText);
    runAnalysis(presetText);
  };

  const triggerAudioSynthesis = () => {
    if (!inputText.trim()) {
      setAgentSpeech("There is nothing to read aloud!");
      return;
    }
    
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, audioCtx.currentTime);
      osc.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.1);
    } catch(e){}

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(inputText);
      const voices = window.speechSynthesis.getVoices();
      const urduVoice = voices.find(v => v.lang.includes('ur') || v.lang.includes('hi'));
      if (urduVoice) utterance.voice = urduVoice;
      utterance.rate = 0.85;
      window.speechSynthesis.speak(utterance);
      setAgentSpeech("Reading the Urdu text box content aloud...");
    } else {
      setAgentSpeech("TTS Speech Synthesis is unsupported on this browser engine.");
    }
  };

  const copyToClipboard = () => {
    if (!result) return;
    navigator.clipboard.writeText(JSON.stringify(result, null, 2));
    setCopied(true);
    if (showToast) showToast("JSON Payload Copied");
    setTimeout(() => setCopied(false), 2000);
  };

  // Keyboard button click handler
  const handleKeyboardPress = (char) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const value = textarea.value;

    const newValue = value.substring(0, start) + char + value.substring(end);
    setInputText(newValue);

    // Keep focus and position cursor right after the typed character
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + char.length, start + char.length);
    }, 0);
  };

  const handleBackspace = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const value = textarea.value;

    if (start === 0 && end === 0) return;

    let newValue = "";
    let cursorOffset = 0;

    if (start !== end) {
      newValue = value.substring(0, start) + value.substring(end);
      cursorOffset = start;
    } else {
      newValue = value.substring(0, start - 1) + value.substring(end);
      cursorOffset = start - 1;
    }

    setInputText(newValue);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(cursorOffset, cursorOffset);
    }, 0);
  };

  const getFilteredPresets = () => {
    if (presetFilter === 'ALL') return presets;
    return presets.filter(p => {
      if (presetFilter === 'NASTALIQ') return p.script === 'nastaliq';
      if (presetFilter === 'ROMAN') return p.script === 'roman_urdu';
      if (presetFilter === 'VIOLENT') return p.category === 'VIOLENCE-INCITING';
      if (presetFilter === 'EXCLUSION') return p.category === 'NON-VIOLENCE' && p.desc.toLowerCase().includes('exclusion');
      return true;
    });
  };

  const getFilteredJSON = () => {
    if (!result) return '';
    const raw = JSON.stringify(result, null, 2);
    if (!jsonSearchQuery.trim()) return raw;

    const lines = raw.split('\n');
    return lines.map(line => {
      if (line.toLowerCase().includes(jsonSearchQuery.toLowerCase())) {
        return `>> ${line}`;
      }
      return line;
    }).join('\n');
  };

  const getInspectorContent = (step) => {
    const details = {
      1: { title: "Phase 1: Role Init", desc: "Setting system parameters and active guidelines rules." },
      2: { title: "Phase 2: Script Detect", desc: result ? `Verified script category: ${result.script_type.toUpperCase()}` : "Evaluates Unicode ranges for Nastaliq vs Latin." },
      3: { title: "Phase 3: Preprocess Parse", desc: "Extracting references, target vectors, entities, and slang tokens." },
      4: { title: "Phase 4: Level-1 Binary", desc: result ? `Verdict resolved: ${result.level_1.label}` : "Main classification threshold check." },
      5: { title: "Phase 5: Verification Layer", desc: result ? `Checked reporting context: ${result.metadata.verification_type}` : "Verifies news report, historical context, and scripture exclusions." },
      6: { title: "Phase 6: Level-2 Category", desc: result && result.level_2.label ? `Class: ${result.level_2.label}` : "Determines the primary motivation of incitement." },
      7: { title: "Phase 7: LIME Engine", desc: result ? `${result.explainability.key_terms.length} key tokens weighted.` : "Feature contribution attributions resolver." },
      8: { title: "Phase 8: Confidence Score", desc: result ? `Percentage: ${(result.level_1.confidence * 100).toFixed(0)}%` : "Confidence metrics solver." },
      9: { title: "Phase 9: Escalation Flag", desc: result ? `Escalated: ${result.review_flag.required ? 'YES' : 'NO'}` : "Assesses review priority rules." },
      10: { title: "Phase 10: Schema Check", desc: "Validating output against draft-07 Pydantic schemas." },
      11: { title: "Phase 11: Serialization", desc: "Formats final schema objects into JSON outputs." }
    };
    return details[step];
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      
      {/* ── UPPER RETRO DESK GRID ── */}
      <div className="win98-grid-2">
        
        {/* Left: Writing box and Preset selectors */}
        <div className="win98-window" style={{ padding: '10px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #808080', paddingBottom: '4px' }}>
            <span style={{ fontWeight: 'bold' }}>✍️ Urdu Text Box for writing and editing urdu:</span>
            <button 
              className="win98-btn" 
              onClick={() => setShowUrduKeyboard(!showUrduKeyboard)}
              style={{ fontSize: '10px', display: 'flex', alignItems: 'center', gap: '4px', padding: '1px 6px' }}
            >
              <Keyboard size={12} /> Keyboard: {showUrduKeyboard ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* CRT Inset Box */}
          <div className="win98-crt-display">
            <textarea
              ref={textareaRef}
              rows={4}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                color: '#00ff00',
                outline: 'none',
                resize: 'none',
                fontFamily: 'Noto Nastaliq Urdu, monospace',
                fontSize: '1.4rem',
                lineHeight: '2.0',
                direction: 'rtl',
                textAlign: 'right'
              }}
            />
          </div>

          {/* Interactive Toolbar Actions matching image (تعارف, پڑھو, سنو, الوداع) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '6px' }}>
            <button className="win98-btn" onClick={() => loadPreset("آج کا موسم بہت خوبصورت ہے، سب کو مبارک ہو")} style={{ fontWeight: 'bold', fontSize: '12px' }}>
              تعارف (Intro)
            </button>
            <button className="win98-btn" onClick={() => runAnalysis()} disabled={loading} style={{ fontWeight: 'bold', fontSize: '12px', color: 'darkblue' }}>
              پڑھو (Verify)
            </button>
            <button className="win98-btn" onClick={triggerAudioSynthesis} style={{ fontWeight: 'bold', fontSize: '12px' }}>
              سنو (Speak)
            </button>
            <button className="win98-btn" onClick={() => { setInputText(''); setResult(null); setError(null); setAgentSpeech("Text reset. Awaiting new input."); }} style={{ fontWeight: 'bold', fontSize: '12px' }}>
              الوداع (Clear)
            </button>
          </div>

          {/* On-Screen Virtual Urdu Keyboard (اردو کی بورڈ) matching second image */}
          {showUrduKeyboard && (
            <div className="win98-window fade-in-card" style={{ padding: '8px', background: '#121212', border: '2px solid #808080', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '3px', marginBottom: '2px' }}>
                <span style={{ color: '#fff', fontSize: '11px', fontWeight: 'bold' }}>⌨️ اردو کی بورڈ (Virtual Urdu Keyboard)</span>
                <span style={{ color: '#808080', fontSize: '9px' }}>Phonetic Layout</span>
              </div>
              
              {/* Keyboard keys structure */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'center' }}>
                
                {/* Row 1 */}
                <div style={{ display: 'flex', gap: '3px', width: '100%', justifyContent: 'center' }}>
                  {urduKeysRow1.map(k => (
                    <button 
                      key={k} 
                      onClick={() => handleKeyboardPress(k)}
                      style={{
                        flex: 1, height: '28px', background: '#222', border: '1px solid #444', borderRadius: '4px', color: '#fff', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', outline: 'none'
                      }}
                      className="hover:bg-neutral-800 active:bg-neutral-700"
                    >
                      {k}
                    </button>
                  ))}
                </div>

                {/* Row 2 */}
                <div style={{ display: 'flex', gap: '3px', width: '100%', justifyContent: 'center' }}>
                  {urduKeysRow2.map(k => (
                    <button 
                      key={k} 
                      onClick={() => handleKeyboardPress(k)}
                      style={{
                        flex: 1, height: '28px', background: '#222', border: '1px solid #444', borderRadius: '4px', color: '#fff', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', outline: 'none'
                      }}
                      className="hover:bg-neutral-800 active:bg-neutral-700"
                    >
                      {k}
                    </button>
                  ))}
                </div>

                {/* Row 3 */}
                <div style={{ display: 'flex', gap: '3px', width: '100%', justifyContent: 'center' }}>
                  {urduKeysRow3.map(k => (
                    <button 
                      key={k} 
                      onClick={() => handleKeyboardPress(k)}
                      style={{
                        flex: 1, height: '28px', background: '#222', border: '1px solid #444', borderRadius: '4px', color: '#fff', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', outline: 'none'
                      }}
                      className="hover:bg-neutral-800 active:bg-neutral-700"
                    >
                      {k}
                    </button>
                  ))}
                </div>

                {/* Row 4 */}
                <div style={{ display: 'flex', gap: '3px', width: '100%', justifyContent: 'center' }}>
                  {urduKeysRow4.map(k => (
                    <button 
                      key={k} 
                      onClick={() => handleKeyboardPress(k)}
                      style={{
                        flex: 1, height: '28px', background: '#222', border: '1px solid #444', borderRadius: '4px', color: '#fff', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', outline: 'none'
                      }}
                      className="hover:bg-neutral-800 active:bg-neutral-700"
                    >
                      {k}
                    </button>
                  ))}
                </div>

                {/* Bottom function keys (Space, Backspace, quick inputs) */}
                <div style={{ display: 'flex', gap: '3px', width: '100%' }}>
                  <button 
                    onClick={() => handleKeyboardPress(' ')}
                    style={{
                      flex: 4, height: '28px', background: '#333', border: '1px solid #555', borderRadius: '4px', color: '#fff', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer'
                    }}
                  >
                    Space (خالی جگہ)
                  </button>
                  <button 
                    onClick={handleBackspace}
                    style={{
                      flex: 1.5, height: '28px', background: '#4a1111', border: '1px solid #802020', borderRadius: '4px', color: '#fff', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer'
                    }}
                  >
                    Backspace ⌫
                  </button>
                </div>

                {/* Common moderation triggers keys */}
                <div style={{ display: 'flex', gap: '3px', width: '100%', borderTop: '1px dashed #444', paddingTop: '4px', marginTop: '2px' }}>
                  <span style={{ color: '#808080', fontSize: '9px', alignSelf: 'center', marginRight: '4px' }}>Quick words:</span>
                  {['قتل کرو', 'مار دو', 'سبق سکھائیں', 'خبر', 'مذمت'].map(w => (
                    <button
                      key={w}
                      onClick={() => handleKeyboardPress(' ' + w)}
                      style={{
                        flex: 1, height: '20px', background: '#262626', border: '1px solid #444', borderRadius: '3px', color: '#aaa', fontSize: '9px', cursor: 'pointer'
                      }}
                    >
                      {w}
                    </button>
                  ))}
                </div>

              </div>
            </div>
          )}

          {/* Presets tab listing */}
          <div style={{ borderTop: '1px solid #808080', paddingTop: '10px' }}>
            <div style={{ display: 'flex', gap: '3px', borderBottom: '1px solid #808080', paddingBottom: '4px', overflowX: 'auto', marginBottom: '8px' }}>
              {['ALL', 'NASTALIQ', 'ROMAN', 'VIOLENT', 'EXCLUSION'].map(t => (
                <button
                  key={t}
                  onClick={() => setPresetFilter(t)}
                  style={{
                    fontSize: '9px',
                    fontWeight: 'bold',
                    padding: '2px 6px',
                    backgroundColor: presetFilter === t ? '#808080' : 'transparent',
                    color: presetFilter === t ? '#fff' : '#000',
                    border: '1px solid #808080',
                    cursor: 'pointer'
                  }}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="win98-inset" style={{ maxHeight: '100px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '3px', background: '#fff' }}>
              {getFilteredPresets().map(p => (
                <button
                  key={p.id}
                  onClick={() => loadPreset(p.text)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    fontSize: '11px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    width: '100%',
                    padding: '2px 4px'
                  }}
                  className="hover:bg-slate-100"
                >
                  <span style={{ color: p.category === 'VIOLENCE-INCITING' ? 'darkred' : 'green', fontWeight: 'bold', marginRight: '6px' }}>[{p.label}]</span>
                  {p.text}
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Right: Agent Speech Bubble, Genie visual and output verdict cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          
          {/* Agent bubble frame */}
          <div className="win98-window" style={{ padding: '12px', flex: 1, display: 'flex', gap: '10px', alignItems: 'flex-start', background: '#c0c0c0' }}>
            
            {/* The balloon */}
            <div style={{ flex: 1 }}>
              <div className="win98-bubble" style={{ width: '100%', maxWidth: '100%' }}>
                {agentSpeech}
              </div>
            </div>

            {/* Genie Icon wrapper */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
              <span style={{ fontSize: '48px', filter: 'drop-shadow(2px 4px 0px rgba(0,0,0,0.3))' }} role="img" aria-label="Genie">🧞</span>
              <span style={{ fontSize: '9px', fontWeight: 'bold', color: '#000080' }}>Genie Agent</span>
            </div>
          </div>

          {/* Loader bar segment */}
          {loading && (
            <div className="win98-window" style={{ padding: '8px' }}>
              <span style={{ fontSize: '10px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>
                Executing Pipeline: Phase {pipelineStep}/11
              </span>
              <div className="win98-progress">
                {Array.from({ length: pipelineStep }).map((_, idx) => (
                  <div key={idx} className="win98-progress-segment"></div>
                ))}
              </div>
            </div>
          )}

          {/* Verdict Card Output */}
          {!loading && result && (
            <div className="win98-window fade-in-card" style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #808080', paddingBottom: '4px' }}>
                <strong style={{ color: isViolent ? 'darkred' : 'green', fontSize: '12px' }}>
                  {isViolent ? '⚠️ VIOLENCE-INCITING' : '✅ NON-VIOLENCE'}
                </strong>
                <span>Score: {(result.level_1.confidence * 100).toFixed(0)}%</span>
              </div>
              
              {isViolent && result.level_2.label && (
                <div style={{ fontSize: '11px' }}>
                  <strong>Hierarchical Category (L2):</strong>{' '}
                  <span style={{ background: '#000080', color: '#fff', padding: '1px 6px', fontWeight: 'bold' }}>
                    {result.level_2.label}
                  </span>
                </div>
              )}

              {/* LIME highlights list */}
              <div>
                <span style={{ fontSize: '10px', color: '#808080', display: 'block', marginBottom: '4px' }}>Token Heatmap:</span>
                {renderLIMEHeatmap()}
              </div>

              {/* Escalations review box */}
              <div className="win98-inset" style={{
                background: result.review_flag.required ? '#ffeaea' : '#eafaea',
                borderColor: result.review_flag.required ? 'red' : 'green',
                fontSize: '11px',
                padding: '6px 8px'
              }}>
                <strong>Human Review:</strong> {result.review_flag.required ? `REQUIRED (${result.review_flag.priority} priority)` : 'Bypassed'}
              </div>
            </div>
          )}
        </div>

      </div>

      {/* ── LOWER DEBUGGER GRID ── */}
      <div className="win98-grid-2">
        
        {/* Clickable pipeline inspector */}
        <div className="win98-window" style={{ padding: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #808080', paddingBottom: '6px', marginBottom: '10px' }}>
            <span style={{ fontWeight: 'bold' }}>🔍 11-Phase Audit Inspector:</span>
            <span style={{ fontSize: '9px', color: '#808080' }}>Click node to view logic</span>
          </div>

          <div style={{ display: 'flex', gap: '14px' }}>
            {/* Steps panel */}
            <div className="win98-inset" style={{ flex: 1.1, padding: '4px', background: '#fff', maxHeight: '230px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {[
                { id: 1, title: "1. Role Init" },
                { id: 2, title: "2. Script Detect" },
                { id: 3, title: "3. Preprocess Parse" },
                { id: 4, title: "4. Level-1 Binary" },
                { id: 5, title: "5. Verification Layer" },
                { id: 6, title: "6. Level-2 Category" },
                { id: 7, title: "7. LIME Engine" },
                { id: 8, title: "8. Confidence Score" },
                { id: 9, title: "9. Escalation Flag" },
                { id: 10, title: "10. Schema Check" },
                { id: 11, title: "11. Serialization" }
              ].map(node => {
                const active = result || (loading && pipelineStep >= node.id);
                const isInspected = activeInspectorStep === node.id;
                
                return (
                  <button
                    key={node.id}
                    disabled={!active}
                    onClick={() => setActiveInspectorStep(node.id)}
                    style={{
                      border: 'none',
                      background: isInspected ? '#000080' : 'transparent',
                      color: isInspected ? '#fff' : active ? '#000' : '#808080',
                      cursor: active ? 'pointer' : 'not-allowed',
                      textAlign: 'left',
                      fontSize: '11px',
                      padding: '3px 6px',
                      width: '100%',
                      fontWeight: isInspected ? 'bold' : 'normal'
                    }}
                  >
                    {node.title} {active && '✓'}
                  </button>
                );
              })}
            </div>

            {/* Inspector content panel */}
            <div className="win98-inset" style={{ flex: 1.3, background: 'rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', gap: '8px', minHeight: '160px' }}>
              {activeInspectorStep ? (
                <>
                  <div style={{ borderBottom: '1px solid #808080', paddingBottom: '4px' }}>
                    <span style={{ fontSize: '9px', color: '#000080', fontWeight: 'bold' }}>AUDIT STEP DETAILED INFO</span>
                    <h5 style={{ fontWeight: 'bold', fontSize: '11px' }}>{getInspectorContent(activeInspectorStep).title}</h5>
                  </div>
                  <p style={{ fontSize: '11px', lineHeight: '1.4' }}>{getInspectorContent(activeInspectorStep).desc}</p>
                </>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100%', color: '#808080', textAlign: 'center', gap: '4px' }}>
                  <HelpCircle size={20} />
                  <span style={{ fontSize: '11px', fontWeight: 'bold' }}>Select active step node</span>
                  <p style={{ fontSize: '9px' }}>Click on any successfully resolved step node to inspect rules details.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* JSON Previewer */}
        <div className="win98-window" style={{ padding: '10px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #808080', paddingBottom: '4px', marginBottom: '8px' }}>
            <span style={{ fontWeight: 'bold' }}>📋 Output JSON Document:</span>
            <div style={{ display: 'flex', gap: '4px' }}>
              {result && (
                <>
                  <input 
                    type="text" 
                    placeholder="Find key..."
                    value={jsonSearchQuery}
                    onChange={(e) => setJsonSearchQuery(e.target.value)}
                    style={{
                      fontSize: '9px',
                      padding: '2px 4px',
                      width: '80px',
                      border: '1px solid #808080',
                      outline: 'none'
                    }}
                  />
                  <button className="win98-btn" onClick={copyToClipboard} style={{ padding: '1px 6px', fontSize: '10px' }}>
                    Copy
                  </button>
                </>
              )}
            </div>
          </div>

          <pre className="win98-inset" style={{
            flex: 1,
            maxHeight: '230px',
            overflowY: 'auto',
            fontFamily: 'monospace',
            fontSize: '11px',
            background: '#fff',
            whiteSpace: 'pre-wrap',
            margin: 0
          }}>
            {result ? getFilteredJSON() : `{\n  "status": "awaiting_input"\n}`}
          </pre>
        </div>

      </div>

    </div>
  );
}
