const BASE_ITEMS = [
  {
    key: 'diary',
    url: '/pages/diary/index',
    labelKey: 'tabHome',
    icon: '/assets/icons/nav-home.png',
    iconActive: '/assets/icons/nav-home-active.png',
  },
  {
    key: 'wellbeing',
    url: '/pages/wellbeing/index',
    labelKey: 'tabExplore',
    icon: '/assets/icons/nav-explore.png',
    iconActive: '/assets/icons/nav-explore-active.png',
  },
  {
    key: 'insights',
    url: '/pages/insights/index',
    labelKey: 'tabJourney',
    icon: '/assets/icons/nav-journey.png',
    iconActive: '/assets/icons/nav-journey-active.png',
  },
  {
    key: 'profile',
    url: '/pages/profile/index',
    labelKey: 'tabProfile',
    icon: '/assets/icons/nav-profile.png',
    iconActive: '/assets/icons/nav-profile-active.png',
  },
]

function buildItems(nav: any) {
  return BASE_ITEMS.map((item) => ({
    ...item,
    label: (nav && nav[item.labelKey]) || item.labelKey,
  }))
}

Component({
  properties: {
    current: { type: String, value: 'diary' },
    tr: { type: Object, value: {} },
  },

  data: {
    items: buildItems({}),
  },

  observers: {
    tr(tr: any) {
      this.setData({ items: buildItems((tr && tr.nav) || {}) })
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
