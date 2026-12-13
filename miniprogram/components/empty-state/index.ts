Component({
  properties: {
    illustration: { type: String, value: '/assets/illustrations/empty-notebook.png' },
    title: { type: String, value: '' },
    body: { type: String, value: '' },
    actionLabel: { type: String, value: '' },
    tone: { type: String, value: 'rose' },
  },
  methods: {
    onAction() {
      this.triggerEvent('action')
    },
  },
})
