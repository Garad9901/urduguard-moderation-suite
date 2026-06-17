import React, { useState, useEffect } from 'react';
import { Save, BookOpen } from 'lucide-react';

export default function PolicyConfigurator({ showToast }) {
  const [config, setConfig] = useState({ threshold_high: 0.85, threshold_medium: 0.70 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchWord, setSearchWord] = useState('');

  const dictionary = {
    violent_verbs: [
      { word: "مارو / maro / kill", weight: 0.95 },
      { word: "قتل / qatl / murder", weight: 0.98 },
      { word: "جلا / jalado / burn", weight: 0.90 },
      { word: "ختم / khatam / destroy", weight: 0.85 },
      { word: "گولی / goli / shoot", weight: 0.95 },
      { word: "حملہ / attack / assault", weight: 0.88 },
      { word: "دھماکہ / bomb / blast", weight: 0.90 }
    ],
    threat_expressions: [
      { word: "سبق سکھائیں / sabaq sikha / teach lesson", weight: 0.85 },
      { word: "انتقام / intiqam / revenge", weight: 0.80 },
      { word: "بدلہ / badla / vengeance", weight: 0.75 },
      { word: "چھوڑیں گے نہیں / chorenge nahi", weight: 0.85 },
      { word: "mita do / wipe out", weight: 0.85 },
      { word: "خون / khoon / blood", weight: 0.70 }
    ],
    exclusions: [
      { word: "مذمت / condemn / muzammat", weight: -0.90 },
      { word: "افسوس / sad / afsos", weight: -0.80 },
      { word: "پولیس / police / arrest", weight: -0.70 },
      { word: "رپورٹ / report / khabar", weight: -0.60 },
      { word: "قرآن / quran / scripture", weight: -0.60 },
      { word: "حدیث / hadith", weight: -0.60 },
      { word: "امن / peace / safety", weight: -0.80 }
    ]
  };

  useEffect(() => {
    fetch('/api/config')
      .then(res => res.json())
      .then(data => {
        setConfig(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Error loading config:", err);
        setLoading(false);
      });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      if (res.ok) {
        if (showToast) showToast("Moderation Policies saved");
      } else {
        if (showToast) showToast("Failed to write configurations", "warning");
      }
    } catch (e) {
      console.error(e);
      if (showToast) showToast("Network config error", "warning");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '40px', color: '#808080' }}>
        <span>Loading policy parameters...</span>
      </div>
    );
  }

  const getFilteredDict = () => {
    const query = searchWord.toLowerCase().trim();
    if (!query) return dictionary;

    const filtered = {};
    Object.entries(dictionary).forEach(([key, list]) => {
      filtered[key] = list.filter(item => item.word.toLowerCase().includes(query));
    });
    return filtered;
  };

  const filteredDict = getFilteredDict();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      
      {/* Threshold configuration */}
      <div className="win98-window" style={{ padding: '12px' }}>
        <div style={{ borderBottom: '1px solid #808080', paddingBottom: '4px', marginBottom: '14px', fontWeight: 'bold' }}>
          🛡️ Escalation Threshold Configuration (SLIDERS)
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {/* Slider 1 */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '4px' }}>
              <span>Auto-Classification Threshold:</span>
              <strong>{(config.threshold_high * 100).toFixed(0)}% Confidence</strong>
            </div>
            <input 
              type="range" 
              min="0.75" 
              max="0.99" 
              step="0.01"
              value={config.threshold_high}
              onChange={(e) => setConfig({ ...config, threshold_high: parseFloat(e.target.value) })}
              style={{ width: '100%', cursor: 'pointer' }}
            />
            <span style={{ fontSize: '9px', color: '#808080', display: 'block', marginTop: '2px' }}>
              Confidence results equal to or greater than this parameter resolve automatically.
            </span>
          </div>

          {/* Slider 2 */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '4px' }}>
              <span>Spot-Check Review Threshold:</span>
              <strong>{(config.threshold_medium * 100).toFixed(0)}% Confidence</strong>
            </div>
            <input 
              type="range" 
              min="0.50" 
              max="0.74" 
              step="0.01"
              value={config.threshold_medium}
              onChange={(e) => setConfig({ ...config, threshold_medium: parseFloat(e.target.value) })}
              style={{ width: '100%', cursor: 'pointer' }}
            />
            <span style={{ fontSize: '9px', color: '#808080', display: 'block', marginTop: '2px' }}>
              Confidence boundaries between this slider and the auto-classify parameter resolve to spot-checks.
            </span>
          </div>

          {/* Setup review logic box */}
          <div className="win98-inset" style={{ background: '#fff', fontSize: '11px', lineHeight: '1.4' }}>
            <span style={{ fontWeight: 'bold', display: 'block', borderBottom: '1px dashed #808080', paddingBottom: '2px', marginBottom: '4px' }}>
              Escalation Matrix Resolved Logic:
            </span>
            - Scores &lt; {(config.threshold_medium * 100).toFixed(0)}% &mdash; <strong>HIGH PRIORITY AUDIT</strong> (Mandatory Review)<br />
            - Scores {(config.threshold_medium * 100).toFixed(0)}% to {(config.threshold_high * 100 - 1).toFixed(0)}% &mdash; <strong>MEDIUM PRIORITY AUDIT</strong> (Spot check)<br />
            - Scores &ge; {(config.threshold_high * 100).toFixed(0)}% &mdash; <strong>AUTO RESOLVED</strong> (Bypasses human review)
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
            <button className="win98-btn" onClick={handleSave} disabled={saving} style={{ fontWeight: 'bold' }}>
              <Save size={12} /> {saving ? 'Writing...' : 'Save Policies'}
            </button>
          </div>

        </div>
      </div>

      {/* Dictionary viewer */}
      <div className="win98-window" style={{ padding: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #808080', paddingBottom: '4px', marginBottom: '12px' }}>
          <span style={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <BookOpen size={14} /> Audit Lexicon Dictionaries
          </span>
          
          <input 
            type="text" 
            placeholder="Search word..."
            value={searchWord}
            onChange={(e) => setSearchWord(e.target.value)}
            style={{
              backgroundColor: '#fff',
              border: '1px solid #808080',
              fontSize: '11px',
              padding: '2px 4px',
              outline: 'none'
            }}
          />
        </div>

        <div className="win98-grid-3">
          
          {/* Verbs */}
          <div className="win98-inset" style={{ background: '#fff' }}>
            <span style={{ color: 'darkred', fontWeight: 'bold', fontSize: '11px', display: 'block', borderBottom: '1px solid #808080', paddingBottom: '3px', marginBottom: '6px' }}>
              Action Verbs (Violent)
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', maxHeight: '140px', overflowY: 'auto' }}>
              {filteredDict.violent_verbs.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
                  <span>{item.word}</span>
                  <strong style={{ color: 'darkred' }}>+{item.weight}</strong>
                </div>
              ))}
            </div>
          </div>

          {/* Threats */}
          <div className="win98-inset" style={{ background: '#fff' }}>
            <span style={{ color: 'brown', fontWeight: 'bold', fontSize: '11px', display: 'block', borderBottom: '1px solid #808080', paddingBottom: '3px', marginBottom: '6px' }}>
              Threat Expressions
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', maxHeight: '140px', overflowY: 'auto' }}>
              {filteredDict.threat_expressions.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
                  <span>{item.word}</span>
                  <strong style={{ color: 'brown' }}>+{item.weight}</strong>
                </div>
              ))}
            </div>
          </div>

          {/* Exclusions */}
          <div className="win98-inset" style={{ background: '#fff' }}>
            <span style={{ color: 'green', fontWeight: 'bold', fontSize: '11px', display: 'block', borderBottom: '1px solid #808080', paddingBottom: '3px', marginBottom: '6px' }}>
              Exclusion Contexts
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', maxHeight: '140px', overflowY: 'auto' }}>
              {filteredDict.exclusions.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
                  <span>{item.word}</span>
                  <strong style={{ color: 'green' }}>{item.weight}</strong>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
