import { authService } from '../../src/services/auth'
import { dict, setNavigationTitle } from '../../src/i18n/index'
import { confirmDanger, toastKey } from '../../src/utils/ui'

interface Point { x: number; y: number }
interface Stroke { color: string; points: Point[] }

const COLORS = ['#292B36', '#C95677', '#2F839B', '#4F7F3B', '#6D4F99']

Page({
  data: {
    tr: {} as any,
    colors: COLORS,
    selectedColor: COLORS[0],
    hasInk: false,
  },

  onLoad() {
    const user = authService.currentUser()
    if (!user) {
      wx.reLaunch({ url: '/pages/welcome/index' })
      return
    }
    this.setData({ tr: dict() })
    setNavigationTitle('editor.handwritingTitle')
  },

  onReady() {
    this.initCanvas()
  },

  initCanvas() {
    const query = wx.createSelectorQuery()
    query.select('#pad').boundingClientRect((rect: any) => {
      if (!rect || !rect.width) return
      this._w = rect.width
      this._h = rect.height
      this._rect = rect
      this.ctx = wx.createCanvasContext('pad', this)
      this.strokes = []
      this.redrawAll()
    }).exec()
  },

  pickColor(e: any) {
    const color = e.currentTarget.dataset.color
    if (color) this.setData({ selectedColor: color })
  },

  pointFrom(e: any): Point {
    const touch = e.touches && e.touches[0] ? e.touches[0] : e.changedTouches[0]
    const rect = this._rect || { left: 0, top: 0 }
    const x = touch.x !== undefined ? touch.x : touch.clientX - rect.left
    const y = touch.y !== undefined ? touch.y : touch.clientY - rect.top
    return { x, y }
  },

  onStart(e: any) {
    if (!this.ctx) return
    const point = this.pointFrom(e)
    const stroke: Stroke = { color: this.data.selectedColor, points: [point] }
    this.strokes.push(stroke)
    if (!this.data.hasInk) this.setData({ hasInk: true })
    const ctx = this.ctx
    ctx.setFillStyle(stroke.color)
    ctx.beginPath()
    ctx.arc(point.x, point.y, 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.draw(true)
  },

  onMove(e: any) {
    if (!this.ctx || !this.strokes || !this.strokes.length) return
    const point = this.pointFrom(e)
    const stroke = this.strokes[this.strokes.length - 1]
    const previous = stroke.points[stroke.points.length - 1]
    if (Math.abs(point.x - previous.x) < 0.8 && Math.abs(point.y - previous.y) < 0.8) return
    stroke.points.push(point)
    const ctx = this.ctx
    ctx.setStrokeStyle(stroke.color)
    ctx.setLineWidth(4)
    ctx.setLineCap('round')
    ctx.setLineJoin('round')
    ctx.beginPath()
    ctx.moveTo(previous.x, previous.y)
    ctx.lineTo(point.x, point.y)
    ctx.stroke()
    ctx.draw(true)
  },

  onEnd() {},

  undo() {
    if (!this.strokes || !this.strokes.length) return
    this.strokes.pop()
    this.redrawAll()
  },

  clear() {
    const tr = this.data.tr
    confirmDanger(
      tr.editor.handwriting.clearTitle,
      tr.editor.handwriting.clearBody,
      tr.editor.handwriting.clear,
    ).then((ok) => {
      if (!ok) return
      this.strokes = []
      this.redrawAll()
    })
  },

  redrawAll() {
    if (!this.ctx) return
    const ctx = this.ctx
    const w = this._w || 300
    const h = this._h || 400
    ctx.setFillStyle('#FFFDF8')
    ctx.fillRect(0, 0, w, h)

    ctx.setStrokeStyle('#E7EEF1')
    ctx.setLineWidth(1)
    for (let y = 52; y < h; y += 44) {
      ctx.beginPath()
      ctx.moveTo(24, y)
      ctx.lineTo(w - 20, y)
      ctx.stroke()
    }
    if (w > 300) {
      ctx.setStrokeStyle('#F3D9E0')
      ctx.beginPath()
      ctx.moveTo(46, 0)
      ctx.lineTo(46, h)
      ctx.stroke()
    }

    ;(this.strokes || []).forEach((stroke: Stroke) => {
      if (!stroke.points.length) return
      ctx.setStrokeStyle(stroke.color)
      ctx.setLineWidth(4)
      ctx.setLineCap('round')
      ctx.setLineJoin('round')
      ctx.beginPath()
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y)
      for (let i = 1; i < stroke.points.length; i += 1) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y)
      }
      if (stroke.points.length === 1) {
        ctx.lineTo(stroke.points[0].x + 0.1, stroke.points[0].y + 0.1)
      }
      ctx.stroke()
    })
    ctx.draw()
    if (!this.strokes || !this.strokes.length) {
      if (this.data.hasInk) this.setData({ hasInk: false })
    } else if (!this.data.hasInk) {
      this.setData({ hasInk: true })
    }
  },

  save() {
    if (!this.data.hasInk) {
      toastKey('editor.handwriting.empty')
      return
    }
    const w = this._w || 300
    const h = this._h || 400
    wx.canvasToTempFilePath({
      canvasId: 'pad',
      x: 0,
      y: 0,
      width: w,
      height: h,
      destWidth: Math.round(w * 2),
      destHeight: Math.round(h * 2),
      fileType: 'png',
      success: (res: any) => {
        const channel = this.getOpenerEventChannel ? this.getOpenerEventChannel() : null
        if (channel && channel.emit) channel.emit('saved', { path: res.tempFilePath })
        toastKey('editor.handwriting.saved')
        setTimeout(() => {
          wx.navigateBack({
            delta: 1,
            fail: () => wx.reLaunch({ url: '/pages/diary/index' }),
          })
        }, 300)
      },
      fail: () => toastKey('errors.generic'),
    })
  },
})
