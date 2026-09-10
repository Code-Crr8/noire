import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import dotenv from 'dotenv'
import path from 'path'
import { getPayload } from 'payload'
import config from '@payload-config'
import { headers } from 'next/headers'

function timingSafeCompare(provided: string, expected: string): boolean {
  const expectedBuf = Buffer.from(expected, 'utf8')
  const providedBuf = Buffer.from(provided, 'utf8')

  if (expectedBuf.length !== providedBuf.length) {
    // Run timingSafeEqual against expectedBuf to prevent timing side channels
    crypto.timingSafeEqual(expectedBuf, expectedBuf)
    return false
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf)
}

function loadEnvVars() {
  // Try loading service-account credentials from local development env files.
  dotenv.config({ path: path.resolve(process.cwd(), '../../.env.local') })
  dotenv.config({ path: path.resolve(process.cwd(), '.env.local') })
}

function getCompanyIds(company: unknown): number[] {
  const relationships = Array.isArray(company) ? company : [company]

  return relationships.flatMap((value) => {
    if (typeof value === 'number') return [value]
    if (value && typeof value === 'object' && 'id' in value && typeof value.id === 'number') {
      return [value.id]
    }
    return []
  })
}

async function getGoogleAccessToken(email: string | null | undefined, rawKey: string | null | undefined): Promise<string> {
  if (!rawKey) {
    throw new Error('GA4 service account private key is not configured for this company')
  }

  let privateKey = rawKey.trim()

  // Handle surrounding quotes that might be present in production/Vercel environments
  if (privateKey.startsWith('"') && privateKey.endsWith('"')) {
    privateKey = privateKey.slice(1, -1)
  }
  if (privateKey.startsWith("'") && privateKey.endsWith("'")) {
    privateKey = privateKey.slice(1, -1)
  }

  // Detect base64 encoding (e.g. base64-encoded JSON or base64-encoded PEM key)
  if (!privateKey.includes('-----BEGIN PRIVATE KEY-----') && !privateKey.startsWith('{')) {
    try {
      const decoded = Buffer.from(privateKey, 'base64').toString('utf8')
      if (decoded.includes('-----BEGIN PRIVATE KEY-----') || decoded.startsWith('{')) {
        privateKey = decoded.trim()
      }
    } catch (e) {
      // Not base64 or failed to decode, keep original
    }
  }

  // Detect if the key is actually the entire service account JSON (raw or decoded)
  if (privateKey.startsWith('{')) {
    try {
      const serviceAccount = JSON.parse(privateKey)
      if (serviceAccount.private_key) {
        privateKey = serviceAccount.private_key
      }
      if (serviceAccount.client_email && !email) {
        email = serviceAccount.client_email
      }
    } catch (e) {
      // Failed to parse JSON, keep original
    }
  }

  if (!email) {
    throw new Error('GA4 service account email is not configured for this company')
  }

  // Replace raw \n character sequence with actual newline characters
  privateKey = privateKey.split(String.raw`\n`).join('\n')

  const now = Math.floor(Date.now() / 1000)

  const base64url = (input: string | object): string => {
    const str = typeof input === 'string' ? input : JSON.stringify(input)
    return Buffer.from(str)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')
  }

  const header = base64url({ alg: 'RS256', typ: 'JWT' })
  const payload = base64url({
    iss: email,
    scope: 'https://www.googleapis.com/auth/analytics.readonly',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now,
  })

  const signingInput = `${header}.${payload}`
  const sign = crypto.createSign('RSA-SHA256')
  sign.update(signingInput)
  const signature = sign
    .sign(privateKey, 'base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

  const jwt = `${signingInput}.${signature}`

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  })

  if (!tokenRes.ok) {
    const err = await tokenRes.text()
    throw new Error(`Failed to get Google access token: ${err}`)
  }

  const { access_token } = await tokenRes.json()
  return access_token
}

async function runReport(propertyId: string, accessToken: string, body: object): Promise<any> {
  const res = await fetch(
    `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    },
  )

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`GA4 API error: ${err}`)
  }

  return res.json()
}

export async function GET(req: NextRequest) {
  loadEnvVars()

  const authHeader = req.headers.get('authorization')
  let isAuthorized = false
  let authenticatedUser: { company?: unknown } | null = null
  let payloadInstance: Awaited<ReturnType<typeof getPayload>> | null = null
  const expectedToken = process.env.ANALYTICS_API_KEY

  if (authHeader) {
    if (!authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const token = authHeader.substring(7)
    if (!expectedToken) {
      // Fail closed if the key isn't configured in the environment
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    isAuthorized = timingSafeCompare(token, expectedToken)
    if (!isAuthorized) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  } else {
    // Fallback to active Payload user session for the dashboard browser client
    try {
      payloadInstance = await getPayload({ config })
      const requestHeaders = await headers()
      const { user } = await payloadInstance.auth({ headers: requestHeaders })
      if (user) {
        authenticatedUser = user
        isAuthorized = true
      }
    } catch (e) {
      // Fail closed
    }
  }

  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!authenticatedUser || !payloadInstance) {
    return NextResponse.json({ error: 'A company session is required for analytics' }, { status: 400 })
  }

  const companyIds = getCompanyIds(authenticatedUser.company)
  if (companyIds.length !== 1) {
    return NextResponse.json({ error: 'The authenticated user must belong to exactly one company' }, { status: 400 })
  }

  let propertyId: string | undefined
  let serviceAccountEmail: string | null | undefined
  let serviceAccountPrivateKey: string | null | undefined
  try {
    const company = await payloadInstance.findByID({
      collection: 'companies',
      id: companyIds[0],
      depth: 0,
      // The request is already authenticated above; this internal lookup must
      // bypass the Companies collection read rule, which otherwise sees no req.user.
      overrideAccess: true,
    })
    propertyId = company.ga4PropertyId ?? undefined
    serviceAccountEmail = company.ga4ServiceAccountEmail
    serviceAccountPrivateKey = company.ga4ServiceAccountPrivateKey
  } catch (error) {
    console.error('Failed to load company GA4 configuration', error)
    return NextResponse.json({ error: 'Failed to load company analytics configuration' }, { status: 500 })
  }

  if (!propertyId) {
    return NextResponse.json({ error: 'GA4 Property ID is not configured for this company' }, { status: 500 })
  }

  const days = Number(req.nextUrl.searchParams.get('days') ?? '30')
  const dateRange = { startDate: `${days}daysAgo`, endDate: 'today' }

  try {
    const accessToken = await getGoogleAccessToken(serviceAccountEmail, serviceAccountPrivateKey)

    const kpiMetrics = [
      { name: 'sessions' },
      { name: 'screenPageViews' },
      { name: 'activeUsers' },
      { name: 'bounceRate' },
      { name: 'averageSessionDuration' },
      { name: 'totalRevenue' },
      { name: 'transactions' },
      { name: 'averagePurchaseRevenue' },
    ]

    const previousDateRange = { startDate: `${days * 2}daysAgo`, endDate: `${days + 1}daysAgo` }

    // 1. Core KPI metrics & Ecommerce
    const kpiReportPromise = runReport(propertyId, accessToken, {
      dateRanges: [dateRange],
      metrics: kpiMetrics,
    })

    // 2. Previous Period KPIs & Ecommerce for delta comparison
    const previousKpiReportPromise = runReport(propertyId, accessToken, {
      dateRanges: [previousDateRange],
      metrics: kpiMetrics,
    }).catch(() => null)

    // 3. Top pages by pageviews
    const pagesReportPromise = runReport(propertyId, accessToken, {
      dateRanges: [dateRange],
      dimensions: [{ name: 'pagePath' }, { name: 'pageTitle' }],
      metrics: [{ name: 'screenPageViews' }, { name: 'sessions' }],
      orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
      limit: 10,
    })

    // 4. Country breakdown
    const countryReportPromise = runReport(propertyId, accessToken, {
      dateRanges: [dateRange],
      dimensions: [{ name: 'country' }],
      metrics: [{ name: 'sessions' }, { name: 'activeUsers' }],
      orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
      limit: 10,
    })

    // 5. Daily timeseries for trend chart
    const timeseriesReportPromise = runReport(propertyId, accessToken, {
      dateRanges: [dateRange],
      dimensions: [{ name: 'date' }],
      metrics: [{ name: 'sessions' }, { name: 'activeUsers' }],
      orderBys: [{ dimension: { dimensionName: 'date' }, desc: false }],
    })

    // 6. Traffic channels breakdown
    const channelsReportPromise = runReport(propertyId, accessToken, {
      dateRanges: [dateRange],
      dimensions: [{ name: 'sessionDefaultChannelGroup' }],
      metrics: [{ name: 'sessions' }],
      orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
      limit: 10,
    }).catch(() => null)

    // 7. Top products (item-scoped query)
    const topProductsReportPromise = runReport(propertyId, accessToken, {
      dateRanges: [dateRange],
      dimensions: [{ name: 'itemName' }],
      metrics: [{ name: 'itemRevenue' }, { name: 'itemsPurchased' }],
      orderBys: [{ metric: { metricName: 'itemRevenue' }, desc: true }],
      limit: 10,
    }).catch(() => null)

    const [
      kpiReport,
      previousKpiReport,
      pagesReport,
      countryReport,
      timeseriesReport,
      channelsReport,
      topProductsReport,
    ] = await Promise.all([
      kpiReportPromise,
      previousKpiReportPromise,
      pagesReportPromise,
      countryReportPromise,
      timeseriesReportPromise,
      channelsReportPromise,
      topProductsReportPromise,
    ])

    // Parse KPI & Ecommerce row
    const kpiRow = kpiReport.rows?.[0]
    const kpi = {
      sessions: kpiRow?.metricValues?.[0]?.value ?? '0',
      pageviews: kpiRow?.metricValues?.[1]?.value ?? '0',
      activeUsers: kpiRow?.metricValues?.[2]?.value ?? '0',
      bounceRate: kpiRow?.metricValues?.[3]?.value ?? '0',
      avgSessionDuration: kpiRow?.metricValues?.[4]?.value ?? '0',
    }

    const ecommerce = {
      revenue: kpiRow?.metricValues?.[5]?.value ?? '0',
      transactions: kpiRow?.metricValues?.[6]?.value ?? '0',
      averageOrderValue: kpiRow?.metricValues?.[7]?.value ?? '0',
    }

    // Previous period delta parsing
    let previousPeriod: any = undefined
    if (previousKpiReport?.rows?.[0]) {
      const prevRow = previousKpiReport.rows[0]
      previousPeriod = {
        kpi: {
          sessions: prevRow.metricValues?.[0]?.value ?? '0',
          pageviews: prevRow.metricValues?.[1]?.value ?? '0',
          activeUsers: prevRow.metricValues?.[2]?.value ?? '0',
          bounceRate: prevRow.metricValues?.[3]?.value ?? '0',
          avgSessionDuration: prevRow.metricValues?.[4]?.value ?? '0',
        },
        ecommerce: {
          revenue: prevRow.metricValues?.[5]?.value ?? '0',
          transactions: prevRow.metricValues?.[6]?.value ?? '0',
          averageOrderValue: prevRow.metricValues?.[7]?.value ?? '0',
        },
      }
    }

    const topPages = (pagesReport.rows ?? []).map((row: any) => ({
      path: row.dimensionValues?.[0]?.value ?? '',
      title: row.dimensionValues?.[1]?.value ?? '',
      pageviews: row.metricValues?.[0]?.value ?? '0',
      sessions: row.metricValues?.[1]?.value ?? '0',
    }))

    const countries = (countryReport.rows ?? []).map((row: any) => ({
      country: row.dimensionValues?.[0]?.value ?? '',
      sessions: row.metricValues?.[0]?.value ?? '0',
      activeUsers: row.metricValues?.[1]?.value ?? '0',
    }))

    const trend = (timeseriesReport.rows ?? []).map((row: any) => ({
      date: row.dimensionValues?.[0]?.value ?? '',
      sessions: row.metricValues?.[0]?.value ?? '0',
    }))

    const channels = channelsReport?.rows
      ? channelsReport.rows.map((row: any) => ({
          channel: row.dimensionValues?.[0]?.value ?? 'Unassigned',
          sessions: row.metricValues?.[0]?.value ?? '0',
        }))
      : []

    const topProducts = topProductsReport?.rows
      ? topProductsReport.rows.map((row: any) => ({
          name: row.dimensionValues?.[0]?.value ?? '',
          revenue: row.metricValues?.[0]?.value ?? '0',
          unitsSold: row.metricValues?.[1]?.value ?? '0',
        }))
      : []

    return NextResponse.json(
      {
        kpi,
        ecommerce,
        previousPeriod,
        trend,
        channels,
        topPages,
        topProducts,
        countries,
        days,
      },
      { status: 200 },
    )
  } catch (err: any) {
    console.error('[GA4 Analytics API]', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
