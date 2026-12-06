# FamilyPlanner

FamilyPlanner is a responsive Vue 3 activity picker for families. It helps you maintain a list of possible activities, choose one with a weighted random spinner, and track completed adventures.

## Screenshot

![FamilyPlanner app screenshot](docs/familyplanner-screenshot.png)

## Features

- Add family activities and prevent duplicate pending entries.
- Edit pending activities while preserving their completion history.
- Remove activities that are no longer desired.
- Spin an animated chooser to randomly select a pending activity.
- Use weighted selection so activities completed fewer times have a higher chance of being chosen.
- Mark the selected activity as completed.
- View completion counts and move activities back to the pending list.
- Protect the planner with a passcode and synchronize its shared state through a GitHub Discussion.
- Provide a public welcome page, with the passcode-protected planner at `/planner/`.
- Use the app in a responsive three-column desktop layout or a single-column mobile layout.

## Tech Stack

- Vue 3
- Vite (with Vue DevTools plugin)
- Cloudflare Workers Static Assets
- Cloudflare Pages Functions (compiled as a Worker)
- GitHub GraphQL API
- Pinia
- ECMAScript modules (ESM)
- CSS

## Getting Started

### Requirements

- Node.js `>=22.12.0` (Node 26 LTS is the project default and is used by CI)
- npm

If you use nvm, run `nvm install && nvm use` from the project root to use the version in `.nvmrc`.

### Install

```sh
npm install
```

### Development

```sh
npm run dev
```

> Passcode protection and data persistence require server-side functions. To run the full app locally, refer to [Run Locally with Workers](#run-locally-with-workers).
> Alternatively, use `feature-flags.js` to disable them and run a local-only version.

Vite will print the local development URL in the terminal.

### Production Build

```sh
npm run build
```

The compiled application is written to `dist/`.

### Preview a Production Build

```sh
npm run preview
```

The Vite development server and preview server do not run the Cloudflare Worker. When enabled, the passcode gate and GitHub sync are provided by the Worker deployment.

## Cloudflare Workers Setup

The app is deployed as a Cloudflare Worker named `familyplanner`, with Vite's output in `dist/` served as static assets. The build also compiles the existing `functions/` routes into a Worker script, preserving the passcode middleware and GitHub Discussion API. Wrangler runs the Worker before serving assets so the planner page and its bundles stay protected; the welcome page remains public.

The Worker name is set in [`wrangler.jsonc`](./wrangler.jsonc). If your existing Worker uses a different name, change it there before deploying. Manual workflow runs upload a version of the existing `familyplanner` Worker and expose it at the `manual-preview-familyplanner` Version URL.

### GitHub Discussion

1. Enable Discussions for the repository and create or select the configured category.
2. Create a fine-grained GitHub token scoped to that repository with **Discussions: Read and write** permission.
3. Configure the following under the Cloudflare Worker's **Settings → Variables and Secrets**:

| Name | Type | Purpose |
| --- | --- | --- |
| `PASSCODE` | Secret | Shared passcode; use at least 8 characters. |
| `SESSION_SECRET` | Secret | Random signing key; use at least 32 characters. |
| `GITHUB_TOKEN` | Secret | Fine-grained token with Discussion read/write permission. |
| `GITHUB_OWNER` | Variable | Repository owner or organization. |
| `GITHUB_REPO` | Variable | Repository name. |
| `DISCUSSION_CATEGORY` | Variable | Exact Discussion category name. |
| `DISCUSSION_TITLE` | Variable | Exact title reserved for planner data. |

### Feature Switches

Edit [`feature-flags.js`](./functions/_lib/feature-flags.js) to turn the two features on or off, then rebuild/redeploy the app:

```js
export const FEATURE_FLAGS = Object.freeze({
  passcodeProtectionEnabled: true,
  githubDiscussionPersistenceEnabled: true
})
```

Both switches default to `true`. GitHub Discussion persistence is only active when **both** switches are enabled. If passcode protection is off, the app automatically disables the Discussion API even if persistence is set to `true`; this prevents public, unauthenticated writes using the server-held GitHub token. If persistence is off, the planner runs without GitHub sync. In either local-only mode, changes remain in memory and are lost when the page is reloaded.

The feature switches are code configuration, not a settings screen. Change the booleans and rebuild/redeploy to apply the selected behavior. With both switches off, no passcode or GitHub credentials are needed.

On first load, the app creates a Discussion with the configured title if one does not already exist in the selected category. It stores pending activities, completed activities/counts, and the spinner's selected activity as JSON in the Discussion body. Use a new title (for example, `FamilyPlanner Data`) rather than reusing the old page's Discussion: its separate todo/wait-list format is not migrated.

If the app reports that the configured Discussion has content but no FamilyPlanner JSON block, it found an existing Discussion with that exact title/category but could not recognize its body. To avoid destroying existing content, the app will not replace it automatically. Set `DISCUSSION_TITLE` to a new, unused title, or migrate the Discussion body to the FamilyPlanner JSON format.

Discussion visibility follows the repository's visibility. Use a private repository if the planner data should not be public. The GitHub token, passcode, and session signing key must only be stored as Cloudflare secrets; never put them in Vite environment variables or frontend code. Add a Cloudflare rate-limiting rule for `POST /api/auth/login` to limit passcode guessing.

### Run Locally with Workers

Use Wrangler to test the full app locally. Unlike `npm run dev`, Wrangler serves the built Vite site and runs the compiled `functions/` routes as a Worker.

1. Use a **test GitHub repository** with Discussions enabled. Create the category you plan to configure and a fine-grained token with **Discussions: Read and write** permission for that repository. Local saves update the real Discussion.
2. Create `.dev.vars` in the project root with local-only values:

   ```dotenv
   PASSCODE="choose-a-local-passcode"
   SESSION_SECRET="paste-a-random-secret-of-at-least-32-characters"
   GITHUB_TOKEN="your-test-repository-token"
   GITHUB_OWNER="your-github-owner"
   GITHUB_REPO="your-test-repository"
   DISCUSSION_CATEGORY="General"
   DISCUSSION_TITLE="FamilyPlanner Local Test"
   ```

   Choose a passcode of at least 8 characters. Generate a unique session secret locally (for example, with `openssl rand -base64 32`) and replace the example value. `.dev.vars` is gitignored; do not commit or share it.
3. Build the site and start the local Worker runtime from the project root:

   ```sh
   npm run build
   npx wrangler dev
   ```

   Open the local URL printed by Wrangler, choose **Log in to the planner**, and enter the passcode.
4. Open `/planner/`, add or complete an activity, then reload the page to confirm it was saved to the test Discussion. Use **Log out** to return to the public welcome page.

Run `npm run build` again after changing frontend files so Wrangler serves the latest `dist/` output and Worker bundle. Stop Wrangler with Ctrl+C. Do not use a production repository or token for local testing.

The site leaves the welcome page at `/` public and checks a signed, eight-hour, `HttpOnly` session before serving the planner at `/planner/` and its app files. The **Log out** button ends the session and returns to the welcome page. Planner data is loaded before editing is enabled, and load/save errors are shown in the app rather than silently falling back to an old local copy.

## Automatic Deployment

The GitHub Actions workflow at [`.github/workflows/deploy-cloudflare-workers.yml`](./.github/workflows/deploy-cloudflare-workers.yml) runs on every push to `main`. It installs the locked dependencies, runs the tests, builds the site and Worker bundle, then deploys the `familyplanner` Worker.

You can also run it manually from **GitHub → Actions → Deploy to Cloudflare Workers → Run workflow**. Enter a branch name, tag, or commit SHA in `source_ref`; manual runs upload that source as a Worker version without changing the production deployment. Visit the stable alias [manual-preview-familyplanner.geek-huqijun.workers.dev](https://manual-preview-familyplanner.geek-huqijun.workers.dev).

**Version URLs use the production Worker's variables, secrets, and bindings.** The preview version can read and write the production GitHub Discussion. Only upload trusted refs, and be aware that testing planner changes can change live data. The version URL is public when enabled in Cloudflare; the app's passcode gate still applies.

To create a GitHub Release after a successful production deployment, set `APP_VERSION` near the top of the workflow file (for example, `"1.0.0"`). The workflow creates a release titled `1.0.0` with the matching `1.0.0` tag, targeting the deployed commit. Leave it empty to disable release creation. Manual preview runs do not create releases, and an existing release with that version is left unchanged. The current workflow release version is `1.0.1`.

In the GitHub repository, open **Settings → Secrets and variables → Actions** and configure:

| Name | Type | Purpose |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | Secret | Cloudflare API token with permission to edit Workers in the target account. |
| `CLOUDFLARE_ACCOUNT_ID` | Variable | Cloudflare account ID. |

The existing Pages configuration and secrets are separate from Workers. Copy the app's `PASSCODE`, `SESSION_SECRET`, `GITHUB_TOKEN`, and Discussion settings into the Worker settings before switching traffic; do not put them in the GitHub Actions workflow. Keep the Pages project available until the Worker deployment and runtime settings have been verified.

## Tests

Run the Node test suite for authentication, feature flags, GitHub Discussion handling, planner state validation, and stale-write handling with:

```sh
npm test
```

## How It Works

The app uses three Pinia stores:

- `TodoList` stores pending activities and their completion counts.
- `SpinList` stores the activity currently selected by the spinner.
- `CompletedList` stores completed activities and aggregate completion counts.

When an activity is selected and marked complete, it moves from pending activities to the completed list with its count incremented. Activities may then be moved back to the pending list with a `Move back` action, preserving their cumulative count. Planner changes are synced to GitHub Discussions using optimistic updates with a 500ms debounce; stale-write protection returns HTTP 409 when another session has modified the data since the last load.

The Pages Functions are compiled into a Worker script. It gates protected page assets behind the passcode session and proxies planner reads/writes to GitHub's GraphQL API. Browser code never receives the GitHub token. The Discussion is the shared source of truth; update timestamps detect stale writes and ask the user to reload the latest shared state.

## Project Structure

```text
planner/
└── index.html               # Second entry point for /planner/ route (Vite SPA)
src/
├── App.vue                  # Main three-panel application layout with sync state management
├── main.js                  # Vue app bootstrap and Pinia plugin setup
├── assets/
│   ├── base.css             # Global CSS reset and typography defaults
│   ├── logo.svg              # Brand logo asset
│   └── main.css              # Custom properties (colors, shadows) shared across components
├── components/
│   ├── TodoList.vue           # Pending activities panel with item count badge
│   ├── TodoListInput.vue      # Activity name input with duplicate prevention
│   ├── TodoListItem.vue       # Pending activity row with delete button and completion count
│   ├── Spinner.vue            # Weighted random spinner using inverse-count probability
│   └── CompletedList.vue      # Completed activities panel with move-back action
├── stores/
│   ├── TodoList.js           # Pending activities store (CRUD operations)
│   ├── SpinList.js           # Selected spinner activity (single selection)
│   └── CompletedList.js      # Completed activities with aggregate counts
├── services/
│   └── plannerSync.js        # Offline planning, optimistic save, conflict resolution

functions/
├── _middleware.js            # Whole-site passcode session gate with security headers
├── _lib/
│   ├── auth.js               # HMAC-SHA256 session token generation and validation
│   ├── feature-flags.js      # Shared feature switches (passcode, Discussion persistence)
│   ├── github-discussion.js  # GitHub GraphQL API integration for persistent storage
│   ├── http.js               # JSON response helpers and error formatting
│   └── planner-state.js      # Planner state validation, discussion body parsing, round-trip
└── api/
    ├── planner.js            # Planner load/save route (GET/PUT) with conflict handling
    └── auth/
        ├── login.js          # Passcode sign-in with Origin header validation
        └── logout.js         # Session sign-out with Origin validation

tests/
├── auth.test.js              # Session token, passcode login, middleware, route normalization
├── feature-flags.test.js     # Feature flag combinations and default states
├── github-discussion.test.js # Discussion CRUD, stale-write rejection, error logging
└── planner-state.test.js     # Planner state validation, discussion round-trip, legacy handling

docs/
└── familyplanner-screenshot.png  # App screenshot for README

vite.config.js                # Vite build config with dual entry points and devtools plugin
.wrangler/functions/          # Built Worker functions (generated by npm run build)

wrangler.jsonc                # Cloudflare Workers Pages deployment config
.gitignore                    # Git ignore rules for local artifacts and generated files
```
