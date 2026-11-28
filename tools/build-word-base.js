// 生成 cloud/analyzeArticle/base-ecdict.json：ECDICT 全量补充词库。
// 数据来源：ECDICT（https://github.com/skywind3000/ECDICT，MIT 协议）的 ecdict.csv。
// 目的：cet/common/extra/curated 只手收了 1.7 万个词，正文和手动查词里大量正常英文词
// （twit / abattoir / nanostructure 这类）查不到。这里把 ECDICT 里「真正的词条」补齐，
// 已有的高质量词条一律不覆盖，只补缺失。
//
// 过滤口径（宁可少收，也不收错）：
// - 只收小写单词（排除专有名词、缩写、带空格词组），允许一个连字符或 o'clock 式撇号
// - 必须有中文释义，且至少有一条带词性前缀（n. / vt. / adj. …）的释义
// - 排除变形词（translation 里写「…的复数 / 过去式 / 分词 / 第三人称单数」，
//   或 exchange 里带 0: 说明它是某个原形的变化形式）：变形由词形还原处理，不能单独成词条
// - 排除只有 [网络]/[医]/[化] 这类专业标记、或只作人名的条目
//
// 用法：node tools/build-word-base.js [--ecdict .local/dict/ecdict.csv] [--max-rank 60000]
//      [--out cloud/analyzeArticle/base-ecdict.json] [--ext-out cloud/analyzeArticle/base-ecdict-ext.json]
// 指定 --ext-out 后，没有词频/考试标签/词形变化的生僻词写入扩展库（紧凑格式），
// 运行期查不到词时才懒加载，保证生僻词也能查到，又不拖慢冷启动和联想
const fs = require('fs')
const path = require('path')
const ROOT = path.join(__dirname, '..')

function argOf(name) {
  const at = process.argv.indexOf(name)
  return at >= 0 ? process.argv[at + 1] : ''
}

const CSV = argOf('--ecdict') || path.join(ROOT, '.local/dict/ecdict.csv')
const OUT = argOf('--out') || path.join(ROOT, 'cloud/analyzeArticle/base-ecdict.json')
// 生僻词扩展库：没有任何词频/考试标签/词形变化的词单独放一份，
// 运行期查不到词时才懒加载，既不拖慢冷启动，也保证生僻词能查到
const EXT_OUT = argOf('--ext-out')
// 语料词频门槛：bnc / frq 都在 6 万以后、又没有任何考试标签和词形变化的词，
// 多为生僻旧词和专业术语，收进来只会污染联想和中文反查
const MAX_RANK = Number(argOf('--max-rank')) || 60000
// 只有 [医]/[化]/[计] 这类专业释义的词，语料里常见（rejuvenation / anthropogenic）
// 就保留；超过这个门槛的生僻术语仍然不收，避免词库被专业词淹没
const BRACKET_MAX_RANK = 25000

if (!fs.existsSync(CSV)) {
  console.error(`找不到 ECDICT 词库：${CSV}。请先下载 ecdict.csv 或用 --ecdict 指定路径`)
  process.exit(1)
}

// ---------- CSV 解析 ----------
// ECDICT 的释义字段里用字面量 \n 分行（不是真换行），字段内逗号用双引号包裹，
// 引号内的双引号写成 ""。这里按 RFC4180 处理，顺带兼容真正的换行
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
    if (ch === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
      continue
    }
    if (ch === '\r') continue
    field += ch
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  return rows
}

// ---------- 已有词库 ----------
function existingWords() {
  const order = ['cet', 'common', 'extra', 'curated', 'advanced', 'senses']
  const set = new Set()
  order.forEach((name) => {
    const dict = require(path.join(ROOT, 'cloud/analyzeArticle', `${name}.json`))
    Object.keys(dict).forEach((word) => set.add(word))
  })
  return set
}

// ---------- 释义解析 ----------
const POS_TOKENS = new Set(['n', 'v', 'vt', 'vi', 'adj', 'a', 'adv', 'ad', 'prep', 'conj', 'pron',
  'num', 'art', 'int', 'interj', 'aux', 'abbr', 'phr', 'suf', 'pref', 'comb', 'modal'])
const POS_NORMAL = {
  n: 'n.', v: 'v.', vt: 'v.', vi: 'v.', adj: 'adj.', a: 'adj.', adv: 'adv.', ad: 'adv.',
  prep: 'prep.', conj: 'conj.', pron: 'pron.', num: 'num.', art: 'art.', int: 'int.',
  interj: 'int.', aux: 'aux.', abbr: 'abbr.', phr: 'phr.', suf: 'suf.', pref: 'pref.',
  comb: 'comb.', modal: 'modal.'
}

// 词性前缀：n. / vt., vi. / adj. 之后跟释义正文
const POS_PREFIX = /^([a-z]+(?:\s*[,，]\s*[a-z]+)*)\.\s*(.+)$/i

function parsePosPrefix(line) {
  const match = POS_PREFIX.exec(line)
  if (!match) return null
  const tokens = match[1].split(/[,，]/).map((token) => token.trim().toLowerCase()).filter(Boolean)
  if (!tokens.length || tokens.some((token) => !POS_TOKENS.has(token))) return null
  const pos = Array.from(new Set(tokens.map((token) => POS_NORMAL[token])))
  return { pos, def: match[2].trim() }
}

// 语体/地域标签（<口> <美> <英方> …）去掉；<圣经> <可兰经> 是释义的一部分，只脱尖括号
const REGISTER_TAG = /^(?:主英|英方|英俚|英口|英|美俚|美口|美|俚|口|古|贬|褒|方|非正|非规范|苏格兰|主苏格兰|苏|澳俚|澳|新西兰|加拿大|粗|旧|罕|正|谑|喻|诗|儿|西|日|德|意|俄|阿|印|法|主美)$/

function stripAngleTags(text) {
  return String(text)
    .replace(/<<([^<>]*)>>/g, '$1')
    .replace(/<([^<>]*)>/g, (match, inner) => {
      const tag = String(inner || '').trim()
      return REGISTER_TAG.test(tag) || tag.indexOf('、') >= 0 ? '' : tag
    })
}

function cleanDef(text) {
  let value = stripAngleTags(text)
    // 人名/地名括注（Aaron)人名；(西)埃斯库埃拉）不是词义
    .replace(/[(（][^()（）]*人名[^()（）]*[)）]/g, '')
    .replace(/[(（][^()（）]*地名[^()（）]*[)）]/g, '')
    .replace(/[(（][^()（）]*的(?:复数|过去式|过去分词|现在分词|第三人称单数)[^()（）]*[)）]/g, '')
    // 词形说明括注与说明本身（abaculus的变形 / acrobatic（杂技的）的变形）不是词义
    .replace(/[(（][^()（）]*的变形[^()（）]*[)）]/g, '')
    .replace(/[A-Za-z'’\-][A-Za-z'’\-\s]*(?:[（(][^()（）]*[)）])?\s*的变形/g, '')
    // 释义里夹杂的词性标签（adv. , adj. 刮着风）
    .replace(/(^|[,，、;；\s])(?:n|v|vt|vi|adj|adv|prep|conj|pron|det|art|int|interj|aux|abbr)\.\s*/gi, '$1')
    .replace(/^[,，、;；\s]+/, '')
    // 释义中间夹带的专业标签（n. [化] 化合）与没闭合的残片
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\[[^\]]*$/g, '')
    // 英式拼写交叉引用（=account → 同 account）
    .replace(/^[=＝]\s*/, '同 ')
    .replace(/\s+/g, ' ')
    .replace(/^[=:：\s&＆]+/, '')
    .replace(/[：:；;、\s]+$/, '')
    .trim()
  // 部分词条的释义里又套了一层词性前缀（vt., vi. vi. (使)挥发），去掉重复的那层
  for (let i = 0; i < 2; i += 1) {
    const nested = POS_PREFIX.exec(value)
    if (!nested) break
    const tokens = nested[1].split(/[,，]/).map((token) => token.trim().toLowerCase())
    if (tokens.some((token) => !POS_TOKENS.has(token))) break
    value = nested[2].trim()
  }
  return value.replace(/^[&＆\s]+/, '').replace(/[：:；;、\s]+$/, '').trim()
}

// 音标清洗：ECDICT 少数音标带反斜杠、^ 等转义残渣，只保留国际音标常用字符
const PHONETIC_OK = /[^a-zæɑɒɔəәɜɛɪʊʌʃʒθðŋɡˈˌː'()\-,;. ]/gi

function cleanPhonetic(text) {
  const value = String(text || '')
    .replace(/^\/|\/$/g, '')
    .split(';')[0]
    .replace(PHONETIC_OK, '')
    .replace(/\s+/g, ' ')
    .trim()
  return value.slice(0, 48)
}

// 变形词标记：这类条目是别的词的屈折形式，交给词形还原处理
const INFLECTION = /的(复数|过去式|过去分词|现在分词|第三人称单数|比较级|最高级)|(复数|过去式|过去分词|现在分词|第三人称单数|比较级|最高级)形式|名词复数|动词第三人称单数|的变形/

// ECDICT 的 definition 列带 WordNet 词性（n. / v. / a. / s. / r.），
// 释义没写词性时用它做优先依据，比按词尾猜可靠
const DEF_POS = { n: 'n.', v: 'v.', a: 'adj.', s: 'adj.', r: 'adv.' }

function definitionPos(definition) {
  const set = new Set()
  String(definition || '').split(/\\n|\n/).forEach((line) => {
    const match = line.trim().match(/^([a-z])\.\s+/)
    if (match && DEF_POS[match[1]]) set.add(DEF_POS[match[1]])
  })
  return set
}

// ECDICT 的专业释义常常不写词性（[医] 回春, 返老还童），按词尾和释义猜一个。
// bracketed 表示这条来自 [医]/[化]/[机] 这类专业标记、整行没有词性，
// 这种术语绝大多数是名词，不能因为词尾是 -ing / -ed 就当成形容词
function guessPos(word, def, bracketed, defPos) {
  // -ly 副词：WordNet 词性只标了副词时直接采用，不能因为释义写「动态的」就收成形容词
  if (/ly$/.test(word) && defPos && defPos.size === 1 && defPos.has('adv.')) return 'adv.'
  if (/的$/.test(def)) return 'adj.'
  if (/^(使|把|对|进行|做)/.test(def)) return 'v.'
  // 释义以「…地 / …上 / …然」结尾的是副词
  if (/ly$/.test(word) && /(地|然|上)$/.test(def)) return 'adv.'
  // 有唯一 WordNet 词性时以它为准
  if (defPos && defPos.size === 1) return Array.from(defPos)[0]
  if (bracketed) return 'n.'
  if (/(tion|sion|ment|ness|ity|ism|ship|ance|ence|hood|dom|ure)$/.test(word)) return 'n.'
  if (/(ic|ical|al|ous|ive|able|ible|less|ful|ish|ary|ent|ant)$/.test(word)) return 'adj.'
  return 'n.'
}

// 同词性多条释义合并成一行，保持和现有词库一致的「；」分隔
// allowBracket：允许 [医]/[化]/[计] 这类专业释义，去掉方括号标记后保留中文
function parseMeanings(translation, allowBracket, word, defPos) {
  const lines = String(translation || '').split(/\\n|\n/)
  const byPos = new Map()
  let inflected = false
  lines.forEach((raw) => {
    let line = raw.trim()
    if (!line) return
    let bracketed = false
    // 专业/网络标记行（[网络] [医] [化] …）默认不作通用释义；
    // 打开 allowBracket 后去掉标记，只留后面的中文
    if (line.charAt(0) === '[') {
      if (!allowBracket) return
      bracketed = true
      line = line.replace(/^\[[^\]]*\]\s*/, '').trim()
      if (!line) return
    }
    // 人名/地名行（(Roelof)人名；(荷、南非)鲁洛夫）不是词义
    if (/人名|地名/.test(line)) return
    if (INFLECTION.test(line)) { inflected = true; return }
    const parsed = parsePosPrefix(line)
    if (!parsed) {
      // ECDICT 有些词条只在 translation 列写中文、不写词性（genomics → 基因组学），
      // 专业释义也常不写词性（[医] 回春, 返老还童）。整行以中文开头才收，
      // 避免把英文句子、短语当成释义；词性按词尾和释义猜一个
      const def = cleanDef(line)
      if (!def || !/[\u4e00-\u9fa5]/.test(def)) return
      if (!bracketed && !/^[\u4e00-\u9fa5]/.test(def)) return
      const pos = guessPos(word, def, bracketed, defPos)
      const list = byPos.get(pos) || []
      if (!list.some((item) => item.indexOf(def) >= 0 || def.indexOf(item) >= 0)) list.push(def)
      byPos.set(pos, list)
      return
    }
    const def = cleanDef(parsed.def)
    if (!def || !/[\u4e00-\u9fff]/.test(def)) return
    parsed.pos.forEach((pos) => {
      const list = byPos.get(pos) || []
      if (!list.some((item) => item.indexOf(def) >= 0 || def.indexOf(item) >= 0)) list.push(def)
      byPos.set(pos, list)
    })
  })
  const meanings = []
  byPos.forEach((defs, pos) => {
    const def = defs.join('；').slice(0, 80)
    meanings.push({ pos, def })
  })
  return { meanings, inflected }
}

// ---------- 词形变化 ----------
const EXCHANGE_KEYS = { s: 'plural', 3: 'third', p: 'past', d: 'pp', i: 'ing', r: 'comp', t: 'sup' }

function parseForms(exchange, hasNoun, hasVerb, hasAdj) {
  const forms = {}
  String(exchange || '').split('/').forEach((pair) => {
    const at = pair.indexOf(':')
    if (at <= 0) return
    const key = pair.slice(0, at).trim()
    const value = pair.slice(at + 1).trim().toLowerCase()
    if (!value || value.indexOf(' ') >= 0 || !/^[a-z'-]+$/.test(value)) return
    const target = EXCHANGE_KEYS[key]
    if (!target) return
    // s 对名词是复数、对动词也可能是第三人称；3 只给动词
    if (target === 'plural' && !hasNoun && hasVerb) return
    if (target === 'third' && !hasVerb) return
    if ((target === 'past' || target === 'pp' || target === 'ing') && !hasVerb) return
    if ((target === 'comp' || target === 'sup') && !hasAdj) return
    if (!forms[target]) forms[target] = value
  })
  return forms
}

// 单词形态：小写字母，最多一个连字符（两边各至少 3 个字母），或 o'clock 式撇号
function wordOk(word) {
  if (!/^[a-z][a-z'-]*$/.test(word)) return false
  if (word.length < 3 || word.length > 24) return false
  if (/(.)\1\1/.test(word)) return false
  if (!/[aeiouy]/.test(word)) return false
  if (word.indexOf('-') >= 0) {
    if ((word.match(/-/g) || []).length > 1) return false
    const parts = word.split('-')
    if (parts.length !== 2 || parts[0].length < 3 || parts[1].length < 3) return false
  }
  if (word.indexOf("'") >= 0 && !/^[a-z]+'[a-z]+$/.test(word)) return false
  return true
}

// ECDICT 收词偏传统，这些近十年才进入外刊的网络/社会议题词它还没有。
// 词条少、都可核对，直接内置；已有词库覆盖的词不会重复添加
const MODERN_WORDS = {
  unfollow: { ph: 'ˌʌnˈfɒləʊ', meanings: [{ pos: 'v.', def: '取消关注（社交媒体账号）' }] },
  crowdsourcing: { ph: 'ˈkraʊdsɔːsɪŋ', meanings: [{ pos: 'n.', def: '众包（把任务公开征集、交由大众完成）' }] },
  crowdsource: { ph: 'ˈkraʊdsɔːs', meanings: [{ pos: 'v.', def: '众包，向大众征集（方案、资金等）' }] },
  netizen: { ph: 'ˈnetɪzn', meanings: [{ pos: 'n.', def: '网民' }] },
  selfie: { ph: 'ˈselfi', meanings: [{ pos: 'n.', def: '自拍照' }] },
  vlog: { ph: 'vlɒɡ', meanings: [{ pos: 'n.', def: '视频博客，视频日志' }, { pos: 'v.', def: '拍摄并发布视频博客' }] },
  vlogger: { ph: 'ˈvlɒɡə', meanings: [{ pos: 'n.', def: '视频博主' }] },
  upcycling: { ph: 'ˌʌpˈsaɪklɪŋ', meanings: [{ pos: 'n.', def: '升级再造（把废弃物改造成价值更高的新品）' }] },
  'fact-check': { ph: '', meanings: [{ pos: 'v.', def: '核查（报道、言论的）事实' }, { pos: 'n.', def: '事实核查' }] },
  retweet: { ph: 'ˌriːˈtwiːt', meanings: [{ pos: 'v.', def: '转发（他人的推文）' }, { pos: 'n.', def: '转发的内容' }] },
  phishing: { ph: 'ˈfɪʃɪŋ', meanings: [{ pos: 'n.', def: '网络钓鱼（骗取账号、密码的欺诈手段）' }] },
  ransomware: { ph: 'ˈrænsəmweə', meanings: [{ pos: 'n.', def: '勒索软件' }] },
  greenwashing: { ph: 'ˈɡriːnwɒʃɪŋ', meanings: [{ pos: 'n.', def: '漂绿（以虚假宣传标榜环保）' }] },
  unboxing: { ph: 'ʌnˈbɒksɪŋ', meanings: [{ pos: 'n.', def: '开箱（展示新产品的视频）' }] },
  performative: { ph: 'pəˈfɔːmətɪv', meanings: [{ pos: 'adj.', def: '表演性的，做给人看的（而非真心实意）' }] },
  wellness: { ph: 'ˈwelnəs', meanings: [{ pos: 'n.', def: '健康，养生（尤指通过生活方式维护身心健康）' }] },
  staycation: { ph: 'steɪˈkeɪʃn', meanings: [{ pos: 'n.', def: '居家度假，本地度假' }] },
  intersectionality: { ph: 'ˌɪntəsekʃəˈnæləti', meanings: [{ pos: 'n.', def: '交叉性（多重身份带来的歧视叠加）' }] },
  nanoplastic: { ph: 'ˈnænəʊplæstɪk', meanings: [{ pos: 'n.', def: '纳米塑料（粒径极小的塑料颗粒）' }] },
  nanoplastics: { ph: 'ˈnænəʊplæstɪks', meanings: [{ pos: 'n.', def: '纳米塑料（复数，常指环境中的微塑料污染）' }] },
  superspreader: { ph: 'ˈsuːpəspredə', meanings: [{ pos: 'n.', def: '超级传播者（传染性极强的人）' }] },
  mansplaining: { ph: 'ˈmænspleɪnɪŋ', meanings: [{ pos: 'n.', def: '男性说教（男性居高临下地向女性解释）' }] },
  onshoring: { ph: 'ˌɒnˈʃɔːrɪŋ', meanings: [{ pos: 'n.', def: '回流本土（把生产迁回本国）' }] },
  smartmeter: { ph: 'ˈsmɑːtmiːtə', meanings: [{ pos: 'n.', def: '智能电表' }] },
  megadrought: { ph: 'ˈmeɡədraʊt', meanings: [{ pos: 'n.', def: '特大干旱，长期严重干旱' }] },
  ecoanxiety: { ph: 'ˈiːkəʊæŋzaɪəti', meanings: [{ pos: 'n.', def: '生态焦虑（对环境和气候危机的持续担忧）' }] },
  solastalgia: { ph: 'ˌsɒləˈstældʒə', meanings: [{ pos: 'n.', def: '环境怀旧痛（家园环境被破坏带来的失落感）' }] },
  doomscrolling: { ph: 'ˈduːmskrəʊlɪŋ', meanings: [{ pos: 'n.', def: '末日刷屏（停不下来地刷负面新闻）' }] },
  gaslighting: { ph: 'ˈɡæslaɪtɪŋ', meanings: [{ pos: 'n.', def: '煤气灯效应，情感操控（让人怀疑自己的记忆和判断）' }] },
  deepfake: { ph: 'ˈdiːpfeɪk', meanings: [{ pos: 'n.', def: '深度伪造（用 AI 合成的逼真音视频）' }] }
}

// ---------- 主流程 ----------
;(() => {
  const existing = existingWords()
  const rows = parseCsv(fs.readFileSync(CSV, 'utf8'))
  const header = rows[0]
  const idx = {}
  header.forEach((name, i) => { idx[name] = i })

  const out = {}
  const extOut = {}
  // 所有 ECDICT 词头：判断 exchange 里的 0: 指向的真原形是否存在
  const ecdictWords = new Set()
  for (let i = 1; i < rows.length; i += 1) {
    const value = String(rows[i][idx.word] || '').trim().toLowerCase()
    if (value) ecdictWords.add(value)
  }
  let total = 0
  let skippedExisting = 0
  let skippedInflected = 0
  let skippedNoMeaning = 0
  let skippedLowValue = 0
  let skippedName = 0

  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i]
    const word = String(row[idx.word] || '').trim()
    if (!wordOk(word)) continue
    if (existing.has(word)) { skippedExisting += 1; continue }
    total += 1

    const translation = row[idx.translation] || ''
    if (!/[\u4e00-\u9fff]/.test(translation)) continue
    // 只作人名的条目：释义里出现人名且去掉括注后没有别的中文
    const translationNoName = translation.replace(/[(（][^()（）]*(人名|地名)[^()（）]*[)）]/g, '')
    if (/人名/.test(translation) && !/[\u4e00-\u9fff]/.test(cleanDef(translationNoName))) { skippedName += 1; continue }

    const exchange = String(row[idx.exchange] || '').trim()
    // 0: 指向另一个词、且释义写明是它的过去式/复数…：纯屈折形式交给词形还原，
    // 不再单独成词条（said / given / women）。但 0: 是自指（tsunami）或释义里
    // 没有屈折说明（astrophysics / unnoticed / grandchildren）时仍要收录，
    // 这些是 ECDICT 的 0: 标记误伤，此前导致一批正常词查不到
    const derived = /(^|\/)0:([a-z][a-z'-]*)/i.exec(exchange)
    const derivedFrom = derived ? derived[2].toLowerCase() : ''
    // 1: 后面的屈折类型可能是 p / 3 / s，也可能是 3s 这种组合
    const derivedType = /(^|\/)1:([a-z0-9]+)/i.exec(exchange)
    const definition = String(row[idx.definition] || '')
    const isInflection = (derivedFrom !== word && ecdictWords.has(derivedFrom)
      && (INFLECTION.test(translation) || Boolean(derivedType)))
      // 释义直接写成「pl. of Abacus」的也是屈折形式
      || /^pl\.\s+of\b/i.test(definition)
    if (isInflection) { skippedInflected += 1; continue }

    const defPos = definitionPos(definition)
    const normal = parseMeanings(translation, false, word, defPos)
    const parsed = normal.meanings.length ? normal : parseMeanings(translation, true, word, defPos)
    const { meanings } = parsed
    const bracketOnly = !normal.meanings.length && meanings.length > 0
    // 释义为空才是无效词条；molten / given 这类既有独立义项、又标了「X 的过去分词」的
    // 词条要保留，屈折说明已在 parseMeanings 里丢掉
    if (!meanings.length) { skippedNoMeaning += 1; continue }
    // 只作缩写的条目（tha 之类）对阅读和背词都没意义
    if (meanings.every((item) => item.pos === 'abbr.')) { skippedNoMeaning += 1; continue }
    // 纯人名/姓氏条目（伊拉兹马斯（男子名））不收；地名保留，外刊里经常出现
    if (meanings.every((item) => /男子名|女子名|姓氏/.test(item.def) && !/地名/.test(item.def))) {
      skippedName += 1
      continue
    }

    const bnc = Number(row[idx.bnc]) || 0
    const frq = Number(row[idx.frq]) || 0
    const collins = Number(row[idx.collins]) || 0
    const oxford = Number(row[idx.oxford]) || 0
    const tag = String(row[idx.tag] || '').trim()
    const rank = Math.min(...[bnc, frq].filter((value) => value > 0), Number.MAX_SAFE_INTEGER)
    const hasExamTag = /(^|\s)(cet4|cet6|gk)(\s|$)/.test(tag)
    // 低价值词：既不在考试大纲、也进不了语料前 6 万、还没有任何词形变化。
    // 给了 --ext-out 时改写入生僻词扩展库（紧凑格式，运行期懒加载）
    if (!hasExamTag && !collins && !oxford && rank > MAX_RANK && !exchange) {
      if (!EXT_OUT) { skippedLowValue += 1; continue }
      // 紧凑格式：音标 + \u0001 + 词性\u0002释义\u0003词性\u0002释义…，
      // 22 万条用字符串存，运行期解析单个词条，内存占用比对象数组低一半
      extOut[word] = cleanPhonetic(row[idx.phonetic]) + '\u0001'
        + meanings.map((item) => item.pos + '\u0002' + item.def).join('\u0003')
      continue
    }
    // 只有专业释义的词：语料前 2.5 万以内保留（rejuvenation / anthropogenic），
    // 更生僻的术语仍不收，避免污染联想
    if (bracketOnly && !hasExamTag && rank > BRACKET_MAX_RANK) { skippedLowValue += 1; continue }

    const hasNoun = meanings.some((item) => item.pos === 'n.')
    const hasVerb = meanings.some((item) => item.pos === 'v.')
    const hasAdj = meanings.some((item) => item.pos === 'adj.' || item.pos === 'adv.')
    const forms = parseForms(exchange, hasNoun, hasVerb, hasAdj)
    const tags = []
    if (/(^|\s)cet4(\s|$)/.test(tag)) tags.push('c4')
    if (/(^|\s)cet6(\s|$)/.test(tag)) tags.push('c6')
    if (/(^|\s)gk(\s|$)/.test(tag)) tags.push('core')

    const entry = {
      ph: cleanPhonetic(row[idx.phonetic]),
      tags: tags.join(' '),
      frq,
      bnc,
      collins,
      rank: rank === Number.MAX_SAFE_INTEGER ? 0 : rank,
      meanings
    }
    // 大纲外的词按超纲算星级（★），和 extra/advanced 的口径一致
    if (!tags.length) entry.outside = true
    if (Object.keys(forms).length) entry.forms = forms
    out[word] = entry
  }

  // 补充 ECDICT 还没收的现代词：同样只补缺
  Object.keys(MODERN_WORDS).forEach((word) => {
    if (existing.has(word) || out[word]) return
    const item = MODERN_WORDS[word]
    out[word] = {
      ph: item.ph,
      tags: '',
      frq: 0,
      bnc: 0,
      collins: 0,
      rank: 0,
      outside: true,
      meanings: item.meanings
    }
  })

  const sorted = {}
  Object.keys(out).sort().forEach((word) => { sorted[word] = out[word] })
  const text = JSON.stringify(sorted)
  fs.writeFileSync(OUT, text, 'utf8')

  if (EXT_OUT) {
    // 按首字母分片：运行期查生僻词时只解析对应分片（约 0.5MB），
    // 不再一次性解析 11.7MB，首查延迟从 300ms+ 降到几十毫秒
    const shards = {}
    Object.keys(extOut).sort().forEach((word) => {
      const key = word.charAt(0)
      if (!shards[key]) shards[key] = {}
      shards[key][word] = extOut[word]
    })
    const dir = path.dirname(EXT_OUT)
    const base = path.basename(EXT_OUT, '.json')
    let extTotal = 0
    let extCount = 0
    Object.keys(shards).sort().forEach((key) => {
      const text = JSON.stringify(shards[key])
      fs.writeFileSync(path.join(dir, `${base}-${key}.json`), text, 'utf8')
      extTotal += Buffer.byteLength(text)
      extCount += Object.keys(shards[key]).length
    })
    // 清理旧的整体文件，避免包里留着重复的 11.7MB
    if (fs.existsSync(EXT_OUT)) fs.unlinkSync(EXT_OUT)
    console.log('生僻词扩展库', extCount, '条，分', Object.keys(shards).length, '片，体积', (extTotal / 1024 / 1024).toFixed(2), 'MB')
  }

  console.log('候选单词', total)
  console.log('跳过：已在现有词库', skippedExisting, '/ 变形词', skippedInflected,
    '/ 无可用释义', skippedNoMeaning, '/ 仅人名', skippedName, '/ 低价值', skippedLowValue)
  console.log('收录', Object.keys(sorted).length, '条，体积', (Buffer.byteLength(text) / 1024 / 1024).toFixed(2), 'MB')
  ;['twit', 'abattoir', 'nanostructure', 'misinformation', 'overfishing'].forEach((word) => {
    console.log(word, '→', sorted[word] ? JSON.stringify(sorted[word]) : '未收录')
  })
})()
