'use client'

import React, { useState, useCallback } from 'react'
import { callAIAgent, type AIAgentResponse } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import {
  HiShieldCheck,
  HiHome,
  HiChartBar,
  HiDocumentText,
  HiCog6Tooth,
  HiUsers,
  HiSignal,
  HiExclamationTriangle,
  HiNoSymbol,
  HiMagnifyingGlass,
  HiBell,
  HiUserCircle,
  HiArrowTrendingUp,
  HiArrowTrendingDown,
  HiEye,
  HiTrash,
  HiPencilSquare,
  HiCheckCircle,
  HiXCircle,
  HiArrowPath,
  HiGlobeAlt,
  HiCpuChip,
  HiClock,
  HiFunnel,
  HiPlus,
  HiExclamationCircle,
  HiInformationCircle,
  HiBoltSlash,
  HiLockClosed,
} from 'react-icons/hi2'

// ─── Constants ───────────────────────────────────────────────────────────────

const AGENT_IDS = {
  INTENT_ANALYZER: '699429264e6c21d0e32c2f48',
  SESSION_ANALYTICS: '69942926e42942da64fac540',
  GOVERNANCE_POLICY: '69942927fc14deaa85d45dc8',
}

// ─── TypeScript Interfaces ───────────────────────────────────────────────────

interface BehavioralSignal {
  risk_score: number
  observations: string
  [key: string]: string | number
}

interface AgentIntentAnalysis {
  agent_id: string
  agent_source: string
  intent_classification: 'BENIGN' | 'SUSPICIOUS' | 'MALICIOUS'
  confidence_score: number
  behavioral_signals: {
    api_calls: BehavioralSignal & { volume: string; pattern: string }
    data_extraction: BehavioralSignal & { data_types: string; sensitivity: string }
    interaction_velocity: BehavioralSignal & { requests_per_minute: string; burst_detected: string }
    auth_attempts: BehavioralSignal & { attempt_count: string; pattern: string }
    query_types: BehavioralSignal & { search_patterns: string; enumeration_detected: string }
  }
  recommended_actions: string[]
  summary: string
}

interface SessionAnalytics {
  analysis_period: string
  kpi_summary: {
    total_sessions: number
    unique_agents: number
    threat_rate_percent: number
    policy_triggers: number
  }
  risk_distribution: Array<{ level: string; count: number; percentage: number }>
  top_threat_vectors: Array<{ vector_name: string; frequency: number; severity: string; description: string }>
  behavioral_trends: Array<{ trend_name: string; direction: string; description: string }>
  anomalies: Array<{ anomaly_name: string; severity: string; description: string; recommended_action: string }>
  summary: string
}

interface GovernancePolicy {
  policy_name: string
  policy_description: string
  trigger_condition: {
    signal_type: string
    metric: string
    threshold: string
    time_window: string
    condition_description: string
  }
  response_actions: Array<{ action_type: string; priority: string; description: string }>
  scope: { applies_to: string; domains: string; agent_types: string }
  severity: 'low' | 'medium' | 'high' | 'critical'
  conflict_check: {
    conflicts_detected: boolean
    conflicting_policies: string
    resolution_suggestion: string
  }
  status: string
  summary: string
}

interface MockAgent {
  id: string
  name: string
  source: string
  visits: number
  lastSeen: string
  risk: 'low' | 'medium' | 'high' | 'critical'
  status: 'active' | 'inactive'
}

interface PolicyItem {
  id: string
  name: string
  description: string
  severity: string
  status: string
  trigger: string
  action: string
}

// ─── Mock Data ───────────────────────────────────────────────────────────────

const mockAgents: MockAgent[] = [
  { id: 'AGT-001', name: 'GPT-Crawler-v4', source: 'openai.com', visits: 342, lastSeen: '2 min ago', risk: 'high', status: 'active' },
  { id: 'AGT-002', name: 'Claude-Indexer', source: 'anthropic.com', visits: 128, lastSeen: '5 min ago', risk: 'low', status: 'active' },
  { id: 'AGT-003', name: 'UnknownBot-7x', source: '45.33.32.156', visits: 891, lastSeen: '1 min ago', risk: 'critical', status: 'active' },
  { id: 'AGT-004', name: 'Perplexity-Search', source: 'perplexity.ai', visits: 56, lastSeen: '15 min ago', risk: 'low', status: 'inactive' },
  { id: 'AGT-005', name: 'DataMiner-Pro', source: '103.24.77.89', visits: 2104, lastSeen: '30 sec ago', risk: 'critical', status: 'active' },
  { id: 'AGT-006', name: 'Gemini-Fetch', source: 'google.com', visits: 203, lastSeen: '8 min ago', risk: 'medium', status: 'active' },
  { id: 'AGT-007', name: 'ScrapeStorm-2', source: '91.108.56.200', visits: 1567, lastSeen: '45 sec ago', risk: 'high', status: 'active' },
  { id: 'AGT-008', name: 'Bing-Bot', source: 'microsoft.com', visits: 89, lastSeen: '20 min ago', risk: 'low', status: 'inactive' },
]

const initialPolicies: PolicyItem[] = [
  {
    id: 'POL-001',
    name: 'Rate Limit - Auth Endpoints',
    description: 'Block agents exceeding 50 auth requests per minute',
    severity: 'high',
    status: 'active',
    trigger: 'Auth attempts > 50/min',
    action: 'Block + Alert',
  },
  {
    id: 'POL-002',
    name: 'Data Extraction Monitor',
    description: 'Alert on bulk data extraction patterns',
    severity: 'medium',
    status: 'active',
    trigger: 'Data extraction > 1000 records/session',
    action: 'Alert',
  },
  {
    id: 'POL-003',
    name: 'Credential Stuffing Defense',
    description: 'Rate limit and challenge agents with credential stuffing patterns',
    severity: 'critical',
    status: 'inactive',
    trigger: 'Failed auth > 20 unique accounts/5min',
    action: 'Rate-limit + Challenge',
  },
]

// ─── Helper Functions ────────────────────────────────────────────────────────

function parseAgentResponse<T>(result: AIAgentResponse): T | null {
  if (!result.success || !result.response) return null
  let data: unknown = result.response.result
  if (typeof data === 'string') {
    try { data = JSON.parse(data) } catch { return null }
  }
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>
    if (obj.text && typeof obj.text === 'string') {
      try { data = JSON.parse(obj.text) } catch { /* keep as is */ }
    }
  }
  return data as T
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function riskColor(risk: string): string {
  switch (risk) {
    case 'low': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
    case 'medium': return 'bg-amber-500/20 text-amber-400 border-amber-500/30'
    case 'high': return 'bg-orange-500/20 text-orange-400 border-orange-500/30'
    case 'critical': return 'bg-red-500/20 text-red-400 border-red-500/30'
    default: return 'bg-muted text-muted-foreground'
  }
}

function severityColor(severity: string): string {
  switch (severity) {
    case 'low': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
    case 'medium': return 'bg-amber-500/20 text-amber-400 border-amber-500/30'
    case 'high': return 'bg-orange-500/20 text-orange-400 border-orange-500/30'
    case 'critical': return 'bg-red-500/20 text-red-400 border-red-500/30'
    default: return 'bg-muted text-muted-foreground'
  }
}

function riskScoreColor(score: number): string {
  if (score <= 30) return 'bg-emerald-500'
  if (score <= 60) return 'bg-amber-500'
  if (score <= 80) return 'bg-orange-500'
  return 'bg-red-500'
}

function intentColor(intent: string): string {
  switch (intent) {
    case 'BENIGN': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
    case 'SUSPICIOUS': return 'bg-amber-500/20 text-amber-400 border-amber-500/40'
    case 'MALICIOUS': return 'bg-red-500/20 text-red-400 border-red-500/40'
    default: return 'bg-muted text-muted-foreground'
  }
}

// ─── Sub-Components ──────────────────────────────────────────────────────────

function Sidebar({
  activeTab,
  setActiveTab,
}: {
  activeTab: string
  setActiveTab: (tab: string) => void
}) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: HiHome },
    { id: 'analytics', label: 'Analytics', icon: HiChartBar },
    { id: 'governance', label: 'Governance', icon: HiDocumentText },
    { id: 'settings', label: 'Settings', icon: HiCog6Tooth },
  ]

  return (
    <div className="fixed left-0 top-0 bottom-0 w-[260px] bg-card/90 backdrop-blur-md border-r border-white/[0.06] flex flex-col z-40">
      <div className="p-6 flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-accent/20 flex items-center justify-center">
          <HiShieldCheck className="w-5 h-5 text-accent" />
        </div>
        <span className="text-lg font-bold tracking-tight text-foreground">AgentShield</span>
      </div>

      <Separator className="opacity-30" />

      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-accent/15 text-accent'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
              )}
            >
              <Icon className={cn('w-5 h-5', isActive ? 'text-accent' : '')} />
              {item.label}
              {isActive && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-accent" />}
            </button>
          )
        })}
      </nav>

      <div className="p-4">
        <Separator className="opacity-30 mb-4" />
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-accent/10 flex items-center justify-center">
            <HiCpuChip className="w-3.5 h-3.5 text-accent/70" />
          </div>
          <span className="text-xs text-muted-foreground">Powered by Lyzr</span>
        </div>
      </div>
    </div>
  )
}

function Header() {
  return (
    <div className="h-16 border-b border-white/[0.06] bg-card/60 backdrop-blur-md flex items-center justify-between px-6">
      <div className="relative w-80">
        <HiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Search agents, policies, events..." className="pl-10 bg-secondary/50 border-white/[0.08] h-9 text-sm" />
      </div>
      <div className="flex items-center gap-4">
        <button className="relative p-2 rounded-lg hover:bg-secondary/60 transition-colors">
          <HiBell className="w-5 h-5 text-muted-foreground" />
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />
        </button>
        <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center">
          <HiUserCircle className="w-6 h-6 text-accent/70" />
        </div>
      </div>
    </div>
  )
}

// ─── Dashboard Screen ────────────────────────────────────────────────────────

function DashboardScreen({
  onAnalyzeAgent,
}: {
  onAnalyzeAgent: (agent: MockAgent) => void
}) {
  const [riskFilter, setRiskFilter] = useState('all')
  const [timeFilter, setTimeFilter] = useState('24h')
  const [searchQuery, setSearchQuery] = useState('')

  const filteredAgents = mockAgents.filter((agent) => {
    if (riskFilter !== 'all' && agent.risk !== riskFilter) return false
    if (searchQuery && !agent.name.toLowerCase().includes(searchQuery.toLowerCase()) && !agent.source.toLowerCase().includes(searchQuery.toLowerCase()) && !agent.id.toLowerCase().includes(searchQuery.toLowerCase())) return false
    return true
  })

  const statCards = [
    { label: 'Total Agents Detected', value: '1,247', icon: HiUsers, color: 'text-accent', bgColor: 'bg-accent/10' },
    { label: 'Active Now', value: '23', icon: HiSignal, color: 'text-emerald-400', bgColor: 'bg-emerald-500/10', dot: true },
    { label: 'Suspicious', value: '47', icon: HiExclamationTriangle, color: 'text-amber-400', bgColor: 'bg-amber-500/10' },
    { label: 'Blocked', value: '12', icon: HiNoSymbol, color: 'text-red-400', bgColor: 'bg-red-500/10' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Real-time AI agent activity monitoring</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.label} className="bg-card/85 backdrop-blur-md border-white/[0.08] hover:border-white/[0.15] transition-all duration-300">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{stat.label}</p>
                    <p className="text-3xl font-bold mt-2">{stat.value}</p>
                  </div>
                  <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center relative', stat.bgColor)}>
                    <Icon className={cn('w-5 h-5', stat.color)} />
                    {stat.dot && <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />}
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-1.5">
                  <HiArrowTrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-xs text-emerald-400">+12%</span>
                  <span className="text-xs text-muted-foreground">vs last period</span>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Filter Bar */}
      <Card className="bg-card/85 backdrop-blur-md border-white/[0.08]">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <HiFunnel className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">Filters:</span>
            </div>
            <Select value={riskFilter} onValueChange={setRiskFilter}>
              <SelectTrigger className="w-[140px] h-8 text-xs bg-secondary/50 border-white/[0.08]">
                <SelectValue placeholder="Risk Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
              </SelectContent>
            </Select>
            <Select value={timeFilter} onValueChange={setTimeFilter}>
              <SelectTrigger className="w-[140px] h-8 text-xs bg-secondary/50 border-white/[0.08]">
                <SelectValue placeholder="Time Range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1h">Last Hour</SelectItem>
                <SelectItem value="24h">Last 24h</SelectItem>
                <SelectItem value="7d">Last 7 Days</SelectItem>
                <SelectItem value="30d">Last 30 Days</SelectItem>
              </SelectContent>
            </Select>
            <div className="relative flex-1 min-w-[200px]">
              <HiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input placeholder="Search agent ID, domain..." className="pl-9 h-8 text-xs bg-secondary/50 border-white/[0.08]" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Agent Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
        {filteredAgents.map((agent) => (
          <Card key={agent.id} className="bg-card/85 backdrop-blur-md border-white/[0.08] hover:border-white/[0.15] transition-all duration-300 group">
            <CardContent className="p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-muted-foreground">{agent.id}</span>
                  {agent.status === 'active' && <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />}
                </div>
                <Badge className={cn('text-[10px] px-2 py-0.5 border', riskColor(agent.risk))}>
                  {agent.risk.toUpperCase()}
                </Badge>
              </div>
              <h3 className="font-semibold text-sm mb-1">{agent.name}</h3>
              <div className="flex items-center gap-1.5 mb-3">
                <HiGlobeAlt className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">{agent.source}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-4">
                <span>{agent.visits.toLocaleString()} visits</span>
                <div className="flex items-center gap-1">
                  <HiClock className="w-3 h-3" />
                  <span>{agent.lastSeen}</span>
                </div>
              </div>
              <Button onClick={() => onAnalyzeAgent(agent)} variant="outline" size="sm" className="w-full text-xs border-accent/30 text-accent hover:bg-accent/10 hover:text-accent transition-all">
                <HiEye className="w-3.5 h-3.5 mr-1.5" />
                Analyze Agent
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredAgents.length === 0 && (
        <div className="text-center py-12">
          <HiMagnifyingGlass className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No agents match the current filters.</p>
        </div>
      )}
    </div>
  )
}

// ─── Agent Analysis Panel (Sheet) ────────────────────────────────────────────

function AnalysisPanel({
  agent,
  analysis,
  loading,
  error,
}: {
  agent: MockAgent | null
  analysis: AgentIntentAnalysis | null
  loading: boolean
  error: string | null
}) {
  if (!agent) return null

  const signalNames: { key: string; label: string; icon: React.ReactNode }[] = [
    { key: 'api_calls', label: 'API Calls', icon: <HiGlobeAlt className="w-4 h-4" /> },
    { key: 'data_extraction', label: 'Data Extraction', icon: <HiDocumentText className="w-4 h-4" /> },
    { key: 'interaction_velocity', label: 'Interaction Velocity', icon: <HiSignal className="w-4 h-4" /> },
    { key: 'auth_attempts', label: 'Auth Attempts', icon: <HiLockClosed className="w-4 h-4" /> },
    { key: 'query_types', label: 'Query Types', icon: <HiMagnifyingGlass className="w-4 h-4" /> },
  ]

  return (
    <ScrollArea className="h-full">
      <div className="p-6 space-y-6">
        {/* Agent Identity */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-accent/15 flex items-center justify-center">
              <HiCpuChip className="w-6 h-6 text-accent" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-lg">{agent.name}</h3>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="font-mono text-xs">{agent.id}</span>
                <span>|</span>
                <HiGlobeAlt className="w-3.5 h-3.5" />
                <span>{agent.source}</span>
              </div>
            </div>
            <Badge className={cn('text-xs px-3 py-1 border', riskColor(agent.risk))}>
              {agent.risk.toUpperCase()} RISK
            </Badge>
          </div>
        </div>

        <Separator className="opacity-30" />

        {loading && (
          <div className="space-y-4">
            <Skeleton className="h-4 w-48" />
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="space-y-2">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-3 w-full" />
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="rounded-lg bg-red-500/10 border border-red-500/30 p-4">
            <div className="flex items-center gap-2 mb-2">
              <HiXCircle className="w-5 h-5 text-red-400" />
              <span className="text-sm font-medium text-red-400">Analysis Failed</span>
            </div>
            <p className="text-xs text-red-400/80">{error}</p>
          </div>
        )}

        {analysis && !loading && (
          <>
            {/* Behavioral Signals */}
            <div>
              <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <HiChartBar className="w-4 h-4 text-accent" />
                Behavioral Breakdown
              </h4>
              <div className="space-y-3">
                {signalNames.map(({ key, label, icon }) => {
                  const signal = analysis.behavioral_signals?.[key as keyof typeof analysis.behavioral_signals]
                  if (!signal) return null
                  const score = signal.risk_score ?? 0
                  return (
                    <Card key={key} className="bg-secondary/40 border-white/[0.06]">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            {icon}
                            <span className="text-sm font-medium">{label}</span>
                          </div>
                          <span className={cn('text-xs font-bold px-2 py-0.5 rounded', score > 70 ? 'text-red-400' : score > 40 ? 'text-amber-400' : 'text-emerald-400')}>{score}/100</span>
                        </div>
                        <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden mb-2">
                          <div className={cn('h-full rounded-full transition-all', riskScoreColor(score))} style={{ width: `${Math.min(score, 100)}%` }} />
                        </div>
                        <p className="text-xs text-muted-foreground">{signal.observations ?? 'No observations'}</p>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {Object.entries(signal).filter(([k]) => !['risk_score', 'observations'].includes(k)).map(([k, v]) => (
                            <span key={k} className="text-[10px] px-2 py-0.5 rounded bg-muted/60 text-muted-foreground">
                              {k.replace(/_/g, ' ')}: {String(v)}
                            </span>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>

            <Separator className="opacity-30" />

            {/* Intent Classification & Confidence */}
            <div className="grid grid-cols-2 gap-4">
              <Card className="bg-secondary/40 border-white/[0.06]">
                <CardContent className="p-4 text-center">
                  <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wider">Intent Classification</p>
                  <Badge className={cn('text-sm px-4 py-1.5 border', intentColor(analysis.intent_classification ?? ''))}>
                    {analysis.intent_classification ?? 'UNKNOWN'}
                  </Badge>
                </CardContent>
              </Card>
              <Card className="bg-secondary/40 border-white/[0.06]">
                <CardContent className="p-4 text-center">
                  <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wider">Confidence Score</p>
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-16 h-16 rounded-full border-4 border-accent/30 flex items-center justify-center">
                      <span className="text-lg font-bold text-accent">{analysis.confidence_score ?? 0}%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recommended Actions */}
            <div>
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                <HiCheckCircle className="w-4 h-4 text-accent" />
                Recommended Actions
              </h4>
              <div className="flex flex-wrap gap-2">
                {Array.isArray(analysis.recommended_actions) && analysis.recommended_actions.map((action, i) => (
                  <Badge key={i} variant="outline" className="text-xs border-accent/30 text-accent/90">{action}</Badge>
                ))}
              </div>
            </div>

            {/* Summary */}
            <div>
              <h4 className="text-sm font-semibold mb-2">Summary</h4>
              <div className="text-sm text-muted-foreground leading-relaxed">
                {renderMarkdown(analysis.summary ?? '')}
              </div>
            </div>

            {/* Quick Actions */}
            <Separator className="opacity-30" />
            <div className="flex gap-3">
              <Button variant="outline" size="sm" className="flex-1 border-amber-500/30 text-amber-400 hover:bg-amber-500/10">
                <HiEye className="w-4 h-4 mr-1.5" />
                Add to Watchlist
              </Button>
              <Button variant="outline" size="sm" className="flex-1 border-red-500/30 text-red-400 hover:bg-red-500/10">
                <HiNoSymbol className="w-4 h-4 mr-1.5" />
                Block Agent
              </Button>
            </div>
          </>
        )}
      </div>
    </ScrollArea>
  )
}

// ─── Analytics Screen ────────────────────────────────────────────────────────

function AnalyticsScreen() {
  const [analyticsResult, setAnalyticsResult] = useState<SessionAnalytics | null>(null)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [analyticsError, setAnalyticsError] = useState<string | null>(null)
  const [dateRange, setDateRange] = useState('7d')
  const [dimension, setDimension] = useState('all')

  const handleGenerateInsights = useCallback(async () => {
    setAnalyticsLoading(true)
    setAnalyticsError(null)
    const rangeLabel = dateRange === '1h' ? 'last hour' : dateRange === '24h' ? 'last 24 hours' : dateRange === '7d' ? 'last 7 days' : 'last 30 days'
    const message = `Analyze session data for the ${rangeLabel}. Dimension: ${dimension}. Provide KPI summary, risk distribution, top threat vectors, behavioral trends, and anomalies.`
    try {
      const result = await callAIAgent(message, AGENT_IDS.SESSION_ANALYTICS)
      const parsed = parseAgentResponse<SessionAnalytics>(result)
      if (parsed) {
        setAnalyticsResult(parsed)
      } else {
        setAnalyticsError('Failed to parse analytics response. The agent may have returned an unexpected format.')
      }
    } catch (err) {
      setAnalyticsError(err instanceof Error ? err.message : 'An unexpected error occurred')
    } finally {
      setAnalyticsLoading(false)
    }
  }, [dateRange, dimension])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground mt-1">Cross-session trend analysis and threat intelligence</p>
      </div>

      {/* Controls */}
      <Card className="bg-card/85 backdrop-blur-md border-white/[0.08]">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Date Range</Label>
              <Select value={dateRange} onValueChange={setDateRange}>
                <SelectTrigger className="w-[160px] h-9 text-sm bg-secondary/50 border-white/[0.08]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1h">Last Hour</SelectItem>
                  <SelectItem value="24h">Last 24 Hours</SelectItem>
                  <SelectItem value="7d">Last 7 Days</SelectItem>
                  <SelectItem value="30d">Last 30 Days</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Dimension</Label>
              <Select value={dimension} onValueChange={setDimension}>
                <SelectTrigger className="w-[160px] h-9 text-sm bg-secondary/50 border-white/[0.08]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Dimensions</SelectItem>
                  <SelectItem value="risk">Risk Level</SelectItem>
                  <SelectItem value="source">Source Domain</SelectItem>
                  <SelectItem value="intent">Intent Type</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleGenerateInsights} disabled={analyticsLoading} className="bg-accent text-accent-foreground hover:bg-accent/90 h-9">
              {analyticsLoading ? (
                <>
                  <HiArrowPath className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <HiChartBar className="w-4 h-4 mr-2" />
                  Generate Insights
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {analyticsError && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/30 p-4">
          <div className="flex items-center gap-2 mb-1">
            <HiXCircle className="w-5 h-5 text-red-400" />
            <span className="text-sm font-medium text-red-400">Analysis Error</span>
          </div>
          <p className="text-xs text-red-400/80">{analyticsError}</p>
          <Button variant="outline" size="sm" className="mt-2 text-xs border-red-500/30 text-red-400" onClick={handleGenerateInsights}>
            <HiArrowPath className="w-3 h-3 mr-1" /> Retry
          </Button>
        </div>
      )}

      {analyticsLoading && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <Card key={n} className="bg-card/85 backdrop-blur-md border-white/[0.08]">
                <CardContent className="p-5">
                  <Skeleton className="h-3 w-20 mb-3" />
                  <Skeleton className="h-8 w-16" />
                </CardContent>
              </Card>
            ))}
          </div>
          <Card className="bg-card/85 backdrop-blur-md border-white/[0.08]">
            <CardContent className="p-5 space-y-3">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-32 w-full" />
            </CardContent>
          </Card>
        </div>
      )}

      {!analyticsResult && !analyticsLoading && !analyticsError && (
        <div className="text-center py-20">
          <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto mb-4">
            <HiChartBar className="w-8 h-8 text-accent/60" />
          </div>
          <h3 className="text-lg font-semibold mb-2">No Analytics Data Yet</h3>
          <p className="text-sm text-muted-foreground mb-4 max-w-md mx-auto">Select your date range and dimension filters, then click "Generate Insights" to run a comprehensive analysis of agent sessions.</p>
          <Button onClick={handleGenerateInsights} className="bg-accent text-accent-foreground hover:bg-accent/90">
            <HiChartBar className="w-4 h-4 mr-2" />
            Generate Insights
          </Button>
        </div>
      )}

      {analyticsResult && !analyticsLoading && (
        <div className="space-y-6">
          {/* Analysis Period */}
          {analyticsResult.analysis_period && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <HiClock className="w-3.5 h-3.5" />
              <span>Analysis period: {analyticsResult.analysis_period}</span>
            </div>
          )}

          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              { label: 'Sessions Analyzed', value: analyticsResult.kpi_summary?.total_sessions ?? 0, icon: HiChartBar, color: 'text-accent' },
              { label: 'Unique Agents', value: analyticsResult.kpi_summary?.unique_agents ?? 0, icon: HiUsers, color: 'text-blue-400' },
              { label: 'Threat Rate', value: `${analyticsResult.kpi_summary?.threat_rate_percent ?? 0}%`, icon: HiExclamationTriangle, color: 'text-amber-400' },
              { label: 'Policy Triggers', value: analyticsResult.kpi_summary?.policy_triggers ?? 0, icon: HiShieldCheck, color: 'text-purple-400' },
            ].map((kpi) => {
              const Icon = kpi.icon
              return (
                <Card key={kpi.label} className="bg-card/85 backdrop-blur-md border-white/[0.08]">
                  <CardContent className="p-5">
                    <div className="flex items-center gap-2 mb-2">
                      <Icon className={cn('w-4 h-4', kpi.color)} />
                      <span className="text-xs text-muted-foreground uppercase tracking-wider">{kpi.label}</span>
                    </div>
                    <p className="text-2xl font-bold">{typeof kpi.value === 'number' ? kpi.value.toLocaleString() : kpi.value}</p>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {/* Risk Distribution */}
          {Array.isArray(analyticsResult.risk_distribution) && analyticsResult.risk_distribution.length > 0 && (
            <Card className="bg-card/85 backdrop-blur-md border-white/[0.08]">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <HiShieldCheck className="w-4 h-4 text-accent" />
                  Risk Distribution
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {analyticsResult.risk_distribution.map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Badge className={cn('text-[10px] px-2 py-0.5 border min-w-[70px] justify-center', riskColor(item.level?.toLowerCase?.() ?? ''))}>
                      {item.level ?? 'Unknown'}
                    </Badge>
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                      <div className={cn('h-full rounded-full', riskColor(item.level?.toLowerCase?.() ?? '').includes('emerald') ? 'bg-emerald-500' : riskColor(item.level?.toLowerCase?.() ?? '').includes('amber') ? 'bg-amber-500' : riskColor(item.level?.toLowerCase?.() ?? '').includes('orange') ? 'bg-orange-500' : 'bg-red-500')} style={{ width: `${Math.min(item.percentage ?? 0, 100)}%` }} />
                    </div>
                    <span className="text-xs text-muted-foreground w-16 text-right">{item.count ?? 0} ({item.percentage ?? 0}%)</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Top Threat Vectors */}
          {Array.isArray(analyticsResult.top_threat_vectors) && analyticsResult.top_threat_vectors.length > 0 && (
            <Card className="bg-card/85 backdrop-blur-md border-white/[0.08]">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <HiExclamationTriangle className="w-4 h-4 text-amber-400" />
                  Top Threat Vectors
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/[0.06]">
                        <th className="text-left py-2 px-3 text-xs text-muted-foreground font-medium">Vector</th>
                        <th className="text-left py-2 px-3 text-xs text-muted-foreground font-medium">Frequency</th>
                        <th className="text-left py-2 px-3 text-xs text-muted-foreground font-medium">Severity</th>
                        <th className="text-left py-2 px-3 text-xs text-muted-foreground font-medium">Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analyticsResult.top_threat_vectors.map((vector, i) => (
                        <tr key={i} className="border-b border-white/[0.04] hover:bg-secondary/30">
                          <td className="py-2.5 px-3 font-medium">{vector.vector_name ?? 'Unknown'}</td>
                          <td className="py-2.5 px-3">{vector.frequency ?? 0}</td>
                          <td className="py-2.5 px-3">
                            <Badge className={cn('text-[10px] px-2 py-0.5 border', severityColor(vector.severity?.toLowerCase?.() ?? ''))}>
                              {vector.severity ?? 'Unknown'}
                            </Badge>
                          </td>
                          <td className="py-2.5 px-3 text-xs text-muted-foreground max-w-xs">{vector.description ?? ''}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Behavioral Trends */}
          {Array.isArray(analyticsResult.behavioral_trends) && analyticsResult.behavioral_trends.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <HiArrowTrendingUp className="w-4 h-4 text-accent" />
                Behavioral Trends
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {analyticsResult.behavioral_trends.map((trend, i) => (
                  <Card key={i} className="bg-card/85 backdrop-blur-md border-white/[0.08]">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        {trend.direction?.toLowerCase?.() === 'up' || trend.direction?.toLowerCase?.() === 'increasing' ? (
                          <HiArrowTrendingUp className="w-4 h-4 text-red-400" />
                        ) : (
                          <HiArrowTrendingDown className="w-4 h-4 text-emerald-400" />
                        )}
                        <span className="text-sm font-medium">{trend.trend_name ?? 'Unknown Trend'}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{trend.description ?? ''}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Anomalies */}
          {Array.isArray(analyticsResult.anomalies) && analyticsResult.anomalies.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <HiExclamationCircle className="w-4 h-4 text-red-400" />
                Detected Anomalies
              </h3>
              <div className="space-y-3">
                {analyticsResult.anomalies.map((anomaly, i) => (
                  <Card key={i} className="bg-card/85 backdrop-blur-md border-white/[0.08] border-l-2 border-l-red-500/50">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">{anomaly.anomaly_name ?? 'Anomaly'}</span>
                        <Badge className={cn('text-[10px] px-2 py-0.5 border', severityColor(anomaly.severity?.toLowerCase?.() ?? ''))}>
                          {anomaly.severity ?? 'Unknown'}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mb-2">{anomaly.description ?? ''}</p>
                      {anomaly.recommended_action && (
                        <div className="flex items-start gap-1.5 text-xs text-accent/80 bg-accent/5 rounded p-2">
                          <HiCheckCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                          <span>{anomaly.recommended_action}</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Summary */}
          {analyticsResult.summary && (
            <Card className="bg-card/85 backdrop-blur-md border-white/[0.08]">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Analysis Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground leading-relaxed">
                  {renderMarkdown(analyticsResult.summary)}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Governance Screen ───────────────────────────────────────────────────────

function GovernanceScreen() {
  const [policies, setPolicies] = useState<PolicyItem[]>(initialPolicies)
  const [policyInput, setPolicyInput] = useState('')
  const [policyResult, setPolicyResult] = useState<GovernancePolicy | null>(null)
  const [policyLoading, setPolicyLoading] = useState(false)
  const [policyError, setPolicyError] = useState<string | null>(null)
  const [showPolicyPreview, setShowPolicyPreview] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const handleCreatePolicy = useCallback(async () => {
    if (!policyInput.trim()) return
    setPolicyLoading(true)
    setPolicyError(null)
    setShowPolicyPreview(false)
    try {
      const result = await callAIAgent(policyInput, AGENT_IDS.GOVERNANCE_POLICY)
      const parsed = parseAgentResponse<GovernancePolicy>(result)
      if (parsed) {
        setPolicyResult(parsed)
        setShowPolicyPreview(true)
      } else {
        setPolicyError('Failed to parse governance policy response.')
      }
    } catch (err) {
      setPolicyError(err instanceof Error ? err.message : 'An unexpected error occurred')
    } finally {
      setPolicyLoading(false)
    }
  }, [policyInput])

  const handleConfirmPolicy = useCallback(() => {
    if (!policyResult) return
    const newPolicy: PolicyItem = {
      id: `POL-${String(policies.length + 1).padStart(3, '0')}`,
      name: policyResult.policy_name ?? 'Untitled Policy',
      description: policyResult.policy_description ?? '',
      severity: policyResult.severity ?? 'medium',
      status: 'active',
      trigger: policyResult.trigger_condition?.condition_description ?? '',
      action: Array.isArray(policyResult.response_actions) ? policyResult.response_actions.map(a => a?.action_type ?? '').filter(Boolean).join(', ') : '',
    }
    setPolicies(prev => [...prev, newPolicy])
    setPolicyResult(null)
    setShowPolicyPreview(false)
    setPolicyInput('')
    setStatusMessage({ type: 'success', text: `Policy "${newPolicy.name}" has been created and activated.` })
    setTimeout(() => setStatusMessage(null), 5000)
  }, [policyResult, policies.length])

  const handleTogglePolicy = (id: string) => {
    setPolicies(prev => prev.map(p => p.id === id ? { ...p, status: p.status === 'active' ? 'inactive' : 'active' } : p))
  }

  const handleDeletePolicy = (id: string) => {
    setPolicies(prev => prev.filter(p => p.id !== id))
    setStatusMessage({ type: 'success', text: 'Policy deleted successfully.' })
    setTimeout(() => setStatusMessage(null), 3000)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Governance</h1>
        <p className="text-sm text-muted-foreground mt-1">Create and manage AI agent governance policies</p>
      </div>

      {statusMessage && (
        <div className={cn('rounded-lg p-3 flex items-center gap-2 text-sm', statusMessage.type === 'success' ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400' : 'bg-red-500/10 border border-red-500/30 text-red-400')}>
          {statusMessage.type === 'success' ? <HiCheckCircle className="w-4 h-4" /> : <HiXCircle className="w-4 h-4" />}
          {statusMessage.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Panel — Existing Policies */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <HiDocumentText className="w-4 h-4 text-accent" />
              Active Policies ({policies.length})
            </h3>
          </div>

          <ScrollArea className="h-[calc(100vh-280px)]">
            <div className="space-y-3 pr-2">
              {policies.map((policy) => (
                <Card key={policy.id} className="bg-card/85 backdrop-blur-md border-white/[0.08] hover:border-white/[0.15] transition-all">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1 mr-3">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-mono text-muted-foreground">{policy.id}</span>
                          <Badge className={cn('text-[10px] px-2 py-0 border', severityColor(policy.severity))}>
                            {policy.severity.toUpperCase()}
                          </Badge>
                        </div>
                        <h4 className="text-sm font-semibold">{policy.name}</h4>
                      </div>
                      <Switch checked={policy.status === 'active'} onCheckedChange={() => handleTogglePolicy(policy.id)} className="data-[state=checked]:bg-accent" />
                    </div>
                    <p className="text-xs text-muted-foreground mb-2 line-clamp-2">{policy.description}</p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
                      <span className="flex items-center gap-1">
                        <HiBoltSlash className="w-3 h-3" />
                        {policy.trigger}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="text-[10px]">{policy.action}</Badge>
                      <div className="flex items-center gap-1">
                        <button className="p-1.5 rounded hover:bg-secondary/60 transition-colors" title="Edit policy">
                          <HiPencilSquare className="w-3.5 h-3.5 text-muted-foreground" />
                        </button>
                        <button onClick={() => handleDeletePolicy(policy.id)} className="p-1.5 rounded hover:bg-red-500/10 transition-colors" title="Delete policy">
                          <HiTrash className="w-3.5 h-3.5 text-red-400/70" />
                        </button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Right Panel — Policy Creation */}
        <div className="lg:col-span-7 space-y-4">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <HiPlus className="w-4 h-4 text-accent" />
            Create New Policy
          </h3>

          <Card className="bg-card/85 backdrop-blur-md border-white/[0.08]">
            <CardContent className="p-5 space-y-4">
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">Describe your policy in natural language</Label>
                <Textarea placeholder="e.g., Block any agent making more than 100 API calls per minute to authentication endpoints" value={policyInput} onChange={(e) => setPolicyInput(e.target.value)} rows={4} className="bg-secondary/40 border-white/[0.08] resize-none text-sm" />
              </div>
              <Button onClick={handleCreatePolicy} disabled={policyLoading || !policyInput.trim()} className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
                {policyLoading ? (
                  <>
                    <HiArrowPath className="w-4 h-4 mr-2 animate-spin" />
                    Creating Policy...
                  </>
                ) : (
                  <>
                    <HiPlus className="w-4 h-4 mr-2" />
                    Create Policy
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {policyError && (
            <div className="rounded-lg bg-red-500/10 border border-red-500/30 p-4">
              <div className="flex items-center gap-2 mb-1">
                <HiXCircle className="w-5 h-5 text-red-400" />
                <span className="text-sm font-medium text-red-400">Policy Creation Failed</span>
              </div>
              <p className="text-xs text-red-400/80">{policyError}</p>
            </div>
          )}

          {policyLoading && (
            <Card className="bg-card/85 backdrop-blur-md border-white/[0.08]">
              <CardContent className="p-5 space-y-3">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-3/4" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-3 w-1/2" />
              </CardContent>
            </Card>
          )}

          {showPolicyPreview && policyResult && !policyLoading && (
            <Card className="bg-card/85 backdrop-blur-md border-accent/20 border-2">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <HiDocumentText className="w-4 h-4 text-accent" />
                  Structured Policy Preview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Policy Name & Description */}
                <div>
                  <h4 className="font-semibold text-base">{policyResult.policy_name ?? 'Untitled Policy'}</h4>
                  <p className="text-sm text-muted-foreground mt-1">{policyResult.policy_description ?? ''}</p>
                </div>

                <Separator className="opacity-30" />

                {/* Trigger Condition */}
                <div>
                  <h5 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Trigger Condition</h5>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-secondary/40 rounded p-2">
                      <span className="text-muted-foreground">Signal Type: </span>
                      <span className="font-medium">{policyResult.trigger_condition?.signal_type ?? 'N/A'}</span>
                    </div>
                    <div className="bg-secondary/40 rounded p-2">
                      <span className="text-muted-foreground">Metric: </span>
                      <span className="font-medium">{policyResult.trigger_condition?.metric ?? 'N/A'}</span>
                    </div>
                    <div className="bg-secondary/40 rounded p-2">
                      <span className="text-muted-foreground">Threshold: </span>
                      <span className="font-medium">{policyResult.trigger_condition?.threshold ?? 'N/A'}</span>
                    </div>
                    <div className="bg-secondary/40 rounded p-2">
                      <span className="text-muted-foreground">Time Window: </span>
                      <span className="font-medium">{policyResult.trigger_condition?.time_window ?? 'N/A'}</span>
                    </div>
                  </div>
                  {policyResult.trigger_condition?.condition_description && (
                    <p className="text-xs text-muted-foreground mt-2">{policyResult.trigger_condition.condition_description}</p>
                  )}
                </div>

                {/* Response Actions */}
                {Array.isArray(policyResult.response_actions) && policyResult.response_actions.length > 0 && (
                  <div>
                    <h5 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Response Actions</h5>
                    <div className="space-y-2">
                      {policyResult.response_actions.map((action, i) => (
                        <div key={i} className="flex items-center gap-2 bg-secondary/40 rounded p-2">
                          <Badge className={cn('text-[10px] px-2 py-0 border', action.priority === 'high' ? 'bg-orange-500/20 text-orange-400 border-orange-500/30' : action.priority === 'critical' ? 'bg-red-500/20 text-red-400 border-red-500/30' : 'bg-accent/20 text-accent border-accent/30')}>
                            {action.priority ?? 'normal'}
                          </Badge>
                          <span className="text-xs font-medium">{action.action_type ?? ''}</span>
                          <span className="text-xs text-muted-foreground">- {action.description ?? ''}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Scope */}
                <div>
                  <h5 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Scope</h5>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="bg-secondary/40 rounded p-2">
                      <span className="text-muted-foreground block">Applies To</span>
                      <span className="font-medium">{policyResult.scope?.applies_to ?? 'N/A'}</span>
                    </div>
                    <div className="bg-secondary/40 rounded p-2">
                      <span className="text-muted-foreground block">Domains</span>
                      <span className="font-medium">{policyResult.scope?.domains ?? 'N/A'}</span>
                    </div>
                    <div className="bg-secondary/40 rounded p-2">
                      <span className="text-muted-foreground block">Agent Types</span>
                      <span className="font-medium">{policyResult.scope?.agent_types ?? 'N/A'}</span>
                    </div>
                  </div>
                </div>

                {/* Severity & Conflict Check */}
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Severity:</span>
                    <Badge className={cn('text-[10px] px-2 py-0.5 border', severityColor(policyResult.severity ?? ''))}>
                      {(policyResult.severity ?? 'medium').toUpperCase()}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Status:</span>
                    <span className="text-xs font-medium text-accent">{policyResult.status ?? 'Draft'}</span>
                  </div>
                </div>

                {/* Conflict Check */}
                {policyResult.conflict_check?.conflicts_detected && (
                  <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <HiExclamationTriangle className="w-4 h-4 text-amber-400" />
                      <span className="text-xs font-medium text-amber-400">Policy Conflict Detected</span>
                    </div>
                    <p className="text-xs text-amber-400/80">{policyResult.conflict_check.conflicting_policies ?? ''}</p>
                    {policyResult.conflict_check.resolution_suggestion && (
                      <p className="text-xs text-muted-foreground mt-1">{policyResult.conflict_check.resolution_suggestion}</p>
                    )}
                  </div>
                )}

                {/* Summary */}
                {policyResult.summary && (
                  <div className="text-sm text-muted-foreground leading-relaxed">
                    {renderMarkdown(policyResult.summary)}
                  </div>
                )}

                {/* Confirm Button */}
                <Button onClick={handleConfirmPolicy} className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
                  <HiCheckCircle className="w-4 h-4 mr-2" />
                  Confirm & Activate Policy
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Settings Screen ─────────────────────────────────────────────────────────

function SettingsScreen() {
  const [notifAgentDetected, setNotifAgentDetected] = useState(true)
  const [notifHighRisk, setNotifHighRisk] = useState(true)
  const [notifPolicyTrigger, setNotifPolicyTrigger] = useState(true)
  const [notifDailyReport, setNotifDailyReport] = useState(false)

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Application configuration and preferences</p>
      </div>

      {/* App Info */}
      <Card className="bg-card/85 backdrop-blur-md border-white/[0.08]">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <HiInformationCircle className="w-4 h-4 text-accent" />
            Application Info
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Application</span>
            <span className="font-medium">AgentShield</span>
          </div>
          <Separator className="opacity-30" />
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Version</span>
            <span className="font-mono text-xs">1.0.0</span>
          </div>
          <Separator className="opacity-30" />
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">AI Engine</span>
            <span className="font-medium">Lyzr Agent Platform</span>
          </div>
          <Separator className="opacity-30" />
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Theme</span>
            <span className="font-medium">Dark Forest</span>
          </div>
        </CardContent>
      </Card>

      {/* Notification Preferences */}
      <Card className="bg-card/85 backdrop-blur-md border-white/[0.08]">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <HiBell className="w-4 h-4 text-accent" />
            Notification Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">New Agent Detected</p>
              <p className="text-xs text-muted-foreground">Alert when a new AI agent is first detected</p>
            </div>
            <Switch checked={notifAgentDetected} onCheckedChange={setNotifAgentDetected} className="data-[state=checked]:bg-accent" />
          </div>
          <Separator className="opacity-30" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">High-Risk Activity</p>
              <p className="text-xs text-muted-foreground">Immediate alerts for high or critical risk agents</p>
            </div>
            <Switch checked={notifHighRisk} onCheckedChange={setNotifHighRisk} className="data-[state=checked]:bg-accent" />
          </div>
          <Separator className="opacity-30" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Policy Triggered</p>
              <p className="text-xs text-muted-foreground">Alert when a governance policy is triggered</p>
            </div>
            <Switch checked={notifPolicyTrigger} onCheckedChange={setNotifPolicyTrigger} className="data-[state=checked]:bg-accent" />
          </div>
          <Separator className="opacity-30" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Daily Summary Report</p>
              <p className="text-xs text-muted-foreground">Receive a daily digest of agent activity</p>
            </div>
            <Switch checked={notifDailyReport} onCheckedChange={setNotifDailyReport} className="data-[state=checked]:bg-accent" />
          </div>
        </CardContent>
      </Card>

      {/* API Configuration */}
      <Card className="bg-card/85 backdrop-blur-md border-white/[0.08]">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <HiCog6Tooth className="w-4 h-4 text-accent" />
            API Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="text-xs text-muted-foreground bg-secondary/40 rounded-lg p-4 space-y-2">
            <p>API connections are managed server-side for security. Contact your administrator to modify API keys or endpoint configurations.</p>
            <div className="flex items-center gap-2 mt-3">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="text-emerald-400 font-medium">Connected</span>
              <span className="text-muted-foreground">- Agent Analysis API</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="text-emerald-400 font-medium">Connected</span>
              <span className="text-muted-foreground">- Session Analytics API</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="text-emerald-400 font-medium">Connected</span>
              <span className="text-muted-foreground">- Governance Policy API</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Agent Info */}
      <Card className="bg-card/85 backdrop-blur-md border-white/[0.08]">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <HiCpuChip className="w-4 h-4 text-accent" />
            AI Agents
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          <div className="flex items-center justify-between bg-secondary/40 rounded p-2.5">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-accent" />
              <span className="font-medium">Intent Analyzer</span>
            </div>
            <span className="font-mono text-muted-foreground">{AGENT_IDS.INTENT_ANALYZER}</span>
          </div>
          <div className="flex items-center justify-between bg-secondary/40 rounded p-2.5">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-accent" />
              <span className="font-medium">Session Analytics</span>
            </div>
            <span className="font-mono text-muted-foreground">{AGENT_IDS.SESSION_ANALYTICS}</span>
          </div>
          <div className="flex items-center justify-between bg-secondary/40 rounded p-2.5">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-accent" />
              <span className="font-medium">Governance Policy</span>
            </div>
            <span className="font-mono text-muted-foreground">{AGENT_IDS.GOVERNANCE_POLICY}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ─── Main Page Component ─────────────────────────────────────────────────────

export default function Page() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [selectedAgent, setSelectedAgent] = useState<MockAgent | null>(null)
  const [analysisResult, setAnalysisResult] = useState<AgentIntentAnalysis | null>(null)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [analysisError, setAnalysisError] = useState<string | null>(null)
  const [showAnalysisPanel, setShowAnalysisPanel] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const handleAnalyzeAgent = useCallback(async (agent: MockAgent) => {
    setSelectedAgent(agent)
    setShowAnalysisPanel(true)
    setAnalysisLoading(true)
    setAnalysisError(null)
    setAnalysisResult(null)
    setActiveAgentId(AGENT_IDS.INTENT_ANALYZER)

    const message = `Analyze the following AI agent for intent classification and behavioral signals:
Agent ID: ${agent.id}
Agent Name: ${agent.name}
Source: ${agent.source}
Visit Count: ${agent.visits}
Last Seen: ${agent.lastSeen}
Current Risk Level: ${agent.risk}
Status: ${agent.status}

Provide intent classification, confidence score, behavioral signal analysis (api_calls, data_extraction, interaction_velocity, auth_attempts, query_types), recommended actions, and a summary.`

    try {
      const result = await callAIAgent(message, AGENT_IDS.INTENT_ANALYZER)
      const parsed = parseAgentResponse<AgentIntentAnalysis>(result)
      if (parsed) {
        setAnalysisResult(parsed)
      } else {
        setAnalysisError('Failed to parse agent analysis response. The agent may have returned an unexpected format.')
      }
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'An unexpected error occurred')
    } finally {
      setAnalysisLoading(false)
      setActiveAgentId(null)
    }
  }, [])

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      <div className="flex-1 ml-[260px] flex flex-col">
        <Header />

        <main className="flex-1 p-6 overflow-y-auto">
          {activeTab === 'dashboard' && (
            <DashboardScreen onAnalyzeAgent={handleAnalyzeAgent} />
          )}
          {activeTab === 'analytics' && <AnalyticsScreen />}
          {activeTab === 'governance' && <GovernanceScreen />}
          {activeTab === 'settings' && <SettingsScreen />}
        </main>

        {/* Active Agent Indicator */}
        {activeAgentId && (
          <div className="fixed bottom-4 left-[280px] bg-accent/15 border border-accent/30 rounded-lg px-4 py-2 flex items-center gap-2 backdrop-blur-md z-50">
            <HiArrowPath className="w-4 h-4 text-accent animate-spin" />
            <span className="text-xs text-accent font-medium">Agent processing...</span>
            <span className="text-[10px] font-mono text-accent/60">{activeAgentId}</span>
          </div>
        )}
      </div>

      {/* Analysis Sheet */}
      <Sheet open={showAnalysisPanel} onOpenChange={setShowAnalysisPanel}>
        <SheetContent side="right" className="w-full sm:max-w-2xl bg-background border-white/[0.08] p-0">
          <SheetHeader className="px-6 pt-6 pb-0">
            <SheetTitle className="text-lg font-bold flex items-center gap-2">
              <HiShieldCheck className="w-5 h-5 text-accent" />
              Agent Analysis
            </SheetTitle>
            <SheetDescription className="text-sm text-muted-foreground">
              Deep behavioral analysis and intent classification
            </SheetDescription>
          </SheetHeader>
          <AnalysisPanel
            agent={selectedAgent}
            analysis={analysisResult}
            loading={analysisLoading}
            error={analysisError}
          />
        </SheetContent>
      </Sheet>
    </div>
  )
}
