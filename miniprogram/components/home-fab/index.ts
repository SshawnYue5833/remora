Component({
  properties: {
    label: { type: String, value: 'Home' },
  },

  methods: {
    goHome() {
      wx.reLaunch({
        url: '/pages/diary/index',
        fail: () => wx.redirectTo({ url: '/pages/diary/index' }),
      })
    },
  },
})
