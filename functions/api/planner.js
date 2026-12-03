import { errorMessage, jsonResponse } from '../_lib/http.js'
import { loadPlannerState, savePlannerState } from '../_lib/github-discussion.js'

export async function onRequestGet({ env }) {
  try {
    const result = await loadPlannerState(env)
    return jsonResponse({ state: result.state })
  } catch (error) {
    return jsonResponse({ error: `Could not load planner data: ${errorMessage(error)}` }, 502)
  }
}

export async function onRequestPut({ request, env }) {
  if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) {
    return jsonResponse({ error: 'Expected a JSON planner update.' }, 415)
  }

  const body = await request.text()
  if (new TextEncoder().encode(body).length > 60000) {
    return jsonResponse({ error: 'Planner update is too large.' }, 413)
  }

  let input
  try {
    input = JSON.parse(body)
  } catch {
    return jsonResponse({ error: 'Planner update was not valid JSON.' }, 400)
  }

  if (
    !input
    || typeof input !== 'object'
    || (input.expectedUpdatedAt !== null && typeof input.expectedUpdatedAt !== 'string')
  ) {
    return jsonResponse({ error: 'Planner update has an invalid format.' }, 400)
  }

  try {
    const result = await savePlannerState(env, input, input.expectedUpdatedAt)
    if (result.conflict) {
      return jsonResponse({
        error: 'Planner data changed in another session. Reload the latest shared data before saving again.',
        conflict: true,
        state: result.state
      }, 409)
    }
    return jsonResponse({ state: result.state })
  } catch (error) {
    const message = errorMessage(error)
    const status = /invalid|duplicate|unsupported|no more than|too large/i.test(message) ? 400 : 502
    return jsonResponse({ error: `Could not save planner data: ${message}` }, status)
  }
}
