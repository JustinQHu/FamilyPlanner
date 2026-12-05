import assert from 'node:assert/strict'
import test from 'node:test'
import {
  FEATURE_FLAGS,
  isGitHubDiscussionPersistenceEnabled
} from '../functions/_lib/feature-flags.js'

test('both features are enabled by default to preserve current behavior', () => {
  assert.equal(FEATURE_FLAGS.passcodeProtectionEnabled, true)
  assert.equal(FEATURE_FLAGS.githubDiscussionPersistenceEnabled, true)
  assert.equal(isGitHubDiscussionPersistenceEnabled(), true)
})

test('Discussion persistence cannot be enabled without passcode protection', () => {
  assert.equal(isGitHubDiscussionPersistenceEnabled({
    passcodeProtectionEnabled: false,
    githubDiscussionPersistenceEnabled: true
  }), false)
  assert.equal(isGitHubDiscussionPersistenceEnabled({
    passcodeProtectionEnabled: true,
    githubDiscussionPersistenceEnabled: false
  }), false)
})
