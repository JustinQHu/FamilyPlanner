import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createSessionToken,
  hasValidSession,
  passcodeMatches,
  sessionCookie
} from '../functions/_lib/auth.js'
import { onRequest as middleware } from '../functions/_middleware.js'
import { onRequestPost as login } from '../functions/api/auth/login.js'

const sessionSecret = 'a-session-secret-with-at-least-thirty-two-characters'
const testPasscode = 'family-planner-code'
const authEnv = {
  PASSCODE: testPasscode,
  SESSION_SECRET: sessionSecret
}

test('session tokens validate only when signed and not expired', async () => {
  const now = 1_800_000_000_000
  const token = await createSessionToken(sessionSecret, now)
  const request = new Request('https://planner.example/', {
    headers: { Cookie: `familyplanner_session=${token}` }
  })

  assert.equal(await hasValidSession(request, sessionSecret, now), true)
  assert.equal(await hasValidSession(request, 'a-different-secret-with-more-than-thirty-two-chars', now), false)
  assert.equal(await hasValidSession(request, sessionSecret, now + 9 * 60 * 60 * 1000), false)
  assert.equal(await hasValidSession(new Request('https://planner.example/'), sessionSecret, now), false)
})

test('passcode login issues an HttpOnly secure session cookie', async () => {
  const request = new Request('https://planner.example/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://planner.example'
    },
    body: JSON.stringify({ passcode: authEnv.PASSCODE })
  })

  const response = await login({ request, env: authEnv })
  assert.equal(response.status, 200)
  assert.match(response.headers.get('Set-Cookie'), /HttpOnly/)
  assert.match(response.headers.get('Set-Cookie'), /Secure/)

  const invalidRequest = new Request('https://planner.example/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode: 'incorrect' })
  })
  const invalidResponse = await login({ request: invalidRequest, env: authEnv })
  assert.equal(invalidResponse.status, 401)
  assert.equal(invalidResponse.headers.has('Set-Cookie'), false)
})

test('middleware serves a login page instead of protected assets without a session', async () => {
  const request = new Request('https://planner.example/')
  const response = await middleware({
    request,
    env: authEnv,
    next: async () => new Response('protected app')
  })
  assert.equal(response.status, 200)
  assert.match(await response.text(), /Enter the family passcode/)
  assert.match(response.headers.get('Content-Security-Policy'), /default-src 'none'/)

  const apiResponse = await middleware({
    request: new Request('https://planner.example/api/planner'),
    env: authEnv,
    next: async () => new Response('protected data')
  })
  assert.equal(apiResponse.status, 401)

  const token = await createSessionToken(sessionSecret)
  const requestWithSession = new Request('https://planner.example/', {
    headers: { Cookie: sessionCookie(token, request) }
  })
  const allowedResponse = await middleware({
    request: requestWithSession,
    env: authEnv,
    next: async () => new Response('protected app')
  })
  assert.equal(await allowedResponse.text(), 'protected app')
  assert.match(allowedResponse.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/)
})

test('passcode comparison rejects mismatches', async () => {
  assert.equal(await passcodeMatches('same-passcode', 'same-passcode'), true)
  assert.equal(await passcodeMatches('different', 'same-passcode'), false)
})
