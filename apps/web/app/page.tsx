"use client";

import { useEffect, useState, useRef } from "react";
import { useStore } from "../store/useStore";
import { 
  Terminal, 
  Cpu, 
  TrendingUp, 
  ShieldAlert, 
  Activity, 
  Radio, 
  Layers, 
  Database,
  ExternalLink,
  Zap,
  Play,
  Pause,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import { Sentiment, NewsArticle } from "@verisent/types";

export default function Dashboard() {
  const {
    articles,
    research,
    sentiment,
    risk,
    consensus,
    transactions,
    logs,
    isDemoActive,
    socketConnected,
    activeAgent,
    initialize,
    connectSocket,
    disconnectSocket,
    triggerPipeline,
    toggleDemoMode
  } = useStore();

  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const terminalContainerRef = useRef<HTMLDivElement>(null);

  // Initialize and connect socket on mount
  useEffect(() => {
    initialize();
    connectSocket();
    return () => {
      disconnectSocket();
    };
  }, []);

  // Auto-scroll terminal logs to bottom of the container on new log additions
  useEffect(() => {
    if (terminalContainerRef.current) {
      terminalContainerRef.current.scrollTop = terminalContainerRef.current.scrollHeight;
    }
  }, [logs]);

  // Handle article selection toggling
  const toggleArticleSelect = (id: string) => {
    setSelectedArticleId(selectedArticleId === id ? null : id);
  };

  // Compute stats for charts and badges
  const activeAgentCount = activeAgent ? 1 : 0;
  
  const sentimentCounts = articles.reduce(
    (acc, art) => {
      const cons = consensus[art.id];
      if (cons) {
        acc[cons.finalSentiment] = (acc[cons.finalSentiment] || 0) + 1;
      }
      return acc;
    },
    { BULLISH: 0, BEARISH: 0, NEUTRAL: 0 } as Record<Sentiment, number>
  );

  const totalConsensus = Object.values(sentimentCounts).reduce((a, b) => a + b, 0);
  const bullishPct = totalConsensus ? Math.round((sentimentCounts.BULLISH / totalConsensus) * 100) : 50;
  const bearishPct = totalConsensus ? Math.round((sentimentCounts.BEARISH / totalConsensus) * 100) : 30;
  const neutralPct = totalConsensus ? Math.round((sentimentCounts.NEUTRAL / totalConsensus) * 100) : 20;

  // Prepare data for Recharts area chart (sentiment trend)
  const chartData = [...articles]
    .reverse()
    .map((art, index) => {
      const cons = consensus[art.id];
      let score = 0; // Neutral
      if (cons?.finalSentiment === "BULLISH") score = 1;
      if (cons?.finalSentiment === "BEARISH") score = -1;
      
      return {
        name: `T-${articles.length - 1 - index}`,
        sentiment: score,
        confidence: cons ? Math.round(cons.confidence * 100) : 0,
        headline: art.headline.slice(0, 30) + "..."
      };
    });

  // Data for the ratio pie chart
  const pieData = [
    { name: "Bullish", value: sentimentCounts.BULLISH || 1, color: "#10b981" },
    { name: "Bearish", value: sentimentCounts.BEARISH || 1, color: "#ef4444" },
    { name: "Neutral", value: sentimentCounts.NEUTRAL || 1, color: "#6b7280" }
  ];

  // Agent descriptions for the visual graph
  const agentNodes = [
    { id: "NewsDiscovery", label: "News Discovery", icon: Radio, desc: "Polls RSS and decrypts events", color: "text-blue-400", bgGlow: "rgba(59, 130, 246, 0.4)" },
    { id: "Research", label: "Research Agent", icon: Layers, desc: "Summarizes, classifies & categories", color: "text-purple-400", bgGlow: "rgba(139, 92, 246, 0.4)" },
    { id: "Sentiment", label: "Sentiment Agent", icon: TrendingUp, desc: "Calculates directional vectors", color: "text-green-400", bgGlow: "rgba(16, 185, 129, 0.4)" },
    { id: "Risk", label: "Risk Analyst", icon: ShieldAlert, desc: "Computes volatility & order book depth", color: "text-red-400", bgGlow: "rgba(239, 68, 68, 0.4)" },
    { id: "Consensus", label: "Consensus Board", icon: Cpu, desc: "Resolves conflicting multi-agent votes", color: "text-amber-400", bgGlow: "rgba(245, 158, 11, 0.4)" },
    { id: "Oracle", label: "Oracle Publisher", icon: Database, desc: "Signs & publishes to Somnia EVM", color: "text-cyan-400", bgGlow: "rgba(6, 182, 212, 0.4)" },
  ];

  return (
    <main className="min-h-screen bg-[#030712] bg-grid-cyber pb-12 flex flex-col relative select-none">
      
      {/* SCANLINE OVERLAY */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-50">
        <div className="w-full h-2 bg-white/5 opacity-5 animate-scanline absolute top-0" />
      </div>

      {/* DASHBOARD HEADER */}
      <header className="border-b border-slate-800 bg-[#070b19]/80 backdrop-blur-md sticky top-0 z-30 px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-4">
        
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-3 h-3 rounded-full bg-cyan-500 animate-ping absolute" />
            <div className="w-3 h-3 rounded-full bg-cyan-400 relative" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-bold font-display tracking-wider bg-gradient-to-r from-cyan-400 via-emerald-400 to-blue-500 bg-clip-text text-transparent">
              VERISENT NETWORK
            </h1>
            <p className="text-xs text-slate-500 font-mono tracking-widest uppercase">
              Autonomous Onchain intelligence
            </p>
          </div>
        </div>

        {/* METRICS ROW */}
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
          <div className="flex items-center gap-2 bg-slate-900/60 border border-slate-800 px-3 py-1.5 rounded">
            <span className="text-slate-500">WS GATEWAY:</span>
            {socketConnected ? (
              <span className="text-emerald-400 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
                ONLINE
              </span>
            ) : (
              <span className="text-red-400 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 inline-block" />
                OFFLINE
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 bg-slate-900/60 border border-slate-800 px-3 py-1.5 rounded">
            <span className="text-slate-500">ACTIVE AGENTS:</span>
            <span className="text-cyan-400 font-bold">
              {activeAgentCount} / 6
              {activeAgent && (
                <span className="text-slate-400 font-mono text-[10px] font-normal ml-1.5 animate-pulse">
                  ({activeAgent === 'NewsDiscovery' ? 'News Discovery' : activeAgent === 'Research' ? 'Research Agent' : activeAgent === 'Sentiment' ? 'Sentiment Agent' : activeAgent === 'Risk' ? 'Risk Analyst' : activeAgent === 'Consensus' ? 'Consensus Board' : 'Oracle Publisher'})
                </span>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2 bg-slate-900/60 border border-slate-800 px-3 py-1.5 rounded">
            <span className="text-slate-500">VERDICTS PUBLISHED:</span>
            <span className="text-emerald-400 font-bold">{transactions.length}</span>
          </div>
        </div>

        {/* COMMAND ACTIONS */}
        <div className="flex items-center gap-3">
          <button 
            onClick={triggerPipeline}
            disabled={activeAgent !== null}
            className="flex items-center gap-2 px-4 py-2 border border-cyan-500/30 hover:border-cyan-400 hover:bg-cyan-500/10 text-cyan-400 hover:shadow-[0_0_15px_rgba(6,182,212,0.2)] rounded text-xs font-mono font-bold tracking-wider transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 animate-pulse" />
            MANUAL RUN
          </button>

          <button 
            onClick={toggleDemoMode}
            className={`flex items-center gap-2 px-4 py-2 border rounded text-xs font-mono font-bold tracking-wider transition-all duration-300 cursor-pointer ${
              isDemoActive 
                ? "bg-emerald-500/10 border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/20 hover:border-emerald-400 hover:shadow-[0_0_15px_rgba(16,185,129,0.2)]" 
                : "bg-slate-950 border-slate-700 text-slate-400 hover:border-slate-500"
            }`}
          >
            {isDemoActive ? (
              <>
                <Pause className="w-3.5 h-3.5 fill-current" />
                DEMO: ACTIVE
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                DEMO: OFF
              </>
            )}
          </button>
        </div>

      </header>

      {/* DASHBOARD LAYOUT GRID */}
      <div className="max-w-[1600px] mx-auto w-full px-6 mt-6 grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* LEFT COLUMN: HERO COMMAND CENTER & GRAPH */}
        <div className="xl:col-span-2 flex flex-col gap-6">
          
          {/* SECTION 1: HERO SENTIMENT CONTROLLER */}
          <div className="cyber-panel p-6 rounded-lg grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            
            <div className="md:border-r border-slate-800/80 pr-6 flex flex-col justify-center">
              <span className="text-xs font-mono text-slate-500 uppercase tracking-widest">NETWORK PULSE</span>
              <div className="text-3xl font-display font-bold text-slate-100 flex items-baseline gap-2 mt-2">
                {bullishPct > bearishPct ? "BULLISH" : bearishPct > bullishPct ? "BEARISH" : "NEUTRAL"}
                <span className="text-xs font-mono font-normal text-slate-400">STATE</span>
              </div>
              <p className="text-xs text-slate-400 mt-2 font-mono leading-relaxed">
                Consensus algorithms are aggregating news weightage from global crypto exchanges.
              </p>
            </div>

            {/* RADIAL / METRIC METER */}
            <div className="flex flex-col items-center justify-center py-2 relative">
              <div className="w-32 h-32 rounded-full border-4 border-slate-800 flex items-center justify-center relative">
                <div className="absolute inset-2 rounded-full border border-dashed border-slate-700 animate-spin-slow" />
                
                {/* Visual Glow Layer */}
                <div className={`absolute inset-0 rounded-full blur-md opacity-20 transition-all duration-500 ${
                  bullishPct > bearishPct ? "bg-emerald-500" : bearishPct > bullishPct ? "bg-red-500" : "bg-cyan-500"
                }`} />

                <div className="flex flex-col items-center text-center z-10">
                  <span className="text-3xl font-bold tracking-tight font-display">
                    {bullishPct}%
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                    BULLISH VOL
                  </span>
                </div>
              </div>
            </div>

            <div className="md:pl-6 flex flex-col gap-3 font-mono text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                  BULLISH
                </span>
                <span className="font-bold text-emerald-400">{sentimentCounts.BULLISH} verdicts</span>
              </div>
              <div className="w-full bg-slate-850 h-1.5 rounded overflow-hidden">
                <div className="bg-emerald-500 h-full transition-all duration-500" style={{ width: `${bullishPct}%` }} />
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" />
                  BEARISH
                </span>
                <span className="font-bold text-red-400">{sentimentCounts.BEARISH} verdicts</span>
              </div>
              <div className="w-full bg-slate-850 h-1.5 rounded overflow-hidden">
                <div className="bg-red-500 h-full transition-all duration-500" style={{ width: `${bearishPct}%` }} />
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-gray-500 inline-block" />
                  NEUTRAL
                </span>
                <span className="font-bold text-slate-300">{sentimentCounts.NEUTRAL} verdicts</span>
              </div>
              <div className="w-full bg-slate-850 h-1.5 rounded overflow-hidden">
                <div className="bg-slate-500 h-full transition-all duration-500" style={{ width: `${neutralPct}%` }} />
              </div>
            </div>

          </div>

          {/* SECTION 4: AGENT NETWORK VISUALIZATION */}
          <div className="cyber-panel p-6 rounded-lg flex flex-col relative h-[360px] overflow-hidden">
            <h2 className="text-xs font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-2 mb-4">
              <Activity className="w-4 h-4 animate-pulse" />
              Agent Coordination Graph
            </h2>

            {/* Custom SVG Agent Path Network */}
            <div className="flex-1 w-full flex items-center justify-center overflow-x-auto select-none scrollbar">
              <div className="relative w-[870px] h-[250px] flex-shrink-0">
                
                {/* SVG Link lines between agents */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none">
                  <defs>
                    <linearGradient id="glowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.2" />
                      <stop offset="50%" stopColor="#10b981" stopOpacity="0.8" />
                      <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.2" />
                    </linearGradient>
                  </defs>
                  
                  {/* Fixed connections */}
                  <path d="M 120 125 L 330 45" stroke="#1e293b" strokeWidth="2" />
                  <path d="M 330 45 L 540 45" stroke="#1e293b" strokeWidth="2" />
                  <path d="M 540 45 L 750 125" stroke="#1e293b" strokeWidth="2" />
                  <path d="M 750 125 L 540 205" stroke="#1e293b" strokeWidth="2" />
                  <path d="M 540 205 L 330 205" stroke="#1e293b" strokeWidth="2" />
                  <path d="M 330 205 L 120 125" stroke="#1e293b" strokeWidth="2" />

                  {/* Animated active pulse traveling through pipeline */}
                  {activeAgent === 'NewsDiscovery' && (
                    <circle r="4" fill="#60a5fa" className="animate-ping">
                      <animateMotion dur="1.5s" repeatCount="indefinite" path="M 120 125 L 330 45" />
                    </circle>
                  )}
                  {activeAgent === 'Research' && (
                    <circle r="4" fill="#c084fc" className="animate-ping">
                      <animateMotion dur="1.5s" repeatCount="indefinite" path="M 330 45 L 540 45" />
                    </circle>
                  )}
                  {activeAgent === 'Sentiment' && (
                    <circle r="4" fill="#4ade80" className="animate-ping">
                      <animateMotion dur="1.5s" repeatCount="indefinite" path="M 540 45 L 750 125" />
                    </circle>
                  )}
                  {activeAgent === 'Risk' && (
                    <circle r="4" fill="#f87171" className="animate-ping">
                      <animateMotion dur="1.5s" repeatCount="indefinite" path="M 750 125 L 540 205" />
                    </circle>
                  )}
                  {activeAgent === 'Consensus' && (
                    <circle r="4" fill="#fbbf24" className="animate-ping">
                      <animateMotion dur="1.5s" repeatCount="indefinite" path="M 540 205 L 330 205" />
                    </circle>
                  )}
                  {activeAgent === 'Oracle' && (
                    <circle r="4" fill="#22d3ee" className="animate-ping">
                      <animateMotion dur="1.5s" repeatCount="indefinite" path="M 330 205 L 120 125" />
                    </circle>
                  )}
                </svg>

                {/* Node Layout - Absolute positions mapped exactly to center coordinates */}
                <div className="absolute" style={{ left: '10px', top: '90px' }}>
                  <AgentNode 
                    node={agentNodes[0]} 
                    isActive={activeAgent === 'NewsDiscovery'} 
                  />
                </div>

                <div className="absolute" style={{ left: '220px', top: '10px' }}>
                  <AgentNode 
                    node={agentNodes[1]} 
                    isActive={activeAgent === 'Research'} 
                  />
                </div>

                <div className="absolute" style={{ left: '430px', top: '10px' }}>
                  <AgentNode 
                    node={agentNodes[2]} 
                    isActive={activeAgent === 'Sentiment'} 
                  />
                </div>

                <div className="absolute" style={{ left: '640px', top: '90px' }}>
                  <AgentNode 
                    node={agentNodes[3]} 
                    isActive={activeAgent === 'Risk'} 
                  />
                </div>

                <div className="absolute" style={{ left: '430px', top: '170px' }}>
                  <AgentNode 
                    node={agentNodes[4]} 
                    isActive={activeAgent === 'Consensus'} 
                  />
                </div>

                <div className="absolute" style={{ left: '220px', top: '170px' }}>
                  <AgentNode 
                    node={agentNodes[5]} 
                    isActive={activeAgent === 'Oracle'} 
                  />
                </div>

              </div>
            </div>
          </div>

          {/* SECTION 5: MARKET INTELLIGENCE CHARTS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Chart 1: Sentiment Trends */}
            <div className="cyber-panel p-6 rounded-lg h-[280px] flex flex-col">
              <h3 className="text-xs font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-2 mb-4">
                <TrendingUp className="w-4 h-4" />
                Sentiment Direction Vector
              </h3>
              <div className="flex-1 w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                    <defs>
                      <linearGradient id="colorSentiment" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" stroke="#475569" />
                    <YAxis domain={[-1, 1]} ticks={[-1, 0, 1]} stroke="#475569" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: "#0f172a", borderColor: "#1e293b", color: "#f8fafc" }}
                      labelStyle={{ color: "#94a3b8" }}
                    />
                    <Area type="monotone" dataKey="sentiment" stroke="#06b6d4" strokeWidth={2} fillOpacity={1} fill="url(#colorSentiment)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 2: Consensus Confidence Trend */}
            <div className="cyber-panel p-6 rounded-lg h-[280px] flex flex-col">
              <h3 className="text-xs font-mono text-emerald-400 uppercase tracking-widest flex items-center gap-2 mb-4">
                <Activity className="w-4 h-4" />
                Consensus Confidence Rating
              </h3>
              <div className="flex-1 w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                    <XAxis dataKey="name" stroke="#475569" />
                    <YAxis domain={[0, 100]} stroke="#475569" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: "#0f172a", borderColor: "#1e293b", color: "#f8fafc" }}
                    />
                    <Bar dataKey="confidence" fill="#10b981" radius={[4, 4, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.sentiment > 0 ? "#10b981" : entry.sentiment < 0 ? "#ef4444" : "#64748b"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

        </div>

        {/* RIGHT COLUMN: AGENT THOUGHT STREAM & LIVE SENTIMENT FEED */}
        <div className="flex flex-col gap-6">

          {/* SECTION 2: AGENT THOUGHT STREAM */}
          <div className="cyber-panel rounded-lg flex flex-col h-[400px]">
            <div className="border-b border-slate-800 bg-slate-900/40 px-6 py-3 flex justify-between items-center">
              <h2 className="text-xs font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-2">
                <Terminal className="w-4 h-4 animate-pulse" />
                Agent Thought Stream
              </h2>
              <div className="w-2.5 h-2.5 rounded-full bg-cyan-500 animate-pulse" />
            </div>

            <div ref={terminalContainerRef} className="flex-1 overflow-y-auto p-4 font-mono text-xs space-y-3 scrollbar">
              {logs.length === 0 ? (
                <div className="text-slate-500 text-center py-12">No logs detected. Run manual analysis.</div>
              ) : (
                logs.map((log) => {
                  let badgeColor = "bg-blue-500/10 text-blue-400 border-blue-500/20";
                  if (log.agentName === "Research") badgeColor = "bg-purple-500/10 text-purple-400 border-purple-500/20";
                  if (log.agentName === "Sentiment") badgeColor = "bg-green-500/10 text-green-400 border-green-500/20";
                  if (log.agentName === "Risk") badgeColor = "bg-red-500/10 text-red-400 border-red-500/20";
                  if (log.agentName === "Consensus") badgeColor = "bg-amber-500/10 text-amber-400 border-amber-500/20";
                  if (log.agentName === "Oracle") badgeColor = "bg-cyan-500/10 text-cyan-400 border-cyan-500/20";

                  return (
                    <div key={log.id} className="border border-slate-900 hover:border-slate-800 bg-slate-950/40 p-2.5 rounded-md flex flex-col gap-1 transition-all duration-200">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 border text-[10px] uppercase font-bold tracking-wider rounded ${badgeColor}`}>
                            {log.agentName}
                          </span>
                          <span className={`text-[10px] ${log.status === 'STARTED' ? 'text-cyan-500 animate-pulse' : log.status === 'FAILED' ? 'text-red-400' : 'text-slate-400'}`}>
                            {log.status}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-slate-300 leading-relaxed font-sans mt-1">
                        {log.message}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* SECTION 3: LIVE SENTIMENT FEED */}
          <div className="cyber-panel rounded-lg flex flex-col h-[525px]">
            <div className="border-b border-slate-800 bg-slate-900/40 px-6 py-3">
              <h2 className="text-xs font-mono text-emerald-400 uppercase tracking-widest">
                Live Market Verdict Feed
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar">
              <AnimatePresence>
                {articles.map((art) => {
                  const r = research[art.id];
                  const s = sentiment[art.id];
                  const rk = risk[art.id];
                  const c = consensus[art.id];
                  const isSelected = selectedArticleId === art.id;

                  let sentBg = "border-slate-800 bg-slate-950/20";
                  let badgeText = "NEUTRAL";
                  let badgeStyle = "bg-slate-500/10 text-slate-300 border-slate-700";
                  
                  if (c) {
                    if (c.finalSentiment === "BULLISH") {
                      sentBg = "border-emerald-500/20 bg-emerald-950/5 hover:border-emerald-500/30";
                      badgeText = "BULLISH";
                      badgeStyle = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
                    } else if (c.finalSentiment === "BEARISH") {
                      sentBg = "border-red-500/20 bg-red-950/5 hover:border-red-500/30";
                      badgeText = "BEARISH";
                      badgeStyle = "bg-red-500/10 text-red-400 border-red-500/20";
                    }
                  }

                  return (
                    <motion.div
                      key={art.id}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`border rounded-lg p-4 cursor-pointer transition-all duration-300 ${sentBg} flex flex-col gap-2`}
                      onClick={() => toggleArticleSelect(art.id)}
                    >
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-[10px] font-mono text-slate-500">{art.source}</span>
                        <div className="flex items-center gap-2">
                          {c && (
                            <span className={`px-2 py-0.5 border text-[9px] uppercase font-bold tracking-wider rounded ${badgeStyle}`}>
                              {badgeText} ({Math.round(c.confidence * 100)}%)
                            </span>
                          )}
                          <span className="text-[10px] font-mono text-slate-500">
                            {new Date(art.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>

                      <h3 className="text-sm font-semibold text-slate-100 group-hover:text-cyan-400 transition-colors duration-200">
                        {art.headline}
                      </h3>

                      {r && (
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          <span className="px-2 py-0.5 bg-slate-900 border border-slate-800 text-slate-400 text-[9px] rounded font-mono">
                            {r.category.toUpperCase()}
                          </span>
                          {r.assets.map((asset) => (
                            <span key={asset} className="px-2 py-0.5 bg-cyan-950/40 border border-cyan-900/50 text-cyan-400 text-[9px] rounded font-mono font-semibold">
                              ${asset}
                            </span>
                          ))}
                          <span className="px-2 py-0.5 bg-slate-900 border border-slate-800 text-slate-400 text-[9px] rounded font-mono">
                            IMPACT: {c ? c.marketImpact : r.importance}/10
                          </span>
                        </div>
                      )}

                      {/* Dropdown breakdown */}
                      <AnimatePresence>
                        {isSelected && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden border-t border-slate-800/80 mt-3 pt-3 flex flex-col gap-3 text-xs"
                            onClick={(e) => e.stopPropagation()} // Stop bubbling
                          >
                            {/* Summary */}
                            {r && (
                              <div className="bg-slate-950/40 p-2.5 border border-slate-900 rounded font-sans leading-relaxed text-slate-300">
                                <span className="font-mono text-[10px] text-purple-400 block uppercase font-bold tracking-wider mb-1">
                                  RESEARCH SUMMARY
                                </span>
                                {r.summary}
                              </div>
                            )}

                            {/* Sentiment and Risk details */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {s && (
                                <div className="bg-slate-950/40 p-2.5 border border-slate-900 rounded">
                                  <span className="font-mono text-[10px] text-green-400 block uppercase font-bold tracking-wider mb-1">
                                    SENTIMENT CRITERIA
                                  </span>
                                  <ul className="list-disc pl-4 text-slate-400 space-y-1 text-[11px]">
                                    {s.reasoning.map((reason, i) => (
                                      <li key={i}>{reason}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {rk && (
                                <div className="bg-slate-950/40 p-2.5 border border-slate-900 rounded flex flex-col gap-1">
                                  <span className="font-mono text-[10px] text-red-400 block uppercase font-bold tracking-wider mb-1">
                                    RISK VECTORS
                                  </span>
                                  <div className="text-[11px] text-slate-400 leading-normal">
                                    <div className="flex justify-between items-center">
                                      <span>VOLATILITY SCORE:</span>
                                      <span className="font-mono font-bold text-slate-200">{Math.round(rk.volatilityScore * 100)}%</span>
                                    </div>
                                    <div className="flex justify-between items-center mt-0.5">
                                      <span>RISK ASSESSMENT:</span>
                                      <span className={`font-bold ${rk.riskLevel === 'HIGH' ? 'text-red-400' : rk.riskLevel === 'MEDIUM' ? 'text-amber-400' : 'text-emerald-400'}`}>
                                        {rk.riskLevel}
                                      </span>
                                    </div>
                                    <p className="text-[10px] italic text-red-300/80 mt-1">{rk.warning}</p>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Consensus explanation */}
                            {c && (
                              <div className="bg-slate-900/60 p-2.5 border border-slate-800 rounded font-sans leading-relaxed text-slate-300">
                                <span className="font-mono text-[10px] text-amber-400 block uppercase font-bold tracking-wider mb-1">
                                  CONSENSUS VERDICT OVERVIEW
                                </span>
                                {c.consensusReasoning}
                              </div>
                            )}

                          </motion.div>
                        )}
                      </AnimatePresence>

                      <div className="flex justify-center text-slate-600 mt-1">
                        {isSelected ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </div>

                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>

        </div>

      </div>

      {/* SECTION 6: ONCHAIN VERIFICATION PANEL */}
      <div className="max-w-[1600px] mx-auto w-full px-6 mt-6">
        <div className="cyber-panel p-6 rounded-lg flex flex-col gap-4">
          
          <div className="flex justify-between items-center">
            <h2 className="text-xs font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Onchain Verdict Verification Ledger
            </h2>
            <span className="text-[10px] font-mono text-slate-500">
              SOMNIA EVM ORACLE CONTRACT: 0x51E2...7c54
            </span>
          </div>

          <div className="overflow-x-auto w-full">
            <table className="w-full text-left font-mono text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-500">
                  <th className="py-2.5 font-medium">TX HASH</th>
                  <th className="py-2.5 font-medium">BLOCK</th>
                  <th className="py-2.5 font-medium">TIMESTAMP</th>
                  <th className="py-2.5 font-medium">ASSET</th>
                  <th className="py-2.5 font-medium">SENTIMENT</th>
                  <th className="py-2.5 font-medium">CONFIDENCE</th>
                  <th className="py-2.5 font-medium">IMPACT</th>
                  <th className="py-2.5 font-medium text-right">STATUS</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-6 text-slate-500">No onchain transactions published yet.</td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx.id} className="border-b border-slate-900 hover:bg-slate-950/40 transition-colors duration-200">
                      <td className="py-3 pr-2">
                        <a 
                          href={`https://shannon-explorer.somnia.network/tx/${tx.txHash}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-cyan-400 hover:underline flex items-center gap-1 group font-semibold"
                        >
                          {tx.txHash.slice(0, 10)}...{tx.txHash.slice(-8)}
                          <ExternalLink className="w-3 h-3 text-slate-500 group-hover:text-cyan-400 transition-colors" />
                        </a>
                      </td>
                      <td className="py-3 text-slate-350">{tx.blockNumber || "PENDING"}</td>
                      <td className="py-3 text-slate-550">{new Date(tx.timestamp).toLocaleString()}</td>
                      <td className="py-3 text-cyan-400 font-bold">${research[tx.articleId]?.assets[0] || "BTC"}</td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          tx.sentiment === "BULLISH" 
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" 
                            : tx.sentiment === "BEARISH" 
                            ? "bg-red-500/10 text-red-400 border border-red-500/20" 
                            : "bg-slate-500/10 text-slate-300 border border-slate-700"
                        }`}>
                          {tx.sentiment}
                        </span>
                      </td>
                      <td className="py-3 text-slate-350">{Math.round(tx.confidence * 100)}%</td>
                      <td className="py-3 text-slate-350">{tx.marketImpact}/10</td>
                      <td className="py-3 text-right">
                        {tx.status === "CONFIRMED" ? (
                          <span className="text-emerald-400 flex items-center gap-1 justify-end font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                            CONFIRMED
                          </span>
                        ) : tx.status === "FAILED" ? (
                          <span className="text-red-400 flex items-center gap-1 justify-end font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-500 inline-block" />
                            FAILED
                          </span>
                        ) : (
                          <span className="text-cyan-400 flex items-center gap-1 justify-end font-semibold animate-pulse">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 inline-block" />
                            PUBLISHING
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

        </div>
      </div>

    </main>
  );
}

// ----------------------------------------------------
// HELPER COMPONENT FOR VISUAL GRAPH NODE
// ----------------------------------------------------
interface NodeProps {
  node: {
    id: string;
    label: string;
    icon: any;
    desc: string;
    color: string;
    bgGlow: string;
  };
  isActive: boolean;
}

function AgentNode({ node, isActive }: NodeProps) {
  const Icon = node.icon;
  
  return (
    <div 
      className={`cyber-panel p-3.5 rounded-lg flex items-center gap-3 w-[220px] transition-all duration-500 ${
        isActive 
          ? "border-cyan-400/80 shadow-[0_0_20px_rgba(6,182,212,0.35)] scale-105" 
          : "border-slate-800 hover:border-slate-700"
      }`}
    >
      <div 
        className={`p-2.5 rounded-lg border transition-all duration-300 ${
          isActive 
            ? "bg-cyan-500/10 border-cyan-400" 
            : "bg-slate-900 border-slate-800"
        }`}
      >
        <Icon className={`w-5 h-5 ${isActive ? "text-cyan-400 animate-pulse" : node.color}`} />
      </div>

      <div className="flex-1 min-w-0 font-sans">
        <h3 className={`text-xs font-bold truncate ${isActive ? "text-cyan-300" : "text-slate-200"}`}>
          {node.label}
        </h3>
        <p className="text-[10px] text-slate-500 truncate mt-0.5">
          {node.desc}
        </p>
      </div>

      {isActive && (
        <span className="w-2 h-2 bg-cyan-400 rounded-full animate-ping absolute top-2 right-2" />
      )}
    </div>
  );
}
