import { defineStore } from 'pinia'

export const useTodoListStore = defineStore('todoList', {
  state: () => ({
    items: []
  }),
  actions: {
    addItem(name, count = 0) {
      const existingItem = this.items.find(item => item.name === name)
      if (existingItem) {
        existingItem.count = count
        return
      }
      this.items.push({ name, count })
    },
    deleteItem(index) {
      this.items.splice(index, 1)
    },
    deleteItemByName(name) {
      const index = this.items.findIndex(item => item.name === name)
      if (index !== -1) {
        this.items.splice(index, 1)
      }
    },
    setItemCount(name, count) {
      const item = this.items.find(item => item.name === name)
      if (item) item.count = count
    },
    hasItem(name) {
      return this.items.some(item => item.name === name)
    }
  }
})     