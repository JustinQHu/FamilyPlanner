# FamilyPlanner

FamilyPlanner is a responsive Vue 3 activity picker for families. It helps you maintain a list of possible activities, choose one with a weighted random spinner, and track completed adventures.

## Screenshot

![FamilyPlanner app screenshot](docs/familyplanner-screenshot.png)

## Features

- Add family activities and prevent duplicate pending entries.
- Remove activities that are no longer desired.
- Spin an animated chooser to randomly select a pending activity.
- Use weighted selection so activities completed fewer times have a higher chance of being chosen.
- Mark the selected activity as completed.
- View completion counts and move activities back to the pending list.
- Use the app in a responsive three-column desktop layout or a single-column mobile layout.

## Tech Stack

- Vue 3
- Vite
- Pinia
- JavaScript
- CSS

## Getting Started

### Requirements

- Node.js `^20.19.0` or `>=22.12.0`
- npm

### Install

```sh
npm install
```

### Development

```sh
npm run dev
```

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

## How It Works

The app uses three Pinia stores:

- `TodoList` stores pending activities and their completion counts.
- `SpinList` stores the activity currently selected by the spinner.
- `CompletedList` stores completed activities and aggregate completion counts.

When an activity is selected and marked complete, it moves from pending activities to the completed list. Activities may then be moved back to the pending list with a `Move back` action.

## Project Structure

```text
src/
├── App.vue                  # Main three-panel application layout
├── main.js                  # Vue and Pinia application setup
├── assets/
│   ├── base.css
│   └── main.css
├── components/
│   ├── TodoList.vue         # Pending activities panel
│   ├── TodoListInput.vue    # Activity input form
│   ├── TodoListItem.vue     # Pending activity row
│   ├── Spinner.vue          # Weighted activity chooser
│   └── CompletedList.vue    # Completed activities panel
└── stores/
    ├── TodoList.js
    ├── SpinList.js
    └── CompletedList.js
```
