import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LabelList, AreaChart, Area, LineChart, Line
} from 'recharts';
import {
  UserPlus, MapPin, Shield, Activity, Server, Lock, Boxes,
  TrendingUp, ArrowRight, Users, Vote, AlertTriangle, CheckCircle2,
  Cpu, Database, Radio, Globe, Zap, Clock, BarChart3,
  ShieldCheck, Wifi, Brain, RefreshCw, FileText, Eye
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8080';

const expenditureData = [
  { year: '2014', cost: 30000, label: '₹30k' },
  { year: '2019', cost: 60000, label: '₹60k' },
  { year: '2024', cost: 135000, label: '₹1.35L' },
];

const voterTurnoutData = [
  { name: 'Voted', value: 65.8, color: '#1e3a5f' },
  { name: 'Missing', value: 34.2, color: '#e2e8f0' },
];

const fraudTrendData = [
  { time: '00:00', alerts: 2 }, { time: '04:00', alerts: 1 },
  { time: '08:00', alerts: 5 }, { time: '12:00', alerts: 8 },
  { time: '16:00', alerts: 12 }, { time: '20:00', alerts: 6 },
  { time: '23:59', alerts: 3 },
];

const Dashboard = () => {
  const { t } = useTranslation();
  const [liveStats, setLiveStats] = useState(null);
  const [health, setHealth] = useState(null);
  const [fraudStats, setFraudStats] = useState(null);
  const [auditLog, setAuditLog] = useState(null);
  const [fraudTrend, setFraudTrend] = useState(fraudTrendData);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [analyticsRes, healthRes, fraudRes, auditRes, trendRes] = await Promise.all([
          fetch(`${API}/api/v1/monitor/analytics`),
          fetch(`${API}/api/v1/monitor/health`),
          fetch(`${API}/api/v1/monitor/fraud/stats`),
          fetch(`${API}/api/v1/monitor/audit-log`),
          fetch(`${API}/api/v1/monitor/fraud/trend`),
        ]);
        if (analyticsRes.ok) setLiveStats(await analyticsRes.json());
        if (healthRes.ok) setHealth(await healthRes.json());
        if (fraudRes.ok) setFraudStats(await fraudRes.json());
        if (auditRes.ok) setAuditLog(await auditRes.json());
        if (trendRes.ok) {
          const trendData = await trendRes.json();
          if (trendData.trend?.length > 0) setFraudTrend(trendData.trend);
        }
      } catch (e) {
        console.warn('Dashboard stats fetch failed:', e);
      }
    };
    fetchStats();
    const interval = setInterval(fetchStats, 15000);
    return () => clearInterval(interval);
  }, []);

  const stats = liveStats?.voterStats;

  // Build constituency chart data from live analytics
  const constituencyChartData = useMemo(() => {
    if (!liveStats?.constituencyBreakdown) return [];
    return liveStats.constituencyBreakdown.slice(0, 8).map((c) => ({
      name: c.constituency?.length > 12 ? c.constituency.slice(0, 12) + '…' : c.constituency,
      voters: parseInt(c.total_voters) || 0,
      voted: parseInt(c.votes_cast) || 0,
    }));
  }, [liveStats]);

  // Service icon mapping
  const serviceIcons = { database: Database, gateway: Globe, kafka: Radio, fraudEngine: Brain, faceVerification: ShieldCheck };
  const statusColor = (s) => s === 'healthy' ? 'text-dash-success' : s === 'degraded' ? 'text-dash-warning' : s === 'offline' ? 'text-slate-400' : 'text-dash-danger';
  const statusBg = (s) => s === 'healthy' ? 'bg-emerald-50 border-emerald-200' : s === 'degraded' ? 'bg-amber-50 border-amber-200' : s === 'offline' ? 'bg-slate-50 border-slate-200' : 'bg-red-50 border-red-200';
  const statusDot = (s) => s === 'healthy' ? 'bg-dash-success' : s === 'degraded' ? 'bg-dash-warning' : s === 'offline' ? 'bg-slate-400' : 'bg-dash-danger';

  // Activity feed icon mapping
  const feedIcon = (type) => {
    if (type === 'vote_cast') return <Vote size={14} className="text-dash-success" />;
    if (type === 'voter_registered') return <UserPlus size={14} className="text-dash-accent" />;
    if (type === 'fraud_alert') return <ShieldCheck size={14} className="text-dash-danger" />;
    return <Activity size={14} className="text-dash-text-secondary" />;
  };

  return (
    <div className="space-y-6 animate-fade-in">

      {/* WELCOME BANNER - Hero Section */}
      <div className="rounded-xl overflow-hidden shadow-lg border border-dash-border">
        <div className="hero-gradient p-6 sm:p-8 relative">
          {/* Tricolor accent bar */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-dash-saffron via-white to-dash-green" />
          <div className="max-w-3xl relative z-10">
            <p className="text-xs font-semibold text-blue-200 uppercase tracking-wider mb-2">
              {t('dashboard.platformLabel', 'Blockchain Election Platform')}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight mb-2">
              {t('dashboard.welcome')}
            </h1>
            <p className="text-blue-200 text-sm leading-relaxed mb-5 max-w-xl">
              {t('dashboard.welcomeDesc', 'Manage voter registration, monitor election integrity, and track real-time analytics — all secured by blockchain.')}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/registration-requests" className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-dash-primary font-semibold rounded-lg text-sm hover:bg-blue-50 transition shadow-md hover:shadow-lg">
                <UserPlus size={16} /> {t('dashboard.registrationRequests', 'Registration Requests')}
              </Link>
              <Link to="/election-setup" className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/15 text-white font-semibold rounded-lg text-sm hover:bg-white/25 transition border border-white/30 backdrop-blur-sm">
                <CheckCircle2 size={16} /> {t('dashboard.electionSetup', 'Election Setup')}
              </Link>
              <Link to="/fraud" className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/15 text-white font-semibold rounded-lg text-sm hover:bg-white/25 transition border border-white/30 backdrop-blur-sm">
                <Shield size={16} /> {t('dashboard.fraudMonitor', 'Fraud Monitor')}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* LIVE STATS GRID - Voter Registration & Security Focus */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          { icon: Users, label: t('dashboard.totalVoters'), value: stats?.totalVoters ?? '—', iconBg: 'bg-blue-50', iconColor: 'text-dash-primary' },
          { icon: UserPlus, label: t('dashboard.recentRegistrations', 'Recent Registrations'), value: stats?.newVoters ?? '—', iconBg: 'bg-emerald-50', iconColor: 'text-dash-success' },
          { icon: AlertTriangle, label: t('dashboard.fraudAlerts'), value: fraudStats?.total ?? liveStats?.fraudStats?.total ?? '0', iconBg: 'bg-red-50', iconColor: 'text-dash-danger' },
        ].map(({ icon: Icon, label, value, iconBg, iconColor }) => (
          <div key={label} className="gov-stat-card">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 rounded-lg ${iconBg} flex items-center justify-center ${iconColor}`}>
                <Icon size={20} aria-hidden="true" />
              </div>
            </div>
            <p className="text-2xl font-bold text-dash-text">{value}</p>
            <p className="text-xs font-medium text-dash-text-secondary mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* SYSTEM HEALTH + FRAUD SUMMARY ROW */}
      <div className="grid lg:grid-cols-2 gap-5">

        {/* System Health — Color-Coded Indicators */}
        {health && (
          <div className="dash-card p-5">
            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-dash-border">
              <Activity size={18} className="text-dash-success" />
              <h3 className="font-bold text-dash-text text-sm">{t('dashboard.systemHealth', 'System Health')}</h3>
              <span className={`ml-auto text-xs font-semibold px-2 py-0.5 rounded-full ${
                health.status === 'healthy' ? 'bg-emerald-100 text-dash-success' : 'bg-amber-100 text-dash-warning'
              }`}>
                {health.status === 'healthy' ? t('dashboard.allOnline', 'All Systems Online') : t('dashboard.degraded', 'Partial Degradation')}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(health.services).map(([name, info]) => {
                const SvcIcon = serviceIcons[name] || Server;
                const displayName = name === 'fraudEngine' ? t('dashboard.aiFraudEngine') : name === 'faceVerification' ? t('dashboard.faceVerify') : name;
                return (
                  <div key={name} className={`flex items-center gap-3 px-4 py-3 rounded-lg border ${statusBg(info.status)}`}>
                    <div className="relative">
                      <SvcIcon size={18} className={statusColor(info.status)} />
                      <span className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full ${statusDot(info.status)} ring-2 ring-white`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-dash-text capitalize">{displayName}</p>
                      <p className="text-xs text-dash-text-secondary">
                        {info.latencyMs > 0 ? `${info.latencyMs}ms` : info.engines ? `${info.engines} engines active` : info.status === 'offline' ? t('dashboard.optional') : info.status}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 pt-3 border-t border-dash-border flex items-center gap-2 text-xs text-dash-text-secondary">
              <Clock size={12} />
              <span>{t('dashboard.uptime')}: {typeof health.uptime === 'number' ? `${Math.floor(health.uptime / 3600)}h ${Math.floor((health.uptime % 3600) / 60)}m` : health.uptime}</span>
            </div>
          </div>
        )}

        {/* Fraud Activity Trend */}
        <div className="dash-card p-5">
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-dash-border">
            <Shield size={18} className="text-dash-danger" />
            <h3 className="font-bold text-dash-text text-sm">{t('dashboard.fraudActivity', 'Fraud Activity (24h)')}</h3>
            {fraudStats && (
              <span className="ml-auto badge-red">{fraudStats.total} total</span>
            )}
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={fraudTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="fraudGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#dc2626" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#dc2626" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} />
                <Area type="monotone" dataKey="alerts" stroke="#dc2626" fill="url(#fraudGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* CHARTS ROW */}
      <div className="grid md:grid-cols-3 gap-5">
        {/* Expenditure Chart */}
        <div className="dash-card p-5">
          <h3 className="font-bold text-dash-text mb-1 text-sm">{t('dashboard.electionCost', 'Election Cost Trend')}</h3>
          <p className="text-xs text-dash-text-secondary mb-4">{t('dashboard.electionCostDesc', 'Indian General Election expenditure')}</p>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expenditureData} margin={{ top: 20, right: 0, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                <Bar dataKey="cost" radius={[4, 4, 0, 0]}>
                  <LabelList dataKey="label" position="top" fill="#64748b" fontSize={11} fontWeight="bold" />
                  {expenditureData.map((_, i) => (
                    <Cell key={i} fill={i === 2 ? '#1e3a5f' : '#cbd5e1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Voter Turnout */}
        <div className="dash-card p-5">
          <h3 className="font-bold text-dash-text mb-1 text-sm">{t('dashboard.voterGap', 'The 34% Gap')}</h3>
          <p className="text-xs text-dash-text-secondary mb-4">{t('dashboard.voterGapDesc', '2024 Voter Turnout Analysis')}</p>
          <div className="h-48 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={voterTurnoutData} cx="50%" cy="50%" innerRadius={55} outerRadius={75} paddingAngle={5} dataKey="value">
                  {voterTurnoutData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <span className="block text-2xl font-bold text-dash-text">65.8%</span>
                <span className="text-[10px] uppercase text-dash-text-secondary font-semibold">{t('dashboard.turnout')}</span>
              </div>
            </div>
          </div>
          <div className="flex justify-center gap-4 mt-2">
            <span className="flex items-center gap-1.5 text-xs text-dash-text-secondary"><span className="w-2 h-2 rounded-full bg-dash-primary" /> {t('dashboard.voted')}</span>
            <span className="flex items-center gap-1.5 text-xs text-dash-text-secondary"><span className="w-2 h-2 rounded-full bg-slate-200" /> {t('dashboard.missing')}</span>
          </div>
        </div>

        {/* Projected Savings */}
        <div className="dash-card p-5 bg-emerald-50/50">
          <div className="w-11 h-11 bg-white rounded-lg flex items-center justify-center mb-4 text-dash-success border border-emerald-200">
            <TrendingUp size={22} />
          </div>
          <h3 className="font-bold text-dash-text text-sm">{t('dashboard.projectedSavings')}</h3>
          <p className="text-xs text-dash-text-secondary mb-5">{t('dashboard.withDigitalInfra')}</p>
          <span className="text-3xl font-extrabold text-dash-success">₹4,500 Cr</span>
          <p className="text-xs font-semibold text-dash-text-secondary mt-2">{t('dashboard.perElectionCycle')}</p>
          <p className="text-[10px] text-dash-text-secondary mt-4 pt-3 border-t border-emerald-200">{t('dashboard.lawCommission')}</p>
        </div>
      </div>

      {/* ACTIVITY FEED + CONSTITUENCY TURNOUT ROW */}
      <div className="grid lg:grid-cols-5 gap-5">

        {/* Real-Time Activity Feed */}
        <div className="lg:col-span-2 dash-card p-5">
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-dash-border">
            <div className="relative">
              <Zap size={18} className="text-dash-accent" />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-dash-success rounded-full animate-pulse" />
            </div>
            <h3 className="font-bold text-dash-text text-sm">{t('dashboard.activityFeed', 'Activity Feed')}</h3>
            <span className="ml-auto text-[10px] text-dash-text-secondary font-medium uppercase tracking-wider">{t('dashboard.live')}</span>
          </div>
          <div className="space-y-1 max-h-72 overflow-y-auto pr-1 scrollbar-thin">
            {auditLog?.activityFeed?.length > 0 ? auditLog.activityFeed.slice(0, 15).map((item, i) => (
              <div key={i} className="flex items-start gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-50 transition group">
                <div className="mt-0.5 w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center shrink-0 group-hover:bg-white">
                  {feedIcon(item.type)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-dash-text truncate">{item.label}</p>
                  <p className="text-[10px] text-dash-text-secondary truncate">{item.detail}</p>
                </div>
                {item.severity === 'CRITICAL' && (
                  <span className="shrink-0 text-[9px] font-bold text-dash-danger bg-red-50 px-1.5 py-0.5 rounded">CRITICAL</span>
                )}
              </div>
            )) : (
              <p className="text-xs text-dash-text-secondary text-center py-8">{t('dashboard.noRecentActivity')}</p>
            )}
          </div>
        </div>

        {/* Constituency Voter Turnout Chart */}
        <div className="lg:col-span-3 dash-card p-5">
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-dash-border">
            <MapPin size={18} className="text-indigo-600" />
            <h3 className="font-bold text-dash-text text-sm">{t('dashboard.constituencyTurnout', 'Voter Turnout by Constituency')}</h3>
            <span className="ml-auto text-xs text-dash-text-secondary">{constituencyChartData.length} {t('dashboard.constituencies')}</span>
          </div>
          {constituencyChartData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={constituencyChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} angle={-20} textAnchor="end" height={50} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} />
                  <Bar dataKey="voters" name={t('dashboard.totalVotersChart')} fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="voted" name={t('dashboard.votesCastChart')} fill="#1e3a5f" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
              <p className="text-xs text-dash-text-secondary text-center py-16">{t('common.noData', 'No constituency data available')}</p>
          )}
          <div className="flex justify-center gap-6 mt-2">
            <span className="flex items-center gap-1.5 text-xs text-dash-text-secondary"><span className="w-2 h-2 rounded-full bg-slate-300" /> {t('dashboard.registered')}</span>
            <span className="flex items-center gap-1.5 text-xs text-dash-text-secondary"><span className="w-2 h-2 rounded-full bg-dash-primary" /> {t('dashboard.voted')}</span>
          </div>
        </div>
      </div>

      {/* BLOCKCHAIN + PENDING VERIFICATION ROW */}
      <div className="grid lg:grid-cols-2 gap-5">

        {/* Blockchain Transaction Log */}
        <div className="dash-card p-5">
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-dash-border">
            <Boxes size={18} className="text-dash-primary" />
            <h3 className="font-bold text-dash-text text-sm">{t('dashboard.blockchainTx', 'Blockchain Transactions')}</h3>
            <span className="ml-auto text-xs font-semibold text-dash-accent">{stats?.votesCast ?? 0} {t('dashboard.recorded')}</span>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1 scrollbar-thin">
            {auditLog?.recentActivity?.filter((v) => v.has_voted).slice(0, 10).map((tx, i) => (
              <div key={i} className="flex items-center gap-3 px-3 py-2.5 bg-slate-50 rounded-lg border border-dash-border">
                <div className="w-7 h-7 rounded bg-blue-50 flex items-center justify-center shrink-0">
                  <Lock size={13} className="text-dash-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-dash-text truncate">{tx.full_name}</p>
                  <p className="text-[10px] text-dash-text-secondary">{tx.constituency} • {tx.epic_id}</p>
                </div>
                <span className="shrink-0 text-[9px] font-bold text-dash-success bg-emerald-50 px-1.5 py-0.5 rounded">{t('dashboard.onChain')}</span>
              </div>
            )) || (
              <p className="text-xs text-dash-text-secondary text-center py-8">{t('dashboard.noBlockchainTx')}</p>
            )}
          </div>
        </div>

        {/* Pending Verifications */}
        <div className="dash-card p-5">
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-dash-border">
            <Eye size={18} className="text-dash-warning" />
            <h3 className="font-bold text-dash-text text-sm">{t('dashboard.pendingVerification', 'Pending Verification')}</h3>
            <span className="ml-auto text-xs font-semibold text-dash-warning">{stats?.pendingVoters ?? 0} {t('dashboard.awaiting')}</span>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1 scrollbar-thin">
            {auditLog?.recentActivity?.filter((v) => !v.has_voted).slice(0, 10).map((v, i) => (
              <div key={i} className="flex items-center gap-3 px-3 py-2.5 bg-amber-50/50 rounded-lg border border-amber-100">
                <div className="w-7 h-7 rounded bg-amber-100 flex items-center justify-center shrink-0">
                  <Users size={13} className="text-dash-warning" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-dash-text truncate">{v.full_name}</p>
                  <p className="text-[10px] text-dash-text-secondary">{v.constituency} • {v.epic_id}</p>
                </div>
                <span className="shrink-0 text-[9px] font-bold text-dash-warning bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">{t('dashboard.pendingLabel')}</span>
              </div>
            )) || (
              <p className="text-xs text-dash-text-secondary text-center py-8">{t('dashboard.noPendingVerifications')}</p>
            )}
          </div>
        </div>
      </div>

      {/* QUICK ACCESS SERVICES */}
      <div>
        <h2 className="gov-section-header mb-5">{t('dashboard.quickAccess', 'Quick Access')}</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { to: '/registration-requests', icon: UserPlus, label: t('dashboard.registrationRequests', 'Registration Requests'), desc: t('dashboard.quickRegisterDesc', 'Review and approve incoming voter registration requests.'), color: 'blue' },
            { to: '/update', icon: MapPin, label: t('dashboard.quickUpdateConstituency'), desc: t('dashboard.quickUpdateDesc'), color: 'indigo' },
            { to: '/results', icon: BarChart3, label: t('dashboard.quickLiveResults'), desc: t('dashboard.quickLiveResultsDesc'), color: 'emerald' },
            { to: '/fraud', icon: Shield, label: t('dashboard.quickFraudMonitor'), desc: t('dashboard.quickFraudMonitorDesc'), color: 'red' },
          ].map(({ to, icon: Icon, label, desc, color }) => (
            <Link key={to} to={to} className="group dash-card-hover flex flex-col p-5">
              <div className={`w-11 h-11 rounded-lg flex items-center justify-center mb-4 ${
                color === 'blue' ? 'bg-blue-50 text-dash-primary' :
                color === 'indigo' ? 'bg-indigo-50 text-indigo-600' :
                color === 'emerald' ? 'bg-emerald-50 text-dash-success' :
                'bg-red-50 text-dash-danger'
              }`}>
                <Icon size={22} />
              </div>
              <h3 className="font-bold text-dash-text mb-1 text-sm group-hover:text-dash-accent transition-colors">{label}</h3>
              <p className="text-xs text-dash-text-secondary mb-4 leading-relaxed">{desc}</p>
              <span className="mt-auto inline-flex items-center gap-1 text-xs font-semibold text-dash-accent group-hover:translate-x-1 transition-transform">
                {t('dashboard.open')} <ArrowRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* TECH STACK */}
      <div>
        <h2 className="gov-section-header mb-5">{t('dashboard.infrastructure', 'Infrastructure')}</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: Database, label: t('dashboard.postgresql'), sub: t('dashboard.secureDatabase') },
            { icon: Lock, label: t('dashboard.aes256'), sub: t('dashboard.encryption') },
            { icon: Radio, label: t('dashboard.apacheKafka'), sub: t('dashboard.eventStreaming') },
            { icon: Boxes, label: t('dashboard.hyperledger'), sub: t('dashboard.blockchainLedger') },
          ].map(({ icon: Icon, label, sub }) => (
            <div key={label} className="stat-card text-center">
              <Icon className="mx-auto text-dash-primary mb-2" size={24} />
              <p className="font-bold text-dash-text text-sm">{label}</p>
              <p className="text-[10px] text-dash-text-secondary font-medium">{sub}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;