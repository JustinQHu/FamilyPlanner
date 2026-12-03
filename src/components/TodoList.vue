<script setup>
import TodoListInput from './TodoListInput.vue'
import TodoListItem from './TodoListItem.vue'

import { useTodoListStore } from '@/stores/TodoList'
const todoListStore = useTodoListStore()
</script>

<template>
  <section class="panel todo-panel">
    <div class="panel-heading">
      <div>
        <p class="eyebrow">Family ideas</p>
        <h2>Our activities</h2>
      </div>
      <span class="count" :aria-label="`${todoListStore.items.length} activities pending`">
        {{ todoListStore.items.length }}
      </span>
    </div>

    <TodoListInput />

    <div v-if="todoListStore.items.length" class="item-list">
      <TodoListItem
        v-for="(item, index) in todoListStore.items"
        :key="`${item.name}-${index}`"
        :name="item.name"
        :count="item.count ?? 0"
        :index="index"
      />
    </div>

    <div v-else class="empty-state">
      <span aria-hidden="true">🌱</span>
      <p>Add an activity to get started.</p>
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
  margin-top: 1rem;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-right: 0.25rem;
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
