<script setup>
import { ref } from 'vue'
import { useTodoListStore } from '@/stores/TodoList'

const todoListStore = useTodoListStore()
const newItem = ref('')

const handleAdd = () => {
    const trimmedItem = newItem.value.trim()
    if (trimmedItem !== '') {
        // Check for duplicates before adding
        if (todoListStore.items.some(item => item.name === trimmedItem) ) {
            alert('This activity already exists in the list!')
            return
        }   

        // Add new item to the Todo List
        todoListStore.addItem(trimmedItem)
        newItem.value = ''  //clear input after adding
    }
}

</script>


<template>
  <form class="input-container" @submit.prevent="handleAdd">
    <label class="sr-only" for="activity-name">Activity name</label>
    <input
      id="activity-name"
      v-model="newItem"
      placeholder="Add a family activity"
      class="todo-input"
    />
    <button type="submit" class="add-button">Add</button>
  </form>
</template>

<style scoped>
.input-container {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.45rem;
  border: 1px solid #e8decf;
  border-radius: 13px;
  background: #f8f5ed;
}

.todo-input {
  min-width: 0;
  flex: 1;
  padding: 0.65rem 0.65rem;
  border: 0;
  outline: 0;
  background: transparent;
  color: #34443a;
  font-size: 0.95rem;
}

.todo-input:focus {
  border-radius: 8px;
  box-shadow: 0 0 0 3px rgba(86, 126, 103, 0.16);
}

.add-button {
  padding: 0.65rem 0.85rem;
  border: 0;
  border-radius: 9px;
  background: #5e7d68;
  color: white;
  font-weight: 800;
  cursor: pointer;
}

.add-button:hover {
  background: #4d6d58;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>