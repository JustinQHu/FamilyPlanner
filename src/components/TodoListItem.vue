<script setup>
import { useSpinListStore } from '@/stores/SpinList'
import { useTodoListStore } from '@/stores/TodoList'

const spinListStore = useSpinListStore()
const todoListStore = useTodoListStore()

const props = defineProps({
  name: {
    type: String,
    required: true
  },
  index: {
    type: Number,
    required: true
  },
  count: {
    type: Number,
    default: 0
  }
})

const handleDelete = () => {
  if (spinListStore.selectedItem?.name === props.name) {
    spinListStore.clearSelection()
  }
  todoListStore.deleteItem(props.index)
}
</script>

<template>
  <div class="todo-item">
    <div class="item-details">
      <span class="item-name">{{ name }}</span>
      <span class="count-badge">Done ×{{ count }}</span>
    </div>
    <button
      type="button"
      class="remove-button"
      :aria-label="`Remove ${name}`"
      @click="handleDelete"
    >
      ×
    </button>
  </div>
</template>

<style scoped>
.todo-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  min-height: 52px;
  padding: 0.75rem 0.75rem 0.75rem 1rem;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: var(--color-surface);
}

.item-details {
  display: grid;
  min-width: 0;
  gap: 0.25rem;
}

.item-name {
  color: var(--color-text);
  font-weight: 700;
  overflow-wrap: anywhere;
}

.count-badge {
  color: var(--color-text-muted);
  font-size: 0.78rem;
  font-weight: 800;
}

.remove-button {
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  border: 0;
  border-radius: 50%;
  background: var(--color-berry-soft);
  color: var(--color-berry-ink);
  font-size: 1.35rem;
  line-height: 1;
  cursor: pointer;
}

.remove-button:hover {
  background: var(--color-berry-border);
}
</style>
    