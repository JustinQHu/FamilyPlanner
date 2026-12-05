import { hasValidSession, isValidAuthConfiguration } from './_lib/auth.js'
import { FEATURE_FLAGS } from './_lib/feature-flags.js'
import { jsonResponse } from './_lib/http.js'

const LOGIN_PAGE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light">
    <title>FamilyPlanner access</title>
    <style>
      * { box-sizing: border-box; }
      body {
        display: grid; min-height: 100vh; margin: 0; padding: 1rem;
        place-items: center; background: #f7f3ea; color: #34443a;
        font: 16px/1.5 Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      main {
        width: min(100%, 24rem); padding: 2rem; border: 1px solid #eadfd0;
        border-radius: 20px; background: #fffdf8; box-shadow: 0 12px 28px #5b462f14;
      }
      h1 { margin: 0 0 .4rem; font-size: 1.65rem; }
      p { color: #657166; }
      label { display: block; margin: 1.25rem 0 .4rem; font-weight: 700; }
      input, button { width: 100%; min-height: 48px; border-radius: 10px; font: inherit; }
      input { padding: .7rem .8rem; border: 1px solid #d8cdbc; background: white; }
      button { margin-top: .8rem; border: 0; background: #5e7d68; color: white; font-weight: 800; cursor: pointer; }
      button:disabled { cursor: wait; opacity: .7; }
      #message { min-height: 1.5em; margin-bottom: 0; color: #9a5c46; }
      :focus-visible { outline: 3px solid #c17a5559; outline-offset: 2px; }
    </style>
  </head>
  <body>
    <main>
      <h1>FamilyPlanner</h1>
      <p>Enter the family passcode to continue.</p>
      <form id="login-form">
        <label for="passcode">Passcode</label>
        <input id="passcode" name="passcode" type="password" autocomplete="current-password" required autofocus>
        <button id="submit" type="submit">Continue</button>
        <p id="message" role="status" aria-live="polite"></p>
      </form>
    </main>
    <script>
      const form = document.getElementById('login-form');
      const input = document.getElementById('passcode');
      const button = document.getElementById('submit');
      const message = document.getElementById('message');
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        button.disabled = true;
        message.textContent = '';
        try {
          const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ passcode: input.value })
          });
          if (!response.ok) {
            const result = await response.json().catch(() => ({}));
            message.textContent = result.error || 'Unable to sign in. Check the passcode and try again.';
            input.value = '';
            input.focus();
            return;
          }
          window.location.replace('/planner/');
        } catch {
          message.textContent = 'Could not reach the sign-in service. Check your connection and try again.';
        } finally {
          button.disabled = false;
        }
      });
    </script>
  </body>
</html>`

async function addSecurityHeaders(response) {
  const headers = new Headers(response.headers)
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('X-Frame-Options', 'DENY')
  headers.set('Referrer-Policy', 'no-referrer')
  headers.set(
    'Content-Security-Policy',
    "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data:; connect-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:"
  )
  if (headers.get('Content-Type')?.startsWith('text/html')) {
    headers.set('Cache-Control', 'private, no-store')
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  })
}

export async function onRequest(context) {
  const { request, env } = context
  const pathname = new URL(request.url).pathname

  if (pathname === '/planner') {
    return Response.redirect(new URL('/planner/', request.url), 308)
  }

  if (pathname === '/' || pathname === '/favicon.svg' || pathname === '/favicon.ico') {
    return addSecurityHeaders(await context.next())
  }

  if (pathname === '/api/auth/login') {
    if (!FEATURE_FLAGS.passcodeProtectionEnabled) {
      return jsonResponse({ error: 'Passcode protection is disabled.' }, 404)
    }
    return context.next()
  }

  if (!FEATURE_FLAGS.passcodeProtectionEnabled) {
    if (pathname.startsWith('/api/')) {
      return jsonResponse({ error: 'API access is disabled when passcode protection is off.' }, 404)
    }
    return addSecurityHeaders(await context.next())
  }

  if (!isValidAuthConfiguration(env)) {
    if (pathname.startsWith('/api/')) {
      return jsonResponse({ error: 'Passcode authentication is not configured in Cloudflare Pages.' }, 503)
    }
    return new Response('FamilyPlanner authentication is not configured in Cloudflare Pages.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
    })
  }

  if (await hasValidSession(request, env.SESSION_SECRET)) {
    return addSecurityHeaders(await context.next())
  }

  if (pathname.startsWith('/api/')) {
    return jsonResponse({ error: 'Your session has expired. Reload the page to sign in again.' }, 401)
  }
  return new Response(LOGIN_PAGE, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"
    }
  })
}
