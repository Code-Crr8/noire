'use client'

import React, { useEffect, useState, useCallback } from 'react'

// Adjust to match your store's currency (Cuisine Clément → EUR by default)
const CURRENCY = 'EUR'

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

  // Period-over-period delta. `invert` flips the good/bad color for metrics
  // where a rise is a bad sign (e.g. bounce rate).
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
          fontSize: '0.75rem',
          fontWeight: 600,
          marginLeft: '0.5rem',
          color: isGood ? '#059669' : '#dc2626',
        }}
      >
        {isRise ? '▲' : '▼'} {Math.abs(change).toFixed(1)}%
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
      const p = {
        x: W / 2,
        y: H / 2,
        v: values[0],
        date: trend[0].date,
      }
      return (
        <div style={{ textAlign: 'center' }}>
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ width: '100%', height: '160px', display: 'block' }}>
            <line x1={pad} y1={H / 2} x2={W - pad} y2={H / 2} stroke="#e2e8f0" strokeDasharray="4 4" strokeWidth={1} />
            <circle cx={p.x} cy={p.y} r={6} fill="#3b82f6">
              <title>{`${formatDateLabel(p.date)}: ${p.v.toLocaleString()} sessions`}</title>
            </circle>
          </svg>
          <div style={{ fontSize: '0.75rem', opacity: 0.6, marginTop: '0.25rem' }}>
            Showing 1 day of recorded traffic ({formatDateLabel(p.date)}: {p.v.toLocaleString()} sessions).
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
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#trendFill)" stroke="none" />
        <path d={linePath} fill="none" stroke="#3b82f6" strokeWidth={2} />
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={2.5} fill="#3b82f6">
            <title>{`${formatDateLabel(p.date)}: ${p.v.toLocaleString()} sessions`}</title>
          </circle>
        ))}
      </svg>
    )
  }

  const renderChannelBars = (channels: ChannelData[]) => {
    const max = Math.max(...channels.map((c) => parseInt(c.sessions, 10) || 0), 1)
    return channels.map((c, i) => {
      const val = parseInt(c.sessions, 10) || 0
      const pct = (val / max) * 100
      return (
        <div key={i} style={{ marginBottom: '0.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.3rem' }}>
            <span style={{ fontWeight: 600 }}>{c.channel || 'Unassigned'}</span>
            <span style={{ opacity: 0.7 }}>{formatNumber(c.sessions)}</span>
          </div>
          <div style={{ background: 'var(--theme-elevation-150, #f1f5f9)', borderRadius: '4px', height: '8px', overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: '#3b82f6', borderRadius: '4px' }} />
          </div>
        </div>
      )
    })
  }

  // ── KPI card definitions ─────────────────────────────────────────────

  const trafficCards = data
    ? [
      {
        label: 'Total Sessions',
        value: formatNumber(data.kpi.sessions),
        icon: '👥',
        color: '#3b82f6',
        delta: renderDelta(data.kpi.sessions, data.previousPeriod?.kpi?.sessions),
      },
      {
        label: 'Page Views',
        value: formatNumber(data.kpi.pageviews),
        icon: '👁️',
        color: '#10b981',
        delta: renderDelta(data.kpi.pageviews, data.previousPeriod?.kpi?.pageviews),
      },
      {
        label: 'Active Users',
        value: formatNumber(data.kpi.activeUsers),
        icon: '⚡',
        color: '#8b5cf6',
        delta: renderDelta(data.kpi.activeUsers, data.previousPeriod?.kpi?.activeUsers),
      },
      {
        label: 'Bounce Rate',
        value: formatPercent(data.kpi.bounceRate),
        icon: '📈',
        color: '#f59e0b',
        delta: renderDelta(data.kpi.bounceRate, data.previousPeriod?.kpi?.bounceRate, true),
        caption: 'GA4 defines this as 1 − engagement rate, not a UA-style single-page bounce',
      },
      {
        label: 'Avg. Duration',
        value: formatDuration(data.kpi.avgSessionDuration),
        icon: '⏱️',
        color: '#ec4899',
        delta: renderDelta(data.kpi.avgSessionDuration, data.previousPeriod?.kpi?.avgSessionDuration),
      },
    ]
    : []

  const ecommerceCards =
    data?.ecommerce
      ? [
        {
          label: 'Revenue',
          value: formatCurrency(data.ecommerce.revenue),
          icon: '💶',
          color: '#059669',
          delta: renderDelta(data.ecommerce.revenue, data.previousPeriod?.ecommerce?.revenue),
        },
        {
          label: 'Transactions',
          value: formatNumber(data.ecommerce.transactions),
          icon: '🛒',
          color: '#2563eb',
          delta: renderDelta(data.ecommerce.transactions, data.previousPeriod?.ecommerce?.transactions),
        },
        {
          label: 'Conversion Rate',
          value: conversionRate !== null ? `${(conversionRate * 100).toFixed(2)}%` : '—',
          icon: '🎯',
          color: '#7c3aed',
          delta: renderDelta(conversionRate ?? undefined, previousConversionRate),
          caption: 'Transactions ÷ sessions',
        },
        {
          label: 'Avg. Order Value',
          value: formatCurrency(data.ecommerce.averageOrderValue),
          icon: '💳',
          color: '#db2777',
          delta: renderDelta(data.ecommerce.averageOrderValue, data.previousPeriod?.ecommerce?.averageOrderValue),
        },
      ]
      : null

  const cardStyle: React.CSSProperties = {
    background: 'var(--theme-elevation-100, #ffffff)',
    border: '1px solid var(--theme-elevation-200, #e2e8f0)',
    borderRadius: '12px',
    padding: '1.25rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  }

  const sectionCardStyle: React.CSSProperties = {
    background: 'var(--theme-elevation-100, #ffffff)',
    border: '1px solid var(--theme-elevation-200, #e2e8f0)',
    borderRadius: '12px',
    padding: '1.5rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  }

  const renderKpiRow = (cards: typeof trafficCards) => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '1.25rem',
        marginBottom: '1.25rem',
      }}
    >
      {cards.map((kpi, idx) => (
        <div key={idx} style={cardStyle}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '10px',
              background: `${kpi.color}15`,
              color: kpi.color,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.4rem',
              flexShrink: 0,
            }}
          >
            {kpi.icon}
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05em', opacity: 0.6, fontWeight: 600 }}>
              {kpi.label}
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.2rem', display: 'flex', alignItems: 'baseline' }}>
              {kpi.value}
              {kpi.delta}
            </div>
            {'caption' in kpi && kpi.caption && (
              <div style={{ fontSize: '0.7rem', opacity: 0.5, marginTop: '0.15rem' }}>{kpi.caption}</div>
            )}
          </div>
        </div>
      ))}
    </div>
  )

  return (
    <div style={{ padding: '2rem', maxWidth: '1400px', margin: '0 auto', fontFamily: 'var(--font-sans, system-ui, sans-serif)' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            📊 Google Analytics Dashboard
          </h1>
          <p style={{ margin: '0.25rem 0 0 0', opacity: 0.7, fontSize: '0.9rem' }}>
            Real-time insights and traffic metrics from Google Analytics 4
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--theme-elevation-50, #f3f4f6)', padding: '0.25rem', borderRadius: '8px' }}>
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              style={{
                padding: '0.4rem 0.8rem',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.85rem',
                transition: 'all 0.2s ease',
                background: days === d ? 'var(--theme-elevation-500, #3b82f6)' : 'transparent',
                color: days === d ? '#fff' : 'inherit',
              }}
            >
              Last {d} Days
            </button>
          ))}
          <button
            onClick={() => fetchData(days)}
            title="Refresh Data"
            style={{
              padding: '0.4rem 0.6rem',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              background: 'transparent',
              fontSize: '1rem',
            }}
          >
            🔄
          </button>
        </div>
      </div>

      {/* Setup instructions / Error Banner */}
      {error && (
        <div
          style={{
            background: 'var(--theme-error-10, #fef2f2)',
            border: '1px solid var(--theme-error-40, #fca5a5)',
            borderRadius: '12px',
            padding: '1.5rem',
            marginBottom: '2rem',
            color: 'var(--theme-error-500, #991b1b)',
          }}
        >
          <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem', fontWeight: 600 }}>
            ⚠️ Google Analytics API Setup Required
          </h3>
          <p style={{ margin: '0 0 1rem 0', fontSize: '0.9rem', lineHeight: 1.5 }}>
            {error}
          </p>
          <details style={{ fontSize: '0.85rem' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 600, marginBottom: '0.5rem' }}>
              How to configure GA4 Data API credentials:
            </summary>
            <ol style={{ paddingLeft: '1.25rem', margin: 0, lineHeight: 1.6 }}>
              <li>Go to <strong>Google Cloud Console</strong> and create a Service Account.</li>
              <li>Enable the <strong>Google Analytics Data API</strong> for your project.</li>
              <li>Add the Service Account email to your GA4 property permissions as a <strong>Viewer</strong>.</li>
              <li>Set these environment variables in your <code>.env.local</code>:
                <pre style={{ background: '#1e293b', color: '#f8fafc', padding: '0.75rem', borderRadius: '6px', overflowX: 'auto', marginTop: '0.5rem' }}>
                  GA4_PROPERTY_ID=123456789{'\n'}
                  GA4_SERVICE_ACCOUNT_EMAIL=your-sa@project.iam.gserviceaccount.com{'\n'}
                  GA4_SERVICE_ACCOUNT_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."
                </pre>
              </li>
            </ol>
          </details>
        </div>
      )}

      {/* Loading state */}
      {loading && !data && (
        <div style={{ padding: '4rem', textAlign: 'center', opacity: 0.6 }}>
          <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>⏳</div>
          <p>Fetching analytics data from Google Analytics 4...</p>
        </div>
      )}

      {data && data.kpi && (
        <>
          {/* Traffic KPIs */}
          {renderKpiRow(trafficCards)}

          {/* ── Store performance ──────────────────────────────────────
              Requires data.ecommerce = { revenue, transactions, averageOrderValue }
              GA4 Data API metrics: totalRevenue, transactions, averagePurchaseRevenue
              (session-scoped — safe to request alongside sessions/pageviews) */}
          {ecommerceCards ? (
            renderKpiRow(ecommerceCards)
          ) : (
            <div
              style={{
                ...sectionCardStyle,
                marginBottom: '1.25rem',
                fontSize: '0.85rem',
                opacity: 0.75,
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
              }}
            >
              💡 Store performance (revenue, transactions, conversion rate) isn't wired up yet. Add{' '}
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
            <div style={{ ...sectionCardStyle, marginBottom: '1.5rem' }}>
              <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                📉 Sessions Over Time
              </h3>
              {renderTrendChart(data.trend)}
            </div>
          )}

          {/* Tables Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '1.5rem' }}>
            {/* Top Pages */}
            <div style={sectionCardStyle}>
              <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                📄 Top Visited Pages
              </h3>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--theme-elevation-200, #e2e8f0)', textAlign: 'left', opacity: 0.6 }}>
                      <th style={{ padding: '0.5rem 0', fontWeight: 600 }}>Page Path</th>
                      <th style={{ padding: '0.5rem 0.5rem', fontWeight: 600, textAlign: 'right' }}>Views</th>
                      <th style={{ padding: '0.5rem 0', fontWeight: 600, textAlign: 'right' }}>Sessions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topPages.length > 0 ? (
                      data.topPages.map((page, i) => (
                        <tr key={i} style={{ borderBottom: '1px solid var(--theme-elevation-150, #f1f5f9)' }}>
                          <td style={{ padding: '0.65rem 0', maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={page.title || page.path}>
                            <span style={{ fontWeight: 600 }}>{page.path}</span>
                            {page.title && <div style={{ fontSize: '0.75rem', opacity: 0.6 }}>{page.title}</div>}
                          </td>
                          <td style={{ padding: '0.65rem 0.5rem', textAlign: 'right', fontWeight: 600 }}>
                            {formatNumber(page.pageviews)}
                          </td>
                          <td style={{ padding: '0.65rem 0', textAlign: 'right', opacity: 0.8 }}>
                            {formatNumber(page.sessions)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={3} style={{ padding: '1rem', textAlign: 'center', opacity: 0.5 }}>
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
              <div style={sectionCardStyle}>
                <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  🍽️ Top Products
                </h3>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--theme-elevation-200, #e2e8f0)', textAlign: 'left', opacity: 0.6 }}>
                        <th style={{ padding: '0.5rem 0', fontWeight: 600 }}>Product</th>
                        <th style={{ padding: '0.5rem 0.5rem', fontWeight: 600, textAlign: 'right' }}>Revenue</th>
                        <th style={{ padding: '0.5rem 0', fontWeight: 600, textAlign: 'right' }}>Units Sold</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.topProducts.length > 0 ? (
                        data.topProducts.map((p, i) => (
                          <tr key={i} style={{ borderBottom: '1px solid var(--theme-elevation-150, #f1f5f9)' }}>
                            <td style={{ padding: '0.65rem 0', fontWeight: 600 }}>{p.name}</td>
                            <td style={{ padding: '0.65rem 0.5rem', textAlign: 'right', fontWeight: 600 }}>
                              {formatCurrency(p.revenue)}
                            </td>
                            <td style={{ padding: '0.65rem 0', textAlign: 'right', opacity: 0.8 }}>
                              {formatNumber(p.unitsSold)}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={3} style={{ padding: '1rem', textAlign: 'center', opacity: 0.5 }}>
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
              <div style={sectionCardStyle}>
                <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  🚦 Traffic Channels
                </h3>
                {renderChannelBars(data.channels)}
              </div>
            )}

            {/* Visitors by Country */}
            <div style={sectionCardStyle}>
              <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                🌍 Visitors by Country
              </h3>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--theme-elevation-200, #e2e8f0)', textAlign: 'left', opacity: 0.6 }}>
                      <th style={{ padding: '0.5rem 0', fontWeight: 600 }}>Country</th>
                      <th style={{ padding: '0.5rem 0.5rem', fontWeight: 600, textAlign: 'right' }}>Sessions</th>
                      <th style={{ padding: '0.5rem 0', fontWeight: 600, textAlign: 'right' }}>Active Users</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.countries.length > 0 ? (
                      data.countries.map((c, i) => (
                        <tr key={i} style={{ borderBottom: '1px solid var(--theme-elevation-150, #f1f5f9)' }}>
                          <td style={{ padding: '0.65rem 0', fontWeight: 600 }}>
                            {c.country || 'Unknown'}
                          </td>
                          <td style={{ padding: '0.65rem 0.5rem', textAlign: 'right', fontWeight: 600 }}>
                            {formatNumber(c.sessions)}
                          </td>
                          <td style={{ padding: '0.65rem 0', textAlign: 'right', opacity: 0.8 }}>
                            {formatNumber(c.activeUsers)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={3} style={{ padding: '1rem', textAlign: 'center', opacity: 0.5 }}>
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