const SESSION_COOKIE = 'familyplanner_session'
const SESSION_LIFETIME_SECONDS = 60 * 60 * 8
const encoder = new TextEncoder()

const encodeBase64Url = (bytes) => {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

const decodeBase64Url = (value) => {
  const base64 = value.replaceAll('-', '+').replaceAll('_', '/')
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0))
}

const importSigningKey = (secret) => crypto.subtle.importKey(
  'raw',
  encoder.encode(secret),
  { name: 'HMAC', hash: 'SHA-256' },
  false,
  ['sign']
)

const createSignature = async (payload, secret) => {
  const key = await importSigningKey(secret)
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(payload)))
}

export async function createSessionToken(secret, now = Date.now()) {
  const expiresAt = Math.floor(now / 1000) + SESSION_LIFETIME_SECONDS
  const payload = String(expiresAt)
  const signature = await createSignature(payload, secret)
  return `${payload}.${encodeBase64Url(signature)}`
}

export async function hasValidSession(request, secret, now = Date.now()) {
  if (!secret) return false

  const cookie = request.headers.get('Cookie') ?? ''
  const token = cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1)

  if (!token) return false

  const [expiresAtText, signatureText, ...extraParts] = token.split('.')
  if (!/^\d+$/.test(expiresAtText) || !signatureText || extraParts.length) return false

  const expiresAt = Number(expiresAtText)
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= Math.floor(now / 1000)) return false

  try {
    const expected = await createSignature(expiresAtText, secret)
    const supplied = decodeBase64Url(signatureText)
    if (expected.length !== supplied.length) return false

    let difference = 0
    for (let index = 0; index < expected.length; index += 1) {
      difference |= expected[index] ^ supplied[index]
    }
    return difference === 0
  } catch {
    return false
  }
}

export function sessionCookie(token, request) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : ''
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_LIFETIME_SECONDS}${secure}`
}

export function clearedSessionCookie(request) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : ''
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`
}

export async function passcodeMatches(input, expected) {
  const [inputDigest, expectedDigest] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(input)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected))
  ])
  const left = new Uint8Array(inputDigest)
  const right = new Uint8Array(expectedDigest)

  let difference = 0
  for (let index = 0; index < left.length; index += 1) {
    difference |= left[index] ^ right[index]
  }
  return difference === 0
}

export const isValidAuthConfiguration = (env) => (
  typeof env.PASSCODE === 'string'
  && env.PASSCODE.length >= 8
  && typeof env.SESSION_SECRET === 'string'
  && env.SESSION_SECRET.length >= 32
)
