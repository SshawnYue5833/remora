import { MOOD_IDS, MOOD_TONE } from '../../src/models/types'

Component({
  properties: {
    value: { type: String, value: '' },
    labels: { type: Object, value: {} },
    disabled: { type: Boolean, value: false },
  },

  data: {
    moods: MOOD_IDS.map((id) => ({
      id,
      tone: MOOD_TONE[id],
      icon: `/assets/moods/${id}.png`,
    })),
  },

  methods: {
    onPick(e: any) {
      if (this.data.disabled) return
      const id = e.currentTarget.dataset.id
      if (!id) return
      this.triggerEvent('change', { id })
    },
  },
})
