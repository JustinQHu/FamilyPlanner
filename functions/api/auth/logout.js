import { clearedSessionCookie } from '../../_lib/auth.js'
import { FEATURE_FLAGS } from '../../_lib/feature-flags.js'
import { jsonResponse } from '../../_lib/http.js'

export async function onRequestPost({ request }) {
  if (!FEATURE_FLAGS.passcodeProtectionEnabled) {
    return jsonResponse({ error: 'Passcode protection is disabled.' }, 404)
  }

  const origin = request.headers.get('Origin')
  if (origin && origin !== new URL(request.url).origin) {
    return jsonResponse({ error: 'Sign-out request origin was rejected.' }, 403)
  }

  return jsonResponse(
    { authenticated: false },
    200,
    { 'Set-Cookie': clearedSessionCookie(request) }
  )
}
