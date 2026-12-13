const BASE_ITEMS = [
  {
    key: 'diary',
    url: '/pages/diary/index',
    labelKey: 'diary',
    tone: 'rose',
    icon: '/assets/icons/nav-diary.png',
    iconActive: '/assets/icons/nav-diary-active.png',
  },
  {
    key: 'wellbeing',
    url: '/pages/wellbeing/index',
    labelKey: 'wellbeing',
    tone: 'green',
    icon: '/assets/icons/nav-wellbeing.png',
    iconActive: '/assets/icons/nav-wellbeing-active.png',
  },
  {
    key: 'insights',
    url: '/pages/insights/index',
    labelKey: 'insights',
    tone: 'orange',
    icon: '/assets/icons/nav-insights.png',
    iconActive: '/assets/icons/nav-insights-active.png',
  },
  {
    key: 'profile',
    url: '/pages/profile/index',
    labelKey: 'profile',
    tone: 'lavender',
    icon: '/assets/icons/nav-profile.png',
    iconActive: '/assets/icons/nav-profile-active.png',
  },
]

Component({
  properties: {
    current: { type: String, value: 'diary' },
    tr: { type: Object, value: {} },
  },

  data: {
    items: BASE_ITEMS.map((item) => ({ ...item, label: '' })),
  },

  observers: {
    tr(tr: any) {
      const nav = (tr && tr.nav) || {}
      this.setData({
        items: BASE_ITEMS.map((item) => ({
          ...item,
          label: nav[item.labelKey] || item.labelKey,
        })),
      })
    },
  },

  methods: {
    onTap(e: any) {
      const key = e.currentTarget.dataset.key
      if (!key || key === this.data.current) return
      const item = BASE_ITEMS.find((i) => i.key === key)
      if (!item) return
      // Tabs are roots: reLaunch keeps the nav bar free of a stray back arrow.
      wx.reLaunch({
        url: item.url,
        fail: () => wx.redirectTo({ url: item.url }),
      })
    },
  },
})
