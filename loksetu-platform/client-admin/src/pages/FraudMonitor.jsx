import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area
} from 'recharts';
import {
  Shield, AlertTriangle, AlertCircle, Activity, RefreshCw,
  Eye, Zap, Globe, Bot, Fingerprint, TrendingUp, Filter,
  Network, Brain, Radio, MapPin, Clock, User
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8080';

const severityConfig = {
  CRITICAL: { color: 'red', icon: AlertTriangle, bg: 'bg-red-500', badge: 'badge-red' },
  HIGH: { color: 'orange', icon: AlertCircle, bg: 'bg-orange-500', badge: 'badge-amber' },
  MEDIUM: { color: 'amber', icon: Eye, bg: 'bg-amber-500', badge: 'badge-amber' },
  LOW: { color: 'blue', icon: Activity, bg: 'bg-blue-500', badge: 'badge-blue' },
};

const typeConfig = {
  DUPLICATE_ATTEMPT: { icon: Fingerprint, label: 'Duplicate Attempt', color: 'text-red-600' },
  VELOCITY_ANOMALY: { icon: Zap, label: 'Velocity Anomaly', color: 'text-orange-600' },
  IP_CLUSTER: { icon: Globe, label: 'IP Cluster', color: 'text-purple-600' },
  BOT_SUSPECT: { icon: Bot, label: 'Bot Suspected', color: 'text-red-600' },
  DEVICE_ANOMALY: { icon: Fingerprint, label: 'Device Anomaly', color: 'text-amber-600' },
  GRAPH_NETWORK: { icon: Network, label: 'Graph Network', color: 'text-violet-600' },
  BEHAVIORAL_ANOMALY: { icon: Brain, label: 'Behavioral Anomaly', color: 'text-pink-600' },
};

const FraudMonitor = () => {
  const { t } = useTranslation();
  const [alerts, setAlerts] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [sseConnected, setSseConnected] = useState(false);
  const [graphData, setGraphData] = useState(null);
  const eventSourceRef = useRef(null);

  const fetchData = useCallback(async () => {
    try {
      const [alertsRes, statsRes, graphRes] = await Promise.all([
        fetch(`${API}/api/v1/monitor/fraud/alerts?limit=100`),
        fetch(`${API}/api/v1/monitor/fraud/stats`),
        fetch(`${API}/api/v1/monitor/graph-network`),
      ]);
      if (alertsRes.ok) setAlerts((await alertsRes.json()).alerts);
      if (statsRes.ok) setStats(await statsRes.json());
      if (graphRes.ok) setGraphData(await graphRes.json());
    } catch (e) {
      console.warn('Fraud data fetch failed:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!autoRefresh) {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
        setSseConnected(false);
      }
      return;
    }

    const es = new EventSource(`${API}/api/v1/monitor/fraud/stream`);
    eventSourceRef.current = es;

    es.addEventListener('fraud-alert', (event) => {
      try {
        const alert = JSON.parse(event.data);
        setAlerts(prev => [alert, ...prev].slice(0, 200));
        fetch(`${API}/api/v1/monitor/fraud/stats`)
          .then(r => r.ok ? r.json() : null)
          .then(s => s && setStats(s))
          .catch(() => {});
      } catch {}
    });

    es.onopen = () => setSseConnected(true);
    es.onerror = () => setSseConnected(false);

    return () => {
      es.close();
      eventSourceRef.current = null;
      setSseConnected(false);
    };
  }, [autoRefresh]);

  useEffect(() => {
    fetchData();
    if (!autoRefresh) return;
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData, autoRefresh]);

  const filteredAlerts = filter === 'ALL' ? alerts : alerts.filter(a => a.severity === filter);

  const threatLevel = stats
    ? stats.total === 0 ? 'SECURE' : stats.bySeverity.CRITICAL > 0 ? 'CRITICAL' : stats.bySeverity.HIGH > 0 ? 'ELEVATED' : 'LOW'
    : 'LOADING';

  const threatColors = {
    SECURE: 'bg-dash-success',
    LOW: 'bg-dash-primary',
    ELEVATED: 'bg-dash-warning',
    CRITICAL: 'bg-dash-danger',
    LOADING: 'bg-slate-400',
  };

  // Extract IP-related alerts for IP monitoring section
  const ipAlerts = alerts.filter(a => a.type === 'IP_CLUSTER');
  const uniqueIPs = [...new Set(ipAlerts.map(a => a.details?.match(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/)?.[0]).filter(Boolean))];

  // Fraud activity timeline - group alerts by hour
  const fraudTimeline = useMemo(() => {
    const buckets = {};
    for (let i = 23; i >= 0; i--) {
      const d = new Date(Date.now() - i * 3600000);
      const label = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      buckets[label] = 0;
    }
    alerts.forEach(a => {
      const t = new Date(a.timestamp);
      const label = t.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      if (buckets[label] !== undefined) buckets[label]++;
    });
    return Object.entries(buckets).map(([hour, count]) => ({ hour, alerts: count }));
  }, [alerts]);

  // Top suspicious IPs
  const topIPs = useMemo(() => {
    const ipMap = {};
    alerts.forEach(a => {
      const match = a.details?.match(/\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\b/);
      if (match) ipMap[match[1]] = (ipMap[match[1]] || 0) + 1;
    });
    return Object.entries(ipMap)
      .map(([ip, count]) => ({ ip, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [alerts]);

  return (
    <div className="space-y-5 animate-fade-in">

      {/* THREAT LEVEL BANNER */}
      <div className="dash-card overflow-hidden">
        <div className={`${threatColors[threatLevel]} p-5 text-white`}>
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <Shield size={24} />
                <span className="text-sm font-semibold uppercase tracking-wider opacity-80">{t('fraud.currentThreatLevel')}</span>
              </div>
              <h2 className="text-2xl font-bold">{threatLevel}</h2>
              <p className="text-sm opacity-80 mt-1">
                {stats ? `${stats.total} ${t('fraud.totalAlerts')}` : t('fraud.loading')}
              </p>
            </div>
            <div className="flex gap-3 items-center">
              {autoRefresh && (
                <span className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg ${sseConnected ? 'bg-white/20 text-white' : 'bg-red-500/30 text-red-100'}`}>
                  <Radio size={12} className={sseConnected ? 'animate-pulse' : ''} />
                  {sseConnected ? t('fraud.sseLive') : t('fraud.reconnecting')}
                </span>
              )}
              <button
                onClick={() => setAutoRefresh(a => !a)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${autoRefresh ? 'bg-white/20 hover:bg-white/30' : 'bg-white/10 hover:bg-white/20 opacity-60'}`}
              >
                <RefreshCw size={14} className={`inline mr-2 ${autoRefresh ? 'animate-spin' : ''}`} />
                {autoRefresh ? t('fraud.liveBtn') : t('fraud.pausedBtn')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* STATS GRID */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {Object.entries(stats.bySeverity).map(([level, count]) => {
            const cfg = severityConfig[level];
            return (
              <div key={level} className="stat-card">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${cfg.bg}`} />
                  <span className="text-xs font-semibold text-dash-text-secondary uppercase">{level}</span>
                </div>
                <p className="text-2xl font-bold text-dash-text">{count}</p>
              </div>
            );
          })}
          <div className="stat-card">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp size={14} className="text-dash-text-secondary" />
              <span className="text-xs font-semibold text-dash-text-secondary uppercase">{t('fraud.avgScore')}</span>
            </div>
            <p className="text-2xl font-bold text-dash-text">{stats.avgScore}</p>
          </div>
        </div>
      )}

      {/* IP MONITORING & DETECTION ENGINES ROW */}
      <div className="grid lg:grid-cols-2 gap-5">
        {/* IP Address Monitoring */}
        <div className="dash-card p-5">
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-dash-border">
            <Globe size={18} className="text-purple-600" />
            <h3 className="font-bold text-dash-text text-sm">{t('fraud.ipMonitoring')}</h3>
            <span className="ml-auto badge-blue">{ipAlerts.length} {t('fraud.flagged')}</span>
          </div>
          {ipAlerts.length === 0 ? (
            <div className="text-center py-8">
              <Globe size={32} className="mx-auto text-dash-muted mb-2" />
              <p className="text-sm text-dash-text-secondary">{t('fraud.noSuspiciousIP')}</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {ipAlerts.slice(0, 10).map((alert, i) => (
                <div key={i} className="flex items-center gap-3 px-3 py-2.5 bg-slate-50 rounded-lg border border-dash-border">
                  <MapPin size={14} className="text-purple-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-dash-text truncate">{alert.details}</p>
                    <p className="text-xs text-dash-text-secondary">{new Date(alert.timestamp).toLocaleString()}</p>
                  </div>
                  <span className={`badge-${alert.severity === 'CRITICAL' ? 'red' : 'amber'} text-[10px]`}>{alert.severity}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Detection Engines Status */}
        <div className="dash-card p-5">
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-dash-border">
            <Brain size={18} className="text-dash-primary" />
            <h3 className="font-bold text-dash-text text-sm">{t('fraud.detectionEngines')}</h3>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(typeConfig).map(([key, cfg]) => {
              const Icon = cfg.icon;
              const count = alerts.filter(a => a.type === key).length;
              return (
                <div key={key} className="flex items-center gap-2.5 px-3 py-2.5 bg-slate-50 rounded-lg border border-dash-border">
                  <Icon size={15} className={cfg.color} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-dash-text truncate">{cfg.label}</p>
                  </div>
                  <span className="text-xs font-bold text-dash-text">{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* FRAUD TIMELINE & TOP IPs CHARTS */}
      <div className="grid lg:grid-cols-2 gap-5">
        {/* Fraud Activity Timeline */}
        <div className="dash-card p-5">
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-dash-border">
            <Clock size={18} className="text-dash-danger" />
            <h3 className="font-bold text-dash-text text-sm">{t('fraud.fraudTimeline')}</h3>
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={fraudTimeline} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="fraudTimeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#dc2626" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#dc2626" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} interval="preserveStartEnd" />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} />
                <Area type="monotone" dataKey="alerts" stroke="#dc2626" fill="url(#fraudTimeGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Suspicious IPs */}
        <div className="dash-card p-5">
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-dash-border">
            <Globe size={18} className="text-purple-600" />
            <h3 className="font-bold text-dash-text text-sm">{t('fraud.topSuspiciousIPs')}</h3>
          </div>
          {topIPs.length > 0 ? (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topIPs} layout="vertical" margin={{ top: 5, right: 20, left: 70, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                  <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                  <YAxis type="category" dataKey="ip" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#1e293b', fontWeight: 600 }} width={100} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                  <Bar dataKey="count" fill="#7c3aed" radius={[0, 4, 4, 0]} barSize={16} name="Alerts" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-48 flex items-center justify-center">
              <p className="text-sm text-dash-text-secondary">{t('fraud.noSuspiciousIPsYet')}</p>
            </div>
          )}
        </div>
      </div>

      {/* FILTER BAR */}
      <div className="dash-card px-4 py-3 flex items-center gap-2 flex-wrap">
        <Filter size={16} className="text-dash-text-secondary" />
        <span className="text-sm font-semibold text-dash-text-secondary mr-2">{t('fraud.filter')}:</span>
        {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              filter === f
                ? 'bg-dash-primary text-white'
                : 'bg-slate-100 text-dash-text-secondary hover:bg-slate-200'
            }`}
          >
            {f}
          </button>
        ))}
        <span className="ml-auto text-xs text-dash-text-secondary font-medium">{filteredAlerts.length} {t('fraud.alerts')}</span>
      </div>

      {/* ALERTS LIST */}
      <div className="space-y-3">
        {loading ? (
          <div className="dash-card p-12 text-center">
            <RefreshCw size={24} className="mx-auto animate-spin text-dash-muted mb-3" />
            <p className="text-dash-text-secondary text-sm">{t('fraud.loadingAlerts')}</p>
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="dash-card p-12 text-center">
            <Shield size={48} className="mx-auto text-dash-success mb-4" />
            <h3 className="text-lg font-bold text-dash-text mb-1">{t('fraud.allClear')}</h3>
            <p className="text-dash-text-secondary text-sm">{t('fraud.allClearDesc')}</p>
          </div>
        ) : (
          filteredAlerts.map((alert) => {
            const sevCfg = severityConfig[alert.severity] || severityConfig.LOW;
            const typeCfg = typeConfig[alert.type] || typeConfig.DEVICE_ANOMALY;
            const TypeIcon = typeCfg.icon;

            return (
              <div key={alert.id} className="dash-card p-4 hover:shadow-md transition-shadow animate-slide-up">
                <div className="flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-lg ${sevCfg.bg} bg-opacity-15 flex items-center justify-center flex-shrink-0`}>
                    <TypeIcon size={18} className={typeCfg.color} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className={sevCfg.badge}>{alert.severity}</span>
                      <span className="text-xs font-semibold text-dash-text-secondary">{typeCfg.label}</span>
                      <span className="text-xs text-dash-text-secondary ml-auto">{t('fraud.score')}: {alert.score}/100</span>
                    </div>
                    <p className="text-sm text-dash-text leading-relaxed">{alert.details}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-dash-text-secondary">
                      <span>{t('fraud.voter')}: {alert.voterID}</span>
                      <span>{new Date(alert.timestamp).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default FraudMonitor;
