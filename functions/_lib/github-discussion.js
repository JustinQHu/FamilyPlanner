import { discussionBody, EMPTY_PLANNER_STATE, parseDiscussionState, validatePlannerState } from './planner-state.js'

const GRAPHQL_URL = 'https://api.github.com/graphql'
const MAX_DISCUSSION_BODY_LENGTH = 60000

const REQUIRED_SETTINGS = [
  ['GITHUB_TOKEN', 'GitHub token'],
  ['GITHUB_OWNER', 'GitHub owner'],
  ['GITHUB_REPO', 'GitHub repository'],
  ['DISCUSSION_CATEGORY', 'GitHub Discussion category'],
  ['DISCUSSION_TITLE', 'GitHub Discussion title']
]

function assertConfiguration(env) {
  for (const [key, label] of REQUIRED_SETTINGS) {
    if (typeof env[key] !== 'string' || !env[key].trim()) {
      throw new Error(`${label} is not configured in Cloudflare Pages.`)
    }
  }
}

async function graphql(env, query, variables) {
  const response = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: {
      Authorization: `bearer ${env.GITHUB_TOKEN}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ query, variables })
  })

  if (!response.ok) throw new Error(`GitHub GraphQL returned HTTP ${response.status}.`)

  const result = await response.json()
  if (result.errors?.length) {
    throw new Error(`GitHub GraphQL error: ${result.errors.map((error) => error.message).join('; ')}`)
  }
  if (!result.data) throw new Error('GitHub GraphQL returned no data.')
  return result.data
}

async function getRepositoryAndCategory(env) {
  const result = await graphql(env, `
    query GetRepository($owner: String!, $repo: String!) {
      repository(owner: $owner, name: $repo) {
        id
        discussionCategories(first: 100) {
          nodes { id name }
        }
      }
    }
  `, {
    owner: env.GITHUB_OWNER.trim(),
    repo: env.GITHUB_REPO.trim()
  })

  const repository = result.repository
  if (!repository) throw new Error('The configured GitHub repository was not found or is inaccessible.')

  const category = repository.discussionCategories.nodes.find(
    (item) => item.name === env.DISCUSSION_CATEGORY.trim()
  )
  if (!category) {
    throw new Error(`GitHub Discussion category "${env.DISCUSSION_CATEGORY.trim()}" was not found.`)
  }

  return { repository, category }
}

async function findDiscussion(env, categoryId) {
  let cursor = null

  while (true) {
    const result = await graphql(env, `
      query FindDiscussion($owner: String!, $repo: String!, $categoryId: ID!, $cursor: String) {
        repository(owner: $owner, name: $repo) {
          discussions(first: 100, after: $cursor, categoryId: $categoryId) {
            nodes { id title body }
            pageInfo { hasNextPage endCursor }
          }
        }
      }
    `, {
      owner: env.GITHUB_OWNER.trim(),
      repo: env.GITHUB_REPO.trim(),
      categoryId,
      cursor
    })

    const connection = result.repository?.discussions
    if (!connection) throw new Error('GitHub did not return Discussion data for the configured repository.')

    const matches = connection.nodes.filter((item) => item.title === env.DISCUSSION_TITLE.trim())
    if (matches.length > 1) {
      throw new Error(`More than one GitHub Discussion is titled "${env.DISCUSSION_TITLE.trim()}".`)
    }
    if (matches.length === 1) return matches[0]
    if (!connection.pageInfo.hasNextPage) return null
    cursor = connection.pageInfo.endCursor
  }
}

async function createDiscussion(env, repositoryId, categoryId) {
  const body = discussionBody(EMPTY_PLANNER_STATE)
  const result = await graphql(env, `
    mutation CreateDiscussion($repositoryId: ID!, $categoryId: ID!, $title: String!, $body: String!) {
      createDiscussion(input: {
        repositoryId: $repositoryId,
        categoryId: $categoryId,
        title: $title,
        body: $body
      }) {
        discussion { id title body }
      }
    }
  `, {
    repositoryId,
    categoryId,
    title: env.DISCUSSION_TITLE.trim(),
    body
  })

  const discussion = result.createDiscussion?.discussion
  if (!discussion) throw new Error('GitHub did not create the FamilyPlanner Discussion.')
  return discussion
}

async function getDiscussion(env) {
  assertConfiguration(env)
  const { repository, category } = await getRepositoryAndCategory(env)
  const discussion = await findDiscussion(env, category.id)

  if (discussion) return discussion
  return createDiscussion(env, repository.id, category.id)
}

export async function loadPlannerState(env) {
  const discussion = await getDiscussion(env)
  const state = parseDiscussionState(discussion.body ?? '')
  return { state, discussionId: discussion.id }
}

export async function savePlannerState(env, input, expectedUpdatedAt) {
  const submittedState = validatePlannerState({
    version: 1,
    pendingItems: input.pendingItems,
    completedItems: input.completedItems,
    updatedAt: null
  })
  const { discussionId, state: currentState } = await loadPlannerState(env)

  if (currentState.updatedAt !== expectedUpdatedAt) {
    return { conflict: true, state: currentState }
  }

  const nextState = {
    ...submittedState,
    updatedAt: new Date(Math.max(
      Date.now(),
      (currentState.updatedAt ? Date.parse(currentState.updatedAt) : 0) + 1
    )).toISOString()
  }
  const body = discussionBody(nextState)
  if (new TextEncoder().encode(body).length > MAX_DISCUSSION_BODY_LENGTH) {
    throw new Error('Planner data is too large to save to a GitHub Discussion.')
  }

  const result = await graphql(env, `
    mutation UpdateDiscussion($discussionId: ID!, $body: String!) {
      updateDiscussion(input: { discussionId: $discussionId, body: $body }) {
        discussion { id }
      }
    }
  `, { discussionId, body })

  if (!result.updateDiscussion?.discussion) {
    throw new Error('GitHub did not confirm the FamilyPlanner Discussion update.')
  }
  return { conflict: false, state: nextState }
}
