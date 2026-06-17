import React, { useState, useEffect } from 'react';
import { UserCheck, ShieldCheck, AlertCircle, RefreshCw } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function ModerationQueue({ onRefreshHistory, showToast }) {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('PENDING'); // PENDING or RESOLVED
  const [priorityFilter, setPriorityFilter] = useState('ALL'); // ALL, HIGH, MEDIUM
  const [notes, setNotes] = useState({});
  const [overrides, setOverrides] = useState({});
  const [actingId, setActingId] = useState(null);

  const fetchQueue = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/queue');
      if (res.ok) {
        const data = await res.json();
        setQueue(data);
      }
    } catch (e) {
      console.error("Error fetching queue:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, []);

  const handleAction = async (queueId, actionType, overrideL1 = null, overrideL2 = null) => {
    setActingId(queueId);
    try {
      const res = await fetch('/api/queue/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queue_id: queueId,
          action: actionType,
          override_l1: overrideL1,
          override_l2: overrideL2,
          reviewer_notes: notes[queueId] || ""
        })
      });

      if (res.ok) {
        confetti({
          particleCount: 60,
          spread: 50,
          origin: { y: 0.8 }
        });
        
        if (showToast) showToast(`Action executed: ${actionType}`);
        await fetchQueue();
        if (onRefreshHistory) onRefreshHistory();
      } else {
        if (showToast) showToast("Failed to process audit resolution", "warning");
      }
    } catch (e) {
      console.error(e);
      if (showToast) showToast("API unreachable", "warning");
    } finally {
      setActingId(null);
    }
  };

  const toggleOverrideEdit = (queueId) => {
    setOverrides(prev => ({
      ...prev,
      [queueId]: prev[queueId] ? null : {
        l1: queue.find(q => q.queue_id === queueId).model_verdict,
        l2: queue.find(q => q.queue_id === queueId).model_category || 'GENERAL'
      }
    }));
  };

  const handleOverrideSelectL1 = (queueId, val) => {
    setOverrides(prev => ({
      ...prev,
      [queueId]: {
        ...prev[queueId],
        l1: val,
        l2: val === 'NON-VIOLENCE' ? null : prev[queueId].l2
      }
    }));
  };

  const handleOverrideSelectL2 = (queueId, val) => {
    setOverrides(prev => ({
      ...prev,
      [queueId]: {
        ...prev[queueId],
        l2: val
      }
    }));
  };

  const getFilteredItems = () => {
    let items = queue.filter(item => 
      activeTab === 'PENDING' ? item.status === 'PENDING' : item.status !== 'PENDING'
    );
    
    if (activeTab === 'PENDING' && priorityFilter !== 'ALL') {
      items = items.filter(item => item.priority === priorityFilter);
    }
    
    return items;
  };

  const displayedItems = getFilteredItems();
  const pendingCount = queue.filter(item => item.status === 'PENDING').length;
  const resolvedCount = queue.filter(item => item.status !== 'PENDING').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      
      {/* ── Filters Toolbar ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', borderBottom: '1px solid #808080', paddingBottom: '8px' }}>
        
        {/* Toggle options */}
        <div style={{ display: 'flex', gap: '4px' }}>
          <button 
            className="win98-btn" 
            onClick={() => setActiveTab('PENDING')}
            style={{ fontWeight: activeTab === 'PENDING' ? 'bold' : 'normal' }}
          >
            Pending Triage ({pendingCount})
          </button>
          <button 
            className="win98-btn" 
            onClick={() => setActiveTab('RESOLVED')}
            style={{ fontWeight: activeTab === 'RESOLVED' ? 'bold' : 'normal' }}
          >
            Resolved Audit Log ({resolvedCount})
          </button>
        </div>

        {/* Priority Filter */}
        {activeTab === 'PENDING' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px' }}>
            <span>Filter Priority:</span>
            <select 
              value={priorityFilter} 
              onChange={(e) => setPriorityFilter(e.target.value)}
              style={{
                backgroundColor: '#fff',
                border: '1px solid #808080',
                outline: 'none',
                fontSize: '11px',
                padding: '2px'
              }}
            >
              <option value="ALL">All priorities</option>
              <option value="HIGH">High priority only</option>
              <option value="MEDIUM">Medium priority only</option>
            </select>
          </div>
        )}

        <button className="win98-btn" onClick={fetchQueue} disabled={loading}>
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Sync
        </button>
      </div>

      {/* ── Cases list ── */}
      {loading ? (
        <p style={{ fontSize: '11px', textAlign: 'center', color: '#808080', padding: '20px' }}>Synchronizing audit logs...</p>
      ) : displayedItems.length === 0 ? (
        <div className="win98-inset" style={{ padding: '40px', textAlign: 'center', background: '#fff', color: '#808080' }}>
          <strong>No Triages Found</strong>
          <p style={{ fontSize: '11px', marginTop: '4px' }}>All items in this tab have been resolved or reviewed successfully.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {displayedItems.map((item) => {
            const isHigh = item.priority === 'HIGH';
            const overrideState = overrides[item.queue_id];
            
            return (
              <div key={item.queue_id} className="win98-window" style={{ padding: '10px' }}>
                
                {/* Meta details */}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#808080', marginBottom: '8px', borderBottom: '1px dashed #c0c0c0', paddingBottom: '4px' }}>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <strong style={{ color: isHigh ? 'darkred' : 'brown' }}>[{item.priority} PRIORITY]</strong>
                    <span>Script: {item.script_type.toUpperCase()}</span>
                  </div>
                  <span>{new Date(item.timestamp).toLocaleString()}</span>
                </div>

                {/* Urdu Input Box */}
                <div 
                  className={`win98-inset ${item.script_type === 'nastaliq' ? 'urdu-text' : ''}`}
                  style={{
                    background: '#000',
                    color: '#0f0',
                    fontSize: item.script_type === 'nastaliq' ? '1.35rem' : '0.95rem',
                    textAlign: item.script_type === 'nastaliq' ? 'right' : 'left',
                    direction: item.script_type === 'nastaliq' ? 'rtl' : 'ltr',
                    padding: '10px',
                    textShadow: '0 0 3px #0f0',
                    marginBottom: '10px'
                  }}
                >
                  {item.input_text}
                </div>

                {/* Info block */}
                <div style={{ background: '#ffffd0', border: '1px solid #808080', padding: '8px', fontSize: '11px', marginBottom: '10px', lineHeight: '1.4' }}>
                  <strong>Escalation Context:</strong> {item.reason}<br />
                  <div style={{ display: 'flex', gap: '14px', marginTop: '6px', borderTop: '1px dashed #808080', paddingTop: '4px', fontSize: '10px' }}>
                    <span>Model Verdict: <strong style={{ color: item.model_verdict === 'VIOLENCE-INCITING' ? 'darkred' : 'green' }}>{item.model_verdict}</strong></span>
                    {item.model_category && <span>Category: <strong>{item.model_category}</strong></span>}
                    <span>Confidence: <strong>{(item.confidence * 100).toFixed(0)}%</strong></span>
                  </div>
                </div>

                {/* Action Form */}
                {item.status === 'PENDING' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', borderTop: '1px solid #808080', paddingTop: '10px' }}>
                    
                    {/* Notes */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ fontSize: '10px', fontWeight: 'bold' }}>Reviewer Audit Notes:</span>
                      <input 
                        type="text" 
                        placeholder="Add review feedback notes (e.g., 'Correctly classified as religious threat', 'False positive, news context ignored')..."
                        value={notes[item.queue_id] || ''}
                        onChange={(e) => setNotes({ ...notes, [item.queue_id]: e.target.value })}
                        style={{
                          backgroundColor: '#fff',
                          border: '1px solid #808080',
                          padding: '4px 6px',
                          fontSize: '11px',
                          outline: 'none'
                        }}
                      />
                    </div>

                    {/* Override Editor */}
                    {overrideState && (
                      <div className="win98-window" style={{ padding: '8px', background: '#d6d3ce' }}>
                        <span style={{ fontSize: '10px', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Label Override Panel</span>
                        <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                          <div>
                            <span style={{ fontSize: '10px', color: '#808080', display: 'block' }}>L1 Verdict:</span>
                            <div style={{ display: 'flex', gap: '3px', marginTop: '2px' }}>
                              {['VIOLENCE-INCITING', 'NON-VIOLENCE'].map(l1 => (
                                <button
                                  key={l1}
                                  onClick={() => handleOverrideSelectL1(item.queue_id, l1)}
                                  className="win98-btn"
                                  style={{ fontWeight: overrideState.l1 === l1 ? 'bold' : 'normal', fontSize: '9px' }}
                                >
                                  {l1}
                                </button>
                              ))}
                            </div>
                          </div>

                          {overrideState.l1 === 'VIOLENCE-INCITING' && (
                            <div>
                              <span style={{ fontSize: '10px', color: '#808080', display: 'block' }}>L2 Category:</span>
                              <div style={{ display: 'flex', gap: '3px', marginTop: '2px', flexWrap: 'wrap' }}>
                                {['GENDER', 'ECONOMIC', 'ETHNIC', 'POLITICAL', 'RELIGIOUS', 'GENERAL'].map(l2 => (
                                  <button
                                    key={l2}
                                    onClick={() => handleOverrideSelectL2(item.queue_id, l2)}
                                    className="win98-btn"
                                    style={{ fontWeight: overrideState.l2 === l2 ? 'bold' : 'normal', fontSize: '9px' }}
                                  >
                                    {l2}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Submit buttons */}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                      <button className="win98-btn" onClick={() => toggleOverrideEdit(item.queue_id)} disabled={actingId === item.queue_id}>
                        {overrideState ? 'Cancel Override' : 'Modify Labels'}
                      </button>

                      {overrideState ? (
                        <button 
                          className="win98-btn" 
                          onClick={() => handleAction(item.queue_id, 'OVERRIDE', overrideState.l1, overrideState.l2)}
                          disabled={actingId === item.queue_id}
                          style={{ color: 'darkblue', fontWeight: 'bold' }}
                        >
                          Apply Override
                        </button>
                      ) : (
                        <button 
                          className="win98-btn" 
                          onClick={() => handleAction(item.queue_id, 'APPROVE')}
                          disabled={actingId === item.queue_id}
                          style={{ color: 'green', fontWeight: 'bold' }}
                        >
                          Approve Model Decision
                        </button>
                      )}
                    </div>

                  </div>
                )}

                {/* Audit notes preview for resolved cases */}
                {item.status !== 'PENDING' && item.reviewer_notes && (
                  <div style={{ borderTop: '1px dashed #c0c0c0', paddingTop: '6px', marginTop: '6px', fontSize: '10px', color: '#555', fontStyle: 'italic' }}>
                    <strong>Auditor Remarks:</strong> "{item.reviewer_notes}"
                  </div>
                )}

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
