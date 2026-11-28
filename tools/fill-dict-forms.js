// 给词库补齐词形变化：从 ECDICT（MIT）的 exchange 列生成 forms，
// 只补词库里还没有的键，已有的人工整理结果不覆盖。
// 词性不匹配的变化不加：名词才加复数，动词才加三单/过去式/过去分词/现在分词，
// 形容词/副词才加比较级/最高级。
//
// 用法：node tools/fill-dict-forms.js [--ecdict .local/dict/ecdict.csv]
const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const DIR = path.join(ROOT, 'cloud/analyzeArticle')
const FILES = ['cet', 'common', 'extra', 'curated', 'advanced', 'base-ecdict']

function argOf(name) {
  const at = process.argv.indexOf(name)
  return at >= 0 ? process.argv[at + 1] : ''
}

const CSV = argOf('--ecdict') || path.join(ROOT, '.local/dict/ecdict.csv')
if (!fs.existsSync(CSV)) {
  console.error(`找不到 ECDICT 词库：${CSV}`)
  process.exit(1)
}

function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 1 } else quoted = false
      } else field += ch
      continue
    }
    if (ch === '"') { quoted = true; continue }
    if (ch === ',') { row.push(field); field = ''; continue }
    if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; continue }
    if (ch === '\r') continue
    field += ch
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  return rows
}

const rows = parseCsv(fs.readFileSync(CSV, 'utf8'))
const header = rows[0]
const idx = {}
header.forEach((name, i) => { idx[name] = i })

// word → { plural, third, past, pp, ing, comp, sup }
const formsOf = new Map()
const KEYS = { s: 'plural', 3: 'third', p: 'past', d: 'pp', i: 'ing', r: 'comp', t: 'sup' }
for (let i = 1; i < rows.length; i += 1) {
  const word = String(rows[i][idx.word] || '').trim().toLowerCase()
  if (!word) continue
  const exchange = String(rows[i][idx.exchange] || '').trim()
  if (!exchange) continue
  const forms = {}
  exchange.split('/').forEach((pair) => {
    const at = pair.indexOf(':')
    if (at <= 0) return
    const target = KEYS[pair.slice(0, at).trim()]
    if (!target) return
    const value = pair.slice(at + 1).trim().toLowerCase()
    if (!value || value === word || value.indexOf(' ') >= 0 || !/^[a-z][a-z'-]*$/.test(value)) return
    if (!forms[target]) forms[target] = value
  })
  if (Object.keys(forms).length) formsOf.set(word, forms)
}

function posHas(meaning, pos) {
  const value = String((meaning && meaning.pos) || '')
  if (pos === 'v.') return /^(v|vt|vi)\./.test(value)
  return value.split('/').indexOf(pos) >= 0 || value.indexOf(pos) >= 0
}

let totalAdded = 0
const report = []
FILES.forEach((name) => {
  const file = path.join(DIR, `${name}.json`)
  const dict = require(file)
  let added = 0
  Object.keys(dict).forEach((word) => {
    const entry = dict[word]
    const source = formsOf.get(word)
    if (!entry || !source) return
    const meanings = Array.isArray(entry.meanings) ? entry.meanings : []
    const hasNoun = meanings.some((m) => posHas(m, 'n.'))
    const hasVerb = meanings.some((m) => posHas(m, 'v.'))
    const hasAdj = meanings.some((m) => posHas(m, 'adj.') || posHas(m, 'adv.'))
    const forms = Object.assign({}, entry.forms || {})
    let changed = false
    Object.keys(source).forEach((key) => {
      if (forms[key]) return
      if (key === 'plural' && !hasNoun) return
      if ((key === 'third' || key === 'past' || key === 'pp' || key === 'ing') && !hasVerb) return
      if ((key === 'comp' || key === 'sup') && !hasAdj) return
      forms[key] = source[key]
      changed = true
      added += 1
    })
    if (changed) entry.forms = forms
  })
  fs.writeFileSync(file, JSON.stringify(dict), 'utf8')
  totalAdded += added
  report.push(`${name}\t${added}`)
})

console.log('补词形变化：')
report.forEach((line) => console.log(line))
console.log('合计新增变化', totalAdded)
