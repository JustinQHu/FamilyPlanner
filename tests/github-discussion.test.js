import assert from 'node:assert/strict'
import test from 'node:test'
import { loadPlannerState, savePlannerState } from '../functions/_lib/github-discussion.js'
import { discussionBody, EMPTY_PLANNER_STATE } from '../functions/_lib/planner-state.js'

const env = {
  GITHUB_TOKEN: 'test-token',
  GITHUB_OWNER: 'family',
  GITHUB_REPO: 'planner',
  DISCUSSION_CATEGORY: 'General',
  DISCUSSION_TITLE: 'FamilyPlanner Data'
}

const graphResponse = (data) => new Response(JSON.stringify({ data }), {
  headers: { 'Content-Type': 'application/json' }
})

const useFetchStub = (handler) => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = handler
  return () => {
    globalThis.fetch = originalFetch
  }
}

test('loading creates the configured Discussion when it does not exist', async () => {
  const requests = []
  const restoreFetch = useFetchStub(async (_url, options) => {
    const request = JSON.parse(options.body)
    requests.push(request)

    if (request.query.includes('GetRepository')) {
      return graphResponse({
        repository: {
          id: 'repository-id',
          discussionCategories: { nodes: [{ id: 'category-id', name: 'General' }] }
        }
      })
    }
    if (request.query.includes('FindDiscussion')) {
      return graphResponse({
        repository: {
          discussions: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } }
        }
      })
    }
    if (request.query.includes('CreateDiscussion')) {
      return graphResponse({
        createDiscussion: {
          discussion: { id: 'discussion-id', title: env.DISCUSSION_TITLE, body: discussionBody(EMPTY_PLANNER_STATE) }
        }
      })
    }
    throw new Error('Unexpected GitHub GraphQL request.')
  })

  try {
    const result = await loadPlannerState(env)
    assert.deepEqual(result.state, EMPTY_PLANNER_STATE)
    assert.equal(result.discussionId, 'discussion-id')
    assert.equal(requests.length, 3)
  } finally {
    restoreFetch()
  }
})

test('saving rejects a stale revision without updating the Discussion', async () => {
  const currentState = {
    version: 1,
    pendingItems: [{ name: 'Park', count: 1 }],
    completedItems: [],
    updatedAt: '2026-12-03T12:00:00.000Z'
  }
  const restoreFetch = useFetchStub(async (_url, options) => {
    const request = JSON.parse(options.body)

    if (request.query.includes('GetRepository')) {
      return graphResponse({
        repository: {
          id: 'repository-id',
          discussionCategories: { nodes: [{ id: 'category-id', name: 'General' }] }
        }
      })
    }
    if (request.query.includes('FindDiscussion')) {
      return graphResponse({
        repository: {
          discussions: {
            nodes: [{ id: 'discussion-id', title: env.DISCUSSION_TITLE, body: discussionBody(currentState) }],
            pageInfo: { hasNextPage: false, endCursor: null }
          }
        }
      })
    }
    throw new Error('A stale write must not update the Discussion.')
  })

  try {
    const result = await savePlannerState(env, {
      pendingItems: [],
      completedItems: [],
      expectedUpdatedAt: null
    }, null)
    assert.equal(result.conflict, true)
    assert.deepEqual(result.state, currentState)
  } finally {
    restoreFetch()
  }
})

test('saving updates the Discussion and returns the new revision', async () => {
  const currentState = {
    version: 1,
    pendingItems: [{ name: 'Park', count: 1 }],
    completedItems: [],
    updatedAt: new Date(Date.now() - 1000).toISOString()
  }
  let updatedBody
  const restoreFetch = useFetchStub(async (_url, options) => {
    const request = JSON.parse(options.body)

    if (request.query.includes('GetRepository')) {
      return graphResponse({
        repository: {
          id: 'repository-id',
          discussionCategories: { nodes: [{ id: 'category-id', name: 'General' }] }
        }
      })
    }
    if (request.query.includes('FindDiscussion')) {
      return graphResponse({
        repository: {
          discussions: {
            nodes: [{ id: 'discussion-id', title: env.DISCUSSION_TITLE, body: discussionBody(currentState) }],
            pageInfo: { hasNextPage: false, endCursor: null }
          }
        }
      })
    }
    if (request.query.includes('UpdateDiscussion')) {
      updatedBody = request.variables.body
      return graphResponse({ updateDiscussion: { discussion: { id: 'discussion-id' } } })
    }
    throw new Error('Unexpected GitHub GraphQL request.')
  })

  try {
    const result = await savePlannerState(env, {
      pendingItems: [],
      completedItems: [{ name: 'Park', count: 1 }],
      expectedUpdatedAt: currentState.updatedAt
    }, currentState.updatedAt)
    assert.equal(result.conflict, false)
    assert.ok(Date.parse(result.state.updatedAt) > Date.parse(currentState.updatedAt))
    assert.deepEqual(JSON.parse(updatedBody.match(/```json\s*([\s\S]*?)\s*```/)[1]), result.state)
  } finally {
    restoreFetch()
  }
})
