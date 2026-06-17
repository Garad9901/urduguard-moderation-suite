import React, { useState, useEffect } from 'react';
import { BarChart3, Activity, ShieldAlert, Download, TrendingUp } from 'lucide-react';

export default function Analytics({ showToast }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (e) {
      console.error("Error fetching stats:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  const triggerExport = () => {
    if (showToast) showToast("Log exports queued to floppy disk drive A:/");
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '40px', color: '#808080' }}>
        <span>Retrieving system logs statistics...</span>
      </div>
    );
  }

  const defaultStats = stats || {
    total_analyzed: 0,
    flagged_violence: 0,
    pending_reviews: 0,
    resolved_reviews: 0,
    script_distribution: { nastaliq: 0, roman_urdu: 0, mixed: 0, unknown: 0 },
    category_distribution: { GENDER: 0, ECONOMIC: 0, ETHNIC: 0, POLITICAL: 0, RELIGIOUS: 0, GENERAL: 0 }
  };

  const safeCount = defaultStats.total_analyzed - defaultStats.flagged_violence;
  const safePercentage = defaultStats.total_analyzed > 0 
    ? Math.round((safeCount / defaultStats.total_analyzed) * 100) 
    : 100;
    
  const violationPercentage = defaultStats.total_analyzed > 0 
    ? Math.round((defaultStats.flagged_violence / defaultStats.total_analyzed) * 100) 
    : 0;

  const maxCatValue = Math.max(...Object.values(defaultStats.category_distribution), 1);
  const totalScripts = Object.values(defaultStats.script_distribution).reduce((a, b) => a + b, 0) || 1;

  const scriptColors = {
    nastaliq: '#06b6d4',
    roman_urdu: '#000080',
    mixed: '#a855f7',
    unknown: '#808080'
  };

  // Line points
  const linePoints = [
    { x: 30, y: 140, day: "Mon", scans: 12 },
    { x: 90, y: 110, day: "Tue", scans: 24 },
    { x: 150, y: 150, day: "Wed", scans: 8 },
    { x: 210, y: 60, day: "Thu", scans: 45 },
    { x: 270, y: 90, day: "Fri", scans: 32 },
    { x: 330, y: 40, day: "Sat", scans: 58 },
    { x: 390, y: 80, day: "Sun", scans: 38 }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      
      {/* ── KPI Grid cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '8px' }}>
        
        {/* Total Scanned */}
        <div className="win98-window" style={{ padding: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#808080', borderBottom: '1px solid #808080', paddingBottom: '2px', marginBottom: '6px' }}>
            <span>TOTAL SCAN RUNS</span>
            <Activity size={12} />
          </div>
          <span style={{ fontSize: '28px', fontWeight: 'bold' }}>{defaultStats.total_analyzed}</span>
          <span style={{ fontSize: '10px', color: '#808080', display: 'block' }}>Ingested session records</span>
        </div>

        {/* Violations Flagged */}
        <div className="win98-window" style={{ padding: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#808080', borderBottom: '1px solid #808080', paddingBottom: '2px', marginBottom: '6px' }}>
            <span>VIOLATIONS FLAGGED</span>
            <ShieldAlert size={12} style={{ color: 'darkred' }} />
          </div>
          <span style={{ fontSize: '28px', fontWeight: 'bold', color: 'darkred' }}>{defaultStats.flagged_violence}</span>
          <span style={{ fontSize: '10px', color: '#808080', display: 'block' }}>{violationPercentage}% incitement rate</span>
        </div>

        {/* F1 gauge L1 */}
        <div className="win98-window" style={{ padding: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#808080', borderBottom: '1px solid #808080', paddingBottom: '2px', marginBottom: '6px' }}>
            <span>LEVEL 1 ACCURACY</span>
          </div>
          <span style={{ fontSize: '28px', fontWeight: 'bold' }}>95.86%</span>
          <span style={{ fontSize: '10px', color: '#808080', display: 'block' }}>Binary classification F1</span>
        </div>

        {/* F1 gauge L2 */}
        <div className="win98-window" style={{ padding: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#808080', borderBottom: '1px solid #808080', paddingBottom: '2px', marginBottom: '6px' }}>
            <span>LEVEL 2 ACCURACY</span>
          </div>
          <span style={{ fontSize: '28px', fontWeight: 'bold' }}>90.49%</span>
          <span style={{ fontSize: '10px', color: '#808080', display: 'block' }}>6-class fine-grained F1</span>
        </div>

      </div>

      {/* ── Line Trend Graph & Category Chart ── */}
      <div className="win98-grid-2">
        
        {/* Trend Volume */}
        <div className="win98-window" style={{ padding: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #808080', paddingBottom: '4px', marginBottom: '10px' }}>
            <span style={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <TrendingUp size={14} /> Moderation Volumetric Trend
            </span>
            <button className="win98-btn" onClick={triggerExport} style={{ fontSize: '9px', padding: '1px 6px' }}>
              Export CSV
            </button>
          </div>

          <div className="win98-inset" style={{ background: '#fff', overflowX: 'auto', padding: '10px 4px 4px 4px' }}>
            <svg width="380" height="150" style={{ overflow: 'visible', margin: '0 auto' }}>
              {/* grid lines */}
              {[30, 60, 90, 120].map(y => (
                <line key={y} x1="25" y1={y} x2="360" y2={y} stroke="#dfdfdf" strokeWidth="1" />
              ))}
              
              {/* labels */}
              {linePoints.map(p => (
                <text key={p.day} x={p.x - 20} y="145" fill="#808080" fontSize="8">{p.day}</text>
              ))}

              {/* points scans labels */}
              {linePoints.map(p => (
                <text key={p.x} x={p.x - 20} y={p.y - 6} fill="#000" fontSize="8" fontWeight="bold">{p.scans}</text>
              ))}

              {/* curve */}
              <path 
                d={`M ${linePoints.map(p => `${p.x - 20} ${p.y}`).join(' L ')}`}
                fill="none"
                stroke="#000080"
                strokeWidth="2"
              />

              {/* dots */}
              {linePoints.map(p => (
                <circle 
                  key={p.day} 
                  cx={p.x - 20} 
                  cy={p.y} 
                  r="3.5" 
                  fill="#fff" 
                  stroke="#1084d0" 
                  strokeWidth="2" 
                />
              ))}
            </svg>
          </div>
        </div>

        {/* L2 details bar chart */}
        <div className="win98-window" style={{ padding: '10px' }}>
          <div style={{ borderBottom: '1px solid #808080', paddingBottom: '4px', marginBottom: '12px', fontWeight: 'bold' }}>
            📊 Motivation Incitement Shares (Level 2)
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {Object.entries(defaultStats.category_distribution).map(([cat, val]) => {
              const pct = maxCatValue > 0 ? (val / maxCatValue) * 100 : 0;
              let barColor = '#000080';
              if (cat === 'GENDER') barColor = '#800000';
              if (cat === 'ECONOMIC') barColor = '#808000';
              if (cat === 'ETHNIC') barColor = '#008080';
              if (cat === 'RELIGIOUS') barColor = '#800080';
              
              return (
                <div key={cat} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px' }}>
                  <span style={{ width: '70px', fontWeight: 'bold' }}>{cat}</span>
                  <div className="win98-inset" style={{ flex: '1', height: '12px', background: '#fff', padding: '1px', borderRadius: '0' }}>
                    <div style={{ 
                      width: `${pct}%`, 
                      height: '100%', 
                      backgroundColor: barColor,
                      transition: 'width 0.5s ease'
                    }}></div>
                  </div>
                  <span style={{ width: '20px', textAnchor: 'end', fontWeight: 'bold' }}>{val}</span>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Script shares */}
      <div className="win98-window" style={{ padding: '12px' }}>
        <div style={{ borderBottom: '1px solid #808080', paddingBottom: '4px', marginBottom: '10px', fontWeight: 'bold' }}>
          💻 Ingested Script Character Shares
        </div>
        
        {/* Horizontal Progress Stack bar */}
        <div className="win98-progress" style={{ height: '24px', width: '100%', marginBottom: '14px' }}>
          {Object.entries(defaultStats.script_distribution).map(([script, val]) => {
            const widthPct = (val / totalScripts) * 100;
            if (widthPct === 0) return null;
            return (
              <div key={script} style={{
                width: `${widthPct}%`,
                backgroundColor: scriptColors[script],
                height: '100%',
                borderRight: '1px solid #c0c0c0'
              }} title={`${script}: ${val}`}></div>
            );
          })}
        </div>

        {/* details list */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px' }}>
          {Object.entries(defaultStats.script_distribution).map(([script, val]) => {
            const pct = Math.round((val / totalScripts) * 100);
            const color = scriptColors[script];
            const name = script === 'nastaliq' ? 'Nastaliq' 
              : script === 'roman_urdu' ? 'Roman Urdu'
              : script === 'mixed' ? 'Mixed Switched'
              : 'Unsupported';
              
            return (
              <div key={script} className="win98-inset" style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#fff' }}>
                <div style={{ width: '10px', height: '10px', backgroundColor: color, border: '1px solid #808080' }}></div>
                <div style={{ display: 'flex', flexDirection: 'column', fontSize: '11px' }}>
                  <strong>{name} script</strong>
                  <span style={{ color: '#808080', fontSize: '10px' }}>{val} items ({pct}%)</span>
                </div>
              </div>
            );
          })}
        </div>

      </div>

    </div>
  );
}
