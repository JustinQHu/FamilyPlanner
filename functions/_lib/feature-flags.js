export const FEATURE_FLAGS = Object.freeze({
  passcodeProtectionEnabled: true,
  githubDiscussionPersistenceEnabled: true
})

export function isGitHubDiscussionPersistenceEnabled(flags = FEATURE_FLAGS) {
  return flags.passcodeProtectionEnabled && flags.githubDiscussionPersistenceEnabled
}
