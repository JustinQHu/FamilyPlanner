<script setup>
import TodoList from './components/TodoList.vue'
import Spinner from './components/Spinner.vue'
import CompletedList from './components/CompletedList.vue'
</script>

<template>
  <div class="app-shell">
    <header class="app-header">
      <p class="welcome">Make a little memory today</p>
      <h1>FamilyPlanner</h1>
    </header>

    <main class="planner-grid">
      <TodoList />
      <Spinner />
      <CompletedList />
    </main>
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  padding: 2rem 0 3rem;
}

.app-header {
  margin-bottom: 1.5rem;
  text-align: center;
}

.welcome {
  margin-bottom: 0.15rem;
  color: #a36e4d;
  font-size: 0.82rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

h1 {
  color: #34443a;
  font-size: clamp(2rem, 5vw, 3.25rem);
  font-weight: 850;
  letter-spacing: -0.04em;
}

.planner-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(250px, 0.9fr) minmax(0, 1fr);
  gap: 1rem;
  align-items: start;
}

@media (max-width: 900px) {
  .planner-grid {
    grid-template-columns: 1fr;
  }

  .app-shell {
    max-width: 620px;
    margin: 0 auto;
  }
}

@media (max-width: 520px) {
  .app-shell {
    padding-top: 1rem;
  }

  .app-header {
    margin-bottom: 1rem;
  }

  h1 {
    font-size: 1.85rem;
  }

  .planner-grid {
    gap: 0.75rem;
  }
}
</style>
