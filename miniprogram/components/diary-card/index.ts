Component({
  properties: {
    entry: { type: Object, value: {} },
    tr: { type: Object, value: {} },
  },
  methods: {
    onOpen() {
      this.triggerEvent('open', { id: this.data.entry && this.data.entry.id })
    },
  },
})
