'use client'

import React, { useEffect, useState, useCallback } from 'react'

interface KPI {
  sessions: string
  pageviews: string
  activeUsers: string
  bounceRate: string
  avgSessionDuration: string
}

interface PageData {
  path: string
  title: string
  pageviews: string
  sessions: string
}

interface CountryData {
  country: string
  sessions: string
  activeUsers: string
}

interface AnalyticsData {
  kpi: KPI
  topPages: PageData[]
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

      {/* KPI Cards */}
      {data && data.kpi && (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '1.25rem',
              marginBottom: '2rem',
            }}
          >
            {[
              { label: 'Total Sessions', value: formatNumber(data.kpi.sessions), icon: '👥', color: '#3b82f6' },
              { label: 'Page Views', value: formatNumber(data.kpi.pageviews), icon: '👁️', color: '#10b981' },
              { label: 'Active Users', value: formatNumber(data.kpi.activeUsers), icon: '⚡', color: '#8b5cf6' },
              { label: 'Bounce Rate', value: formatPercent(data.kpi.bounceRate), icon: '📈', color: '#f59e0b' },
              { label: 'Avg. Duration', value: formatDuration(data.kpi.avgSessionDuration), icon: '⏱️', color: '#ec4899' },
            ].map((kpi, idx) => (
              <div
                key={idx}
                style={{
                  background: 'var(--theme-elevation-100, #ffffff)',
                  border: '1px solid var(--theme-elevation-200, #e2e8f0)',
                  borderRadius: '12px',
                  padding: '1.25rem',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                }}
              >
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
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.2rem' }}>
                    {kpi.value}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Tables Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '1.5rem' }}>
            {/* Top Pages */}
            <div
              style={{
                background: 'var(--theme-elevation-100, #ffffff)',
                border: '1px solid var(--theme-elevation-200, #e2e8f0)',
                borderRadius: '12px',
                padding: '1.5rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
              }}
            >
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

            {/* Visitors by Country */}
            <div
              style={{
                background: 'var(--theme-elevation-100, #ffffff)',
                border: '1px solid var(--theme-elevation-200, #e2e8f0)',
                borderRadius: '12px',
                padding: '1.5rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
              }}
            >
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
