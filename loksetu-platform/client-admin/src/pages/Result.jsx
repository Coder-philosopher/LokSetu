'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList 
} from 'recharts';
import { 
  Vote, Activity, MapPin, RefreshCw, Trophy, AlertCircle, ShieldCheck, Clock, Users 
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8080';

const GOV_COLORS = ['#FF9933', '#138808', '#0A3D62', '#f59e0b', '#dc2626', '#8b5cf6', '#06b6d4'];

const Result = () => {
  const { t } = useTranslation();
  const [data, setData] = useState([]);
  const [totalVotes, setTotalVotes] = useState(0);
  const [constituencies, setConstituencies] = useState([]);
  const [constituency, setConstituency] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [pollInterval, setPollInterval] = useState(10);

  const leader = data.length > 0 && totalVotes > 0
    ? data.reduce((prev, current) => (prev.votes > current.votes) ? prev : current) 
    : null;

  // Fetch constituency list on mount
  useEffect(() => {
    const fetchConstituencies = async () => {
      try {
        const res = await fetch(`${API}/api/v1/results/`);
        if (!res.ok) return;
        const overall = await res.json();
        if (overall.constituencies?.length > 0) {
          const list = overall.constituencies.map(c => ({
            id: c.constituencyId,
            name: c.constituency,
            state: c.state,
          }));
          setConstituencies(list);
          if (!constituency) setConstituency(list[0].id);
        }
      } catch {
        // Fallback if overall endpoint isn't ready
        setConstituencies([{ id: 1, name: 'Delhi', state: 'Delhi' }, { id: 2, name: 'Mumbai', state: 'Maharashtra' }]);
        if (!constituency) setConstituency(1);
      }
    };
    fetchConstituencies();
  }, []);

  const fetchLiveStats = useCallback(async () => {
    if (!constituency) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API}/api/v1/results/${constituency}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || errData.error || `Status ${res.status}`);
      }
      
      const realData = await res.json();
      
      if (Array.isArray(realData)) {
        const processedData = realData.map((item, index) => ({
          ...item,
          votes: Number(item.votes),
          fill: item.fill || GOV_COLORS[index % GOV_COLORS.length]
        }));
        setData(processedData);
        setTotalVotes(processedData.reduce((acc, curr) => acc + curr.votes, 0));
        setLastUpdated(new Date());
      }
    } catch (err) {
      setError(err.message.includes("Failed to fetch") ? "Backend unreachable" : err.message);
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [constituency]);

  useEffect(() => {
    fetchLiveStats();
    const interval = setInterval(fetchLiveStats, pollInterval * 1000); 
    return () => clearInterval(interval);
  }, [fetchLiveStats, pollInterval]);

  const currentConstituency = constituencies.find(c => c.id === constituency);

  return (
    <div className="space-y-5 animate-fade-in">
      
      {/* HEADER CONTROLS */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="gov-section-header">{t('results.title', 'Live Election Results')}</h2>
          <div className="flex items-center gap-2 mt-2">
            {error ? (
              <span className="badge-red"><AlertCircle size={12} /> Error</span>
            ) : (
              <>
                <span className="w-2 h-2 bg-dash-success rounded-full animate-pulse" />
                <span className="text-xs font-semibold text-dash-text-secondary">
                  Live • {lastUpdated ? lastUpdated.toLocaleTimeString() : 'Syncing...'}
                </span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {/* Constituency Selector */}
          <div className="bg-white p-1 rounded-lg border border-dash-border flex flex-wrap gap-1">
            {constituencies.map(c => (
              <button 
                key={c.id}
                onClick={() => setConstituency(c.id)}
                className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                  constituency === c.id 
                    ? 'bg-dash-primary text-white shadow-sm' 
                    : 'text-dash-text-secondary hover:text-dash-primary hover:bg-orange-50'
                }`}
              >
                <MapPin size={13} /> {c.name}
              </button>
            ))}
          </div>

          {/* Refresh interval */}
          <select
            value={pollInterval}
            onChange={e => setPollInterval(Number(e.target.value))}
            className="px-3 py-2 bg-white border border-dash-border rounded-lg text-xs font-bold text-dash-text-secondary"
          >
            <option value={5}>5s</option>
            <option value={10}>10s</option>
            <option value={30}>30s</option>
            <option value={60}>60s</option>
          </select>

          <button 
            onClick={fetchLiveStats}
            disabled={loading}
            className="p-2.5 bg-white border border-dash-border rounded-lg text-dash-text-secondary hover:text-dash-primary transition disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* ERROR */}
      {error && (
        <div className="dash-card p-5 border-red-300">
          <div className="flex items-center gap-3 text-red-600">
            <AlertCircle size={20} />
            <div>
              <p className="font-bold text-sm">{t('results.connectionError')}</p>
              <p className="text-xs text-red-500">{error}</p>
            </div>
            <button onClick={fetchLiveStats} className="ml-auto px-4 py-2 bg-red-50 text-red-700 rounded text-xs font-bold hover:bg-red-100 transition">
              {t('common.retry')}
            </button>
          </div>
        </div>
      )}

      {/* STATS */}
      {!error && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="stat-card flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-dash-text-secondary uppercase tracking-wider mb-1">{t('results.constituency')}</p>
                <h3 className="text-2xl font-extrabold text-dash-text">{currentConstituency?.name || '—'}</h3>
                {currentConstituency?.state && (
                  <p className="text-xs text-dash-text-secondary mt-1">{currentConstituency.state}</p>
                )}
              </div>
              <div className="w-14 h-14 bg-orange-50 rounded-lg flex items-center justify-center text-dash-accent">
                <MapPin size={28} />
              </div>
            </div>

            <div className="stat-card flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-dash-text-secondary uppercase tracking-wider mb-1">{t('results.totalVotes')}</p>
                <h3 className="text-4xl font-extrabold text-dash-text">{totalVotes.toLocaleString()}</h3>
              </div>
              <div className="w-14 h-14 bg-blue-50 rounded-lg flex items-center justify-center text-dash-primary">
                <Vote size={28} />
              </div>
            </div>

            <div className="stat-card flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-dash-text-secondary uppercase tracking-wider mb-1">{t('results.leading')}</p>
                <h3 className="text-2xl font-extrabold text-dash-text">{leader?.name || '—'}</h3>
                {leader && totalVotes > 0 && (
                  <div className="flex items-center gap-2 mt-1">
                    <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: leader.fill }} />
                    <span className="text-xs font-bold text-dash-text-secondary">{leader.party} • {((leader.votes / totalVotes) * 100).toFixed(1)}%</span>
                  </div>
                )}
              </div>
              <div className="w-14 h-14 bg-emerald-50 rounded-lg flex items-center justify-center text-dash-success">
                <Trophy size={28} />
              </div>
            </div>
          </div>

          {/* PARTY LEGEND + CANDIDATE TABLE */}
          {data.length > 0 && (
            <div className="dash-card p-5">
              <h3 className="font-bold text-dash-text text-sm mb-4">{t('results.candidateResults')}</h3>
              <div className="space-y-3">
                {data
                  .sort((a, b) => b.votes - a.votes)
                  .map((candidate, i) => {
                    const percentage = totalVotes > 0 ? ((candidate.votes / totalVotes) * 100) : 0;
                    return (
                      <div key={i} className="flex items-center gap-4">
                        <div className="w-4 h-4 rounded-sm shrink-0" style={{ backgroundColor: candidate.fill }} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <div>
                              <span className="text-sm font-bold text-dash-text">{candidate.name}</span>
                              <span className="text-xs text-dash-text-secondary ml-2">({candidate.party})</span>
                            </div>
                            <span className="text-sm font-bold text-dash-text">
                              {candidate.votes} vote{candidate.votes !== 1 ? 's' : ''} 
                              <span className="text-dash-text-secondary font-normal ml-1">({percentage.toFixed(1)}%)</span>
                            </span>
                          </div>
                          <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                            <div 
                              className="h-full rounded-full transition-all duration-700 ease-out"
                              style={{ 
                                width: `${Math.max(percentage, 1)}%`, 
                                backgroundColor: candidate.fill 
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* BAR CHART */}
          <div className="dash-card p-5">
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-dash-border">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-orange-50 flex items-center justify-center text-dash-accent">
                  <Activity size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-dash-text text-sm">Vote Tally</h3>
                  <p className="text-[10px] text-dash-text-secondary font-bold uppercase tracking-wider">Database Verified</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1.5 px-2.5 py-1 bg-green-50 text-dash-success rounded text-[10px] font-bold">
                  <ShieldCheck size={12} /> Verified
                </span>
                <span className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-dash-primary rounded text-[10px] font-bold">
                  <Clock size={12} /> Auto-refresh {pollInterval}s
                </span>
              </div>
            </div>
            
            <div className="h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 20, right: 20, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#1e293b', fontSize: 13, fontWeight: 700 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} allowDecimals={false} />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc', opacity: 0.5 }} 
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontWeight: 'bold' }}
                    formatter={(value, name) => [`${value} votes`, 'Votes']}
                    labelFormatter={(label) => {
                      const c = data.find(d => d.name === label);
                      return c ? `${label} (${c.party})` : label;
                    }}
                  />
                  <Bar dataKey="votes" radius={[4, 4, 0, 0]} barSize={55} animationDuration={1200}>
                    {data.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                    <LabelList dataKey="votes" position="top" fill="#1e293b" fontSize={12} fontWeight="bold" offset={8} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Result;