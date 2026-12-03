<script setup>
import { useCompletedListStore } from '@/stores/CompletedList'
import { useTodoListStore } from '@/stores/TodoList'

const completedListStore = useCompletedListStore()
const todoListStore = useTodoListStore()

const moveBack = (item) => {
  todoListStore.addItem(item.name, item.count)
}
</script>

<template>
  <section class="panel completed-panel">
    <div class="panel-heading">
      <div>
        <p class="eyebrow">Family memories</p>
        <h2>Completed</h2>
      </div>
      <span class="count" :aria-label="`${completedListStore.items.length} activities completed`">
        {{ completedListStore.items.length }}
      </span>
    </div>

    <div v-if="completedListStore.items.length" class="item-list">
      <div v-for="(item, index) in completedListStore.items" :key="`${item.name}-${index}`" class="completed-item">
        <span class="check" aria-hidden="true">✓</span>
        <div class="completed-details">
          <span class="completed-name">{{ item.name }}</span>
          <span class="completed-count">Completed {{ item.count }} {{ item.count === 1 ? 'time' : 'times' }}</span>
        </div>
        <button
          type="button"
          class="move-back-button"
          :disabled="todoListStore.hasItem(item.name)"
          @click="moveBack(item)">
          {{ todoListStore.hasItem(item.name) ? 'Already pending' : 'Move back' }}
        </button>
      </div>
    </div>

    <div v-else class="empty-state">
      <span aria-hidden="true">⭐</span>
      <p>Your completed adventures will appear here.</p>
    </div>
  </section>
</template>

<style scoped>
.panel {
  display: flex;
  height: clamp(520px, calc(100vh - 170px), 720px);
  padding: 1.25rem;
  flex-direction: column;
  border: 1px solid #eadfd0;
  border-radius: 20px;
  background: #fffdf8;
  box-shadow: 0 12px 28px rgba(91, 70, 47, 0.08);
  overflow: hidden;
}

.panel-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.eyebrow {
  margin-bottom: 0.15rem;
  color: #a36e4d;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

h2 {
  color: #34443a;
  font-size: 1.35rem;
  font-weight: 800;
}

.count {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: 50%;
  background: #edf1e4;
  color: #58705f;
  font-weight: 800;
}

.item-list {
  display: grid;
  align-content: start;
  gap: 0.65rem;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-right: 0.25rem;
}

.completed-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 52px;
  padding: 0.75rem 1rem;
  border: 1px solid #dfe5d7;
  border-radius: 12px;
  background: #f4f6ed;
  color: #58705f;
  font-weight: 700;
}

.completed-details {
  display: grid;
  min-width: 0;
  flex: 1;
  gap: 0.15rem;
}

.completed-name {
  overflow-wrap: anywhere;
}

.completed-count {
  color: #8d9288;
  font-size: 0.78rem;
}

.check {
  display: grid;
  width: 28px;
  height: 28px;
  flex: 0 0 28px;
  place-items: center;
  border-radius: 50%;
  background: #71866e;
  color: white;
  font-size: 0.85rem;
}

.move-back-button {
  min-height: 44px;
  padding: 0.6rem 0.65rem;
  border: 1px solid #bdcbbd;
  border-radius: 9px;
  background: #fffdf8;
  color: #58705f;
  font-size: 0.82rem;
  font-weight: 800;
  cursor: pointer;
}

.move-back-button:hover:not(:disabled) {
  background: #edf1e4;
}

.move-back-button:disabled {
  cursor: not-allowed;
  opacity: 0.58;
}

.empty-state {
  display: grid;
  flex: 1;
  min-height: 220px;
  place-content: center;
  text-align: center;
  color: #8d9288;
}

.empty-state span {
  margin-bottom: 0.35rem;
  font-size: 2rem;
}
</style>
