'use client'

import React, { useEffect, useState, useCallback } from 'react'

// Adjust to match your store's currency (Cuisine Clément → EUR by default)
const CURRENCY = 'EUR'

// ── Palette ────────────────────────────────────────────────────────────
// Derived from the storefront's seed color (#8F4C38) rather than default
// dashboard blue/purple/green. Kept deliberately narrow: one accent, one
// muted positive, one muted negative, everything else is ink and paper.
const C = {
  ink: '#2B211D',
  inkMuted: '#7A6B60',
  inkFaint: '#A79A8E',
  hairline: '#DDD0C4',
  hairlineSoft: '#EBE2D8',
  paper: 'var(--theme-elevation-0, #FDFBF8)',
  panel: 'var(--theme-elevation-50, #FBF7F2)',
  accent: '#8F4C38',
  accentSoft: '#C98A4B',
  accentFaint: 'rgba(143, 76, 56, 0.08)',
  positive: '#4B7A50',
  negative: '#A3453A',
}

const MONO = 'ui-monospace, "SF Mono", "Cascadia Mono", Menlo, Consolas, monospace'
const SANS = 'var(--font-sans, system-ui, sans-serif)'

interface KPI {
  sessions: string
  pageviews: string
  activeUsers: string
  bounceRate: string
  avgSessionDuration: string
}

interface Ecommerce {
  revenue: string
  transactions: string
  averageOrderValue: string
}

interface PreviousPeriod {
  kpi?: Partial<KPI>
  ecommerce?: Partial<Ecommerce>
}

interface TrendPoint {
  date: string // GA4 'date' dimension, format YYYYMMDD
  sessions: string
}

interface ChannelData {
  channel: string // sessionDefaultChannelGroup, e.g. "Organic Search", "Direct", "Referral"
  sessions: string
}

interface PageData {
  path: string
  title: string
  pageviews: string
  sessions: string
}

interface ProductData {
  name: string // itemName
  revenue: string // itemRevenue
  unitsSold: string // itemsPurchased
}

interface CountryData {
  country: string
  sessions: string
  activeUsers: string
}

interface AnalyticsData {
  kpi: KPI
  ecommerce?: Ecommerce
  previousPeriod?: PreviousPeriod
  trend?: TrendPoint[]
  channels?: ChannelData[]
  topPages: PageData[]
  topProducts?: ProductData[]
  countries: CountryData[]
  days: number
  error?: string
}

interface LedgerStat {
  label: string
  value: string
  delta?: React.ReactNode
  caption?: string
}

// The first stat in a ledger row is the number that actually gets watched
// day to day (Sessions, Revenue). It gets real size and, in the Commerce
// row, the accent color — everything else is supporting detail and is
// deliberately smaller and quieter so the eye lands on the right number
// first, the way a BI board leads with one headline metric per section.

export const AnalyticsDashboard: React.FC = () => {
  const [days, setDays] = useState<number>(30)
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async (selectedDays: number) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/analytics?days=${selectedDays}`)
      const json = await res.json()
      if (!res.ok || json.error) {
        setError(json.error || 'Failed to load Google Analytics data')
        setData(null)
      } else {
        setData(json)
      }
    } catch (err: any) {
      setError(err.message || 'Network error fetching analytics')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData(days)
  }, [days, fetchData])

  // ── Formatters ────────────────────────────────────────────────────────

  const formatDuration = (secondsStr: string) => {
    const totalSeconds = Math.round(parseFloat(secondsStr) || 0)
    const mins = Math.floor(totalSeconds / 60)
    const secs = totalSeconds % 60
    return `${mins}m ${secs}s`
  }

  const formatPercent = (rateStr: string) => {
    const rate = parseFloat(rateStr) || 0
    return `${(rate * 100).toFixed(1)}%`
  }

  const formatNumber = (numStr: string) => {
    const num = parseInt(numStr, 10) || 0
    return num.toLocaleString()
  }

  const formatCurrency = (numStr: string | undefined) => {
    const num = parseFloat(numStr || '0') || 0
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: CURRENCY,
      maximumFractionDigits: num >= 1000 ? 0 : 2,
    }).format(num)
  }

  const formatDateLabel = (yyyymmdd: string) => {
    if (!yyyymmdd || yyyymmdd.length < 8) return yyyymmdd
    return `${yyyymmdd.slice(6, 8)}/${yyyymmdd.slice(4, 6)}`
  }

  // Period-over-period delta. `invert` flips the good/bad read for metrics
  // where a rise is a bad sign (e.g. bounce rate). Rendered as a plain
  // arrow + percentage rather than a colored pill.
  const renderDelta = (
    current: string | number | undefined,
    previous: string | number | undefined,
    invert = false
  ) => {
    if (current === undefined || previous === undefined || previous === null) return null
    const cur = typeof current === 'string' ? parseFloat(current) : current
    const prev = typeof previous === 'string' ? parseFloat(previous) : previous
    if (!isFinite(cur) || !isFinite(prev) || prev === 0) return null
    const change = ((cur - prev) / prev) * 100
    const isRise = change >= 0
    const isGood = invert ? !isRise : isRise
    return (
      <span
        style={{
          fontFamily: MONO,
          fontSize: '0.72rem',
          fontWeight: 500,
          color: isGood ? C.positive : C.negative,
        }}
      >
        {isRise ? '↑' : '↓'} {Math.abs(change).toFixed(1)}% vs prior
      </span>
    )
  }

  // ── Derived e-commerce figures ───────────────────────────────────────
  // Conversion rate is computed client-side (transactions / sessions) rather
  // than requested as a named GA4 metric, since it keeps this working
  // regardless of which conversion metric your API route ends up using.

  const conversionRate =
    data?.ecommerce && data?.kpi
      ? (parseInt(data.ecommerce.transactions, 10) || 0) / (parseInt(data.kpi.sessions, 10) || 1)
      : null

  const previousConversionRate =
    data?.previousPeriod?.ecommerce?.transactions && data?.previousPeriod?.kpi?.sessions
      ? (parseInt(data.previousPeriod.ecommerce.transactions, 10) || 0) /
      (parseInt(data.previousPeriod.kpi.sessions, 10) || 1)
      : undefined

  // ── Small chart / bar renderers ──────────────────────────────────────

  const renderTrendChart = (trend: TrendPoint[]) => {
    if (!trend || trend.length === 0) return null
    const values = trend.map((t) => parseInt(t.sessions, 10) || 0)
    const max = Math.max(...values, 1)
    const W = 600
    const H = 160
    const pad = 20

    if (trend.length === 1) {
      const p = { x: W / 2, y: H / 2, v: values[0], date: trend[0].date }
      return (
        <div style={{ textAlign: 'center' }}>
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ width: '100%', height: '160px', display: 'block' }}>
            <line x1={pad} y1={H / 2} x2={W - pad} y2={H / 2} stroke={C.hairline} strokeDasharray="3 5" strokeWidth={1} />
            <circle cx={p.x} cy={p.y} r={4} fill={C.accent}>
              <title>{`${formatDateLabel(p.date)}: ${p.v.toLocaleString()} sessions`}</title>
            </circle>
          </svg>
          <div style={{ fontSize: '0.75rem', color: C.inkMuted, marginTop: '0.25rem', fontFamily: MONO }}>
            {formatDateLabel(p.date)} — {p.v.toLocaleString()} sessions (single day on record)
          </div>
        </div>
      )
    }

    const stepX = (W - pad * 2) / (trend.length - 1)
    const points = values.map((v, i) => ({
      x: pad + i * stepX,
      y: H - pad - (v / max) * (H - pad * 2),
      v,
      date: trend[i].date,
    }))

    const linePath = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ')
    const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${H - pad} L ${points[0].x.toFixed(1)} ${H - pad} Z`

    return (
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ width: '100%', height: '160px', display: 'block' }}>
        <defs>
          <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.accent} stopOpacity="0.18" />
            <stop offset="100%" stopColor={C.accent} stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* baseline */}
        <line x1={pad} y1={H - pad} x2={W - pad} y2={H - pad} stroke={C.hairlineSoft} strokeWidth={1} />
        <path d={areaPath} fill="url(#trendFill)" stroke="none" />
        <path d={linePath} fill="none" stroke={C.accent} strokeWidth={2} />
        {points.map((p, i) => {
          const isLast = i === points.length - 1
          return (
            <circle key={i} cx={p.x} cy={p.y} r={isLast ? 4 : 2} fill={C.accent} opacity={isLast ? 1 : 0.75}>
              <title>{`${formatDateLabel(p.date)}: ${p.v.toLocaleString()} sessions`}</title>
            </circle>
          )
        })}
      </svg>
    )
  }

  const renderChannelBars = (channels: ChannelData[]) => {
    const max = Math.max(...channels.map((c) => parseInt(c.sessions, 10) || 0), 1)
    return channels.map((c, i) => {
      const val = parseInt(c.sessions, 10) || 0
      const pct = (val / max) * 100
      const isTop = i === 0
      return (
        <div key={i} style={{ marginBottom: '0.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: isTop ? '0.85rem' : '0.78rem', marginBottom: '0.3rem' }}>
            <span style={{ fontWeight: isTop ? 600 : 500, color: isTop ? C.accent : C.inkMuted }}>{c.channel || 'Unassigned'}</span>
            <span style={{ color: isTop ? C.accent : C.inkFaint, fontFamily: MONO, fontWeight: isTop ? 600 : 400 }}>{formatNumber(c.sessions)}</span>
          </div>
          <div style={{ background: C.hairlineSoft, height: isTop ? '7px' : '4px', overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: isTop ? C.accent : C.accentSoft, opacity: isTop ? 1 : 0.7 }} />
          </div>
        </div>
      )
    })
  }

  // ── Ledger stat definitions ──────────────────────────────────────────

  const trafficStats: LedgerStat[] = data
    ? [
      { label: 'Sessions', value: formatNumber(data.kpi.sessions), delta: renderDelta(data.kpi.sessions, data.previousPeriod?.kpi?.sessions) },
      { label: 'Page views', value: formatNumber(data.kpi.pageviews), delta: renderDelta(data.kpi.pageviews, data.previousPeriod?.kpi?.pageviews) },
      { label: 'Active users', value: formatNumber(data.kpi.activeUsers), delta: renderDelta(data.kpi.activeUsers, data.previousPeriod?.kpi?.activeUsers) },
      {
        label: 'Bounce rate',
        value: formatPercent(data.kpi.bounceRate),
        delta: renderDelta(data.kpi.bounceRate, data.previousPeriod?.kpi?.bounceRate, true),
        caption: '1 − engagement rate (GA4 definition)',
      },
      { label: 'Avg. duration', value: formatDuration(data.kpi.avgSessionDuration), delta: renderDelta(data.kpi.avgSessionDuration, data.previousPeriod?.kpi?.avgSessionDuration) },
    ]
    : []

  const commerceStats: LedgerStat[] | null = data?.ecommerce
    ? [
      { label: 'Revenue', value: formatCurrency(data.ecommerce.revenue), delta: renderDelta(data.ecommerce.revenue, data.previousPeriod?.ecommerce?.revenue) },
      { label: 'Transactions', value: formatNumber(data.ecommerce.transactions), delta: renderDelta(data.ecommerce.transactions, data.previousPeriod?.ecommerce?.transactions) },
      {
        label: 'Conversion rate',
        value: conversionRate !== null ? `${(conversionRate * 100).toFixed(2)}%` : '—',
        delta: renderDelta(conversionRate ?? undefined, previousConversionRate),
        caption: 'Transactions ÷ sessions',
      },
      { label: 'Avg. order value', value: formatCurrency(data.ecommerce.averageOrderValue), delta: renderDelta(data.ecommerce.averageOrderValue, data.previousPeriod?.ecommerce?.averageOrderValue) },
    ]
    : null

  // ── Shared style fragments ───────────────────────────────────────────

  const sectionStyle: React.CSSProperties = {
    background: C.paper,
    border: `1px solid ${C.hairline}`,
    borderRadius: '6px',
    padding: '1.5rem',
  }

  const eyebrowStyle: React.CSSProperties = {
    fontSize: '0.7rem',
    fontWeight: 600,
    letterSpacing: '0.09em',
    textTransform: 'uppercase',
    color: C.inkMuted,
  }

  const sectionTitleStyle: React.CSSProperties = {
    margin: '0 0 1.1rem 0',
    paddingBottom: '0.75rem',
    borderBottom: `1px solid ${C.hairlineSoft}`,
    fontSize: '0.95rem',
    fontWeight: 600,
    color: C.ink,
  }

  const thStyle: React.CSSProperties = {
    padding: '0 0 0.6rem 0',
    fontWeight: 600,
    fontSize: '0.68rem',
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    color: C.inkFaint,
    borderBottom: `1px solid ${C.hairline}`,
    textAlign: 'left',
  }

  // `emphasis` decides how hard the row's headline stat (idx 0) pops:
  // 'accent' for the number that matters most on the whole board (Revenue),
  // 'ink' for a secondary headline (Sessions) — still bigger than its
  // siblings, just not shouting as loud as the accent metric.
  const renderLedgerRow = (title: string, stats: LedgerStat[], emphasis: 'accent' | 'ink' = 'ink') => (
    <div
      style={{
        ...sectionStyle,
        marginBottom: '1.25rem',
        padding: '1.25rem 1.5rem',
        borderLeft: emphasis === 'accent' ? `3px solid ${C.accent}` : `1px solid ${C.hairline}`,
      }}
    >
      <div style={{ ...eyebrowStyle, marginBottom: '1rem', color: emphasis === 'accent' ? C.accent : C.inkMuted }}>{title}</div>
      <div
        className="gaDash-ledger"
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${stats.length}, 1fr)`,
        }}
      >
        {stats.map((stat, idx) => {
          const isHeadline = idx === 0
          return (
            <div
              key={idx}
              style={{
                padding: '0 1.25rem',
                borderLeft: idx === 0 ? 'none' : `1px solid ${C.hairlineSoft}`,
              }}
            >
              <div style={{ fontSize: '0.72rem', color: C.inkMuted, marginBottom: '0.35rem' }}>{stat.label}</div>
              <div
                style={{
                  fontFamily: MONO,
                  fontSize: isHeadline ? '2rem' : '1.1rem',
                  fontWeight: isHeadline ? 600 : 500,
                  color: isHeadline ? (emphasis === 'accent' ? C.accent : C.ink) : C.inkMuted,
                  fontVariantNumeric: 'tabular-nums',
                  lineHeight: 1.15,
                }}
              >
                {stat.value}
              </div>
              <div style={{ marginTop: '0.3rem', minHeight: '1rem' }}>{stat.delta}</div>
              {stat.caption && (
                <div style={{ fontSize: '0.68rem', color: C.inkFaint, marginTop: '0.15rem' }}>{stat.caption}</div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )

  return (
    <div style={{ padding: '2rem', maxWidth: '1400px', margin: '0 auto', fontFamily: SANS, color: C.ink }}>
      {/* Scoped styles for things inline styles can't express: hover states,
          responsive collapse of the ledger grid, and a plain loading pulse. */}
      <style>{`
        .gaDash-tab { border: none; background: transparent; cursor: pointer; font-family: ${SANS}; font-size: 0.8rem; font-weight: 500; padding: 0.5rem 0.1rem; color: ${C.inkMuted}; border-bottom: 2px solid transparent; margin-right: 1.25rem; }
        .gaDash-tab:hover { color: ${C.ink}; }
        .gaDash-tab.is-active { color: ${C.accent}; border-bottom-color: ${C.accent}; }
        .gaDash-refresh { border: 1px solid ${C.hairline}; background: transparent; cursor: pointer; font-family: ${SANS}; font-size: 0.75rem; color: ${C.inkMuted}; padding: 0.45rem 0.75rem; border-radius: 4px; }
        .gaDash-refresh:hover { border-color: ${C.accent}; color: ${C.accent}; }
        .gaDash-row:hover { background: ${C.accentFaint}; }
        @media (max-width: 720px) {
          .gaDash-ledger { grid-template-columns: repeat(2, 1fr) !important; row-gap: 1rem; }
          .gaDash-ledger > div:nth-child(2n+1) { border-left: none !important; }
        }
        @keyframes gaDash-pulse { 0%, 100% { opacity: 0.35; } 50% { opacity: 0.8; } }
      `}</style>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem', paddingBottom: '1.25rem', borderBottom: `1px solid ${C.hairline}` }}>
        <div>
          <div style={eyebrowStyle}>Store analytics</div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 600, margin: '0.3rem 0 0.35rem 0', color: C.ink }}>
            Traffic & sales
          </h1>
          <p style={{ margin: 0, color: C.inkMuted, fontSize: '0.85rem' }}>
            Google Analytics data · last {days} days
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ display: 'flex' }}>
            {[7, 30, 90].map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`gaDash-tab${days === d ? ' is-active' : ''}`}
              >
                {d}d
              </button>
            ))}
          </div>
          <button onClick={() => fetchData(days)} className="gaDash-refresh" title="Refresh data">
            ↻ Refresh
          </button>
        </div>
      </div>

      {/* Setup instructions / Error Banner */}
      {error && (
        <div
          style={{
            background: 'rgba(163, 69, 58, 0.05)',
            border: `1px solid rgba(163, 69, 58, 0.35)`,
            borderRadius: '6px',
            padding: '1.25rem 1.5rem',
            marginBottom: '1.75rem',
            color: C.ink,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginBottom: '0.4rem' }}>
            <span style={{ width: '6px', height: '6px', background: C.negative, borderRadius: '50%', display: 'inline-block' }} />
            <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600 }}>Google Analytics setup required</h3>
          </div>
          <p style={{ margin: '0 0 0.9rem 0', fontSize: '0.85rem', lineHeight: 1.55, color: C.inkMuted }}>
            {error}
          </p>
          <details style={{ fontSize: '0.82rem' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 600, marginBottom: '0.5rem', color: C.ink }}>
              How to configure this company's GA4 Data API credentials
            </summary>
            <ol style={{ paddingLeft: '1.25rem', margin: 0, lineHeight: 1.65, color: C.inkMuted }}>
              <li>Go to <strong style={{ color: C.ink }}>Google Cloud Console</strong> and create a Service Account.</li>
              <li>Enable the <strong style={{ color: C.ink }}>Google Analytics Data API</strong> for your project.</li>
              <li>Add the Service Account email to your GA4 property permissions as a <strong style={{ color: C.ink }}>Viewer</strong>.</li>
              <li>In Payload Admin, open <strong style={{ color: C.ink }}>Companies</strong>, select this company, and open <strong style={{ color: C.ink }}>Google Analytics</strong>.</li>
              <li>Enter the <strong style={{ color: C.ink }}>GA4 Property ID</strong>, <strong style={{ color: C.ink }}>GA4 Service Account Email</strong>, and <strong style={{ color: C.ink }}>GA4 Service Account Private Key</strong> there, then save.</li>
              <li>The dashboard automatically uses the credentials belonging to the logged-in user's company. No GA4 credentials are read from <code>.env.local</code>.</li>
            </ol>
          </details>
        </div>
      )}

      {/* Loading state */}
      {loading && !data && (
        <div style={{ padding: '3rem 0' }}>
          <div style={{ height: '2px', background: C.accent, width: '40%', animation: 'gaDash-pulse 1.4s ease-in-out infinite', marginBottom: '0.9rem' }} />
          <p style={{ color: C.inkMuted, fontSize: '0.85rem', margin: 0 }}>Fetching analytics data from Google Analytics 4…</p>
        </div>
      )}

      {data && data.kpi && (
        <>
          {renderLedgerRow('Traffic', trafficStats, 'ink')}

          {/* ── Store performance ──────────────────────────────────────
              Requires data.ecommerce = { revenue, transactions, averageOrderValue }
              GA4 Data API metrics: totalRevenue, transactions, averagePurchaseRevenue
              (session-scoped — safe to request alongside sessions/pageviews)
              This is the row that gets the accent treatment: for a store,
              revenue is the number that actually matters most, so it leads
              in size and color rather than sitting level with everything else. */}
          {commerceStats ? (
            renderLedgerRow('Commerce', commerceStats, 'accent')
          ) : (
            <div style={{ ...sectionStyle, marginBottom: '1.25rem', fontSize: '0.83rem', color: C.inkMuted }}>
              Store performance (revenue, transactions, conversion rate) isn't wired up yet. Add{' '}
              <code>totalRevenue</code>, <code>transactions</code> and <code>averagePurchaseRevenue</code> to your
              API route's GA4 report to unlock this row.
            </div>
          )}

          {/* ── Sessions trend ──────────────────────────────────────────
              Requires data.trend = [{ date, sessions }, ...]
              GA4 dimension: date · metric: sessions
              The single most useful thing to watch here: a sudden flat line
              usually means tracking broke (tag not firing, consent blocked
              it, etc.) rather than traffic actually dropping to zero. */}
          {data.trend && data.trend.length >= 1 && (
            <div style={{ ...sectionStyle, marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', ...sectionTitleStyle }}>
                <span>Sessions over time</span>
                <span style={{ fontFamily: MONO, fontSize: '1.1rem', fontWeight: 600, color: C.accent, fontVariantNumeric: 'tabular-nums' }}>
                  {formatNumber(String(data.trend.reduce((sum, t) => sum + (parseInt(t.sessions, 10) || 0), 0)))} total
                </span>
              </div>
              {renderTrendChart(data.trend)}
            </div>
          )}

          {/* Tables Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '1.5rem' }}>
            {/* Top Pages */}
            <div style={sectionStyle}>
              <h3 style={sectionTitleStyle}>Top visited pages</h3>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                  <thead>
                    <tr>
                      <th style={thStyle}>Page path</th>
                      <th style={{ ...thStyle, textAlign: 'right' }}>Views</th>
                      <th style={{ ...thStyle, textAlign: 'right' }}>Sessions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topPages.length > 0 ? (
                      data.topPages.map((page, i) => (
                        <tr
                          key={i}
                          className="gaDash-row"
                          style={{
                            borderBottom: `1px solid ${C.hairlineSoft}`,
                            background: i === 0 ? C.accentFaint : 'transparent',
                          }}
                        >
                          <td style={{ padding: '0.65rem 0', maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={page.title || page.path}>
                            <span style={{ fontWeight: i === 0 ? 600 : 500, fontFamily: MONO, fontSize: '0.82rem', color: i === 0 ? C.accent : C.ink }}>{page.path}</span>
                            {page.title && <div style={{ fontSize: '0.72rem', color: C.inkMuted }}>{page.title}</div>}
                          </td>
                          <td style={{ padding: '0.65rem 0', textAlign: 'right', fontFamily: MONO, fontWeight: i === 0 ? 600 : 400, color: i === 0 ? C.accent : C.ink, fontVariantNumeric: 'tabular-nums' }}>
                            {formatNumber(page.pageviews)}
                          </td>
                          <td style={{ padding: '0.65rem 0', textAlign: 'right', fontFamily: MONO, color: C.inkMuted, fontVariantNumeric: 'tabular-nums' }}>
                            {formatNumber(page.sessions)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={3} style={{ padding: '1.5rem 0', textAlign: 'center', color: C.inkFaint }}>
                          No page data available for this range
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ── Top Products ──────────────────────────────────────────
                Requires data.topProducts = [{ name, revenue, unitsSold }, ...]
                GA4 dimension: itemName · metrics: itemRevenue, itemsPurchased
                IMPORTANT: item-scoped dimensions (itemName, itemId, ...) can't
                be combined in the same runReport call as session-scoped
                metrics like sessions/transactions/totalRevenue — GA4 rejects
                that combination. Query this as a separate report. */}
            {data.topProducts && (
              <div style={sectionStyle}>
                <h3 style={sectionTitleStyle}>Top products</h3>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                    <thead>
                      <tr>
                        <th style={thStyle}>Product</th>
                        <th style={{ ...thStyle, textAlign: 'right' }}>Revenue</th>
                        <th style={{ ...thStyle, textAlign: 'right' }}>Units sold</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.topProducts.length > 0 ? (
                        data.topProducts.map((p, i) => (
                          <tr
                            key={i}
                            className="gaDash-row"
                            style={{
                              borderBottom: `1px solid ${C.hairlineSoft}`,
                              background: i === 0 ? C.accentFaint : 'transparent',
                            }}
                          >
                            <td style={{ padding: '0.65rem 0', fontWeight: i === 0 ? 600 : 500, color: i === 0 ? C.accent : C.ink }}>{p.name}</td>
                            <td style={{ padding: '0.65rem 0', textAlign: 'right', fontFamily: MONO, fontWeight: i === 0 ? 600 : 400, color: i === 0 ? C.accent : C.ink, fontVariantNumeric: 'tabular-nums' }}>
                              {formatCurrency(p.revenue)}
                            </td>
                            <td style={{ padding: '0.65rem 0', textAlign: 'right', fontFamily: MONO, color: C.inkMuted, fontVariantNumeric: 'tabular-nums' }}>
                              {formatNumber(p.unitsSold)}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={3} style={{ padding: '1.5rem 0', textAlign: 'center', color: C.inkFaint }}>
                            No product sales recorded yet for this period
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ── Traffic Channels ──────────────────────────────────────
                Requires data.channels = [{ channel, sessions }, ...]
                GA4 dimension: sessionDefaultChannelGroup · metric: sessions */}
            {data.channels && data.channels.length > 0 && (
              <div style={sectionStyle}>
                <h3 style={sectionTitleStyle}>Traffic channels</h3>
                {renderChannelBars(data.channels)}
              </div>
            )}

            {/* Visitors by Country */}
            <div style={sectionStyle}>
              <h3 style={sectionTitleStyle}>Visitors by country</h3>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                  <thead>
                    <tr>
                      <th style={thStyle}>Country</th>
                      <th style={{ ...thStyle, textAlign: 'right' }}>Sessions</th>
                      <th style={{ ...thStyle, textAlign: 'right' }}>Active users</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.countries.length > 0 ? (
                      data.countries.map((c, i) => (
                        <tr
                          key={i}
                          className="gaDash-row"
                          style={{
                            borderBottom: `1px solid ${C.hairlineSoft}`,
                            background: i === 0 ? C.accentFaint : 'transparent',
                          }}
                        >
                          <td style={{ padding: '0.65rem 0', fontWeight: i === 0 ? 600 : 500, color: i === 0 ? C.accent : C.ink }}>{c.country || 'Unknown'}</td>
                          <td style={{ padding: '0.65rem 0', textAlign: 'right', fontFamily: MONO, fontWeight: i === 0 ? 600 : 400, color: i === 0 ? C.accent : C.ink, fontVariantNumeric: 'tabular-nums' }}>
                            {formatNumber(c.sessions)}
                          </td>
                          <td style={{ padding: '0.65rem 0', textAlign: 'right', fontFamily: MONO, color: C.inkMuted, fontVariantNumeric: 'tabular-nums' }}>
                            {formatNumber(c.activeUsers)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={3} style={{ padding: '1.5rem 0', textAlign: 'center', color: C.inkFaint }}>
                          No country data available for this range
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default AnalyticsDashboard