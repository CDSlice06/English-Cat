// 真题作文手账：按年份刷四六级真题作文，自己搭提纲；高分句式可勾选背。
// 只做「题目 + 提纲 + 句式」，不接 AI 批改，也不做拍照识别。
const { essays, patterns, note } = require('../../content/writingSets')

const KEY = 'writingHandbook.v1'
const LEVELS = ['全部', '四级', '六级']
const CATS = ['全部', '开头', '观点', '原因', '举例', '对比让步', '建议', '结尾', '过渡', '高级结构']

// 年份从新到旧，默认 2026
const YEARS = ['全部年份'].concat(
  Array.from(new Set(essays.map((item) => item.date.split('.')[0]))).sort().reverse()
)

function issueOf(item) {
  return item.date + (item.setLabel ? ' · ' + item.setLabel : '')
}

Page({
  data: {
    tab: 'bank',
    tabs: [
      { key: 'bank', label: '真题作文' },
      { key: 'patterns', label: '高分句式' }
    ],
    note,
    totalEssays: essays.length,
    levels: LEVELS,
    level: '全部',
    years: YEARS,
    yearIndex: 0,
    keyword: '',
    bankList: [],
    bankCount: '',
    expandedId: '',
    catList: CATS,
    cat: '全部',
    onlyPicked: false,
    patterns: [],
    patternCount: '',
    pickedCount: 0,
    totalPatterns: patterns.length
  },

  onLoad() {
    this.picked = {}
    this.shownSample = {}
    try {
      const saved = wx.getStorageSync(KEY)
      if (saved && saved.picked && typeof saved.picked === 'object') this.picked = saved.picked
    } catch (error) {
      this.picked = {}
    }
    this.buildBank()
    this.buildPatterns()
  },

  // 勾选只存本地：换设备不合并，避免和翻译手账的云端进度互相覆盖
  savePicked() {
    try {
      wx.setStorageSync(KEY, { picked: this.picked })
    } catch (error) {
      // 本地存储满了不影响当前页面继续操作
    }
  },

  switchTab(event) {
    const tab = event.currentTarget.dataset.key
    if (tab === this.data.tab) return
    this.setData({ tab })
  },

  setLevel(event) {
    const level = event.currentTarget.dataset.level
    if (level === this.data.level) return
    this.setData({ level }, () => this.buildBank())
  },

  setYear(event) {
    const yearIndex = Number(event.detail.value)
    this.setData({ yearIndex }, () => this.buildBank())
  },

  onSearch(event) {
    this.setData({ keyword: event.detail.value }, () => this.buildBank())
  },

  clearSearch() {
    this.setData({ keyword: '' }, () => this.buildBank())
  },

  toggleCard(event) {
    const id = event.currentTarget.dataset.id
    const expandedId = this.data.expandedId === id ? '' : id
    this.setData({ expandedId }, () => this.buildBank())
  },

  // 范文默认遮住，和真题翻译手册一样点开再看
  toggleSample(event) {
    const id = event.currentTarget.dataset.id
    if (!id) return
    this.shownSample[id] = !this.shownSample[id]
    this.buildBank()
  },

  buildBank() {
    const { level, keyword } = this.data
    const year = this.data.years[this.data.yearIndex] || '全部年份'
    const query = String(keyword || '').trim().toLowerCase()
    const list = essays
      .filter((item) => level === '全部' || item.level === level)
      .filter((item) => year === '全部年份' || item.date.indexOf(year) === 0)
      .filter((item) => {
        if (!query) return true
        const hay = (item.topic + ' ' + item.zh + ' ' + item.prompt + ' ' + item.type).toLowerCase()
        return hay.indexOf(query) >= 0
      })
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (a.level === '四级' ? -1 : 1)))
      .map((item) => Object.assign({}, item, {
        issue: issueOf(item),
        expanded: item.id === this.data.expandedId,
        toggleLabel: item.id === this.data.expandedId ? '收起' : '展开',
        sampleRevealed: !!this.shownSample[item.id]
      }))
    this.setData({
      bankList: list,
      bankCount: list.length ? '共 ' + list.length + ' 道题' : ''
    })
  },

  pickCat(event) {
    const cat = event.currentTarget.dataset.cat
    if (cat === this.data.cat) return
    this.setData({ cat }, () => this.buildPatterns())
  },

  toggleOnlyPicked() {
    this.setData({ onlyPicked: !this.data.onlyPicked }, () => this.buildPatterns())
  },

  togglePick(event) {
    const id = event.currentTarget.dataset.id
    if (this.picked[id]) delete this.picked[id]
    else this.picked[id] = Date.now()
    this.savePicked()
    this.buildPatterns()
  },

  buildPatterns() {
    const { cat, onlyPicked } = this.data
    const list = patterns
      .filter((item) => cat === '全部' || item.cat === cat)
      .filter((item) => !onlyPicked || this.picked[item.id])
      .map((item) => Object.assign({}, item, {
        picked: !!this.picked[item.id],
        pickLabel: this.picked[item.id] ? '已选背' : '+ 背诵'
      }))
    this.setData({
      patterns: list,
      patternCount: list.length,
      pickedCount: Object.keys(this.picked).length
    })
  }
})
