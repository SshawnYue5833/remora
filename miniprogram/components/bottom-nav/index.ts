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
  const tabs = BASE_ITEMS.map((item) => ({
    ...item,
    type: 'tab',
    label: (nav && nav[item.labelKey]) || item.labelKey,
  }))
  return [...tabs.slice(0, 2), { key: '__new', type: 'plus', label: '' }, ...tabs.slice(2)]
}

Component({
  properties: {
    current: { type: String, value: 'diary' },
    tr: { type: Object, value: {} },
    newDate: { type: String, value: '' },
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

    onNew() {
      const date = this.data.newDate
      wx.navigateTo({ url: `/pages/editor/index${date ? `?date=${date}` : ''}` })
    },
  },
})
