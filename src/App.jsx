import React, { useState, useEffect } from 'react';
import { Terminal, Inbox, Sliders, BarChart3, HelpCircle, Activity } from 'lucide-react';
import Playground from './components/Playground';
import ModerationQueue from './components/ModerationQueue';
import PolicyConfigurator from './components/PolicyConfigurator';
import Analytics from './components/Analytics';

export default function App() {
  const [activeTab, setActiveTab] = useState('playground');
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [stats, setStats] = useState({ total_analyzed: 0, flagged_violence: 0, pending_reviews: 0 });
  const [toasts, setToasts] = useState([]);
  
  // Retro Dropdown menus states
  const [activeMenu, setActiveMenu] = useState(null); // 'file', 'action', 'options', 'help'
  const [showAbout, setShowAbout] = useState(false);
  const [listenMode, setListenMode] = useState('OFF');

  const showToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/history');
      if (res.ok) {
        const data = await res.json();
        setHistory(data);
      }
    } catch (e) {
      console.error("Error fetching history:", e);
    } finally {
      setHistoryLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/stats');
      if (res.ok) {
        const data = await res.json();
        setStats({
          total_analyzed: data.total_analyzed,
          flagged_violence: data.flagged_violence,
          pending_reviews: data.pending_reviews
        });
      }
    } catch (e) {
      console.error("Error fetching stats:", e);
    }
  };

  useEffect(() => {
    fetchHistory();
    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleNewAnalysis = () => {
    fetchHistory();
    fetchStats();
  };

  const handleRefreshHistory = () => {
    fetchHistory();
    fetchStats();
    showToast("Synced Database Logs");
  };

  const handleHistoryItemClick = (item) => {
    if (item.review_flag.required) {
      setActiveTab('queue');
      showToast("Triage case selected", "info");
    }
  };

  // Retro Actions
  const handleClearHistory = async () => {
    showToast("History clearing is disabled in demo mode", "warning");
    setActiveMenu(null);
  };

  const toggleListen = () => {
    const next = listenMode === 'OFF' ? 'ON' : 'OFF';
    setListenMode(next);
    showToast(`Microphone Listening: ${next}`, "info");
    setActiveMenu(null);
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', paddingBottom: '40px' }}>
      
      {/* ────────────────── TOAST PORTAL ────────────────── */}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className="toast-item" style={{ border: '2px solid #000', borderRadius: '0', background: '#ffffcc', color: '#000' }}>
            <span>{t.type === 'success' ? 'ℹ️' : '⚠️'}</span>
            <span>{t.message}</span>
          </div>
        ))}
      </div>

      {/* ────────────────── MAIN WINDOW ────────────────── */}
      <div className="win98-window">
        
        {/* Title Bar */}
        <div className="win98-title-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>🛡️ Mutakallim Moderation Suite v1.0 - UrduGuard NLP Engine</span>
          </div>
          <div className="win98-title-buttons">
            <button className="win98-btn win98-control-btn">_</button>
            <button className="win98-btn win98-control-btn">🗖</button>
            <button className="win98-btn win98-control-btn" onClick={() => setShowAbout(true)} style={{ color: 'red' }}>X</button>
          </div>
        </div>

        {/* Menu Bar with Dropping lists */}
        <div className="win98-menu-bar" style={{ position: 'relative', zIndex: 1000 }}>
          
          {/* File Dropdown */}
          <div style={{ position: 'relative' }}>
            <span className="win98-menu-item" onClick={() => setActiveMenu(activeMenu === 'file' ? null : 'file')}>
              File
            </span>
            {activeMenu === 'file' && (
              <div className="win98-window" style={{ position: 'absolute', top: '20px', left: 0, minWidth: '150px', zIndex: 9999, padding: '2px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <button className="win98-btn" style={{ justifyContent: 'flex-start', border: 'none', textAlign: 'left', width: '100%' }}
                          onClick={() => { setActiveTab('playground'); setActiveMenu(null); }}>
                    Open Playground
                  </button>
                  <button className="win98-btn" style={{ justifyContent: 'flex-start', border: 'none', textAlign: 'left', width: '100%' }}
                          onClick={handleClearHistory}>
                    Reset Session Log
                  </button>
                  <hr style={{ border: 'none', borderBottom: '1px solid #808080', margin: '2px 0' }} />
                  <button className="win98-btn" style={{ justifyContent: 'flex-start', border: 'none', textAlign: 'left', width: '100%' }}
                          onClick={() => { showToast("Close browser tab to exit"); setActiveMenu(null); }}>
                    Exit
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Action Dropdown */}
          <div style={{ position: 'relative' }}>
            <span className="win98-menu-item" onClick={() => setActiveMenu(activeMenu === 'action' ? null : 'action')}>
              Action
            </span>
            {activeMenu === 'action' && (
              <div className="win98-window" style={{ position: 'absolute', top: '20px', left: 0, minWidth: '160px', zIndex: 9999, padding: '2px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <button className="win98-btn" style={{ justifyContent: 'flex-start', border: 'none', textAlign: 'left', width: '100%' }}
                          onClick={() => { setActiveTab('queue'); setActiveMenu(null); }}>
                    Triage Escalated Cases
                  </button>
                  <button className="win98-btn" style={{ justifyContent: 'flex-start', border: 'none', textAlign: 'left', width: '100%' }}
                          onClick={() => { handleRefreshHistory(); setActiveMenu(null); }}>
                    Sync Database
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Options Dropdown */}
          <div style={{ position: 'relative' }}>
            <span className="win98-menu-item" onClick={() => setActiveMenu(activeMenu === 'options' ? null : 'options')}>
              Options
            </span>
            {activeMenu === 'options' && (
              <div className="win98-window" style={{ position: 'absolute', top: '20px', left: 0, minWidth: '160px', zIndex: 9999, padding: '2px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <button className="win98-btn" style={{ justifyContent: 'flex-start', border: 'none', textAlign: 'left', width: '100%' }}
                          onClick={toggleListen}>
                    Listen Mic: {listenMode}
                  </button>
                  <button className="win98-btn" style={{ justifyContent: 'flex-start', border: 'none', textAlign: 'left', width: '100%' }}
                          onClick={() => { setActiveTab('policies'); setActiveMenu(null); }}>
                    Tweak Thresholds
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Help Dropdown */}
          <div style={{ position: 'relative' }}>
            <span className="win98-menu-item" onClick={() => setActiveMenu(activeMenu === 'help' ? null : 'help')}>
              Help
            </span>
            {activeMenu === 'help' && (
              <div className="win98-window" style={{ position: 'absolute', top: '20px', left: 0, minWidth: '150px', zIndex: 9999, padding: '2px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <button className="win98-btn" style={{ justifyContent: 'flex-start', border: 'none', textAlign: 'left', width: '100%' }}
                          onClick={() => { showToast("Hierarchical Urdu NLP Classifier document loaded in logs."); setActiveMenu(null); }}>
                    Moderation Guidelines
                  </button>
                  <button className="win98-btn" style={{ justifyContent: 'flex-start', border: 'none', textAlign: 'left', width: '100%' }}
                          onClick={() => { setShowAbout(true); setActiveMenu(null); }}>
                    About Mutakallim
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>

        {/* Closing dropdown menus on outside clicks */}
        {activeMenu && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99 }} onClick={() => setActiveMenu(null)}></div>
        )}

        {/* Tab Selection */}
        <div style={{ padding: '8px 8px 0px 8px' }}>
          <div className="win98-tabs">
            {[
              { id: 'playground', label: 'Urdu Text Box (Playground)', icon: <Terminal size={12} /> },
              { id: 'queue', label: `Escalation Queue (${stats.pending_reviews})`, icon: <Inbox size={12} /> },
              { id: 'policies', label: 'Policy Thresholds', icon: <Sliders size={12} /> },
              { id: 'analytics', label: 'System Analytics', icon: <BarChart3 size={12} /> }
            ].map(tab => (
              <div
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`win98-tab ${activeTab === tab.id ? 'active' : ''}`}
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Window Body Panel Content */}
        <div style={{
          backgroundColor: 'var(--win-bg)',
          border: '1px solid',
          borderTopColor: 'var(--win-btn-highlight)',
          borderLeftColor: 'var(--win-btn-highlight)',
          borderRightColor: 'var(--win-btn-dark-shadow)',
          borderBottomColor: 'var(--win-btn-dark-shadow)',
          padding: '16px',
          margin: '0 8px 8px 8px',
          minHeight: '420px',
          boxShadow: 'inset 1px 1px 0px var(--win-btn-face)'
        }}>
          {activeTab === 'playground' && <Playground onNewModeration={handleNewAnalysis} showToast={showToast} />}
          {activeTab === 'queue' && <ModerationQueue onRefreshHistory={handleRefreshHistory} showToast={showToast} />}
          {activeTab === 'policies' && <PolicyConfigurator showToast={showToast} />}
          {activeTab === 'analytics' && <Analytics showToast={showToast} />}
        </div>

        {/* Status Bar */}
        <div style={{ padding: '0 8px 6px 8px' }}>
          <div className="win98-status-bar">
            <div className="win98-status-panel" style={{ flex: 1 }}>Mic Listen: {listenMode}</div>
            <div className="win98-status-panel" style={{ flex: 1.2 }}>Mode: Normal Classifier</div>
            <div className="win98-status-panel" style={{ flex: 1 }}>Ingested: {stats.total_analyzed}</div>
            <div className="win98-status-panel" style={{ flex: 1, color: 'darkred', fontWeight: 'bold' }}>Violations: {stats.flagged_violence}</div>
            <div className="win98-status-panel" style={{ flex: 1.2, color: stats.pending_reviews > 0 ? 'brown' : 'inherit' }}>Pending Audit: {stats.pending_reviews}</div>
            <div className="win98-status-panel" style={{ flex: 0.8 }}>CAPS</div>
          </div>
        </div>

      </div>

      {/* ────────────────── LOG FEED HISTORY PANEL ────────────────── */}
      <div className="win98-window">
        <div className="win98-title-bar" style={{ background: '#808080' }}>
          <span>📋 Database Log Feeds</span>
        </div>
        <div style={{ padding: '8px' }}>
          {historyLoading ? (
            <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Loading audit streams...</p>
          ) : history.length === 0 ? (
            <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>No records logged.</p>
          ) : (
            <div className="win98-inset" style={{ maxHeight: '180px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px', background: '#fff' }}>
              {history.map(item => {
                const violent = item.level_1.label === 'VIOLENCE-INCITING';
                const reqReview = item.review_flag.required;
                
                return (
                  <div
                    key={item.tweet_id}
                    onClick={() => handleHistoryItemClick(item)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '4px 6px',
                      borderBottom: '1px solid #dfdfdf',
                      fontSize: '11px',
                      cursor: reqReview ? 'pointer' : 'default',
                      backgroundColor: reqReview ? '#ffffea' : 'transparent'
                    }}
                  >
                    <span style={{ fontSize: '9px', fontWeight: 'bold', color: violent ? 'darkred' : 'green' }}>
                      [{violent ? 'VIOLENT' : 'SAFE'}]
                    </span>
                    <span style={{ color: '#808080', fontSize: '10px' }}>
                      {new Date(item.timestamp).toLocaleTimeString()}
                    </span>
                    <span style={{
                      flex: 1,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      textAlign: item.script_type === 'nastaliq' ? 'right' : 'left',
                      direction: item.script_type === 'nastaliq' ? 'rtl' : 'ltr',
                      fontFamily: item.script_type === 'nastaliq' ? 'Noto Nastaliq Urdu' : 'inherit',
                      fontSize: item.script_type === 'nastaliq' ? '1.1rem' : 'inherit'
                    }}>
                      {item.input_text}
                    </span>
                    {reqReview && (
                      <span style={{ fontSize: '9px', background: '#ffc0c0', border: '1px solid red', padding: '0 4px', color: 'red', fontWeight: 'bold' }}>
                        AUDIT ESCALATED
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ────────────────── ABOUT DIALOG POPUP MODAL ────────────────── */}
      {showAbout && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 99999 }}>
          <div className="win98-window" style={{ minWidth: '320px', maxWidth: '400px' }}>
            <div className="win98-title-bar">
              <span>About Mutakallim Moderation Suite</span>
              <button className="win98-btn win98-control-btn" onClick={() => setShowAbout(false)}>X</button>
            </div>
            
            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', textAlign: 'center' }}>
              <span style={{ fontSize: '32px' }}>🛡️</span>
              <div>
                <h4 style={{ fontWeight: 'bold', fontSize: '14px' }}>UrduGuard Moderation Suite</h4>
                <span style={{ fontSize: '10px', color: '#808080' }}>Mutakallim Legacy Edition v1.0.0</span>
              </div>
              
              <div className="win98-inset" style={{ width: '100%', fontSize: '11px', textAlign: 'left', background: '#fff', lineHeight: '1.5' }}>
                <strong>Engine:</strong> XLM-RoBERTa + BiLSTM + Attention<br />
                <strong>Explainability:</strong> Perturbation LIME Attribution<br />
                <strong>Languages:</strong> Urdu Nastaliq, Roman Urdu, Switched-Mixed.<br /><br />
                Dedicated to classical Urdu NLP research frameworks. All rights reserved &copy; 2026.
              </div>

              <button className="win98-btn" onClick={() => setShowAbout(false)} style={{ width: '80px' }}>
                OK
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
