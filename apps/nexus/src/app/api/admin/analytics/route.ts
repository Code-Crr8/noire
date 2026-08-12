import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import dotenv from 'dotenv'
import path from 'path'

function loadEnvVars() {
  if (!process.env.GA4_PROPERTY_ID) {
    // Try loading from root .env.local
    dotenv.config({ path: path.resolve(process.cwd(), '../../.env.local') })
    dotenv.config({ path: path.resolve(process.cwd(), '.env.local') })
  }
}

async function getGoogleAccessToken(): Promise<string> {
  loadEnvVars()
  const email = process.env.GA4_SERVICE_ACCOUNT_EMAIL
  const rawKey = process.env.GA4_SERVICE_ACCOUNT_PRIVATE_KEY

  if (!email || !rawKey) {
    throw new Error('GA4_SERVICE_ACCOUNT_EMAIL or GA4_SERVICE_ACCOUNT_PRIVATE_KEY is not set')
  }

  const privateKey = rawKey.replace(/\\n/g, '\n')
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
  const propertyId = process.env.GA4_PROPERTY_ID
  if (!propertyId) {
    return NextResponse.json({ error: 'GA4_PROPERTY_ID is not set' }, { status: 500 })
  }

  const days = Number(req.nextUrl.searchParams.get('days') ?? '30')
  const dateRange = { startDate: `${days}daysAgo`, endDate: 'today' }

  try {
    const accessToken = await getGoogleAccessToken()

    // 1. Core KPI metrics
    const kpiReport = await runReport(propertyId, accessToken, {
      dateRanges: [dateRange],
      metrics: [
        { name: 'sessions' },
        { name: 'screenPageViews' },
        { name: 'activeUsers' },
        { name: 'bounceRate' },
        { name: 'averageSessionDuration' },
      ],
    })

    // 2. Top pages by pageviews
    const pagesReport = await runReport(propertyId, accessToken, {
      dateRanges: [dateRange],
      dimensions: [{ name: 'pagePath' }, { name: 'pageTitle' }],
      metrics: [{ name: 'screenPageViews' }, { name: 'sessions' }],
      orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
      limit: 10,
    })

    // 3. Country breakdown
    const countryReport = await runReport(propertyId, accessToken, {
      dateRanges: [dateRange],
      dimensions: [{ name: 'country' }],
      metrics: [{ name: 'sessions' }, { name: 'activeUsers' }],
      orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
      limit: 10,
    })

    // 4. Daily timeseries for sparkline
    const timeseriesReport = await runReport(propertyId, accessToken, {
      dateRanges: [dateRange],
      dimensions: [{ name: 'date' }],
      metrics: [{ name: 'sessions' }, { name: 'activeUsers' }],
      orderBys: [{ dimension: { dimensionName: 'date' }, desc: false }],
    })

    // Parse KPI row
    const kpiRow = kpiReport.rows?.[0]
    const kpi = {
      sessions: kpiRow?.metricValues?.[0]?.value ?? '0',
      pageviews: kpiRow?.metricValues?.[1]?.value ?? '0',
      activeUsers: kpiRow?.metricValues?.[2]?.value ?? '0',
      bounceRate: kpiRow?.metricValues?.[3]?.value ?? '0',
      avgSessionDuration: kpiRow?.metricValues?.[4]?.value ?? '0',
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

    const timeseries = (timeseriesReport.rows ?? []).map((row: any) => ({
      date: row.dimensionValues?.[0]?.value ?? '',
      sessions: row.metricValues?.[0]?.value ?? '0',
      activeUsers: row.metricValues?.[1]?.value ?? '0',
    }))

    return NextResponse.json({ kpi, topPages, countries, timeseries, days }, { status: 200 })
  } catch (err: any) {
    console.error('[GA4 Analytics API]', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
