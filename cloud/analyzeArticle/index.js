const cloud = require('wx-server-sdk')
const crypto = require('crypto')
const { buildGrammarPoints, buildPhrases, appearsInText } = require('./unit')
const {
  enhanceUnit,
  translateFullText,
  translationEntries,
  alignTranslation,
  DRILL_VERSION,
  resetCircuit
} = require('./llm')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

// 已经真正记住的内容：生词本/词组本里点过「记住了」的条目，加上在别的文章里
// 标记过掌握的单词。再次遇到时直接跳过，不再重复展示、也不再调用模型。
const KNOWN_COLLECTION = 'known_words'
const BOOK_COLLECTION = 'wordbooks'
const GRAMMAR_COLLECTION = 'grammarbooks'
// 共享精讲缓存：同一篇正文 + 级别 + 精讲版本只生成一次，其他用户导入同一篇时直接复用
const ARTICLE_CACHE = 'article_cache'
// 共享缓存 90 天没更新就视为过期：规则和词库一直在演进，旧内容宁可重算；
// 过期清理不做定时任务，在写入新缓存时顺手小批量删一批
const CACHE_TTL_MS = 90 * 24 * 60 * 60 * 1000
// 单篇正文长度上限：内置外刊最长约 1.23 万字符，放宽到 1.4 万仍远低于模型上下文
const MAX_ARTICLE_CHARS = 14000
// 抽取规则版本：规则一变，共享缓存必须跟着失效（与 study 的 EXTRACT_VERSION 对齐）
// 12：词库补齐考研与高频外刊词，词组库补 76 条常用搭配
// 13：语法库补时态/被动/情态/地点状语从句/关联连词/插入语；词组加类型标签并补漏 74 条；熟词生义扩到 314 条
// 14：单词释义改为「词库释义 + 模型补全」合并；星级改为四六级常考度口径（大纲级别 + 语料词频）
// 15：星级拆成四级 / 六级两套标尺（freq4 / freq6），页面按当前备考级别切换
// 16：扩展词库 curated.json（写译/作文/听力话题词、现代复合词与派生词），并支持连字符复合词抽取
// 17：词库扩容至 6000+ 扩展词；修正基础词库缺失词性/垃圾义项，补齐并规范音标
// 18：生词统一显示原形（boundaries → boundary），名词释义增加可数性标记（C / U / C/U）
// 19：补齐 tell/leave/mean/run 等高频基础词、常用派生词与缺失词性，修正 swell 等变形
// 20：词库补英式拼写变体、现代科技/医学/社会话题词与进阶书面语；词组补论证框架/逻辑连接/话题搭配；
//     语法补否定转移、It 句型、倍数、虚拟倒装、定语从句关系词、句首状语、分号/冒号/同位语/分词短语等；还原英式拼写和 e 结尾比较级
// 21：词库补考研进阶词与外刊议题新词 145 条；词组补现代议题名词搭配与论证短语 165 条
// 22：语法补 18 类句式（倒装、使役、感官动词、宾补、名词化、破折号插入语、反意疑问、间接引语等），并修正进行时/被动/名词性从句误判
// 23：新增 advanced.json 派生词/复合词扩展库（约 160 条），补 -ings 名词词性、
//     英式 -ised 还原与 -aion → -ation 常见拼写纠正，popularize 可带出 popularization
// 24：新增 base-ecdict.json（ECDICT 全量补充词库，约 2.9 万条），补上词表外正常英文词
//     （twit / abattoir / nanostructure 等）与它们的词性、音标、词形变化
// 25：词库词形变化扩到 5.8 万条（复数/三单/过去式/过去分词/现在分词/比较级/最高级），
//     阅读里点 said / women / higher 也能还原到原形；修正 ECDICT 0: 标记误伤的
//     tsunami / astrophysics 等词，补 app / molten / umami 等语料缺口词
// 26：补 48 个语料中真实缺失的词条（国籍/地域形容词 Norwegian/Dutch/Korean 等，
//     以及 eutrophication / derailment / prioritization / checklist / parmesan / titanic 等）
const EXTRACT_VERSION = 26

function knownDocId(openid) {
  return `kw_${openid}`
}

function addKnown(map, item, source) {
  const word = String((item && item.word) || '').trim().toLowerCase()
  if (!word) return
  // 生词本的来源优先保留：它带的是用户收藏时的释义
  const exists = map.get(word)
  if (exists && exists.source === 'book' && source !== 'book') return
  map.set(word, {
    source: source === 'mastered' ? 'mastered' : 'book',
    meanings: Array.isArray(item && item.meanings) ? item.meanings : [],
    phonetic: (item && item.phonetic) || ''
  })
}

function normPhrase(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim()
}

// 语法点按「名称」归一：规则 key（by-oneself）和模型句型名（by + 反身代词）都要能对上
function normGrammar(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '')
}

function emptyLearned() {
  return { words: new Map(), phrases: new Set(), grammars: new Set() }
}

// 服务端（study）解析时直接传入已记住的数组，避免嵌套调用里拿不到 OPENID
function learnedFromEvent(event) {
  if (!Array.isArray(event.knownWords) && !Array.isArray(event.knownPhrases)
    && !Array.isArray(event.knownGrammarKeys)) return null
  const learned = emptyLearned()
  ;(Array.isArray(event.knownWords) ? event.knownWords : []).forEach((item) => {
    addKnown(learned.words, item, (item && item.source) === 'mastered' ? 'mastered' : 'book')
  })
  ;(Array.isArray(event.knownPhrases) ? event.knownPhrases : []).forEach((item) => {
    const key = normPhrase(item)
    if (key) learned.phrases.add(key)
  })
  ;(Array.isArray(event.knownGrammarKeys) ? event.knownGrammarKeys : []).forEach((item) => {
    const key = normGrammar(item)
    if (key) learned.grammars.add(key)
  })
  return learned
}

// 只收「已经记住」的条目：只是收进本子但还没点记住的词/词组还要继续学
async function loadLearned(openid) {
  const learned = emptyLearned()
  if (!openid) return learned
  try {
    const res = await db.collection(BOOK_COLLECTION).where({ openid }).limit(1000).get()
    ;((res && res.data) || []).forEach((item) => {
      if (!item || item.state !== 'known') return
      // 词组收藏不算单词；老数据没有 entryType，用词性兜底判断
      const isPhrase = item.entryType === 'phrase'
        || (Array.isArray(item.meanings) && item.meanings.some((meaning) => meaning && meaning.pos === 'phr.'))
      if (isPhrase) {
        const key = normPhrase(item.word)
        if (key) learned.phrases.add(key)
        return
      }
      addKnown(learned.words, item, 'book')
    })
  } catch (error) {
    // 生词本集合不存在时当作空，不影响解析
  }
  try {
    const res = await db.collection(KNOWN_COLLECTION).doc(knownDocId(openid)).get()
    const raw = res && res.data
    const doc = Array.isArray(raw) ? raw[0] : raw
    ;((doc && doc.items) || []).forEach((item) => addKnown(learned.words, item, (item && item.source) === 'mastered' ? 'mastered' : 'book'))
  } catch (error) {
    // 还没有跨文章掌握记录：正常情况
  }
  try {
    const res = await db.collection(GRAMMAR_COLLECTION).where({ openid }).limit(1000).get()
    ;((res && res.data) || []).forEach((item) => {
      if (!item) return
      const key = normGrammar(item.key)
      if (key) learned.grammars.add(key)
      const pattern = normGrammar(item.pattern)
      if (pattern) learned.grammars.add(pattern)
    })
  } catch (error) {
    // 语法本集合不存在时当作空
  }
  return learned
}

// 词典按需加载，加载失败时给出明确原因而不是整个函数崩溃
let dictCache = null
let dictError = ''

// 生僻词扩展库（约 21.6 万条，紧凑格式 word → "音标\u0001词性\u0002释义…"），
// 按首字母分成 26 个分片，查哪个字母的词才解析哪个分片（约 0.5MB），
// 避免首次查生僻词时一次性解析 11.7MB 把事件循环卡住
const extShards = Object.create(null)

function extShard(letter) {
  if (extShards[letter]) return extShards[letter]
  let data = null
  try {
    data = require(`./base-ecdict-ext-${letter}.json`)
  } catch (error) {
    data = null
  }
  extShards[letter] = data || Object.create(null)
  return extShards[letter]
}

function extEntry(word) {
  const letter = String(word).charAt(0)
  if (letter < 'a' || letter > 'z') return null
  const raw = extShard(letter)[word]
  if (typeof raw !== 'string') return null
  const at = raw.indexOf('\u0001')
  const body = at >= 0 ? raw.slice(at + 1) : ''
  const meanings = body ? body.split('\u0003').map((item) => {
    const sep = item.indexOf('\u0002')
    return sep >= 0 ? { pos: item.slice(0, sep), def: item.slice(sep + 1) } : { pos: 'n.', def: item }
  }) : []
  return {
    ph: at >= 0 ? raw.slice(0, at) : '',
    tags: '',
    frq: 0,
    bnc: 0,
    collins: 0,
    rank: 0,
    outside: true,
    meanings
  }
}

// 合并三份词库：cet（四六级大纲词） + common（基础高频词） + senses（熟词生义补丁）
// cet 优先，common 只补缺失词，senses 对已有词条追加义项或标记生义
function mergeEntries(base, patch) {
  if (!patch) return base
  const list = (base.meanings || []).slice()
  ;(patch.meanings || []).forEach((item) => {
    if (!item.pos || !item.def) return
    const segments = String(item.def).split(/[,，;；]/).map((s) => s.trim()).filter(Boolean)
    const hit = list.find((m) => posHas(m.pos, item.pos)
      && segments.some((seg) => String(m.def).indexOf(seg) >= 0))
    if (hit) {
      if (item.rare) hit.rare = true
      return
    }
    list.push({ pos: item.pos, def: item.def, rare: !!item.rare })
  })
  return Object.assign({}, base, {
    ph: base.ph || patch.ph || '',
    tags: base.tags || patch.tags || 'core',
    frq: base.frq || 0,
    bnc: base.bnc || 0,
    collins: base.collins || 0,
    rank: base.rank || patch.rank || 0,
    meanings: list
  })
}

function dict() {
  if (dictCache) return dictCache
  try {
    const base = require('./cet.json')
    const common = require('./common.json')
    const extra = require('./extra.json')
    const curated = require('./curated.json')
    const advanced = require('./advanced.json')
    const baseEcdict = require('./base-ecdict.json')
    const senses = require('./senses.json')
    // 无原型对象：constructor / toString 这类词条名会撞上 Object.prototype，
    // 不用无原型对象会出现「词典里没有 constructor，却查到一个函数」的问题
    const merged = Object.assign(Object.create(null), base)
    Object.keys(common).forEach((word) => {
      if (!merged[word]) merged[word] = common[word]
    })
    // 精选补充词库：大纲外的外刊进阶词、科技/健康/社科议题词、基础词缺口。
    // 这些条目的 tags 是「难度标签」而不是大纲标记，标 outside 让星级按超纲算
    Object.keys(extra).forEach((word) => {
      if (!merged[word]) merged[word] = Object.assign({ outside: true }, extra[word])
    })
    // 扩展精选词库：写译/作文/听力话题词、现代外刊复合词与常用派生词。
    // 释义整理自 ECDICT（MIT），手工词条覆盖 AI/医疗/环保/教育等高频议题。
    Object.keys(curated).forEach((word) => {
      if (!merged[word]) merged[word] = curated[word]
    })
    // 派生词与复合词扩展库：-ation / un- / re- / over- / -able 等常见派生形式，
    // 以及外刊与真题里频繁出现的复合词（spaceflight / storyline / guidebook）
    Object.keys(advanced).forEach((word) => {
      if (!merged[word]) merged[word] = Object.assign({ outside: true }, advanced[word])
    })
    // 全量补充词库：由 tools/build-word-base.js 从 ECDICT（MIT）生成，
    // 只补前面几份词库没有的词，已有高质量词条一律不覆盖
    Object.keys(baseEcdict).forEach((word) => {
      if (!merged[word]) merged[word] = baseEcdict[word]
    })
    Object.keys(senses).forEach((word) => {
      merged[word] = mergeEntries(merged[word] || { ph: '', tags: 'core', frq: 0, bnc: 0, collins: 0, rank: 1500, meanings: [] }, senses[word])
    })
    // 派生词登记：cet 只在词根的 der 里给了派生词释义（abandonment / accessibility），
    // 词根本身是词条、派生词却不是，手动查词和联想都搜不到，这里按词根等级一并登记
    Object.keys(base).forEach((word) => {
      const entry = base[word]
      const list = entry && Array.isArray(entry.der) ? entry.der : []
      list.forEach((der) => {
        if (!der || !der.w || !der.def) return
        const key = String(der.w).trim().toLowerCase()
        if (!key || merged[key]) return
        merged[key] = {
          ph: '',
          tags: entry.tags || 'core',
          frq: entry.frq || 0,
          bnc: 0,
          collins: 0,
          rank: entry.rank || 0,
          meanings: [{ pos: der.pos || 'n.', def: String(der.def) }]
        }
      })
    })
    dictCache = merged
  } catch (error) {
    dictError = error && error.message ? error.message : String(error)
    dictCache = {}
  }
  return dictCache
}

// 派生同族关系：由 tools/build-word-relations.js 从 WordNet 3.1 生成
let relationsCache = null

function relations() {
  if (relationsCache) return relationsCache
  try {
    relationsCache = require('./relations.json')
  } catch (error) {
    relationsCache = {}
  }
  return relationsCache
}

// 近义词：由 tools/build-word-synonyms.js 从 WordNet 3.1 生成，
// 按「同词性 + 中文释义重合」过滤过，值是单词数组
let synonymsCache = null

function synonyms() {
  if (synonymsCache) return synonymsCache
  try {
    synonymsCache = require('./synonyms.json')
  } catch (error) {
    synonymsCache = {}
  }
  return synonymsCache
}

// 词根与易混辨析：由 tools/build-word-authority.js 从 roots.json / confusables.json 生成
let authorityCache = null

function authority() {
  if (authorityCache) return authorityCache
  try {
    authorityCache = require('./wordAuthority.json')
  } catch (error) {
    authorityCache = {}
  }
  return authorityCache
}

function hasWord(map, word) {
  return !!word && Object.prototype.hasOwnProperty.call(map, word)
}

function rootOf(word) {
  const hit = hasWord(authority(), word) ? authority()[word] : null
  return (hit && hit.root) || null
}

function confusablesOf(word) {
  const hit = hasWord(authority(), word) ? authority()[word] : null
  return (hit && hit.confuse) || []
}

const CATEGORY_OPTIONS = [
  { key: 'cet4', label: '四级词汇', shortLabel: '四级' },
  { key: 'cet6', label: '六级词汇', shortLabel: '六级' },
  { key: 'familiar', label: '熟词生义', shortLabel: '熟词生义' },
  { key: 'difficult', label: '重难点词', shortLabel: '重难点' },
  { key: 'frequent', label: '高频词汇', shortLabel: '高频' }
]

const STOP_WORDS = new Set(('a an the and or but if of to in on at for with by from as is are was were be been being '
  + 'it its this that these those he she they we you i his her their our your my me him them us do does did '
  + 'have has had not no so than then there here what who whom which when where why how all any both each '
  + 'few more most other some such only own same too very can will just should now').split(' '))

function success(data) {
  return { code: 0, message: 'ok', data }
}

function failure(code, message) {
  return { code, message, data: null }
}

function timeOf(value) {
  if (value instanceof Date) return value.getTime()
  if (typeof value === 'number') return value
  if (typeof value === 'string') return new Date(value).getTime() || 0
  return 0
}

// 与前端、llm 云函数保持一致：非英文内容直接跳过增强，不发起模型请求
const NON_ENGLISH = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/

function isEnglishText(value) {
  const text = String(value || '')
  return /[A-Za-z]/.test(text) && !NON_ENGLISH.test(text)
}

// 精讲会把练习题从「规则示例句」换成「原文句子」，内容变了的旧判题记录必须清掉，
// 否则同一道题 id 复用了，用户会看到自己没做过的题显示已通过
function drillMap(unitData) {
  const map = {}
  const points = unitData && Array.isArray(unitData.grammarPoints) ? unitData.grammarPoints : []
  points.forEach((point) => {
    ;(point.drills || []).forEach((drill) => {
      if (drill && drill.id) map[drill.id] = drill
    })
  })
  return map
}

function staleDrillIds(before, after) {
  const oldMap = drillMap(before)
  const nextMap = drillMap(after)
  return Object.keys(nextMap).filter((key) => oldMap[key]
    && (oldMap[key].prompt !== nextMap[key].prompt || oldMap[key].reference !== nextMap[key].reference))
}

// 带版本校验写回：模型运行期间文章被重新解析过（updatedAt 变了）就放弃这次结果，
// 避免旧快照覆盖客户端刚保存的新 unitData
async function writeIfUnchanged(articleId, openid, stamp, data) {
  const condition = { _id: articleId, openid }
  if (stamp) condition.updatedAt = stamp
  const result = await db.collection('articles').where(condition).update({ data })
  return !!(result && result.stats && result.stats.updated)
}

// 抢占「AI 精讲运行中」状态：并发请求里只有抢到的那次真正调用模型。
// 直接写 running 是「先检查后写」，两个入口同时轮询时会各跑一遍、双倍计费
async function claimEnhance(articleId, openid, now) {
  const first = await db.collection('articles')
    .where({ _id: articleId, openid, aiStatus: _.neq('running') })
    .update({ data: { aiStatus: 'running', aiAt: db.serverDate() } })
  if (first && first.stats && first.stats.updated) return true
  // 函数被超时杀掉会停在 running，90 秒后允许接管上次没跑完的任务
  const stale = await db.collection('articles')
    .where({
      _id: articleId,
      openid,
      aiStatus: 'running',
      aiAt: _.lt(new Date(now - 90 * 1000))
    })
    .update({ data: { aiStatus: 'running', aiAt: db.serverDate() } })
  return !!(stale && stale.stats && stale.stats.updated)
}

// 共享精讲缓存：正文归一后取哈希，正文完全一致才命中。
// 缓存里只有我们自己生成的分析内容，不含用户身份信息。
function cacheIdOf(text, level) {
  const plain = String(text || '').replace(/\s+/g, ' ').trim().slice(0, MAX_ARTICLE_CHARS)
  return `ac_${crypto.createHash('sha1').update(`${level}|${EXTRACT_VERSION}|${DRILL_VERSION}|${plain}`).digest('hex')}`
}

async function readArticleCache(id) {
  try {
    const res = await db.collection(ARTICLE_CACHE).doc(id).get()
    const doc = (res && res.data) || null
    if (!doc || !doc.unitData || doc.drillVersion !== DRILL_VERSION) return null
    if (cacheExpired(doc)) return null
    return doc
  } catch (error) {
    // 集合还没建或没有这条缓存，都当作未命中
    return null
  }
}

// 惰性过期：读取时判断，过期就当未命中，让本次重新生成覆盖它
function cacheExpired(doc) {
  const updatedAt = new Date((doc && doc.updatedAt) || 0).getTime()
  return !updatedAt || Date.now() - updatedAt > CACHE_TTL_MS
}

// 写入后顺手清理一批过期缓存。不 await、不报错：清理失败绝不能影响本次分析
function cleanupExpiredCache() {
  try {
    const cutoff = new Date(Date.now() - CACHE_TTL_MS)
    db.collection(ARTICLE_CACHE).where({ updatedAt: _.lt(cutoff) }).limit(20).remove()
      .catch(() => {})
  } catch (error) {
    // 清理是尽力而为：命令不支持或集合不存在都不影响分析
  }
}

async function writeArticleCache(id, level, unitData) {
  // 缓存是给所有用户复用的：去掉「本用户已掌握」这类个人标记
  const copy = JSON.parse(JSON.stringify(unitData || {}))
  copy.vocabulary = (copy.vocabulary || []).map((item) => {
    const next = Object.assign({}, item)
    delete next.known
    return next
  })
  // 共享缓存是普通文档写入：不能用 _.set 这类更新指令包一层，否则 set 会直接失败
  const data = { level, drillVersion: DRILL_VERSION, unitData: copy, updatedAt: db.serverDate() }
  try {
    await db.collection(ARTICLE_CACHE).doc(id).set({ data })
    cleanupExpiredCache()
    return true
  } catch (error) {
    // 首次使用时集合可能还不存在：建一次再写，仍失败就放弃缓存并留下真实原因
    try {
      await db.createCollection(ARTICLE_CACHE)
    } catch (exists) {
      // 集合已存在，说明是别的原因失败，继续重试一次把真实错误暴露出来
    }
    try {
      await db.collection(ARTICLE_CACHE).doc(id).set({ data })
      cleanupExpiredCache()
      return true
    } catch (again) {
      console.log('[ai-analyze] cache write failed', { message: again && again.message })
      return false
    }
  }
}

// 缓存来自别的用户：对方已经掌握的词/词组/语法点要去掉，保持本用户的抽取口径
function applyLearned(unitData, learned) {
  if (!unitData) return {}
  const copy = JSON.parse(JSON.stringify(unitData))
  const words = learned && learned.words instanceof Map ? learned.words : new Map()
  const phrases = learned && learned.phrases instanceof Set ? learned.phrases : new Set()
  const grammars = learned && learned.grammars instanceof Set ? learned.grammars : new Set()
  copy.vocabulary = (Array.isArray(copy.vocabulary) ? copy.vocabulary : [])
    .filter((item) => item && !words.has(String(item.word || '').toLowerCase()))
  copy.phrases = (Array.isArray(copy.phrases) ? copy.phrases : [])
    .filter((item) => item && !phrases.has(normPhrase(item.phrase)))
  copy.grammarPoints = (Array.isArray(copy.grammarPoints) ? copy.grammarPoints : [])
    .filter((item) => item && !grammars.has(normGrammar(item.pattern)))
  return copy
}

// 预生成只给管理侧用：小程序里的用户调用一定带 OPENID，直接拒绝；
// 配了 PREWARM_TOKEN 时还要求口令一致，避免函数被当成免费的精讲接口刷额度
function prewarmAllowed(event) {
  const context = cloud.getWXContext() || {}
  const secret = process.env.PREWARM_TOKEN || ''
  if (secret) {
    const allowed = String(event.token || '') === secret
    if (!allowed) console.log('[ai-analyze] prewarm denied', { reason: 'token' })
    return allowed
  }
  const allowed = !context.OPENID
  if (!allowed) {
    console.log('[ai-analyze] prewarm denied', { reason: 'openid', head: String(context.OPENID).slice(0, 6) })
  }
  return allowed
}

// 上线前把内置文章的 AI 精讲写进共享缓存：用户打开时只读库、不调用模型。
// 分两轮执行（精讲 / 全文对照），任何一轮都可能接近云函数 60 秒上限
async function prewarmArticle(event) {
  const text = typeof event.text === 'string' ? event.text.trim() : ''
  if (!text) return failure(400, '文章正文不能为空')
  if (text.length > MAX_ARTICLE_CHARS) return failure(400, `文章不能超过 ${MAX_ARTICLE_CHARS} 个字符`)
  if (!isEnglishText(text)) return failure(400, '仅支持英文文本解析')
  const level = event.level === 'cet6' ? 'cet6' : 'cet4'
  const cacheId = cacheIdOf(text, level)
  // 预热是管理侧串行调用：先把上一次临时失败留下的熔断清掉，别让整批文章被误伤
  const resetTasks = resetCircuit()
  if (resetTasks.length) console.log('[ai-analyze] prewarm reset circuit', { tasks: resetTasks })

  // 第二轮：只补全文对照，写回已有缓存，报告页和阅读页复盘都不再等模型
  if (event.translate) {
    const cached = await readArticleCache(cacheId)
    if (!cached) return failure(404, '这篇还没有精讲缓存，先生成精讲')
    const unitData = cached.unitData || {}
    const expected = translationEntries(text).length
    const existing = Array.isArray(unitData.fullTranslation) ? unitData.fullTranslation : []
    const aligned = alignTranslation(text, [existing])
    // 只有覆盖全文才跳过：早先按 70% 覆盖接受的残缺译文，这里会重新补齐
    if (aligned.length >= expected && !event.force) {
      return success({ prewarmed: true, cacheId, translated: true, skipped: true, sentences: aligned.length, expected })
    }
    const sentences = await translateFullText(text, level)
    // 新旧译文按原句合并，补齐这次生成的部分，顺序仍与原文一致
    const merged = alignTranslation(text, [sentences, existing])
    if (merged.length) {
      unitData.fullTranslation = merged
      const written = await writeArticleCache(cacheId, level, unitData)
      if (!written) return failure(500, '缓存写入失败')
    }
    if (merged.length < expected) {
      const translated = new Set(merged.map((item) => item.en))
      const missing = translationEntries(text)
        .filter((entry) => !translated.has(entry.sentence))
        .slice(0, 3)
        .map((entry) => String(entry.sentence).slice(0, 50))
      console.log('[ai-analyze] prewarm translate incomplete', { expected, got: merged.length, missing })
      return failure(502, `全文对照不完整（${merged.length}/${expected} 句）`)
    }
    return success({ prewarmed: true, cacheId, translated: true, sentences: merged.length, expected })
  }

  // 已有同版本缓存直接跳过：脚本重复执行不会重复花模型的钱；
  // force 只给管理侧用（例如更换提示词后重做某一篇）
  const existed = await readArticleCache(cacheId)
  if (existed && !event.force) {
    return success({
      prewarmed: true,
      cacheId,
      cached: true,
      skipped: true,
      stats: (existed.unitData && existed.unitData.stats) || {}
    })
  }

  const unitData = buildUnitData(text, level, emptyLearned())
  if (!unitData) return failure(422, '没有找到可分析的英文句子')
  if (!unitData.vocabulary.length && dictError) return failure(422, `词典加载失败：${dictError}`)

  const result = await enhanceUnit(text, level, unitData, { wordsOnly: false, learned: emptyLearned() })
  // 半成品不写缓存：语法没讲成或还有词没释义时让脚本稍后重试，别把残缺内容发给所有用户
  if (result.grammarFailed || result.wordsIncomplete) {
    return failure(502, result.grammarFailed ? '语法精讲没有生成' : '还有生词没补全')
  }
  const written = await writeArticleCache(cacheId, level, result.unitData)
  if (!written) return failure(500, '缓存写入失败')
  return success({ prewarmed: true, cacheId, cached: false, stats: result.unitData.stats })
}

// 异步 AI 增强：规则结果先落库，模型结果只做补充；任何失败都保留原内容
async function enhanceArticle(openid, articleId) {
  if (!openid) return failure(401, '无法确认用户身份')
  const id = typeof articleId === 'string' ? articleId.trim() : ''
  if (!id) return failure(400, 'articleId 不能为空')

  const found = await db.collection('articles').where({ _id: id, openid }).limit(1).get()
  const article = (found.data && found.data[0]) || null
  if (!article) return failure(404, '文章不存在或无权访问')
  if (article.isDemo) return success({ skipped: true, reason: 'demo' })
  if (!article.ocrText) return failure(400, '文章正文为空')

  if (!isEnglishText(article.ocrText)) {
    await db.collection('articles').where({ _id: id, openid }).update({
      data: { aiStatus: 'skipped', aiAt: db.serverDate() }
    })
    return success({ skipped: true, reason: 'not-english' })
  }

  const now = Date.now()
  // 同一个用户连续触发时只跑一次，避免重复计费；
  // 函数被超时杀掉会停在 running，90 秒后允许重新触发
  if (article.aiStatus === 'running' && now - timeOf(article.aiAt) < 90 * 1000) {
    return success({ skipped: true, reason: 'running' })
  }
  // 刚失败过的十分钟内不再重试，避免用户反复进页面时反复调用模型
  if (article.aiStatus === 'failed' && Date.now() - timeOf(article.aiAt) < 10 * 60 * 1000) {
    return success({ skipped: true, reason: 'failed-recently' })
  }
  // 旧版本可能在语法精讲失败时仍把状态写成 ready，导致练习题永远停在固定示例题；
  // 旧版精讲用的是文章原句当题目，版本不一致也允许重新增强
  const points = article.unitData && Array.isArray(article.unitData.grammarPoints)
    ? article.unitData.grammarPoints
    : []
  const grammarEnhanced = points.some((point) => point
    && point.aiEnhanced === true
    && point.drillVersion === DRILL_VERSION)
  // 版本号不一致（含旧数据没有版本号）的卡片直接重做，不等十分钟，
  // 否则用户会一直看到错配的旧内容
  const versionOutdated = points.some((point) => point && point.drillVersion !== DRILL_VERSION)
  const vocabulary = article.unitData && Array.isArray(article.unitData.vocabulary)
    ? article.unitData.vocabulary
    : []
  // 旧文章没有 wordsPending 标记：按「还有词没释义」补判，
  // 否则这些词永远停在「正在补全」的占位文案上
  // 已认识的词不会再交给模型解释，不能算进「待补全」，否则会一直让客户端轮询
  const missingWords = vocabulary.filter((item) => item && item.known !== true
    && !(Array.isArray(item.meanings) && item.meanings.length)).length
  // 语法已经讲完、只是超纲词还没补全：只补词，一分钟内不重复触发
  const wordsOnly = article.aiStatus === 'ready' && grammarEnhanced && !versionOutdated
    && (article.wordsPending === true || missingWords > 0)
  if (wordsOnly && Date.now() - timeOf(article.aiAt) < 60 * 1000) {
    return success({ skipped: true, reason: 'words-recently' })
  }
  if (article.aiStatus === 'ready' && points.length && !grammarEnhanced && !versionOutdated
    && !wordsOnly && Date.now() - timeOf(article.aiAt) < 10 * 60 * 1000) {
    return success({ skipped: true, reason: 'grammar-pending' })
  }

  const claimed = await claimEnhance(id, openid, now)
  if (!claimed) return success({ skipped: true, reason: 'running' })
  // 抢到执行权后重读一次：抢占前拿到的可能是旧快照，
  // 直接拿旧 unitData 去写回会覆盖这期间客户端刚保存的新解析结果
  const claimedDoc = await db.collection('articles').where({ _id: id, openid }).limit(1).get()
  const current = (claimedDoc.data && claimedDoc.data[0]) || article

  try {
    // 已经在生词本/词组本/语法本里点过「记住了」的内容不再让模型重复讲
    const learned = await loadLearned(openid)
    const level = current.level === 'cet6' ? 'cet6' : 'cet4'
    const cacheId = cacheIdOf(current.ocrText, level)
    // 别人导入过同一篇、且精讲版本一致：直接复用，零模型调用
    const cached = await readArticleCache(cacheId)
    if (cached) {
      const merged = applyLearned(cached.unitData, learned)
      // 本用户已有的全文对照不能被缓存覆盖掉
      const ownTranslation = current.unitData && current.unitData.fullTranslation
      if (!merged.fullTranslation && ownTranslation) merged.fullTranslation = ownTranslation
      const written = await writeIfUnchanged(id, openid, current.updatedAt, {
        unitData: _.set(merged),
        aiStatus: 'ready',
        wordsPending: false,
        aiAt: db.serverDate(),
        updatedAt: db.serverDate()
      })
      if (!written) {
        await db.collection('articles').where({ _id: id, openid, aiStatus: 'running' }).update({
          data: { aiStatus: 'pending', aiAt: db.serverDate() }
        })
        return success({ changed: false, aborted: true })
      }
      const stale = staleDrillIds(current.unitData, merged)
      if (stale.length) {
        const patch = {}
        stale.forEach((drillId) => { patch[`practiceRecords.${drillId}`] = db.command.remove() })
        try {
          await db.collection('article_units').where({ articleId: id, openid }).update({ data: patch })
        } catch (error) {
          console.log('[ai-analyze] clear stale records failed', { count: stale.length })
        }
      }
      // 命中次数只用于观察缓存效果，写失败不影响用户
      db.collection(ARTICLE_CACHE).doc(cacheId).update({ data: { hits: _.inc(1) } }).catch(() => {})
      console.log('[ai-analyze] article cache hit', { articleId: id })
      return success({ changed: true, cached: true })
    }
    const result = await enhanceUnit(current.ocrText, level, current.unitData, { wordsOnly, learned })
    console.log('[ai-analyze] enhance done', {
      articleId: id,
      changed: result.changed,
      grammar: result.applied.grammar,
      grammarFailed: result.grammarFailed,
      wordsIncomplete: result.wordsIncomplete
    })
    // 语法精讲失败时练习题还是固定示例题，状态必须保留 failed，客户端才会计时重试；
    // 超纲词没补全会单独记 wordsPending，客户端只补词不重跑语法
    const nextStatus = result.grammarFailed ? 'failed' : 'ready'
    const wordsPending = !!result.wordsIncomplete
    if (!result.changed) {
      await writeIfUnchanged(id, openid, current.updatedAt, { aiStatus: nextStatus, wordsPending, aiAt: db.serverDate() })
      return success({ changed: false, failed: result.failed, applied: result.applied, wordsIncomplete: result.wordsIncomplete })
    }

    const written = await writeIfUnchanged(id, openid, current.updatedAt, {
      // 整体替换，避免普通 update 把对象拆成点号路径
      unitData: _.set(result.unitData),
      aiStatus: nextStatus,
      wordsPending,
      aiAt: db.serverDate(),
      updatedAt: db.serverDate()
    })
    if (!written) {
      // 模型生成的这几十秒里文章被重新解析过：丢弃本次旧结果，
      // 把状态交回 pending 让客户端按新内容重新触发，避免覆盖新数据
      await db.collection('articles').where({ _id: id, openid, aiStatus: 'running' }).update({
        data: { aiStatus: 'pending', aiAt: db.serverDate() }
      })
      console.log('[ai-analyze] enhance abandoned, article changed during run', { articleId: id })
      return success({ changed: false, aborted: true })
    }

    // 完整增强成功才写缓存：失败或半途的结果不缓存，避免别人复用残缺内容
    if (nextStatus === 'ready' && !wordsPending) {
      await writeArticleCache(cacheId, level, result.unitData)
    }

    const stale = staleDrillIds(current.unitData, result.unitData)
    if (stale.length) {
      const patch = {}
      stale.forEach((drillId) => { patch[`practiceRecords.${drillId}`] = db.command.remove() })
      try {
        await db.collection('article_units').where({ articleId: id, openid }).update({ data: patch })
      } catch (error) {
        console.log('[ai-analyze] clear stale records failed', { count: stale.length })
      }
    }

    return success({ changed: true, applied: result.applied })
  } catch (error) {
    console.error('enhanceArticle failed', error)
    try {
      await db.collection('articles').where({ _id: id, openid }).update({
        data: { aiStatus: 'failed', aiAt: db.serverDate() }
      })
    } catch (ignore) {}
    return failure(500, 'AI 精讲生成失败')
  }
}

function splitSentences(text) {
  return String(text)
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12 && /[a-zA-Z]/.test(s))
}

// 保留大小写取词：句中首字母大写或全大写缩写的多半是人名、地名、机构名，不该当生词。
// 撇号只允许出现在常见缩写/所有格里（don't / it's / firms'）；PDF 抽文本常丢空格，
// corporations'abusive 这种粘连必须拆成两个词，否则会变成一个查不到的超纲词
// 连字符复合词（in-depth / AI-assisted / well-being）优先整词匹配，词库没收录时再拆开
function wordsOf(sentence) {
  const raw = sentence.match(/[A-Za-z]+(?:-[A-Za-z]+)*(?:'(?:s|t|re|ve|ll|d|m)(?![A-Za-z]))?/gi) || []
  if (!raw.some((token) => token.includes('-'))) return raw
  const DICT = dict()
  const out = []
  raw.forEach((token) => {
    if (!token.includes('-')) {
      out.push(token)
      return
    }
    const key = token.toLowerCase().replace(/'s$/, '')
    if (DICT[key]) {
      out.push(token)
      return
    }
    token.split('-').forEach((part) => {
      if (part) out.push(part)
    })
  })
  return out
}

function isNameLike(raw, atSentenceStart) {
  // AI-assisted / AI-driven 这类以缩写开头的复合词不是人名
  if (/^[A-Z]{2,}-/.test(raw)) return false
  if (/^[A-Z]{2,}$/.test(raw)) return true
  return !atSentenceStart && /^[A-Z]/.test(raw)
}

// 词族归并：develop / development / developing 只留一个，避免同一篇里重复考同一个词根
function familyKey(word) {
  const lemma = toLemma(word) || word
  const derived = lemma.replace(/(ations?|itions?|tions?|sions?|ments?|nesses?|ities?|ances?|ences?|ables?|ibles?|ives?|ally|als?|ly|ers?|ors?|ists?|ings?|eds?)$/, '')
  return derived.length >= 4 ? derived : lemma
}

// 不规则复数 / 只收了复数形的词：统一回原形，避免生词本显示 children、men
// 用无原型对象，避免查 constructor / toString 时撞上 Object.prototype 上的同名属性
const IRREGULAR_PLURALS = Object.assign(Object.create(null), {
  children: 'child', men: 'man', women: 'woman',
  feet: 'foot', teeth: 'tooth', mice: 'mouse', geese: 'goose',
  phenomena: 'phenomenon', criteria: 'criterion',
  analyses: 'analysis', diagnoses: 'diagnosis', crises: 'crisis',
  theses: 'thesis', hypotheses: 'hypothesis', emphases: 'emphasis',
  parentheses: 'parenthesis', syntheses: 'synthesis', prognoses: 'prognosis',
  curricula: 'curriculum', appendices: 'appendix', gentlemen: 'gentleman',
  craftsmen: 'craftsman', grandchildren: 'grandchild', millennia: 'millennium',
  supernovae: 'supernova', alumni: 'alumnus', larvae: 'larva', formulae: 'formula',
  indices: 'index', mosquitoes: 'mosquito', papillae: 'papilla',
  volcanoes: 'volcano', midwives: 'midwife'
})

// ECDICT 的 exchange 漏掉的不规则变形：只补词库里确实缺的常见形式
const EXTRA_IRREGULAR_FORMS = Object.assign(Object.create(null), {
  gotten: 'get', proven: 'prove', molten: 'melt', wrought: 'work', borne: 'bear',
  shrunken: 'shrink', shaven: 'shave', mown: 'mow', sawn: 'saw', sown: 'sow', hewn: 'hew'
})

// 英式拼写与不规则变形：词库按美式拼写收录时也能回到原形
const BRITISH_VERB_FORMS = Object.assign(Object.create(null), {
  learnt: 'learn', spelt: 'spell', burnt: 'burn', dreamt: 'dream', leapt: 'leap',
  knelt: 'kneel', spilt: 'spill', spoilt: 'spoil', smelt: 'smell', dwelt: 'dwell',
  clove: 'cleave', cloven: 'cleave'
})
const BRITISH_OUR_STOP = new Set([
  'four', 'hour', 'tour', 'pour', 'your', 'sour', 'flour', 'our', 'dour', 'velour',
  'detour', 'contour', 'amour', 'troubadour', 'devour', 'favourite', 'favour'
])
const BRITISH_RE_MAP = Object.assign(Object.create(null), {
  centre: 'center', metre: 'meter', litre: 'liter', theatre: 'theater', fibre: 'fiber',
  calibre: 'caliber', sombre: 'somber', manoeuvre: 'maneuver', spectre: 'specter',
  meagre: 'meager', sabre: 'saber', lustre: 'luster', sceptre: 'scepter', ochre: 'ocher',
  centimetre: 'centimeter', millimetre: 'millimeter', kilometre: 'kilometer'
})

function britishLemma(word, DICT) {
  const verb = BRITISH_VERB_FORMS[word]
  if (verb && DICT[verb]) return verb
  if (BRITISH_RE_MAP[word] && DICT[BRITISH_RE_MAP[word]]) return BRITISH_RE_MAP[word]
  const candidates = []
  if (/isation$/.test(word)) candidates.push(word.replace(/isation$/, 'ization'))
  if (/isations$/.test(word)) candidates.push(word.replace(/isations$/, 'izations'))
  if (/ise$/.test(word)) candidates.push(word.replace(/ise$/, 'ize'))
  if (/ised$/.test(word)) candidates.push(word.replace(/ised$/, 'ized'))
  if (/ising$/.test(word)) candidates.push(word.replace(/ising$/, 'izing'))
  // 词库只收美式 -ize 时，prioritised / globalising 也要能直接落到 prioritize / globalize
  if (/ised$/.test(word)) candidates.push(word.replace(/ised$/, 'ize'))
  if (/ising$/.test(word)) candidates.push(word.replace(/ising$/, 'ize'))
  if (/ises$/.test(word)) candidates.push(word.replace(/ises$/, 'izes'))
  if (/yse$/.test(word)) candidates.push(word.replace(/yse$/, 'yze'))
  if (/ysed$/.test(word)) candidates.push(word.replace(/ysed$/, 'yzed'))
  if (/ysing$/.test(word)) candidates.push(word.replace(/ysing$/, 'yzing'))
  if (/yses$/.test(word)) candidates.push(word.replace(/yses$/, 'yzes'))
  if (/ogue$/.test(word)) candidates.push(word.replace(/ogue$/, 'og'))
  if (/ence$/.test(word)) candidates.push(word.replace(/ence$/, 'ense'))
  if (/ae/.test(word)) candidates.push(word.replace(/ae/g, 'e'))
  if (/oe/.test(word)) candidates.push(word.replace(/oe/g, 'e'))
  if (/our$/.test(word) && !BRITISH_OUR_STOP.has(word)) candidates.push(word.replace(/our$/, 'or'))
  if (/ll(ed|ing)$/.test(word)) candidates.push(word.replace(/ll(ed|ing)$/, 'l'))
  for (const candidate of candidates) {
    if (candidate && candidate !== word && DICT[candidate]) return candidate
  }
  return null
}

// 词形还原：按常见屈折规则回退到词库原形
function toLemma(word) {
  const DICT = dict()
  const irregular = IRREGULAR_PLURALS[word]
  if (irregular && DICT[irregular]) return irregular
  if (DICT[word]) return word
  const british = britishLemma(word, DICT)
  if (british) return british
  // 先去 s 再去 es：rates 是 rate+s，剥 es 会得到 rat（另一个词）
  const rules = [
    [/ies$/, 'y'], [/ied$/, 'y'], [/ying$/, 'ie'],
    [/ier$/, 'y'], [/iest$/, 'y'],
    [/ing$/, ''], [/ing$/, 'e'], [/ed$/, ''], [/ed$/, 'e'],
    [/s$/, ''], [/es$/, ''], [/ly$/, ''], [/er$/, ''], [/er$/, 'e'],
    [/est$/, ''], [/est$/, 'e']
  ]
  for (const [pattern, replacement] of rules) {
    if (pattern.test(word)) {
      const candidate = word.replace(pattern, replacement)
      if (candidate.length > 2 && DICT[candidate]) return candidate
    }
  }
  if (/([bcdfghjklmnpqrstvwxz])\1(ed|ing)$/.test(word)) {
    const candidate = word.replace(/([bcdfghjklmnpqrstvwxz])\1(ed|ing)$/, '$1')
    if (DICT[candidate]) return candidate
  }
  if (/([bcdfghjklmnpqrstvwxz])\1(er|est)$/.test(word)) {
    const candidate = word.replace(/([bcdfghjklmnpqrstvwxz])\1(er|est)$/, '$1')
    if (DICT[candidate]) return candidate
  }
  return null
}

function hasRare(entry) {
  return (entry.meanings || []).some((m) => m.rare)
}

function categoriesOf(entry) {
  const categories = []
  const tags = entry.tags || ''
  if (tags.indexOf('c4') >= 0) categories.push('cet4')
  if (tags.indexOf('c6') >= 0) categories.push('cet6')
  const frq = entry.frq || 0
  const collins = entry.collins || 0
  const meanings = entry.meanings || []
  const posKinds = new Set()
  meanings.forEach((m) => String((m && m.pos) || '').split('/').forEach((key) => { if (key) posKinds.add(key) }))
  // 熟词生义：手工标注的生义优先；基础词（core）跨词性的多义也算
  const coreMultiple = tags.indexOf('core') >= 0 && meanings.length >= 2 && posKinds.size >= 2
  if (hasRare(entry) || coreMultiple || (meanings.length >= 3 && frq > 0 && frq < 4000)) categories.push('familiar')
  if ((frq > 2500 || (collins > 0 && collins <= 2)) && collins < 4) categories.push('difficult')
  if ((frq > 0 && frq < 1200) || collins >= 4) categories.push('frequent')
  // 基础词若没有任何分类，归入高频，避免在筛选页看不到
  if (!categories.length && tags.indexOf('core') >= 0) categories.push('frequent')
  // 超纲词没有语料词频时（unfollow / greenwashing 这类新词）没有分类会从筛选页消失，
  // 统一归到重难点
  if (!categories.length && entry.outside) categories.push('difficult')
  return categories
}

// 词库把少数英式口语/冷僻义也标成了常规义项（crack 的「第一流的」「啪地一声」），
// 阅读场景要的是书面常用义，这些直接剔除，避免误导
const DROP_SENSES = Object.assign(Object.create(null), {
  crack: ['第一流的', '啪地一声']
})

function isDroppedSense(word, def) {
  const list = DROP_SENSES[word]
  if (!list) return false
  return list.some((piece) => String(def || '').indexOf(piece) >= 0)
}

// 词性可能是合并形式（n./v.，来自跨词性重复义项清理），判断时要按段匹配
function posHas(pos, key) {
  return String(pos || '').split('/').indexOf(key) >= 0
}

// 词库原始释义常常把一串近义词堆在一起（州, 状态, 情形, 国家, 政府, 领土, 国务, 社会地位），
// 直接展示又长又重复。统一做四步：拆开 → 去重 → 去包含 → 限量。
// 注意：build-word-seed.js 里有一份同规则的精简版，改这里时两边一起改
const GLOSS_PRIMARY_MAX = 4
const GLOSS_SECONDARY_MAX = 3

function normalizeGloss(text) {
  return String(text || '')
    .replace(/…+/g, '…')
    .replace(/\s+/g, ' ')
    .replace(/^[\s.。·:：;；,，、\-—]+|[\s.。·:：;；,，、\-—]+$/g, '')
    .trim()
}

// 比较时忽略句尾的「的」和常见异体字（撤消/撤销、帐/账），
// 否则「苍白的 / 灰白的」会因为共用「白的」被误判成同一个义项
function glossKey(text) {
  return String(text)
    .replace(/的$/, '')
    .replace(/帐/g, '账')
    .replace(/消/g, '销')
    .replace(/份/g, '分')
}

// 两条释义是不是说的同一个意思：包含关系（国 / 国家、社会地位 / 地位）
// 或短词重叠过多（部分 / 局部、认为 / 以为）
function isNearGloss(a, b) {
  const left = glossKey(a)
  const right = glossKey(b)
  if (left === right) return true
  if (left.indexOf(right) >= 0 || right.indexOf(left) >= 0) return true
  if (left.length < 2 || right.length < 2) return false
  if (Math.abs(left.length - right.length) > 2) return false
  const chars = new Set(left.split(''))
  const other = new Set(right.split(''))
  let hit = 0
  chars.forEach((ch) => { if (other.has(ch)) hit += 1 })
  return hit / Math.min(chars.size, other.size) >= 0.6
}

// 把一条释义串拆成去重后的义项列表；词库按重要性从前往后排，
// 遇到包含关系时保留先出现的那条（气候 / 气候区 保留「气候」）
function cleanGlossList(def, cap) {
  const out = []
  String(def || '').split(/[,，;；、|]/).forEach((raw) => {
    const text = normalizeGloss(raw)
    // 空义项和异常长串（词库脏数据）直接丢掉
    if (!text || text.length > 24) return
    if (out.some((item) => isNearGloss(item, text))) return
    out.push(text)
  })
  return out.slice(0, cap)
}

// 选取释义：同一词性的多行义项先合并再去重，最多 limit 行；标了生义的义项优先保留
function pickMeanings(entry, limit, word) {
  const all = (entry.meanings || [])
    .filter((m) => m.pos && m.def && !isDroppedSense(word, m.def))
  const merged = []
  all.forEach((m) => {
    const parts = String(m.pos || '').split('/')
    let hit = merged.find((item) => String(item.pos).split('/').some((key) => parts.indexOf(key) >= 0))
    if (!hit) {
      hit = { pos: m.pos, defs: [], rare: false }
      merged.push(hit)
    }
    // 同词性可能拆成好几行（part 的 v. 有两行），先拼起来统一清洗
    hit.defs.push(m.def)
    hit.rare = hit.rare || !!m.rare
  })
  const cleaned = merged.map((item, index) => ({
    pos: item.pos,
    def: cleanGlossList(item.defs.join('，'), index === 0 ? GLOSS_PRIMARY_MAX : GLOSS_SECONDARY_MAX).join('，'),
    rare: item.rare
  })).filter((item) => item.def)
  if (cleaned.length <= limit) return cleaned
  const rare = cleaned.filter((m) => m.rare)
  const normal = cleaned.filter((m) => !m.rare)
  const keepRare = rare.slice(0, 2)
  const keepNormal = normal.slice(0, Math.max(1, limit - keepRare.length))
  return cleaned.filter((m) => keepNormal.indexOf(m) >= 0 || keepRare.indexOf(m) >= 0)
}

// 常见不可数名词：物质、抽象概念、学科等。词库本身没有可数性字段，
// 这里按「有复数形式 → 可数；常见物质/抽象名词 → 不可数；两者都常说 → 可数/不可数」标注
const UNCOUNTABLE_NOUNS = new Set(('information advice news knowledge feedback guidance assistance support aid evidence proof '
  + 'research homework housework coursework schooling literacy education training teaching learning assessment evaluation '
  + 'expertise intelligence wisdom awareness attention concentration motivation enthusiasm inspiration imagination creativity '
  + 'innovation productivity efficiency competitiveness sustainability accountability transparency credibility reliability '
  + 'accessibility affordability unemployment employment labour labor agriculture manufacturing marketing advertising '
  + 'insurance banking finance accounting taxation inflation funding infrastructure globalization modernization '
  + 'industrialization urbanization commercialization privatization digitalization automation pollution contamination '
  + 'deforestation desertification erosion biodiversity wildlife scenery nature weather traffic transport transportation '
  + 'accommodation housing sanitation nutrition fitness hygiene safety privacy confidentiality corruption bureaucracy '
  + 'paperwork correspondence mail journalism publicity propaganda coverage broadcasting software hardware firmware malware '
  + 'ransomware money cash income wealth poverty welfare work consumption scarcity abundance health healthcare '
  + 'surgery immunity obesity diabetes hypertension depression insomnia burnout justice violence peace equality '
  + 'crime democracy entertainment tourism hospitality migration immigration emigration '
  + 'mathematics maths economics physics chemistry biology politics statistics ethics athletics gymnastics music poetry '
  + 'literature prose philosophy psychology sociology geography architecture engineering '
  + 'happiness sadness anger hatred courage patience confidence loneliness boredom honesty loyalty generosity humility '
  + 'beauty intelligence memory stress '
  + 'electricity energy gravity friction humidity rainfall precipitation sunshine sunlight moonlight daylight thunder '
  + 'lightning water air soil sand dust dirt mud ice snow rain steam smoke sewage garbage rubbish trash litter '
  + 'coal oil petrol gasoline fuel gas '
  + 'rice bread milk butter meat beef pork salt sugar pepper alcohol tobacco '
  + 'cotton wool silk steel gold silver concrete cement chalk ink soap toothpaste bleach '
  + 'timber lumber aluminium aluminum copper leather flour pasta wheat corn seafood poultry livestock '
  + 'discrimination prejudice racism sexism ageism harassment bullying cyberbullying surveillance '
  + 'misinformation disinformation anonymity autonomy competence proficiency fluency accuracy precision '
  + 'clarity consistency coherence integrity dignity morale morality spirituality rationality logic reasoning '
  + 'cognition consciousness existence essence significance relevance validity legitimacy sovereignty '
  + 'capitalism socialism communism colonialism imperialism nationalism patriotism optimism pessimism '
  + 'idealism realism materialism consumerism individualism feminism activism skepticism scrutiny '
  + 'flexibility mobility stability prosperity suffering deprivation exclusion inclusion numeracy '
  + 'resilience wellbeing enforcement terrorism unhappiness dna '
  + 'furniture equipment machinery clothing luggage baggage jewellery jewelry'
).split(' ').filter(Boolean))

// 可数 / 不可数都常说：既可以是概念，也可以指具体的一份、一种
const DUAL_NOUNS = new Set(('business experience success failure damage waste food fruit cheese coffee tea beer wine juice '
  + 'medicine technology science art law war analysis evaluation treatment therapy '
  + 'investment profit loss revenue expenditure communication language speech writing painting sculpture design fashion '
  + 'industry trade transport accommodation security shelter freedom liberty inequality infrastructure capital '
  + 'fuel oil gas light sound noise glass paper wood iron plastic rubber fish chicken shampoo detergent paint glue tape '
  + 'vocabulary data media staff currency credit debt growth demand supply climate temperature pressure memory truth '
  + 'love fear pride kindness stress risk change development history time space '
  + 'diversity criticism bias authority uncertainty complexity'
).split(' ').filter(Boolean))

function countOf(word, entry) {
  const value = String(word || '').trim().toLowerCase()
  if (!value) return ''
  if (DUAL_NOUNS.has(value)) return 'C/U'
  if (UNCOUNTABLE_NOUNS.has(value)) return 'U'
  if (entry && entry.forms && entry.forms.plural) return 'C'
  // 名词默认按可数处理；真正的不可数名词都已列在上面的集合里
  return 'C'
}

// 只给名词义项挂可数性，动词/形容词等保持原样
function withCount(meanings, word, entry) {
  const count = countOf(word, entry)
  if (!count) return meanings
  return (meanings || []).map((item) => {
    if (!posHas(item.pos, 'n.') && !posHas(item.pos, 'pl.')) return item
    return Object.assign({}, item, { count })
  })
}

function toMeaning(m) {
  const out = { pos: m.pos, definition: m.def, rare: !!m.rare }
  if (m.count) out.count = m.count
  return out
}

// 纯功能词（介词、连词等）不做生词展示，除非标注了生义
const FUNC_POS = new Set(['prep.', 'conj.', 'pron.', 'art.', 'num.', 'int.', 'aux.'])

function isFunctionWord(meanings) {
  return meanings.every((m) => !m.rare && String(m.pos || '').split('/').every((pos) => FUNC_POS.has(pos)))
}

// 难度分：frq 越大越少见，越值得讲；熟词生义永远排最前
function difficultyScore(entry, level) {
  const tags = entry.tags || ''
  const basic = tags.indexOf('core') >= 0 && !(entry.frq > 0)
  // common.json 里的基础词统一是 frq 0 / rank 2000，直接按 2000 算会挤掉真正的四六级词
  let score = entry.frq > 0 ? entry.frq : (basic ? 800 : (entry.rank || 2000))
  if (tags.indexOf('c6') >= 0) score += level === 'cet6' ? 700 : 250
  if (tags.indexOf('c4') >= 0 && level === 'cet4') score += 300
  // 熟词生义优先，但 tree 这类基础词的生义只是「顺带一提」，不该压过正文难词
  if (hasRare(entry)) score += basic ? 1200 : 5000
  return score
}

// 词典条目里有没有动词义项：-al 派生词按名词还是形容词处理要用
function hasVerbSense(entry) {
  return (entry.meanings || []).some((m) => posHas(m.pos, 'v.') && m.def)
}

// 词形变化 → 原形：用词库自带的 forms 反查，覆盖 went / taken / women / higher 这类
// 规则还原看不出来的变化。名词复数和形容词比较级/最高级一并建索引，
// 否则 women 以外的规则复数、higher 这类比较级会落到「超纲词」
let formCache = null
function formIndex() {
  if (formCache) return formCache
  const DICT = dict()
  // 无原型对象：constructor / toString 这类词条名会撞上 Object.prototype
  const index = Object.create(null)
  Object.keys(DICT).forEach((base) => {
    const entry = DICT[base]
    const forms = entry && entry.forms
    if (!forms) return
    ;['third', 'past', 'pp', 'ing', 'plural', 'comp', 'sup'].forEach((key) => {
      const value = typeof forms[key] === 'string' ? forms[key].trim().toLowerCase() : ''
      if (value && value !== base && !index[value]) index[value] = base
    })
  })
  formCache = index
  return index
}

// 抽取口径：所有词形统一还原成原形（boundaries → boundary），
// 词库没收录的超纲词返回 entry: null，交给后面的「超纲词」分支处理
function resolveHead(surface) {
  const DICT = dict()
  const irregular = IRREGULAR_PLURALS[surface]
  if (irregular && DICT[irregular]) return { head: irregular, key: irregular, entry: DICT[irregular] }
  if (DICT[surface]) return { head: surface, key: surface, entry: DICT[surface] }
  const irregularForm = EXTRA_IRREGULAR_FORMS[surface]
  if (irregularForm && DICT[irregularForm]) {
    return { head: irregularForm, key: irregularForm, entry: DICT[irregularForm] }
  }
  const base = formIndex()[surface]
  if (base && DICT[base]) return { head: base, key: base, entry: DICT[base] }
  const lemma = toLemma(surface)
  if (lemma && DICT[lemma]) {
    // 生词表统一显示原形：boundaries → boundary，corporations → corporation
    return { head: lemma, key: lemma, entry: DICT[lemma] }
  }
  return { head: surface, key: surface, entry: null }
}

// 派生词：implementation / abusive / dramatically 这类词库没单收，
// 但词根就是四六级词，不能算超纲词
const DERIV_STRIP = [
  [/ically$/, 'y'], [/ical$/, 'y'], [/ically$/, 'ic'], [/ical$/, 'ic'],
  // 名词化后缀要能回到动词原形：rejuvenation → rejuvenate、decision → decide、
  // application → apply；错的候选会被词库存在性检查过滤掉
  [/ications?$/, 'y'], [/ations?$/, 'ate'], [/itions?$/, 'ite'], [/utions?$/, 'ute'], [/sions?$/, 'de'],
  [/ations?$/, ''], [/itions?$/, ''], [/tions?$/, ''], [/sions?$/, ''],
  [/ments?$/, ''], [/ances?$/, ''], [/ences?$/, ''],
  [/enc(?:y|ies)$/, 'ent'], [/anc(?:y|ies)$/, 'ant'],
  [/ities$/, 'y'], [/ity$/, ''], [/iness$/, 'y'], [/ness(es)?$/, ''],
  [/ships?$/, ''], [/ery$/, 'e'], [/ests?$/, ''],
  [/ables?$/, ''], [/ibles?$/, ''], [/ively$/, ''], [/atives?$/, ''], [/itives?$/, ''], [/sives?$/, ''], [/ives?$/, ''],
  [/ably$/, 'able'], [/ibly$/, 'ible'],
  [/ously$/, ''], [/ous$/, ''], [/ally$/, ''], [/als?$/, ''], [/ly$/, ''],
  [/ists?$/, ''], [/isms?$/, ''], [/izes?$/, ''], [/ises?$/, ''], [/ify$/, ''],
  [/ings?$/, ''], [/eds?$/, ''],
  [/ers?$/, ''], [/ors?$/, ''], [/ants?$/, ''], [/ents?$/, '']
]

function derivStems(word) {
  const stems = []
  for (const [pattern, replacement] of DERIV_STRIP) {
    if (!pattern.test(word)) continue
    const stem = word.replace(pattern, replacement)
    // 允许 3 个字母的词干：tiredness → tired → tir + e = tire
    if (stem.length >= 3) stems.push(stem)
  }
  return stems
}

// 词库没有原词时，按派生后缀逐层回退找词根（noticeably → noticeable → notice），
// 词根必须是四六级/核心词才算数
function resolveDerivative(word) {
  const DICT = dict()
  const queue = derivStems(word).map((stem) => ({ stem, depth: 1 }))
  const seen = new Set()
  while (queue.length) {
    const node = queue.shift()
    if (seen.has(node.stem)) continue
    seen.add(node.stem)
    for (const candidate of [node.stem, `${node.stem}e`]) {
      const entry = DICT[candidate]
      if (!entry) continue
      const tags = entry.tags || ''
      if (tags.indexOf('c4') < 0 && tags.indexOf('c6') < 0 && tags.indexOf('core') < 0) continue
      return { word: candidate, entry }
    }
    if (node.depth < 2) {
      derivStems(node.stem).forEach((stem) => queue.push({ stem, depth: node.depth + 1 }))
    }
  }
  return null
}

// 词库的 der 列表本身带派生词释义（abusive adj. 恶言谩骂的…），
// 直接反查比让模型猜更准，也不用等 AI 补全
let derIndexCache = null
function derIndex() {
  if (derIndexCache) return derIndexCache
  const DICT = dict()
  const index = Object.create(null)
  Object.keys(DICT).forEach((base) => {
    const list = DICT[base] && Array.isArray(DICT[base].der) ? DICT[base].der : []
    list.forEach((der) => {
      if (!der || !der.w || !der.def) return
      const key = String(der.w).trim().toLowerCase()
      if (key && !index[key]) index[key] = { base, pos: der.pos || '', definition: String(der.def) }
    })
  })
  derIndexCache = index
  return index
}

// 扩展词库里的派生词反向登记：popularization 的 base 是 popularize，
// 查 popularize 时就能把名词形式一起列出来
let derivedBaseCache = null
function derivedBase() {
  if (derivedBaseCache) return derivedBaseCache
  const map = Object.create(null)
  try {
    const advanced = require('./advanced.json')
    Object.keys(advanced).forEach((word) => {
      const entry = advanced[word]
      const base = entry && entry.base ? String(entry.base).trim().toLowerCase() : ''
      if (!base || base === word) return
      const meaning = (entry.meanings || [])[0] || {}
      if (!map[base]) map[base] = []
      map[base].push({ w: word, pos: meaning.pos || '', def: meaning.def || '' })
    })
  } catch (error) {
    derivedBaseCache = {}
    return derivedBaseCache
  }
  derivedBaseCache = map
  return map
}

// 连字符/空格归一：like-minded 与 likeminded、well being 视为同一个词，
// 用户少打或漏打连字符也能查到
let compactIndexCache = null
function compactIndex() {
  if (compactIndexCache) return compactIndexCache
  const DICT = dict()
  const index = Object.create(null)
  Object.keys(DICT).forEach((key) => {
    const compact = key.replace(/[-\s]/g, '')
    if (compact && !index[compact]) index[compact] = key
  })
  compactIndexCache = index
  return index
}

function resolveCompact(word) {
  const compact = String(word || '').replace(/[-\s]/g, '')
  if (!compact) return ''
  const key = compactIndex()[compact]
  return key && dict()[key] ? key : ''
}

// -ly 结尾的形容词，不能按副词规则处理
const LY_ADJECTIVES = new Set(('friendly lovely lonely lively likely deadly costly elderly holy silly ugly early daily weekly '
  + 'monthly yearly only orderly timely untimely unlikely disorderly scholarly curly').split(' '))

// 派生后缀 → 派生词词性
// -ly 必须在形容词规则之前判断，否则 dramatically 会先命中 ically/ally 落到 adj.
const DERIV_POS_RULES = [
  [/ations?$|itions?$|tions?$|sions?$|ments?$|ances?$|ences?$|ities$|ity$|ness(es)?$|isms?$|enc(?:y|ies)$|anc(?:y|ies)$|ships?$|ery$|ings?$/, 'n.'],
  [/ively$|ives?$|ables?$|ibles?$|ously$|ous$|ical$|al$|ests?$/, 'adj.'],
  [/ly$/, 'adv.'],
  [/ers?$|ors?$|ists?$|ants?$|ents?$/, 'n.']
]

function derivedPos(word) {
  if (LY_ADJECTIVES.has(word)) return 'adj.'
  for (const [pattern, pos] of DERIV_POS_RULES) {
    if (pattern.test(word)) return pos
  }
  return ''
}

// -al 既可能是名词（dismissal）也可能是形容词（natural）：词根是动词时按名词处理
function refinedPos(word, entry) {
  const pos = derivedPos(word)
  if (/als?$/.test(word) && entry && hasVerbSense(entry)) return 'n.'
  return pos
}

// 用词根释义按派生词词性拼一条可读释义（implementation ← implement 实现/使生效/执行）
function synthesizeSenses(word, entry) {
  const pos = refinedPos(word, entry)
  if (!pos || !entry) return []
  // 动作名词（implementation / tiredness）优先取动词义，其余名词（partnership）优先取名词义
  const actionNoun = /(ation|ition|tion|sion|ment|ance|ence|ity|ness|ism)$/.test(word)
  const order = pos === 'adj.'
    ? ['adj.', 'v.', 'n.']
    : (pos === 'adv.' ? ['adj.'] : (actionNoun ? ['v.', 'n.', 'adj.'] : ['n.', 'v.', 'adj.']))
  const source = order
    .map((key) => (entry.meanings || []).find((m) => posHas(m.pos, key) && m.def))
    .find(Boolean)
  if (!source) return []
  const parts = cleanGlossList(source.def, 3)
  // transparency 的词根是形容词「透明的」：名词去掉「的」，副词换成「地」；名词词根做形容词时补「的」
  const fixed = parts.map((s) => {
    if (pos === 'n.') return s.replace(/的$/, '')
    if (pos === 'adv.') return s.replace(/的$/, '地')
    if (pos === 'adj.' && posHas(source.pos, 'n.') && !/的$/.test(s)) return `${s}的`
    return s
  })
  return [{ pos, definition: fixed.join(', '), rare: false }]
}

// 词库没单收的派生词：返回词根、词根条目和一条兜底释义，
// 保证卡片上先有内容，模型可用时再被更准确的义项覆盖
function derivedInfo(word) {
  const DICT = dict()
  const variants = [word, word.replace(/s$/, ''), word.replace(/es$/, '')]
  for (const variant of variants) {
    const found = derIndex()[variant]
    if (!found) continue
    return {
      baseWord: found.base,
      entry: DICT[found.base] || null,
      senses: found.definition
        ? [{ pos: found.pos || derivedPos(word) || 'n.', definition: found.definition, rare: false }]
        : []
    }
  }
  const derived = resolveDerivative(word)
  if (!derived) return null
  return { baseWord: derived.word, entry: derived.entry, senses: synthesizeSenses(word, derived.entry) }
}

// 基础动词的不规则变形：这些词学生早就会，不能当成超纲生词收进来
const IRREGULAR_FORMS = new Set(('arose arisen awoke awoken was were been bore borne born beat beaten became become '
  + 'began begun bent bet bound bit bitten bled blew blown broke broken bred brought built burnt burst bought caught '
  + 'chose chosen came come cost crept cut dealt dug did done drew drawn dreamt drank drunk drove driven ate eaten '
  + 'fell fallen fed felt fought found fled flew flown forbade forbidden forgot forgotten forgave forgiven froze frozen '
  + 'got gotten gave given went gone ground grew grown hung had heard hid hidden hit held hurt kept knelt knew known '
  + 'laid led leant leapt learnt left lent let lay lain lit lost made meant met mistook mistaken paid proved proven put '
  + 'quit read rode ridden rang rung rose risen ran said saw seen sought sold sent set sewed sewn shook shaken shone shot '
  + 'showed shown shrank shrunk shut sang sung sank sunk sat slept slid spoke spoken sped spent spilt spun spat split spoilt '
  + 'spread sprang sprung stood stole stolen stuck stung stank stunk struck striven swore sworn swept swam swum swung took '
  + 'taken taught tore torn told thought threw thrown thrust trod trodden understood undertook undertaken undid undone '
  + 'upset woke woken wore worn wove woven wept won wound withdrew withdrawn wrote written').split(' '))

// 派生后缀：词库没收、但明显是学术/进阶词时才收进生词表
const DERIV_SUFFIX = /(tion|sion|ment|ness|ity|ance|ence|able|ible|ive|ous|ical|ism|ist|ize|ise|ify|ular|ary|ory|ate)$/

// 超基础词：词库里偶尔漏收（give / great），但它们不是生词，
// 不能因为「查不到词条」被当成超纲词收进生词表
const BASIC_WORDS = new Set(('good bad big small new old great little long short high low young able sure true false '
  + 'give go make take get see know think tell feel leave keep begin hear run bring sit meet understand speak spend grow '
  + 'buy send build sell do have be say come find look use work seem try ask need want help call show play move live '
  + 'believe happen write provide stand lose pay include continue learn change lead watch follow stop create read win '
  + 'offer remember love consider appear wait serve die expect stay fall cut reach kill remain suggest raise pass report '
  + 'decide pull turn start put let set hold keep mean become leave bring happen begin end open close start finish '
  + 'thing things something nothing everything anyone everyone someone people person man woman child world life time year '
  + 'day night week month home house school work money hand eye head way place case point fact group problem right left '
  + 'same different important possible difficult easy hard clear simple common real natural human social public private '
  + 'large small main major minor local national global international recent current modern future past early late '
  + 'increase decrease rise drop grow change develop reduce improve create produce support provide include receive '
  + 'allow require suggest consider explain describe discuss compare decide choose avoid agree argue claim expect '
  + 'better best worse worst more most less least much many few enough both all some any each every other another').split(' '))

// 基础词的常见变形也一并排除（greatest / gives / running）
function isBasicWord(word) {
  if (BASIC_WORDS.has(word)) return true
  const rules = [
    [/ies$/, 'y'], [/ied$/, 'y'], [/ing$/, ''], [/ing$/, 'e'], [/ed$/, ''], [/ed$/, 'e'],
    [/est$/, ''], [/er$/, ''], [/ly$/, ''], [/s$/, ''], [/es$/, '']
  ]
  return rules.some(([pattern, replacement]) => BASIC_WORDS.has(word.replace(pattern, replacement)))
}

// 高中及以前已经反复背过的高频词（frq 越小越常用）不再收进生词表
const HIGH_SCHOOL_FREQ = 2000
// 这类词里保留的熟词生义条数上限
const HIGH_SCHOOL_LIMIT = 2
// 词库外的进阶词上限：真正没见过的难词多半不在词库里，名额要给足
const EXTRA_LIMIT = 20

// 星级口径：按「备考标尺」分四级、六级两套，同一个词在两套标尺下星级可以不同。
// 标尺先看词在不在该级别的大纲里（词表标签 c4 = 四级大纲，c6 = 六级大纲；六级考试覆盖
// 四级词，所以六级标尺把带 c4 / c6 的词都算在范围内）。
// 星级优先读 exam-stars.json：那是 238 套真题正文的实测覆盖率（四级 76 套 / 六级 76 套），
// ★★★ = 出现在 10% 以上试卷，★★ = 2.5% 以上，其余大纲词 ★；大纲外词一律 ★。
// 表里查不到时才退回旧的 COCA / BNC 语料排名口径，保证任何词都有兜底星级。
const CET_HIGH_MAX = 3000
const CET_MID_MAX = 9000

let examStars = null
let examStarsError = ''
function starTable() {
  if (examStars) return examStars
  try {
    examStars = require('./exam-stars.json')
  } catch (error) {
    examStars = {}
    examStarsError = error && error.message ? error.message : String(error)
    console.error('exam-stars.json 加载失败，星级退回语料排名口径：', examStarsError)
  }
  return examStars
}

function freqLevelFor(word, entry, target) {
  if (!entry) return 0
  const key = String(word || '').trim().toLowerCase()
  const hit = key ? starTable()[key] : null
  if (hit) return target === 'cet6' ? (Number(hit[1]) || 0) : (Number(hit[0]) || 0)
  const tags = entry.tags || ''
  // 大纲外补充收录的外刊进阶词 / 话题词：对哪一级都是超纲，两个标尺都算一星
  if (entry.outside) return 1
  // 基础词（高中及以前就该掌握）在哪个级别的真题里出现频率都最高，两个标尺都给满星
  if (tags.indexOf('core') >= 0) return 3
  const cet4 = tags.indexOf('c4') >= 0
  const cet6 = tags.indexOf('c6') >= 0
  const inSyllabus = target === 'cet6' ? (cet4 || cet6) : cet4
  if (!inSyllabus) return 1
  const rank = Number(entry.frq) || Number(entry.bnc) || 0
  if (rank > 0) {
    if (rank <= CET_HIGH_MAX) return 3
    if (rank <= CET_MID_MAX) return 2
    return 1
  }
  const collins = Number(entry.collins) || 0
  if (collins >= 5) return 3
  if (collins >= 4) return 2
  if (collins >= 1) return 1
  return 0
}

// 两套星级一次算好随文章一起存下，页面按用户选中的备考标尺取对应的那套
function freqLevelsOf(word, entry) {
  return { freq4: freqLevelFor(word, entry, 'cet4'), freq6: freqLevelFor(word, entry, 'cet6') }
}

// 超纲词判定：词库没收录不等于不该学，multinational / relentless 这类必须进生词表。
// 长词或带派生后缀才收，基础词、不规则变形、比较级最高级都不收
function isExtraWord(word, nameLike) {
  if (IRREGULAR_FORMS.has(word) || nameLike.has(word) || isBasicWord(word)) return false
  if (!/[aeiouy]/.test(word)) return false
  // 比较级 / 最高级是同一个词的变形，不单独收
  if (/(ier|iest)$/.test(word)) return false
  if (word.length < 8) return false
  return word.length >= 9 || DERIV_SUFFIX.test(word)
}

function pickVocabulary(sentences, level, learned) {
  const known = learned && learned.words instanceof Map
    ? learned.words
    : (learned instanceof Map ? learned : new Map())
  const seen = new Set()
  const families = new Set()
  const picked = []
  const freq = {}
  // 句中非首词位置出现的大写词基本是人名/地名/机构名，超纲词判定要排除
  const nameLike = new Set()
  let totalWords = 0
  let extraCount = 0
  let familiarCount = 0

  sentences.forEach((sentence) => {
    wordsOf(sentence).forEach((raw, index) => {
      const lower = raw.toLowerCase().replace(/'s$/, '')
      if (!lower) return
      freq[lower] = (freq[lower] || 0) + 1
      if (index > 0 && /^[A-Z]/.test(raw)) nameLike.add(lower)
    })
  })

  for (const sentence of sentences) {
    const words = wordsOf(sentence)
    words.forEach((raw, index) => {
      totalWords += 1
      const lower = raw.toLowerCase().replace(/'s$/, '')
      if (lower.length < 4 || STOP_WORDS.has(lower)) return
      if (isNameLike(raw, index === 0)) return
      const resolved = resolveHead(lower)
      const head = resolved.head
      if (seen.has(head)) return
      // 词形还原可能把 rates 弄成 rat：正文里没有这个整词（含变形）就不收
      if (!appearsInText(head, resolved.entry ? resolved.entry.forms : null, sentence)) return

      // 已经记住的词不再出现（也不再送模型），第二篇文章只会越抽越少
      if (known.has(head)) return

      let item = null
      if (resolved.entry) {
        const entry = resolved.entry
        const meanings = withCount(pickMeanings(entry, 3, head), head, entry)
        if (!meanings.length) return
        if (isFunctionWord(meanings)) return
        const categories = categoriesOf(entry)
        // 高中及以前就该掌握的词（core 基础词 + 高频词）原则上不进生词表，
        // 只有词表标了熟词生义的才留，而且每篇最多留 2 个，避免整篇都是老面孔
        const highSchool = ((entry.tags || '').indexOf('core') >= 0 && !(entry.frq > 0))
          || (entry.frq > 0 && entry.frq <= HIGH_SCHOOL_FREQ)
        if (highSchool) {
          if (!hasRare(entry) || familiarCount >= HIGH_SCHOOL_LIMIT) return
          familiarCount += 1
        }
        const levels = freqLevelsOf(resolved.key || head, entry)
        item = {
          id: '',
          word: head,
          phonetic: entry.ph ? `/${entry.ph}/` : '',
          meanings: meanings.map(toMeaning),
          categories,
          forms: entry.forms || {},
          derivatives: entry.der || [],
          // 星级：四级 / 六级两套（3 高频 / 2 常考 / 1 低频 / 0 未收录）
          freq4: levels.freq4,
          freq6: levels.freq6,
          score: difficultyScore(entry, level)
        }
      } else {
        // 词库外的进阶词：先占位收录，词性/释义/音标由 AI 精讲补全
        if (extraCount >= EXTRA_LIMIT || !isExtraWord(lower, nameLike)) return
        extraCount += 1
        // 四六级词的派生形式（implementation ← implement）继承词根级别和释义，
        // 不能因为词库没单收就归成重难点、也不能一直停在「释义待补全」
        const info = derivedInfo(lower)
        const baseCategories = info && info.entry
          ? categoriesOf(info.entry).filter((key) => key === 'cet4' || key === 'cet6')
          : []
        const meanings = info ? withCount(info.senses, info.baseWord, info.entry) : []
        const levels = freqLevelsOf(info && info.baseWord, info && info.entry)
        item = {
          id: '',
          word: head,
          phonetic: '',
          meanings,
          categories: baseCategories.length ? baseCategories : ['difficult'],
          forms: {},
          derivatives: [],
          baseWord: info ? info.baseWord : '',
          // 词库外的派生词沿用词根的真题星级，词根本身没星级时才留空
          freq4: levels.freq4,
          freq6: levels.freq6,
          pending: !meanings.length,
          score: 6200 + head.length * 40 + Math.min(freq[lower] || 1, 5) * 120
        }
      }

      // 已记住的词在上面已经跳过，这里不再做标记

      // 同一词族只收一次，避免 develop / development 连着出现
      const family = familyKey(head)
      if (families.has(family)) return
      seen.add(head)
      families.add(family)
      item.sentence = sentence.length > 160 ? `${sentence.slice(0, 157)}…` : sentence
      picked.push(item)
    })
  }

  // 词数跟着篇幅走：约每 8 个词留 1 个学习词，上限 60 条，
  // 已记住的词会被跳过，所以同一篇文章第二次出现时会自然变少
  const target = Math.max(20, Math.min(60, Math.round(totalWords / 8)))
  const list = picked
    .sort((a, b) => b.score - a.score || a.word.localeCompare(b.word))
    .slice(0, target)
    .map((item) => {
      const copy = Object.assign({}, item)
      delete copy.score
      return copy
    })
  // 全部词都要掌握，语义上不再区分核心/拓展，只保留固定的词条 id
  return list.map((item, index) => Object.assign(item, { id: `w${index + 1}` }))
}

function buildUnitData(text, level, learned) {
  const sentences = splitSentences(text)
  if (!sentences.length) return null

  const safe = learned && typeof learned === 'object' ? learned : emptyLearned()
  const vocabulary = pickVocabulary(sentences, level, safe)
  const grammarPoints = buildGrammarPoints(sentences, 16, safe.grammars)
  const phrases = buildPhrases(text, 60, safe.phrases)

  return {
    version: 3,
    // 词汇/词组抽取规则版本：study 发现旧版本会在重新选中文章时自动重解析
    // 3：释义按词性合并、剔除口语义项，派生词继承词根级别
    // 4：派生词直接带词根释义（implementation 不再空白），释义按书面语重排
    // 5：已记住的词/词组/语法不再出现；高中基础词不占名额；难词名额扩大；词组全量收录
    // 6：补齐 as 系列语法点（时间/原因/让步/定语从句、as long as、as if、as … as）
    // 7：补齐词法与句法（介词+which、主语/表语从句、让步/条件/目的状语、情态+have done、
    //    wish/if only、not so much as、too…to、wh-ever、强调 do、完全倒装、主谓一致、
    //    比较级修饰、动名词主语、分词定语、不定式、限制性定语从句）
    // 8：语法卡新增分步理解（steps）与分块翻译（chunks），词组补齐动词+介词搭配
    // 9：关联连词只收完整结构（not only … but also），不再出现孤立的 not only
    // 10：词组库扩容到 500+ 条，补齐 be + 分词、动词短语、话题名词搭配与衔接语
    // 11：词汇分核心/拓展，并按 COCA/BNC 真实语料排名标注三档词频
    extractVersion: EXTRACT_VERSION,
    level: level || 'cet4',
    categoryOptions: CATEGORY_OPTIONS,
    vocabulary,
    grammarPoints,
    phrases,
    stats: {
      sentences: sentences.length,
      vocabulary: vocabulary.length,
      grammarPoints: grammarPoints.length,
      phrases: phrases.length
    }
  }
}

// ---------- 同根词与形近词 ----------
// 词卡除了变形，还想看到「同根词」和「拼写很像的词」，方便联想记忆。
// 词库的 der 只登记了一部分词根的派生词，其余按词干归并补足；
// 形近词按「首二字母 / 尾三字母」分桶后算编辑距离，避免全表两两比较
let relatedIndex = null

// 长后缀优先，剥到 3 个字母为止，最多两轮
const STEM_SUFFIXES = [
  'ologically', 'ological', 'ologists', 'ologist', 'ologies', 'ology',
  'ization', 'isation', 'ational', 'ations', 'ation', 'itions', 'ition',
  'ments', 'ment', 'nesses', 'ness', 'ities', 'ity', 'ances', 'ance', 'ences', 'ence',
  'ency', 'ancy', 'antly', 'ent', 'ant', 'ables', 'able', 'ibles', 'ible',
  'ically', 'ally', 'ical', 'ics', 'ic',
  'ives', 'ive', 'ings', 'ing', 'eds', 'ed', 'ers', 'er', 'ors', 'or',
  'ists', 'ist', 'isms', 'ism', 'ious', 'ous', 'ship', 'hood', 'ward', 'wise',
  'cratic', 'cracy', 'crat', 'ique',
  'ly', 'ion', 'ate', 'ize', 'ise', 'al'
]

function stemOf(word) {
  let stem = word
  for (let round = 0; round < 4; round += 1) {
    // 逐轮剥后缀，直到剥不动；第二轮起不剥两个字母的后缀（generate 会被 er 削成 gen），
    // 并且不剥 ic（implic 会变成 impl，和 implant 撞车）
    const minLeft = round === 0 ? 3 : 4
    const minSuffix = round === 0 ? 1 : 3
    let hit = false
    for (let i = 0; i < STEM_SUFFIXES.length; i += 1) {
      const suffix = STEM_SUFFIXES[i]
      if (round > 0 && suffix === 'ic') continue
      if (suffix.length >= minSuffix && stem.endsWith(suffix) && stem.length - suffix.length >= minLeft) {
        stem = stem.slice(0, -suffix.length)
        hit = true
        break
      }
    }
    if (!hit) break
  }
  // 只在词干够长时去词尾 e（nature → natur），否则 implement 会变成 impl、和 implant 撞车
  if (stem.endsWith('e') && stem.length >= 6) stem = stem.slice(0, -1)
  // academy / academic、economy / economic：去掉词尾 y 后再比词干
  if (stem.endsWith('y')) stem = stem.slice(0, -1)
  return stem
}

function pushBucket(map, key, word) {
  const list = map.get(key)
  if (list) list.push(word)
  else map.set(key, [word])
}

// 词干只差一两个字母也算同根（generate / generative、nation / native），
// 短词干不放宽，避免 implement 和 implant 这类误并
function sameStem(a, b) {
  if (a === b) return true
  const short = a.length <= b.length ? a : b
  const long = short === a ? b : a
  return short.length >= 5 && long.startsWith(short) && long.length - short.length <= 2
}

function buildRelatedIndex() {
  if (relatedIndex) return relatedIndex
  const all = dict()
  const stems = new Map()
  const owners = new Map()
  const head2 = new Map()
  const tail3 = new Map()
  Object.keys(all).forEach((word) => {
    if (!/^[a-z]{3,}$/.test(word)) return
    pushBucket(stems, stemOf(word), word)
    const der = Array.isArray(all[word].der) ? all[word].der : []
    der.forEach((item) => {
      const child = String((item && item.w) || '').toLowerCase()
      // 只认第一次登记的词根，避免同一个派生词挂到多个词根上
      if (child && !owners.has(child)) owners.set(child, word)
    })
    if (word.length >= 4) {
      pushBucket(head2, word.slice(0, 2), word)
      pushBucket(tail3, word.slice(-3), word)
    }
  })
  relatedIndex = { stems, owners, head2, tail3 }
  return relatedIndex
}

// 带相邻字母互换的编辑距离（quite / quiet 只算一步）
function editDistance(a, b) {
  const m = a.length
  const n = b.length
  let prev2 = null
  let prev = new Array(n + 1)
  for (let j = 0; j <= n; j += 1) prev[j] = j
  for (let i = 1; i <= m; i += 1) {
    const row = new Array(n + 1)
    row[0] = i
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let value = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, prev2[j - 2] + 1)
      }
      row[j] = value
    }
    prev2 = prev
    prev = row
  }
  return prev[n]
}

function commonPrefixLength(a, b) {
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i += 1
  return i
}

function commonSuffixLength(a, b) {
  let i = 0
  while (i < a.length && i < b.length && a[a.length - 1 - i] === b[b.length - 1 - i]) i += 1
  return i
}

// 词频越小越常见，和联想词同一套排序口径
function relatedRank(word) {
  const entry = dict()[word]
  if (!entry) return 9000
  if (entry.frq > 0) return entry.frq
  return (String(entry.tags || '').indexOf('core') >= 0) ? 4000 : (entry.rank || 6000)
}

function relatedItem(word) {
  const entry = dict()[word]
  if (!entry) return null
  const meaning = (entry.meanings || [])[0] || {}
  return {
    w: word,
    pos: meaning.pos || '',
    def: meaning.def ? String(meaning.def).split(/[,，;；]/)[0] : ''
  }
}

// 词卡上的「近义」：WordNet 同义集里释义对得上的词，最多 4 个
function synonymsOf(raw) {
  const key = String(raw || '').trim().toLowerCase()
  if (!key || !hasWord(synonyms(), key)) return []
  return (synonyms()[key] || [])
    .map((word) => relatedItem(word))
    .filter(Boolean)
    .slice(0, 4)
}

// 中文释义的用字集合
function defChars(entry) {
  const set = new Set()
  ;((entry && entry.meanings) || []).forEach((meaning) => {
    String(meaning.def || '').replace(/[^\u4e00-\u9fa5]/g, '').split('').forEach((ch) => set.add(ch))
  })
  return set
}

// 中文释义的二字片段：用来判断两个词的意思是否真的相关
// （selfie 自拍照 / selfish 自私 只共享一个「自」，不算同根）
function defBigrams(entry) {
  const set = new Set()
  ;((entry && entry.meanings) || []).forEach((meaning) => {
    const text = String(meaning.def || '').replace(/[^\u4e00-\u9fa5]/g, '')
    for (let i = 0; i + 1 < text.length; i += 1) set.add(text.slice(i, i + 2))
  })
  return set
}

function sharesMeaning(a, b) {
  if (!a || !b) return false
  const mine = defBigrams(a)
  if (!mine.size) return false
  const other = defBigrams(b)
  for (const gram of other) if (mine.has(gram)) return true
  // 释义只有一个字时（beauty「美」/ beautiful「美丽的」）按单字比
  const shortA = defChars(a)
  const shortB = defChars(b)
  if (shortA.size === 1 || shortB.size === 1) {
    for (const ch of shortB) if (shortA.has(ch)) return true
  }
  return false
}

// 词卡上的两块补充：同根（派生 / 词根 / 兄弟词）与形近（拼写只差一点）
function relatedOf(raw) {
  const key = String(raw || '').trim().toLowerCase()
  const all = dict()
  const entry = all[key]
  if (!entry) return { family: [], similar: [] }
  const index = buildRelatedIndex()
  const family = []
  const seen = new Set([key])
  const push = (candidate) => {
    if (!candidate || candidate === key || seen.has(candidate) || family.length >= 4) return
    if (!all[candidate]) return
    seen.add(candidate)
    const item = relatedItem(candidate)
    if (item) family.push(item)
  }
  // 自己登记的派生词：accept → acceptance / acceptable
  ;(Array.isArray(entry.der) ? entry.der : []).forEach((item) => {
    const child = String((item && item.w) || '').toLowerCase()
    if (!child || child === key || seen.has(child) || family.length >= 4) return
    seen.add(child)
    family.push({
      w: child,
      pos: (item && item.pos) || '',
      def: (item && item.def) ? String(item.def).split(/[,，;；]/)[0] : ''
    })
  })
  // 自己就是派生词：补上词根和兄弟词，acceptance → accept / acceptable
  const root = index.owners.get(key)
  if (root) {
    push(root)
    ;((all[root] && all[root].der) || []).forEach((item) => {
      push(String((item && item.w) || '').toLowerCase())
    })
  }
  // WordNet 派生同族：词库没在 der 里登记的派生关系（diversion → divert / diverse）
  // 也补进来，排在词干启发式前面，避免被拼写更接近但不同源的词挤掉
  if (hasWord(relations(), key)) (relations()[key] || []).forEach(push)
  // 同词干：academy / academic、generate / generation；三个字母的词干太容易撞车（create / creed），不用
  // 词干相同还要中文释义有一个共同用字，挡掉 selfie / selfish 这类只是前缀相同的词
  const pushStem = (candidate) => {
    if (!candidate || candidate === key) return
    if (!sharesMeaning(entry, all[candidate])) return
    push(candidate)
  }
  const stem = stemOf(key)
  if (stem.length >= 4) (index.stems.get(stem) || []).forEach(pushStem)
  ;(index.head2.get(key.slice(0, 2)) || []).forEach((candidate) => {
    const other = stemOf(candidate)
    // 三个字母的词干很容易碰巧相同：create / creed、apply / appal，要求词本身前四个字母也一致；
    // nation / native 这种真同根能留下
    if (other.length >= 4 || commonPrefixLength(key, candidate) >= 4) {
      if (sameStem(other, stem)) pushStem(candidate)
    }
  })
  // 词干启发式之后再用词根资料里人工整理的同族词补齐空位（nation → native），
  // 不抢在前面，避免 technology 这类大词根把对话、逻辑等同根词挤进来
  const rootInfo = rootOf(key)
  if (rootInfo) (rootInfo.family || []).forEach((word) => push(String(word || '').toLowerCase()))

  // 形近：拼写只差一个字母（含相邻互换）；差两个字母的只在没有更近候选时补位
  const similar = []
  // 人工整理的易混词优先：quiet / quite 这种相邻字母互换，启发式容易被别的近邻挤掉
  const taken = new Set()
  confusablesOf(key).forEach((item) => {
    const word = String((item && item.w) || '').toLowerCase()
    if (!word || word === key || seen.has(word) || taken.has(word) || similar.length >= 4) return
    const related = relatedItem(word)
    if (!related) return
    taken.add(word)
    similar.push(related)
  })
  const buckets = []
  ;(index.head2.get(key.slice(0, 2)) || []).forEach((word) => buckets.push(word))
  ;(index.tail3.get(key.slice(-3)) || []).forEach((word) => buckets.push(word))
  const near = []
  const far = []
  const relaxed = []
  buckets.forEach((candidate) => {
    if (candidate === key || seen.has(candidate) || taken.has(candidate)) return
    if (Math.abs(candidate.length - key.length) > 2) return
    if (sameStem(stemOf(candidate), stemOf(key))) return
    taken.add(candidate)
    const distance = editDistance(key, candidate)
    if (distance > 2) return
    const shared = commonPrefixLength(key, candidate) + commonSuffixLength(key, candidate)
    if (distance === 1) near.push({ word: candidate, distance, shared })
    else if (shared >= 5) far.push({ word: candidate, distance, shared })
    else relaxed.push({ word: candidate, distance, shared })
  })
  const compare = (a, b) => (b.shared - a.shared) || (a.distance - b.distance)
    || (Math.abs(a.word.length - key.length) - Math.abs(b.word.length - key.length))
    || (relatedRank(a.word) - relatedRank(b.word))
  near.sort(compare)
  far.sort(compare)
  relaxed.sort(compare)
  // 一个字母之差的候选够多时不再掺两个字母的，避免凑数
  let pool = near.length >= 2 ? near : near.concat(far)
  // 一个同根词都没有、也没有近邻（absorb / alarm / people）：放宽到共享两个字母的二级近邻，
  // 总比空着强；有同根词时宁缺毋滥
  if (!pool.length && !family.length) pool = relaxed.filter((item) => item.shared >= 2)
  pool.slice(0, 4 - similar.length).forEach((item) => {
    const related = relatedItem(item.word)
    if (related) similar.push(related)
  })
  return { family, similar }
}

// 专名与缩写（US / GDP / Google）的大小写本身就是词义：
// US 是美国，us 是我们，必须按原样查表，不能先转小写
let properCache = null
function properDict() {
  if (properCache) return properCache
  try {
    properCache = Object.assign(Object.create(null), require('./proper.json'))
  } catch (error) {
    properCache = Object.create(null)
  }
  return properCache
}

// 小写反查专名：google → Google、gdp → GDP。
// 只在普通词库查不到时才用，us / it / who 这类正常词不会被专名抢走
let properLowerCache = null
function properLowerIndex() {
  if (properLowerCache) return properLowerCache
  const table = properDict()
  const index = Object.create(null)
  Object.keys(table).forEach((key) => {
    const lower = key.toLowerCase()
    if (lower && !index[lower]) index[lower] = key
  })
  properLowerCache = index
  return index
}

// 原样命中；U.S. / U.K. / E.U. 这类带点缩写去掉点号后再按全大写匹配
function properKeyOf(raw) {
  const text = String(raw || '').trim().replace(/[’]/g, "'")
  if (!text) return ''
  const table = properDict()
  if (table[text]) return text
  if (text.indexOf('.') >= 0) {
    const compact = text.replace(/\./g, '')
    if (compact && /^[A-Z][A-Z0-9]*$/.test(compact) && table[compact]) return compact
  }
  return ''
}

function properEntry(key) {
  const raw = properDict()[key] || {}
  const entry = {
    ph: raw.ph || '',
    tags: raw.tags || 'outside',
    frq: raw.frq || 0,
    bnc: 0,
    collins: 0,
    rank: raw.rank || 0,
    outside: true,
    meanings: (Array.isArray(raw.meanings) ? raw.meanings : [])
      .filter((item) => item && item.def)
      .map((item) => ({ pos: item.pos || 'n.', def: String(item.def) }))
  }
  const levels = freqLevelsOf(key.toLowerCase(), entry)
  return {
    word: key,
    phonetic: entry.ph ? `/${entry.ph}/` : '',
    meanings: entry.meanings.map((item) => ({ pos: item.pos, definition: item.def })),
    forms: {},
    derivatives: [],
    family: [],
    similar: [],
    synonyms: [],
    root: null,
    confusables: [],
    freq4: levels.freq4,
    freq6: levels.freq6,
    categories: categoriesOf(entry)
  }
}

// 连字符复合词：按小写建索引，正文里 Much-needed / much-needed 都能命中
let compoundCache = null
function compoundDict() {
  if (compoundCache) return compoundCache
  const index = Object.create(null)
  try {
    const raw = require('./compound.json')
    Object.keys(raw).forEach((key) => {
      const lower = key.toLowerCase()
      if (!index[lower]) index[lower] = Object.assign({ word: key }, raw[key])
    })
  } catch (error) {}
  compoundCache = index
  return index
}

function compoundEntry(word, item) {
  const def = String((item && item.def) || '').trim()
  if (!def) return null
  const key = (item && item.word) || word
  return {
    word: key,
    phonetic: '',
    meanings: [{ pos: (item && item.pos) || 'adj.', definition: def }],
    forms: {},
    derivatives: [],
    family: [],
    similar: [],
    synonyms: [],
    root: null,
    confusables: [],
    freq4: 0,
    freq6: 0,
    categories: ['difficult']
  }
}

// 词表没收录的连字符词：逐段查词库，全部命中时拼一条组合释义
// （much-needed → much（许多）+ need（需要）），宁可给出可读线索也不要空着
function compoundFallback(word) {
  const parts = String(word || '').split('-').filter(Boolean)
  if (parts.length < 2 || parts.length > 4) return null
  const pieces = []
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i]
    if (!/^[a-z0-9']+$/.test(part)) return null
    const hit = lookupWord(part)
    if (!hit || !Array.isArray(hit.meanings) || !hit.meanings.length) return null
    pieces.push(`${part}（${hit.meanings[0].definition}）`)
  }
  return {
    word,
    phonetic: '',
    meanings: [{ pos: 'phr.', definition: pieces.join(' + ') }],
    forms: {},
    derivatives: [],
    family: [],
    similar: [],
    synonyms: [],
    root: null,
    confusables: [],
    freq4: 0,
    freq6: 0,
    categories: ['difficult']
  }
}

// 常见拼写偏差：手动录入或原文 OCR 会把 -ation 写成 -aion（popularizaion），
// 查词前先归一，避免一个字母之差就整条查不到
function fixCommonTypo(word) {
  if (/izaion$/.test(word)) return word.replace(/izaion$/, 'ization')
  if (/isaion$/.test(word)) return word.replace(/isaion$/, 'isation')
  if (/aion$/.test(word) && word.length > 7) return word.replace(/aion$/, 'ation')
  return word
}

// 常用搭配：从外刊 / 题库语料里统计出来的真实用法，格式 word|phrase;phrase|原句。
// 数据放在云函数里，避免小程序分包超过 2MB 上限；客户端按词批量取。
let collocationMap = null

function collocations() {
  if (collocationMap) return collocationMap
  collocationMap = new Map()
  try {
    const fs = require('fs')
    const path = require('path')
    const raw = fs.readFileSync(path.join(__dirname, 'collocations.txt'), 'utf8')
    raw.split('\n').forEach((line) => {
      if (!line) return
      const parts = line.split('|')
      const word = String(parts[0] || '').trim().toLowerCase()
      if (!word) return
      const phrases = String(parts[1] || '').split(';').map((item) => item.trim()).filter(Boolean)
      collocationMap.set(word, { phrases: phrases.slice(0, 3), example: String(parts[2] || '') })
    })
  } catch (error) {
    console.error('load collocations failed', error)
  }
  return collocationMap
}

function patternsOf(word) {
  const hit = collocations().get(String(word || '').trim().toLowerCase())
  if (!hit) return { patterns: [], patternExample: '' }
  return {
    patterns: hit.phrases.map((text) => ({ text, gloss: '' })),
    patternExample: hit.example || ''
  }
}

// 单词查询：供个人词库补全音标、词性释义、变形与派生
function lookupWord(raw) {
  const original = String(raw || '').trim().replace(/[’]/g, "'").replace(/[–—]/g, '-')
  // 专名 / 缩写先按原样查：US 是美国，us 是我们，不能一律转小写
  const properKey = properKeyOf(original)
  if (properKey) return properEntry(properKey)
  // 分词会把 COVID-19 的 COVID- 连字符带进来，先去掉首尾连字符
  const word = fixCommonTypo(original.replace(/^[-'\s]+|[-'\s]+$/g, '').toLowerCase())
  // 允许 5G、3D 这类数字开头的现代词条
  if (!word || !/^[a-z0-9][a-z0-9' -]*$/.test(word)) return null
  const lemma = toLemma(word) || word
  let key = lemma
  let entry = dict()[lemma]
  // 不规则变形（got / written / gone）在 toLemma 规则里看不出来，用词库 forms 反查
  if (!entry) {
    const base = formIndex()[word]
    if (base && dict()[base]) {
      key = base
      entry = dict()[base]
    }
  }
  // 主词库没有的生僻词（dichroism / metantimonate / deeryard）：懒加载扩展库兜底
  if (!entry) entry = extEntry(lemma)
  // 连字符复合词：先查整理好的词表（weight-loss / much-needed）
  if (!entry) {
    const compound = compoundDict()[word]
    if (compound) return compoundEntry(word, compound)
  }
  // 连字符写法不一致（likeminded / well being）时按去掉连字符后再匹配一次
  if (!entry) {
    const compact = resolveCompact(word)
    if (compact) {
      key = compact
      entry = dict()[compact]
    }
  }
  // 词表没收录的连字符词：逐段查词库拼出组合释义
  if (!entry) {
    const fallback = compoundFallback(word)
    if (fallback) return fallback
  }
  // 小写词库查不到时再反查专名：google → Google、gdp → GDP。
  // 正常词（us / it / who）在词库里已有条目，不会走到这里
  if (!entry) {
    const fallbackKey = properLowerIndex()[word]
    if (fallbackKey) return properEntry(fallbackKey)
  }
  if (!entry) {
    // 词库没单收的派生词（implementation / abusive）用词根释义兜底，不要直接查不到
    const info = derivedInfo(word)
    if (!info || !info.senses.length) return null
    const related = relatedOf(info.baseWord)
    return {
      word,
      phonetic: info.entry && info.entry.ph ? `/${info.entry.ph}/` : '',
      meanings: withCount(info.senses, info.baseWord, info.entry)
        .map((sense) => ({ pos: sense.pos, definition: sense.definition, rare: !!sense.rare, count: sense.count })),
      forms: {},
      derivatives: [],
      family: related.family,
      similar: related.similar,
      synonyms: synonymsOf(word).length ? synonymsOf(word) : synonymsOf(info.baseWord),
      root: rootOf(word) || rootOf(info.baseWord),
      confusables: confusablesOf(word),
      freq4: freqLevelsOf(info.baseWord, info.entry).freq4,
      freq6: freqLevelsOf(info.baseWord, info.entry).freq6,
      categories: info.entry
        ? categoriesOf(info.entry).filter((key) => key === 'cet4' || key === 'cet6')
        : ['difficult']
    }
  }
  const meanings = withCount(pickMeanings(entry, 4, key), key, entry).map(toMeaning)
  const related = relatedOf(key)
  // 词条自己登记的派生词 + 扩展词库里反向挂回来的派生词（popularize → popularization）
  const ownDer = Array.isArray(entry.der) ? entry.der : []
  const baseDer = derivedBase()[key] || []
  const derivatives = ownDer.concat(baseDer.filter((item) => !ownDer.some((own) => String((own && own.w) || '').toLowerCase() === item.w))).slice(0, 4)
  return {
    word: key,
    phonetic: entry.ph ? `/${entry.ph}/` : '',
    meanings,
    forms: entry.forms || {},
    derivatives,
    family: related.family,
    similar: related.similar,
    synonyms: synonymsOf(key),
    root: rootOf(key),
    confusables: confusablesOf(key),
    freq4: freqLevelsOf(key, entry).freq4,
    freq6: freqLevelsOf(key, entry).freq6,
    categories: categoriesOf(entry)
  }
}

// 输入框里敲的可能是变形或派生词：refuted → refute，dramatically → dramatic
function morphCandidates(word) {
  const DICT = dict()
  const out = []
  const push = (candidate) => {
    if (!candidate || out.indexOf(candidate) >= 0) return
    if (DICT[candidate]) out.push(candidate)
  }
  push(toLemma(word))
  derivStems(word).forEach((stem) => {
    push(stem)
    push(`${stem}e`)
  })
  return out
}

// 单词联想：生词本手动收录时按前缀补全，省得用户自己敲完整拼写。
// 除了前缀匹配，整词已收录、变形/派生词还原、变形表反查三种情况都要能命中
function suggestWords(raw, limit) {
  const prefix = String(raw || '').trim().toLowerCase().replace(/[^a-z' -]/g, '').slice(0, 24)
  // 一个字母就给出联想，随着输入变长自动收窄
  if (prefix.length < 1) return []
  const max = Math.max(1, Math.min(10, Number(limit) || 6))
  const all = dict()
  // 词频越小越常见，同频再按长度和字母序排，短词优先
  const scoreOf = (word) => {
    const entry = all[word]
    if (entry.frq > 0) return entry.frq
    return (entry.tags || '').indexOf('core') >= 0 ? 4000 : (entry.rank || 6000)
  }
  const compare = (a, b) => scoreOf(a) - scoreOf(b) || a.length - b.length || a.localeCompare(b)
  const picked = []
  const taken = new Set()
  const push = (word, entry) => {
    if (!word || taken.has(word) || picked.length >= max) return
    const item = entry || all[word]
    if (!item) return
    taken.add(word)
    picked.push({
      word,
      phonetic: item.ph ? `/${item.ph}/` : '',
      meanings: withCount(pickMeanings(item, 1, word), word, item).map(toMeaning),
      freq4: freqLevelsOf(word, item).freq4,
      freq6: freqLevelsOf(word, item).freq6
    })
  }
  // 专名 / 缩写按原样大小写返回：敲 gdp 给 GDP，敲 Google 给 Google
  const properKey = properKeyOf(raw) || (prefix.length >= 3 ? properLowerIndex()[prefix] : '')
  const proper = properDict()
  if (properKey) push(properKey, proper[properKey])
  if (properKey || /[A-Z]/.test(String(raw || '')) || prefix.length >= 3) {
    Object.keys(proper)
      .filter((key) => key !== properKey && key.toLowerCase().indexOf(prefix) === 0)
      .sort((a, b) => a.length - b.length || a.localeCompare(b))
      .forEach((key) => push(key, proper[key]))
    if (picked.length >= max) return picked
  }

  // 整词就在词库里（teach / resilience）先给出来
  push(prefix)
  // 连字符复合词：敲 much 也能带出 much-needed
  if (prefix.length >= 3) {
    const compounds = compoundDict()
    Object.keys(compounds)
      .filter((key) => key.indexOf(prefix) === 0)
      .sort((a, b) => a.length - b.length || a.localeCompare(b))
      .forEach((key) => {
        const item = compounds[key]
        push(item.word || key, {
          tags: 'outside',
          frq: 0,
          rank: 0,
          meanings: [{ pos: item.pos || 'adj.', def: item.def }]
        })
      })
    if (picked.length >= max) return picked
  }
  Object.keys(all)
    .filter((word) => word !== prefix && word.indexOf(prefix) === 0)
    .sort(compare)
    .forEach(push)
  if (picked.length >= max) return picked

  morphCandidates(prefix).forEach(push)
  if (picked.length >= max) return picked

  // 连字符写法差异：敲 likeminded 也要能联想出 like-minded
  const compactPrefix = prefix.replace(/[-\s]/g, '')
  if (compactPrefix.length >= 4) {
    const compact = compactIndex()
    const exact = compact[compactPrefix]
    if (exact) push(exact)
    Object.keys(compact)
      .filter((key) => key !== compactPrefix && key.indexOf(compactPrefix) === 0)
      .map((key) => compact[key])
      .sort(compare)
      .forEach(push)
    if (picked.length >= max) return picked
  }

  // 变形表反查：敲的是某个词条的变形（refuted / taken），给出对应的原形
  const formHits = []
  Object.keys(all).forEach((word) => {
    const forms = all[word].forms
    if (!forms || typeof forms !== 'object') return
    Object.keys(forms).forEach((key) => {
      const value = forms[key]
      if (typeof value === 'string' && value && value !== word && value.indexOf(prefix) === 0) formHits.push(word)
    })
  })
  formHits.sort(compare).forEach(push)
  return picked
}

// 中文反查英文：输入「困惑」给出 confusion / puzzle 这类词条。
// 释义文本只在首次查询时拼一次，之后复用
let meaningIndex = null

function meaningIndexRows() {
  if (meaningIndex) return meaningIndex
  const all = dict()
  const rows = []
  Object.keys(all).forEach((word) => {
    const list = all[word].meanings
    if (!Array.isArray(list) || !list.length) return
    const text = list.map((item) => String((item && item.def) || '')).join('|')
    if (text) rows.push({ word, text })
  })
  meaningIndex = rows
  return rows
}

function searchWords(raw, limit) {
  const query = String(raw || '').trim().replace(/\s+/g, '')
  if (!query || !/[\u4e00-\u9fff]/.test(query)) return []
  const max = Math.max(1, Math.min(20, Number(limit) || 8))
  const all = dict()
  const scoreOf = (word) => {
    const entry = all[word]
    if (entry.frq > 0) return entry.frq
    return (entry.tags || '').indexOf('core') >= 0 ? 4000 : (entry.rank || 6000)
  }
  return meaningIndexRows()
    .filter((row) => row.text.indexOf(query) >= 0)
    .sort((a, b) => (
      scoreOf(a.word) - scoreOf(b.word) ||
      a.text.indexOf(query) - b.text.indexOf(query) ||
      a.text.length - b.text.length
    ))
    .slice(0, max)
    .map((row) => {
      const entry = all[row.word]
      // 优先展示真正命中中文的那几条释义，避免「搜困惑却显示绊倒」
      const hit = (entry.meanings || []).filter((item) => String((item && item.def) || '').indexOf(query) >= 0)
      const senses = (hit.length ? hit : pickMeanings(entry, 1, row.word)).slice(0, 2)
      return {
        word: row.word,
        phonetic: entry.ph ? `/${entry.ph}/` : '',
        meanings: withCount(senses, row.word, entry).map(toMeaning),
        freq4: freqLevelsOf(row.word, entry).freq4,
        freq6: freqLevelsOf(row.word, entry).freq6
      }
    })
}

// 各篇文章的全文翻译进行中标记：同一篇并发请求只跑一次，避免重复计费
const translating = {}

// 导入预览的整篇翻译缓存：同一篇正文重复点「预览」不再重复调用模型
const textTranslationCache = new Map()

function textTranslationKey(text, level) {
  return crypto.createHash('sha256').update(`${level}:${text}`).digest('hex')
}

// 预览译文同样落到共享缓存：同一段正文别人先翻译过，后来的人直接复用
async function readTextTranslationCache(key) {
  try {
    const res = await db.collection(ARTICLE_CACHE).doc(`tt_${key}`).get()
    const doc = (res && res.data) || null
    if (!doc || !Array.isArray(doc.sentences) || !doc.sentences.length) return null
    if (cacheExpired(doc)) return null
    return doc.sentences
  } catch (error) {
    // 集合不存在或没有这条记录，都当作未命中
    return null
  }
}

async function writeTextTranslationCache(key, level, sentences) {
  const data = { level, sentences, updatedAt: db.serverDate() }
  try {
    await db.collection(ARTICLE_CACHE).doc(`tt_${key}`).set({ data })
    cleanupExpiredCache()
  } catch (error) {
    try {
      await db.createCollection(ARTICLE_CACHE)
    } catch (exists) {
      // 集合已存在，说明是别的原因失败，继续重试一次
    }
    try {
      await db.collection(ARTICLE_CACHE).doc(`tt_${key}`).set({ data })
      cleanupExpiredCache()
    } catch (again) {
      console.log('[ai-analyze] text cache write failed', { message: again && again.message })
    }
  }
}

// 全文对照：报告页用，整篇逐句翻译，生成一次后缓存在 unitData.fullTranslation
async function translateArticleForReport(openid, articleId) {
  if (!openid) return failure(401, '无法确认用户身份')
  const id = typeof articleId === 'string' ? articleId.trim() : ''
  if (!id) return failure(400, 'articleId 不能为空')

  const found = await db.collection('articles').where({ _id: id, openid }).limit(1).get()
  const article = (found.data && found.data[0]) || null
  if (!article) return failure(404, '文章不存在或无权访问')
  if (!article.ocrText) return failure(400, '文章正文为空')
  const unitData = article.unitData
  if (!unitData || typeof unitData !== 'object') return failure(409, '这篇还没有开始精读')
  const cached = Array.isArray(unitData.fullTranslation) ? unitData.fullTranslation : []
  // 旧版译文没有段落序号：原文有自然段时重新生成一次，保证分段和译文质量
  const hasParagraph = cached.some((item) => item && typeof item.para === 'number')
  const multiParagraph = /\n\s*\n/.test(article.ocrText)
  const expected = translationEntries(article.ocrText).length
  const aligned = alignTranslation(article.ocrText, [cached])
  // 只有整篇都译到才能直接用：早先按 70% 覆盖率存下的残缺译文会在这里被补齐
  if (expected > 0 && aligned.length >= expected && (hasParagraph || !multiParagraph)) {
    if (aligned.length !== cached.length) {
      db.collection('articles').doc(id).update({
        data: { 'unitData.fullTranslation': aligned }
      }).catch(() => {})
    }
    return success({ sentences: aligned, cached: true })
  }
  if (!isEnglishText(article.ocrText)) return failure(400, '仅支持英文文本解析')
  const level = article.level === 'cet6' ? 'cet6' : 'cet4'
  const cacheId = cacheIdOf(article.ocrText, level)
  // 共享精讲缓存里可能已经带了全文对照：别人翻译过同一篇，就不用再调模型
  const shared = await readArticleCache(cacheId)
  const sharedTranslation = shared && shared.unitData && Array.isArray(shared.unitData.fullTranslation)
    ? alignTranslation(article.ocrText, [shared.unitData.fullTranslation])
    : []
  if (expected > 0 && sharedTranslation.length >= expected) {
    await db.collection('articles').doc(id).update({
      data: { 'unitData.fullTranslation': sharedTranslation }
    }).catch(() => {})
    return success({ sentences: sharedTranslation, cached: true })
  }
  if (translating[id]) return translating[id]

  translating[id] = translateFullText(article.ocrText, article.level || 'cet4')
    .then(async (sentences) => {
      // 新生成的、文章里原有的、共享缓存里的按原句合并，尽量补全后再判断
      const merged = alignTranslation(article.ocrText, [sentences, cached, sharedTranslation])
      if (!merged.length) return failure(502, '全文翻译暂时没有生成，请稍后重试')
      await db.collection('articles').doc(id).update({
        data: { 'unitData.fullTranslation': merged }
      })
      // 顺手补进共享缓存，后面同一篇的所有用户都能直接复用
      db.collection(ARTICLE_CACHE).doc(cacheId).update({
        data: { 'unitData.fullTranslation': merged, updatedAt: db.serverDate() }
      }).catch(() => {})
      if (merged.length < expected) {
        return failure(502, `全文对照不完整（${merged.length}/${expected} 句），请稍后重试`)
      }
      return success({ sentences: merged, cached: false })
    })
    .catch((error) => {
      console.error('translate article failed', error)
      return failure(500, '全文对照生成失败，请稍后重试')
    })
    .then((result) => {
      delete translating[id]
      return result
    })
  return translating[id]
}

exports.main = async (event = {}) => {
  // AI 增强由客户端在保存成功后异步触发，不阻塞导入流程
  if (event.action === 'enhance') {
    const { OPENID } = cloud.getWXContext()
    try {
      return await enhanceArticle(OPENID, event.articleId)
    } catch (error) {
      console.error('enhance action failed', error)
      return failure(500, 'AI 精讲生成失败')
    }
  }

  // 上线前预生成内置文章的精讲缓存：只接受管理侧调用，用户侧一律走 enhance
  if (event.action === 'prewarm') {
    if (!prewarmAllowed(event)) return failure(403, '无权执行预生成')
    try {
      return await prewarmArticle(event)
    } catch (error) {
      console.error('prewarm failed', error)
      return failure(500, '预生成失败')
    }
  }

  // 报告页全文对照：按句翻译整篇，缓存后不再调用模型
  if (event.action === 'translate') {
    const { OPENID } = cloud.getWXContext()
    try {
      return await translateArticleForReport(OPENID, event.articleId)
    } catch (error) {
      console.error('translate action failed', error)
      return failure(500, '全文对照生成失败，请稍后重试')
    }
  }

  // 导入前预览：只翻译传入的正文，不落库；用户确认导入后不会再重复翻译
  if (event.action === 'translateText') {
    // 导入前预览也走付费翻译，必须确认身份，避免被匿名直接调用放大成本
    const { OPENID } = cloud.getWXContext()
    if (!OPENID) return failure(401, '无法确认用户身份')
    const raw = typeof event.text === 'string' ? event.text.trim() : ''
    if (!raw) return failure(400, '文章正文不能为空')
    if (raw.length > MAX_ARTICLE_CHARS) return failure(400, `文章不能超过 ${MAX_ARTICLE_CHARS} 个字符`)
    if (!isEnglishText(raw)) return failure(400, '仅支持英文文本解析')
    const level = event.level === 'cet6' ? 'cet6' : 'cet4'
    const cacheKey = textTranslationKey(raw, level)
    const cached = textTranslationCache.get(cacheKey)
    if (cached) return success({ sentences: cached, cached: true })
    // 实例内存没命中时再查共享缓存：别人翻译过同一段正文就不再调用模型
    const stored = await readTextTranslationCache(cacheKey)
    if (stored) {
      textTranslationCache.set(cacheKey, stored)
      return success({ sentences: stored, cached: true })
    }
    try {
      const sentences = await translateFullText(raw, level)
      if (!sentences.length) return failure(502, '译文暂时没有生成，请稍后重试')
      textTranslationCache.set(cacheKey, sentences)
      // 只留最近 30 篇，避免云函数实例内存无限增长
      if (textTranslationCache.size > 30) {
        textTranslationCache.delete(textTranslationCache.keys().next().value)
      }
      await writeTextTranslationCache(cacheKey, level, sentences)
      return success({ sentences })
    } catch (error) {
      console.error('translate text failed', error)
      return failure(500, '译文生成失败，请稍后重试')
    }
  }

  if (event.action === 'lookup') {
    const entry = lookupWord(event.word)
    if (!entry) return failure(404, dictError ? `词典加载失败：${dictError}` : '词库暂未收录这个词')
    return success(entry)
  }

  // 生词本批量补词频：只读词库，不调模型，用于给早期收藏的词补上星级。
  // 返回四级 / 六级两套星级，页面按用户当前备考标尺取用；顺带给出同根词与形近词
  if (event.action === 'freqs') {
    const words = Array.isArray(event.words) ? event.words.slice(0, 200) : []
    const map = {}
    words.forEach((raw) => {
      const key = String(raw || '').trim().toLowerCase()
      if (!key || Object.prototype.hasOwnProperty.call(map, key)) return
      const entry = lookupWord(key)
      if (!entry) return
      const patterns = patternsOf(entry.word || key)
      map[key] = {
        freq4: entry.freq4 || 0,
        freq6: entry.freq6 || 0,
        family: entry.family || [],
        similar: entry.similar || [],
        root: entry.root || null,
        confusables: entry.confusables || [],
        // 词卡上的常用搭配随星级一起带回，页面不用再单独请求一次
        patterns: patterns.patterns,
        patternExample: patterns.patternExample
      }
    })
    return success(map)
  }

  // 生词本批量刷新释义：词库更新后，早期收藏的词条要用最新音标与释义覆盖旧快照，
  // 用户不需要手动删除重加。只读本地词库，不调用模型
  if (event.action === 'lookupBatch') {
    const words = Array.isArray(event.words) ? event.words.slice(0, 500) : []
    const map = {}
    words.forEach((raw) => {
      // 保留原大小写：US 与 us 是两个词，批量预取也不能混
      const key = String(raw || '').trim().replace(/[’]/g, "'")
      if (!key || Object.prototype.hasOwnProperty.call(map, key)) return
      const entry = lookupWord(key)
      if (!entry) return
      map[key] = {
        // 原形回传：生词本里早期存成 boundaries 的条目可以自动改回 boundary
        word: entry.word || key,
        phonetic: entry.phonetic || '',
        meanings: entry.meanings || [],
        // 批量预取只带近义词本身，词卡上用得上，又不至于把返回包撑大
        synonyms: (entry.synonyms || []).map((item) => item.w)
      }
    })
    return success(map)
  }

  if (event.action === 'suggest') {
    try {
      return success(suggestWords(event.prefix, event.limit))
    } catch (error) {
      console.error('suggest failed', error)
      return failure(500, dictError ? `词典加载失败：${dictError}` : '查询建议暂时不可用')
    }
  }

  // 中文反查英文：输入中文释义片段，返回命中的英文词条
  if (event.action === 'search') {
    try {
      return success(searchWords(event.query, event.limit))
    } catch (error) {
      console.error('search failed', error)
      return failure(500, dictError ? `词典加载失败：${dictError}` : '中文查词暂时不可用')
    }
  }

  const text = typeof event.text === 'string' ? event.text.trim() : ''
  if (!text) return failure(400, '识别文本不能为空')
  if (text.length > MAX_ARTICLE_CHARS) return failure(400, `文章不能超过 ${MAX_ARTICLE_CHARS} 个字符`)
  const level = event.level === 'cet6' ? 'cet6' : 'cet4'

  try {
    // 客户端直接调用时用 OPENID 读生词本/词组本/语法本；study 内部调用时把已知内容直接传进来
    const learned = learnedFromEvent(event) || await loadLearned(cloud.getWXContext().OPENID)
    const unitData = buildUnitData(text, level, learned)
    if (!unitData) return failure(422, '没有找到可分析的英文句子')
    // 词典文件缺失时排出来的词一定是空的，单独提示部署问题，避免误导成文章内容有问题；
    // 词典正常但词表为空说明这篇的词都认识，是合法结果
    if (!unitData.vocabulary.length && dictError) {
      return failure(422, `词典加载失败：${dictError}。请重新部署 analyzeArticle（需包含 cet/common/senses.json）`)
    }
    return success(unitData)
  } catch (error) {
    console.error('analyzeArticle failed', error)
    return failure(500, '文章解析没有完成，请稍后重试')
  }
}

// 回归脚本专用：缓存键与过期清理在 main 里没有可以直接触发的分支，
// 单独导出给 tests/e2e.js 验证 TTL 与清理行为（云函数调用不受影响）
exports.__test = { cacheIdOf, readArticleCache, writeArticleCache, cleanupExpiredCache, CACHE_TTL_MS }
