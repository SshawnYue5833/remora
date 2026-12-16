import {
  addDays, dateKey, monthGrid, monthLabel, parseKey, weekKeys, weekdayLabel,
} from '../../src/utils/date'

const WEEK_HEAD: Record<string, string[]> = {
  'zh-CN': ['一', '二', '三', '四', '五', '六', '日'],
  en: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
}

const headCells = (lang: string, activeIdx: number) =>
  (WEEK_HEAD[lang] || WEEK_HEAD.en).map((label, i) => ({ label, active: i === activeIdx }))

Component({
  properties: {
    selectedDate: { type: String, value: '' },
    entryDates: { type: Array, value: [] },
    lang: { type: String, value: 'zh-CN' },
    tr: { type: Object, value: {} },
  },

  data: {
    viewDate: '',
    weekDays: [] as any[],
    monthCells: [] as any[],
    monthTitle: '',
    monthTitleUpper: '',
    weekHead: headCells('en', -1),
    expanded: false,
  },

  observers: {
    'selectedDate, entryDates, lang'() {
      if (this._ready) this.syncFromProps()
    },
  },

  lifetimes: {
    attached() {
      this._ready = true
      this.syncFromProps()
    },
  },

  methods: {
    syncFromProps() {
      const selected = this.data.selectedDate || dateKey()
      this.setData({ viewDate: selected })
      this.rebuild(selected)
    },

    rebuild(viewDateOverride?: string) {
      const viewDate = viewDateOverride || this.data.viewDate || this.data.selectedDate || dateKey()
      const selected = this.data.selectedDate
      const lang = this.data.lang
      const entrySet: Record<string, boolean> = {}
      ;(this.data.entryDates || []).forEach((key: string) => { entrySet[key] = true })
      const today = dateKey()

      const weekDays = weekKeys(viewDate).map((key) => ({
        key,
        dow: weekdayLabel(key, lang),
        day: parseKey(key).getDate(),
        selected: key === selected,
        today: key === today,
        hasEntries: !!entrySet[key],
      }))

      const monthCells = monthGrid(viewDate).map((cell) => ({
        ...cell,
        selected: cell.key === selected,
        hasEntries: !!entrySet[cell.key],
      }))

      const monthText = monthLabel(viewDate, lang)
      this.setData({
        weekDays,
        monthCells,
        weekHead: headCells(lang, (parseKey(selected || today).getDay() + 6) % 7),
        monthTitle: monthText,
        monthTitleUpper: lang === 'zh-CN' ? monthText : monthText.toUpperCase(),
      })
    },

    onPick(e: any) {
      const key = e.currentTarget.dataset.key
      if (!key) return
      this.setData({ viewDate: key })
      this.rebuild(key)
      this.triggerEvent('select', { date: key })
    },

    onPrev() {
      if (this.data.expanded) this.shiftMonth(-1)
      else this.shiftWeek(-7)
    },

    onNext() {
      if (this.data.expanded) this.shiftMonth(1)
      else this.shiftWeek(7)
    },

    shiftWeek(days: number) {
      const viewDate = addDays(this.data.viewDate, days)
      this.setData({ viewDate })
      this.rebuild(viewDate)
    },

    shiftMonth(months: number) {
      const date = parseKey(this.data.viewDate)
      date.setDate(1)
      date.setMonth(date.getMonth() + months)
      const viewDate = dateKey(date)
      this.setData({ viewDate })
      this.rebuild(viewDate)
    },

    onToday() {
      const today = dateKey()
      this.setData({ viewDate: today })
      this.rebuild(today)
      this.triggerEvent('select', { date: today })
    },

    toggle() {
      const expanded = !this.data.expanded
      this.setData({ expanded })
      this.triggerEvent('expand', { expanded })
    },

    onTouchStart(e: any) {
      this._touchX = e.touches && e.touches[0] ? e.touches[0].clientX : 0
    },

    onTouchEnd(e: any) {
      const endX = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : 0
      const delta = endX - (this._touchX || endX)
      if (Math.abs(delta) < 50) return
      this.shiftWeek(delta > 0 ? -7 : 7)
    },
  },
})
