'use client';

import { useEffect, useState } from 'react';

const FY_START = new Date('2026-06-01');
const FY_END = new Date('2027-05-31');
const NB_TARGET = 1150000;

const WON_STAGES = new Set(['991972440', '1232737356', '1232737357']);
const LOST_STAGES = new Set(['1333036975', '1313733002', '1333995120', '1333995121', '1333995122']);

const STAGE_LABELS = {
  '991972440': 'Won / Contracted',
  '1232737356': 'Live / In Progress',
  '1232737357': 'Complete',
  '991972439': 'Final Round',
  '991972438': 'Awaiting Feedback',
  '991972437': 'Brief Received',
  '991972436': 'Brief Expected',
  '991972435': 'Warm',
  '991972434': 'Speculative',
  '1237244825': 'Meeting Booked',
  '1333036975': 'Lost',
  '1313733002': 'Closed Lost',
};

const QUARTERS = [
  { label: 'Q1', period: 'Jun–Aug 2026', start: new Date('2026-06-01'), end: new Date('2026-08-31'), target: 150000 },
  { label: 'Q2', period: 'Sep–Nov 2026', start: new Date('2026-09-01'), end: new Date('2026-11-30'), target: 250000 },
  { label: 'Q3', period: 'Dec–Feb 2027', start: new Date('2026-12-01'), end: new Date('2027-02-28'), target: 350000 },
  { label: 'Q4', period: 'Mar–May 2027', start: new Date('2027-03-01'), end: new Date('2027-05-31'), target: 250000 },
];

const OPPORTUNITY_TIERS = [
  { status: 'Immediate Opportunity', label: 'Immediate', color: '#2563A8', bg: '#E3EEFB', dot: '#2563A8' },
  { status: 'Mid-Term Opportunity', label: 'Mid-Term', color: '#854F0B', bg: '#FDF0E0', dot: '#EF9F27' },
  { status: 'Long-Term', label: 'Long-Term', color: '#5F5E5A', bg: '#F0EFEA', dot: '#888780' },
];

const MEETING_TARGETS = { monthly: 4, quarterly: 12 };

const fmt = (n) => '£' + Math.round(n).toLocaleString('en-GB');
const fmtK = (n) => n >= 1000000 ? '£' + (n / 1000000).toFixed(1) + 'm' : n === 0 ? '£0' : '£' + Math.round(n / 1000) + 'k';

const today = new Date();
const fyDays = (FY_END - FY_START) / 86400000;
const elapsed = Math.max(0, (today - FY_START) / 86400000);
const timePct = Math.min(Math.round((elapsed / fyDays) * 100), 100);

function RAGBar({ current, target, unit = '£' }) {
  const pct = Math.min(Math.round((current / target) * 100), 100);
  const color = pct >= timePct ? '#4a7c2f' : pct >= timePct * 0.6 ? '#b87d1a' : '#c0392b';
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#888', marginBottom: 4 }}>
        <span>{unit === '£' ? fmtK(current) : current}</span>
        <span>{unit === '£' ? fmtK(target) : target}</span>
      </div>
      <div style={{ background: '#eeede8', borderRadius: 4, height: 7, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, background: color, height: '100%', borderRadius: 4, transition: 'width 0.8s ease' }} />
      </div>
      <div style={{ fontSize: 11, color, marginTop: 3, fontWeight: 600 }}>{pct}% of target</div>
    </div>
  );
}

export default function Dashboard() {
  const [deals, setDeals] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all');

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const t = Date.now();
      const [dealsRes, contactsRes] = await Promise.all([fetch('/api/deals?t=' + t, { cache: 'no-store' }), fetch('/api/contacts?t=' + t, { cache: 'no-store' })]);
      const dealsData = await dealsRes.json();
      const contactsData = await contactsRes.json();
      if (dealsData.error) throw new Error(dealsData.error);
      if (contactsData.error) throw new Error(contactsData.error);
      setDeals(dealsData.deals || []);
      setContacts(contactsData.contacts || []);
      setLastUpdated(new Date());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // NB deals
  const fyDeals = deals.filter(d => {
    const close = new Date(d.properties.closedate);
    return close >= FY_START && close <= FY_END;
  });
  const nbDeals = fyDeals.filter(d => d.properties.dealtype === 'newbusiness');
  const nbWon = nbDeals.filter(d => WON_STAGES.has(d.properties.dealstage));
  const nbPipeline = nbDeals.filter(d => !WON_STAGES.has(d.properties.dealstage) && !LOST_STAGES.has(d.properties.dealstage));
  const nbLost = nbDeals.filter(d => LOST_STAGES.has(d.properties.dealstage));
  const nbWonTotal = nbWon.reduce((s, d) => s + (parseFloat(d.properties.amount) || 0), 0);
  const nbPipeTotal = nbPipeline.reduce((s, d) => s + (parseFloat(d.properties.amount) || 0), 0);
  const winRate = nbWon.length + nbLost.length > 0 ? Math.round((nbWon.length / (nbWon.length + nbLost.length)) * 100) : 0;
  const remaining = Math.max(0, NB_TARGET - nbWonTotal);

  // Quarter data
  const quarterData = QUARTERS.map(q => {
    const qWon = nbWon.filter(d => { const c = new Date(d.properties.closedate); return c >= q.start && c <= q.end; });
    const qPipe = nbPipeline.filter(d => { const c = new Date(d.properties.closedate); return c >= q.start && c <= q.end; });
    return {
      ...q,
      wonVal: qWon.reduce((s, d) => s + (parseFloat(d.properties.amount) || 0), 0),
      pipeVal: qPipe.reduce((s, d) => s + (parseFloat(d.properties.amount) || 0), 0),
      isActive: today >= q.start && today <= q.end,
    };
  });

  // Meetings — contacts with timeline date set
  const meetingContacts = contacts.filter(c => {
    if (!OPPORTUNITY_TIERS.map(t => t.status).includes(c.properties.hs_lead_status)) return false;
    if (!c.properties.timeline) return false;
    const meetingDate = new Date(c.properties.timeline);
    return meetingDate >= FY_START && meetingDate <= FY_END;
  });

  // Tier breakdown
  const tierData = OPPORTUNITY_TIERS.map(tier => {
    const tierContacts = meetingContacts.filter(c => c.properties.hs_lead_status === tier.status);
    const totalBudget = tierContacts.reduce((s, c) => s + (parseFloat(c.properties.budget) || 0), 0);
    return { ...tier, count: tierContacts.length, totalBudget, contacts: tierContacts };
  });

  const totalMeetingValue = tierData.reduce((s, t) => s + t.totalBudget, 0);
  const totalMeetingCount = meetingContacts.length;

  // Meetings by quarter
  const meetingsByQuarter = {};
  meetingContacts.forEach(c => {
    const d = new Date(c.properties.timeline);
    if (isNaN(d)) return;
    const q = QUARTERS.find(q => d >= q.start && d <= q.end);
    if (q) meetingsByQuarter[q.label] = (meetingsByQuarter[q.label] || 0) + 1;
  });

  // Current month meetings
  const currentMonthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const currentMonthMeetings = meetingContacts.filter(c => {
    const d = new Date(c.properties.timeline);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` === currentMonthKey;
  }).length;

  // Pipeline by stage
  const stageGroups = {};
  [...nbWon, ...nbPipeline].forEach(d => {
    const stage = STAGE_LABELS[d.properties.dealstage] || d.properties.dealstage;
    if (!stageGroups[stage]) stageGroups[stage] = { count: 0, value: 0 };
    stageGroups[stage].count++;
    stageGroups[stage].value += parseFloat(d.properties.amount) || 0;
  });
  const maxStageValue = Math.max(...Object.values(stageGroups).map(s => s.value), 1);

  // Deal table
  const filteredDeals = nbDeals.filter(d => {
    if (activeFilter === 'won') return WON_STAGES.has(d.properties.dealstage);
    if (activeFilter === 'pipeline') return !WON_STAGES.has(d.properties.dealstage) && !LOST_STAGES.has(d.properties.dealstage);
    if (activeFilter === 'lost') return LOST_STAGES.has(d.properties.dealstage);
    return true;
  }).sort((a, b) => (parseFloat(b.properties.amount) || 0) - (parseFloat(a.properties.amount) || 0));

  const s = {
    page: { minHeight: '100vh', background: '#f7f7f5', fontFamily: "'Inter', -apple-system, sans-serif", padding: '2rem' },
    inner: { maxWidth: 1000, margin: '0 auto' },
    sectionLabel: { fontSize: 11, fontWeight: 600, color: '#aaa', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 12 },
    card: { background: '#fff', border: '1px solid #eee', borderRadius: 12, padding: '1.1rem 1.25rem' },
    cardLabel: { fontSize: 12, color: '#999', marginBottom: 4 },
    cardValue: { fontSize: 28, fontWeight: 600, color: '#1a1a18', lineHeight: 1.1 },
    cardSub: { fontSize: 12, color: '#bbb', marginTop: 5 },
    divider: { border: 'none', borderTop: '1px solid #eee', margin: '24px 0' },
    grid4: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 28 },
    grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 28 },
    grid3: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 28 },
    filterBtn: (active) => ({
      fontSize: 12, padding: '4px 12px', border: '1px solid', borderRadius: 20, cursor: 'pointer',
      borderColor: active ? '#1a1a18' : '#ddd', background: active ? '#1a1a18' : '#fff',
      color: active ? '#fff' : '#666', fontWeight: active ? 500 : 400,
    }),
    table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
    th: { fontSize: 11, fontWeight: 500, color: '#aaa', textAlign: 'left', padding: '6px 10px', borderBottom: '1px solid #eee' },
    td: { padding: '9px 10px', borderBottom: '1px solid #f0f0ee', color: '#333', verticalAlign: 'middle' },
  };

  const stageBadge = (stageId) => {
    const styles = {
      won: { background: '#eaf3de', color: '#3a6b10' },
      final: { background: '#e3eefb', color: '#1a5fa5' },
      brief: { background: '#fdf0e0', color: '#8a520c' },
      warm: { background: '#fce8f0', color: '#993356' },
      spec: { background: '#f0efea', color: '#666' },
      lost: { background: '#fceaea', color: '#a32d2d' },
    };
    const cls = WON_STAGES.has(stageId) ? 'won' : LOST_STAGES.has(stageId) ? 'lost' : ['991972439'].includes(stageId) ? 'final' : ['991972438','991972437','991972436'].includes(stageId) ? 'brief' : ['991972435'].includes(stageId) ? 'warm' : 'spec';
    return { ...styles[cls], fontSize: 11, padding: '2px 8px', borderRadius: 20, fontWeight: 500, display: 'inline-block' };
  };

  if (loading) return (
    <div style={{ ...s.page, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center', color: '#888' }}>
        <div style={{ fontSize: 16, marginBottom: 6 }}>Loading dashboard...</div>
        <div style={{ fontSize: 13, color: '#bbb' }}>Fetching live HubSpot data</div>
      </div>
    </div>
  );

  if (error) return (
    <div style={{ ...s.page, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 16, color: '#c0392b', marginBottom: 8 }}>Failed to load data</div>
        <div style={{ fontSize: 13, color: '#888', marginBottom: 16 }}>{error}</div>
        <button onClick={fetchData} style={{ ...s.filterBtn(false), padding: '8px 16px' }}>Try again</button>
      </div>
    </div>
  );

  return (
    <div style={s.page}>
      <div style={s.inner}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 600, color: '#1a1a18' }}>New Business Performance</div>
            <div style={{ fontSize: 13, color: '#aaa', marginTop: 4 }}>
              The Department &nbsp;·&nbsp; FY Jun 2026 – May 2027 &nbsp;·&nbsp; Target: £1.15m
              {lastUpdated && ` · Updated ${lastUpdated.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`}
            </div>
          </div>
          <button onClick={fetchData} style={{ fontSize: 12, padding: '6px 14px', border: '1px solid #ddd', borderRadius: 8, background: '#fff', cursor: 'pointer', color: '#555' }}>↻ Refresh</button>
        </div>

        {/* Top metrics */}
        <div style={s.sectionLabel}>Overview</div>
        <div style={s.grid4}>
          <div style={s.card}>
            <div style={s.cardLabel}>NB won this FY</div>
            <div style={s.cardValue}>{fmtK(nbWonTotal)}</div>
            <div style={{ marginTop: 12 }}><RAGBar current={nbWonTotal} target={NB_TARGET} /></div>
          </div>
          <div style={s.card}>
            <div style={s.cardLabel}>Still to win</div>
            <div style={s.cardValue}>{fmtK(remaining)}</div>
            <div style={s.cardSub}>to hit £1.15m target</div>
          </div>
          <div style={s.card}>
            <div style={s.cardLabel}>NB pipeline</div>
            <div style={s.cardValue}>{fmtK(nbPipeTotal)}</div>
            <div style={s.cardSub}>{nbPipeline.length} active deals</div>
          </div>
          <div style={s.card}>
            <div style={s.cardLabel}>Win rate</div>
            <div style={s.cardValue}>{winRate}%</div>
            <div style={s.cardSub}>vs 30% target · {nbWon.length} won, {nbLost.length} lost</div>
          </div>
        </div>

        <hr style={s.divider} />

        {/* Meetings attended — opportunity tiers */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
          <div style={s.sectionLabel}>Meetings attended — opportunity pipeline</div>
          <div style={{ fontSize: 12, color: '#aaa' }}>{totalMeetingCount} total · est. {fmtK(totalMeetingValue)}</div>
        </div>
        <div style={s.grid3}>
          {tierData.map(tier => (
            <div key={tier.status} style={{ ...s.card, borderTop: `3px solid ${tier.dot}` }}>
              <div style={{ display: 'flex', align: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: tier.color, background: tier.bg, padding: '2px 8px', borderRadius: 20 }}>{tier.label}</span>
              </div>
              <div style={{ display: 'flex', gap: 20, marginTop: 8 }}>
                <div>
                  <div style={s.cardLabel}>Meetings</div>
                  <div style={{ ...s.cardValue, fontSize: 32 }}>{tier.count}</div>
                </div>
                <div>
                  <div style={s.cardLabel}>Est. value</div>
                  <div style={{ ...s.cardValue, fontSize: 32 }}>{fmtK(tier.totalBudget)}</div>
                </div>
              </div>
              {tier.count === 0 && (
                <div style={{ fontSize: 12, color: '#ccc', marginTop: 8 }}>No meetings yet</div>
              )}
            </div>
          ))}
        </div>

        {/* Meeting cadence */}
        <div style={{ ...s.card, marginBottom: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: '#555' }}>Monthly cadence</div>
            <div style={{ fontSize: 12, color: '#aaa' }}>Target: {MEETING_TARGETS.monthly}/month · {MEETING_TARGETS.quarterly}/quarter</div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
            {QUARTERS.map(q => (
              <div key={q.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: q.isActive ? '#1a1a18' : '#888', marginBottom: 4, fontWeight: q.isActive ? 600 : 400 }}>
                  <span>{q.label} {q.period.split(' ')[0]}</span>
                  <span>{meetingsByQuarter[q.label] || 0}/{MEETING_TARGETS.quarterly}</span>
                </div>
                <div style={{ background: '#eeede8', borderRadius: 4, height: 6, overflow: 'hidden' }}>
                  <div style={{ width: `${Math.min(((meetingsByQuarter[q.label] || 0) / MEETING_TARGETS.quarterly) * 100, 100)}%`, height: '100%', background: (meetingsByQuarter[q.label] || 0) >= MEETING_TARGETS.quarterly ? '#4a7c2f' : '#b87d1a', borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <hr style={s.divider} />

        {/* Quarterly NB targets */}
        <div style={s.grid2}>
          <div>
            <div style={s.sectionLabel}>Quarterly NB targets</div>
            <div style={s.card}>
              {quarterData.map(q => (
                <div key={q.label} style={{ marginBottom: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
                    <div>
                      <span style={{ fontSize: 13, fontWeight: 600, color: q.isActive ? '#1a1a18' : '#555' }}>{q.label}</span>
                      <span style={{ fontSize: 11, color: '#aaa', marginLeft: 6 }}>{q.period}</span>
                      {q.isActive && <span style={{ fontSize: 10, background: '#e3eefb', color: '#1a5fa5', borderRadius: 10, padding: '1px 6px', marginLeft: 6, fontWeight: 600 }}>Current</span>}
                    </div>
                    <span style={{ fontSize: 12, color: '#888' }}>target {fmtK(q.target)}</span>
                  </div>
                  <div style={{ background: '#f5f5f3', borderRadius: 6, height: 30, overflow: 'hidden', position: 'relative' }}>
                    <div style={{ position: 'absolute', left: 0, top: 0, height: '100%', width: `${Math.min((q.wonVal / q.target) * 100, 100)}%`, background: '#4a7c2f', borderRadius: 6 }} />
                    <div style={{ position: 'absolute', left: `${Math.min((q.wonVal / q.target) * 100, 100)}%`, top: 0, height: '100%', width: `${Math.min((q.pipeVal / q.target) * 100, 100 - Math.min((q.wonVal / q.target) * 100, 100))}%`, background: '#c8ddb8', borderRadius: '0 6px 6px 0' }} />
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', padding: '0 10px', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 12, fontWeight: 500, color: q.wonVal > 0 ? '#fff' : '#888' }}>{fmtK(q.wonVal)} won</span>
                      {q.pipeVal > 0 && <span style={{ fontSize: 11, color: '#444' }}>{fmtK(q.pipeVal)} in pipe</span>}
                    </div>
                  </div>
                </div>
              ))}
              <div style={{ display: 'flex', gap: 16, marginTop: 4 }}>
                <span style={{ fontSize: 11, color: '#888', display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 10, background: '#4a7c2f', borderRadius: 2, display: 'inline-block' }} /> Won</span>
                <span style={{ fontSize: 11, color: '#888', display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 10, background: '#c8ddb8', borderRadius: 2, display: 'inline-block' }} /> Pipeline</span>
              </div>
            </div>
          </div>

          {/* NB pipeline by stage */}
          <div>
            <div style={s.sectionLabel}>NB pipeline by stage</div>
            <div style={s.card}>
              {Object.entries(stageGroups).sort((a, b) => b[1].value - a[1].value).map(([stage, data]) => (
                <div key={stage} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                  <div style={{ fontSize: 13, color: '#555', minWidth: 140 }}>{stage}</div>
                  <div style={{ flex: 1, background: '#f0efea', borderRadius: 4, height: 8, overflow: 'hidden' }}>
                    <div style={{ width: `${(data.value / maxStageValue) * 100}%`, height: '100%', background: '#378ADD', borderRadius: 4 }} />
                  </div>
                  <div style={{ fontSize: 12, color: '#888', minWidth: 70, textAlign: 'right' }}>{fmtK(data.value)}</div>
                  <div style={{ fontSize: 11, color: '#bbb', minWidth: 44, textAlign: 'right' }}>{data.count} deal{data.count !== 1 ? 's' : ''}</div>
                </div>
              ))}
              {Object.keys(stageGroups).length === 0 && <div style={{ color: '#bbb', fontSize: 13, textAlign: 'center', padding: 16 }}>No NB deals tagged yet</div>}
            </div>
          </div>
        </div>

        <hr style={s.divider} />

        {/* Deal table */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
          <div style={s.sectionLabel}>New business deals</div>
          <div style={{ display: 'flex', gap: 6, marginLeft: 8 }}>
            {[['all', 'All'], ['pipeline', 'Pipeline'], ['won', 'Won'], ['lost', 'Lost']].map(([val, label]) => (
              <button key={val} onClick={() => setActiveFilter(val)} style={s.filterBtn(activeFilter === val)}>{label}</button>
            ))}
          </div>
        </div>
        <div style={{ ...s.card, padding: 0, overflow: 'hidden' }}>
          <table style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>Deal</th>
                <th style={s.th}>Stage</th>
                <th style={{ ...s.th, textAlign: 'right' }}>Value</th>
                <th style={{ ...s.th, textAlign: 'right' }}>Close date</th>
              </tr>
            </thead>
            <tbody>
              {filteredDeals.map(d => (
                <tr key={d.id}>
                  <td style={s.td}>{d.properties.dealname}</td>
                  <td style={s.td}><span style={stageBadge(d.properties.dealstage)}>{STAGE_LABELS[d.properties.dealstage] || d.properties.dealstage}</span></td>
                  <td style={{ ...s.td, textAlign: 'right', fontWeight: 500 }}>{d.properties.amount ? fmt(parseFloat(d.properties.amount)) : '—'}</td>
                  <td style={{ ...s.td, textAlign: 'right', color: '#888' }}>{d.properties.closedate ? new Date(d.properties.closedate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' }) : '—'}</td>
                </tr>
              ))}
              {filteredDeals.length === 0 && <tr><td colSpan={4} style={{ ...s.td, textAlign: 'center', color: '#aaa', padding: 32 }}>No deals found</td></tr>}
            </tbody>
          </table>
        </div>

        <div style={{ marginTop: 24, fontSize: 11, color: '#ccc', textAlign: 'center' }}>
          The Department · New Business Dashboard · Data refreshes on page load
        </div>
      </div>
    </div>
  );
}
