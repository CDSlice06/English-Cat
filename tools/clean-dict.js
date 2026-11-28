// 词库释义清理：
// 1) 同一义项里重复的中文片段去重（happen: 发生, 发生, 恰巧 -> 发生, 恰巧）
// 2) 已人工核对确认的错义/错词性修正（PATCH 表，幂等）
// 3) 顺带去掉重复 JSON 键（curated.json 里 twit 被追加了 3 次，JSON.parse 只用最后一个）
//
// 只改云端词库源文件，不动 cet 之外的本地 seed/extras。
// 用法：node tools/clean-dict.js
const fs = require('fs')
const path = require('path')

const DIR = path.join(__dirname, '../cloud/analyzeArticle')
const FILES = ['cet', 'common', 'extra', 'curated', 'base-ecdict', 'senses']

// 人工核对过、确定有问题的义项
// drop: 删除该词性义项；def: 用新释义替换该词性义项
const PATCH = {
  cet: {
    apt: [{ pos: 'n.', drop: true }],              // 波：与 apt 无关的错义
    beg: [{ pos: 'n.', drop: true }],              // 塞：错义
    item: [{ pos: 'adj.', drop: true }],           // 又：错义
    bald: [{ pos: 'n.', drop: true }],             // 法：错义
    alter: [{ pos: 'n.', drop: true }],            // 捷, 葡, 爱沙：错义
    anywhere: [{ pos: 'n.', drop: true }],         // 与 adv. 义完全重复，且 n. 不成立
    fist: [{ pos: 'n.', def: '拳头，手，笔迹' }],   // 原末尾「指标参见号」是乱码
    grasshopper: [{ pos: 'v.', drop: true }],      // 「见异思迁」不是 grasshopper 的动词义
    avoid: [{ pos: 'v.', def: '避免，防止，躲开，逃避' }], // 原含「撤消/撤销」错义
    fair: [
      { pos: 'n.', def: '集市，博览会，展览会' },      // 原「美好的事物, 美人」不是 fair 的名词义
      { pos: 'adj.', def: '公平的，公正的，相当的，晴朗的' },
      { pos: 'adv.', def: '公平地，公正地，直接地' },   // 原「有教养地」是错义
      { pos: 'v.', def: '转晴' }
    ],
    stock: [{ pos: 'n.', def: '股票，库存，存货，股份，树干' }], // 常用义排在更前面
    economic: [{ pos: 'adj.', def: '经济的，经济上的，经济学的' }] // 原「实用的」是 economical 的义
  },
  common: {
    boring: [{ pos: 'v.', drop: true }],           // 钻孔：bore 的现在分词，词条本身是 adj./n.
    // 以下几个 n. 是 ECDICT 里的国家简称乱码，与单词本义无关
    about: [{ pos: 'n.', drop: true }],            // 大致, 粗枝大叶, 不拘小节的人
    ago: [{ pos: 'n.', drop: true }],              // 西, 意, 塞
    below: [{ pos: 'n.', drop: true }],            // 德, 芬
    both: [{ pos: 'n.', drop: true }],             // 罗, 捷, 南非
    happy: [{ pos: 'n.', drop: true }],            // 瑞典
    hard: [{ pos: 'n.', drop: true }],             // 芬
    just: [{ pos: 'n.', drop: true }],             // 匈, 波, 捷
    on: [{ pos: 'n.', drop: true }],               // 柬
    or: [{ pos: 'n.', drop: true }],               // 匈, 土库, 阿塞
    per: [{ pos: 'n.', drop: true }],              // 挪, 丹
    with: [
      { pos: 'n.', drop: true },                   // 芬, 丹
      { pos: 'pron.', drop: true }                 // 「跟, 同, 具有」不是代词义
    ],
    tall: [{ pos: 'n.', drop: true }],             // 罗
    woo: [{ pos: 'n.', drop: true }],              // 羊毛，羊绒：wool 的误义
    look: [
      { pos: 'v.', def: '看，看起来，瞧' },
      { pos: 'v.', drop: true, nth: 2 }             // 原「link 看起来」是重复义项
    ],
    show: [{ pos: 'n.', def: '演出，展览，节目' }],  // 原「演出show, 显示…」串了英文
    tv: [{ pos: 'n.', def: '电视（television 的缩写）' }],
    cordless: [{ pos: 'n.', drop: true }],         // 不用电线的：形容词当名词，不成立
    wide: [{ pos: 'n.', drop: true }],             // 大千世界：错义
    redirect: [
      { pos: 'adj.', drop: true },                 // 再直接的：不成立
      { pos: 'n.', def: '重定向，网址跳转' }        // 原「再直接询问」是误义
    ],
    // boating 原释义被下一词条 body 串入：「划船…泛舟 body」+ 多出一条「n. 身体」
    boating: [
      { pos: 'n.', def: '划船，泛舟' },
      { pos: 'n.', drop: true, nth: 2 }
    ],
    // sideway 有两个 n.：「人行道」其实是 sidewalk
    sideway: [
      { pos: 'n.', def: '小路，岔路' },
      { pos: 'n.', drop: true, nth: 2 }
    ],
    same: [{ pos: 'n.', def: '同样的事，同一事物' }],   // 原「同样的事a同样的,同一」
    heart: [{ pos: 'v.', def: '鼓励，铭记' }],          // 原「鼓励, 铭记, 结心」
    vegetable: [{ pos: 'n.', def: '蔬菜, 植物, 植物人' }] // 原末尾「生活呆板」不是名词义
  },
  extra: {
    // 第 1 轮核对：国家简称乱码与错义
    abate: [{ pos: 'n.', drop: true }],           // 意, 法
    prosper: [{ pos: 'n.', drop: true }],         // 德, 罗
    sane: [{ pos: 'n.', drop: true }],            // 塞, 冈, 几比
    meager: [{ pos: 'n.', drop: true }],          // 兆
    detrimental: [{ pos: 'n.', drop: true }],     // 不受欢迎的求婚者：错义
    negate: [{ pos: 'n.', drop: true }],          // 对立面, 反面：名词不成立
    projection: [{ pos: 'v.', drop: true }],      // 发射, 计划：名词误作动词
    upheaval: [{ pos: 'v.', drop: true }],        // 举起, 抬起：upheave 的误义
    gut: [{ pos: 'n.', def: '内脏, 肠子, 肚子, 勇气, 胆量, 内容, 实质, 海峡' }], // 去掉「剧情」
    get: [{ pos: 'n.', def: '（动物的）后代，幼兽' }]  // 原「生殖」是错义
  },
  'base-ecdict': {
    // 词性串位：释义本身没错，是词性标错了（toPos 把整条义项挪到正确词性）
    auricular: [{ pos: 'n.', toPos: 'adj.' }],          // 耳的, 耳状的：形容词
    moonless: [{ pos: 'n.', toPos: 'adj.', def: '无月亮的' }],
    oviparous: [{ pos: 'n.', toPos: 'adj.', def: '卵生的' }],
    conveniently: [{ pos: 'adj.', toPos: 'adv.', def: '方便地，合宜地' }],
    doubtlessly: [{ pos: 'adj.', toPos: 'adv.', def: '无疑地，毫无疑问' }],
    longingly: [{ pos: 'adj.', toPos: 'adv.', def: '渴望地，切望地' }],
    lusciously: [{ pos: 'adj.', toPos: 'adv.', def: '甘美地，令人感官愉悦地' }],
    finder: [{ pos: 'adj.', toPos: 'n.', def: '发现者，寻星镜' }],
    headdress: [{ pos: 'adj.', toPos: 'n.', def: '头饰，饰头巾' }],
    metaphase: [{ pos: 'adj.', toPos: 'n.', def: '中期（细胞分裂的中期）' }],
    redcoat: [{ pos: 'adj.', toPos: 'n.', def: '英国军人（尤指美国独立战争时的英军）' }],
    unilateralist: [{ pos: 'adj.', toPos: 'n.', def: '单方面裁军主张者' }],
    // 释义本身错的
    chara: [{ pos: 'n.', def: '轮藻（一种淡水绿藻）' }],     // 原「大型游览汽车」是 charabanc
    sideslip: [{ pos: 'n.', def: '侧滑，侧滑飞行' }],        // 原含「私生子」错义
    photosensitize: [{ pos: 'n.', drop: true }],            // 光敏剂是 photosensitizer
    pah: [{ pos: 'int.', def: '（表示轻蔑、憎恶或不快）呸，哼' }], // 原括号错位重复
    // 以下条目原释义串进了英文原文、交叉引用或词形说明，按单词本义重写
    stane: [{ pos: 'n.', def: '石头，石碑（stone 的苏格兰变体）' }],
    nanoamp: [{ pos: 'n.', def: '毫微安（电流单位，十亿分之一安培，略作 nA）' }],
    nanotesla: [{ pos: 'n.', def: '毫微特斯拉（磁通量密度单位，十亿分之一特斯拉）' }],
    boogy: [
      { pos: 'n.', drop: true },                              // 「黑人」是该词的俚语旧义，易误读
      { pos: 'v.', def: '跳摇滚舞（等于 boogie）' }
    ],
    photonic: [{ pos: 'adj.', def: '光子的，光子学的' }],
    mutualistic: [{ pos: 'adj.', def: '共生的，互利共生的' }],
    consensually: [{ pos: 'adv.', def: '双方同意地，一致地' }],
    holistically: [{ pos: 'adv.', def: '整体地，全面地' }],
    laywoman: [{ pos: 'n.', def: '女俗人，外行的女性' }],
    mestiza: [{ pos: 'n.', def: '女混血儿（尤指西班牙或葡萄牙人与印第安人所生）' }],
    dumpty: [{ pos: 'n.', def: '矮胖的人（源自 Humpty Dumpty）' }],
    gooner: [{ pos: 'n.', def: '阿森纳球迷（英国俚语）' }],
    heartbreaker: [{ pos: 'n.', def: '令人心碎的人；一绺卷发' }],
    worlder: [{ pos: 'adj.', def: '世界的，世界范围的（多用于复合词）' }],
    eggnog: [{ pos: 'n.', def: '蛋奶酒' }],
    comp: [{ pos: 'n.', def: '比赛（competition 的口语缩略）；免费赠票' }],
    dos: [{ pos: 'n.', def: '磁盘操作系统（DOS）' }],
    exe: [{ pos: 'n.', def: '可执行文件（.exe 扩展名）' }],
    intel: [{ pos: 'n.', def: '情报（intelligence 的缩略）；英特尔（公司名）' }],
    afro: [{ pos: 'n.', def: '非洲式发型' }],
    aquascape: [{ pos: 'n.', def: '水景，水景景观' }],
    atmo: [{ pos: 'comb.', def: '表示「大气、蒸气」（构词成分）' }],
    autocad: [{ pos: 'n.', def: 'AutoCAD（计算机辅助设计软件）' }],
    baur: [{ pos: 'n.', def: '具有生物活性的紫外辐射（缩写）' }],
    biz: [{ pos: 'n.', def: '生意，商业（business 的口语缩略）' }],
    brookes: [{ pos: 'n.', def: '布鲁克斯（Brook 的变体，姓氏）' }],
    brownian: [{ pos: 'adj.', def: '布朗的（指植物学家 Robert Brown）' }],
    camembert: [{ pos: 'n.', def: '卡芒贝尔奶酪（法国卡芒贝尔村所产）' }],
    charon: [{ pos: 'n.', def: '卡戎（冥河上摆渡亡灵的神）' }],
    confab: [{ pos: 'n.', def: '闲谈，会谈（confabulation 的缩略）' }],
    cumbrian: [{ pos: 'adj.', def: '坎伯兰的；坎伯兰人' }],
    darke: [{ pos: 'n.', def: '达克（Dark 的变体，姓氏）' }],
    ensuite: [{ pos: 'adj.', def: '带独立卫浴的（房间）' }],
    fanny: [{ pos: 'n.', def: '臀部（美俚）；Frances 的爱称' }],
    frye: [{ pos: 'n.', def: '弗赖伊（姓氏）；弗赖伊皮靴' }],
    futilely: [{ pos: 'adv.', def: '徒劳地，无益地' }],
    gazpacho: [{ pos: 'n.', def: '西班牙凉菜汤' }],
    'goggle-eye': [{ pos: 'n.', def: '突眼鱼；劣质威士忌' }],
    handicapper: [{ pos: 'n.', def: '让分赛裁判；评估者' }],
    ifs: [{ pos: 'abbr.', def: '可安装文件系统（缩写）；不确定因素' }],
    labelmate: [{ pos: 'n.', def: '同属一家唱片公司的艺人' }],
    lbo: [{ pos: 'n.', def: '杠杆收购（leveraged buyout 的缩写）' }],
    outta: [{ pos: 'prep.', def: 'out of 的口语缩略' }],
    pgce: [{ pos: 'n.', def: '教育学研究生证书（PGCE）' }],
    plaister: [{ pos: 'n.', def: '膏药，石膏（plaster 的变体）' }],
    procedurally: [{ pos: 'adv.', def: '程序上，按程序地' }],
    rondo: [{ pos: 'n.', def: '回旋曲' }],
    roux: [{ pos: 'n.', def: '油面粉糊（法式烹饪用）' }],
    shirtmaker: [{ pos: 'n.', def: '衬衫制造商' }],
    sterne: [{ pos: 'n.', def: '斯特恩（Stern 的变体，姓氏）' }],
    stewardship: [{ pos: 'n.', def: '管理，看护职责' }],
    supersize: [{ pos: 'n.', def: '超大份（快餐用语）' }],
    telemarketer: [{ pos: 'n.', def: '电话推销员' }],
    tournedos: [{ pos: 'n.', def: '腓里牛排（法式）' }],
    wardenship: [{ pos: 'n.', def: '典狱长（或管理员）的职位' }],
    whizzbang: [{ pos: 'n.', def: '高速炮弹；速爆烟火' }],
    whomsoever: [{ pos: 'pron.', def: '无论谁（whoever 的宾格）' }],
    "y'all": [{ pos: 'n.', def: '你们（美国南部口语，you all 的缩略）' }]
  },
  curated: {
    apocalyptic: [{ pos: 'adj.', def: '天启的，启示录的' }], // 原 <<启示录>> 被误删
    testament: [{ pos: 'n.', def: '遗嘱，圣约书，确实的证明' }], // 原 <<圣约书>> 被误删
    cutback: [{ pos: 'n.', def: '削减，减少；截枝' }],   // 原「情节倒叙」是 flashback 的误义
    blackberry: [{ pos: 'n.', def: '黑莓' }],            // 原「刺」是 bramble 的误义
    leaky: [{ pos: 'adj.', def: '有漏洞的，易泄漏秘密的' }], // 原「爱哭的」为误义
    unfriendly: [{ pos: 'adv.', drop: true }],      // adv. 不成立，保留 adj.
    downgrade: [
      { pos: 'n.', def: '下坡；降级' },
      { pos: 'adj.', drop: true },
      { pos: 'adv.', drop: true }
    ],
    // 第 2 轮批量核对：以下 n. 是国家简称乱码，或把别的词、别的词性的释义塞了进来
    akin: [{ pos: 'n.', drop: true }],            // 瑞典
    bestial: [{ pos: 'n.', drop: true }],         // 牛
    christen: [{ pos: 'n.', drop: true }],        // 德, 西, 丹
    coy: [{ pos: 'n.', drop: true }],             // 德
    prim: [{ pos: 'n.', drop: true }],            // 德, 匈, 捷
    auditory: [{ pos: 'n.', drop: true }],        // 听众, 礼堂：audience / auditorium 的误义
    cranial: [{ pos: 'n.', drop: true }],         // 头盖骨的：形容词当名词
    ensemble: [{ pos: 'adv.', drop: true }],      // 同时：不成立
    etch: [{ pos: 'n.', drop: true }],            // 腐蚀剂：etchant 的误义
    hunk: [{ pos: 'adj.', drop: true }],          // 行的, 好的：错义
    irreverence: [{ pos: 'adj.', drop: true }],   // 不尊敬的：形容词当名词
    knoll: [{ pos: 'v.', drop: true }],           // 敲钟：knell 的误义
    sonorous: [{ pos: 'n.', drop: true }],        // 宏亮的, 响亮的：名词义装的是形容词文字
    squatter: [{ pos: 'v.', drop: true }],        // 涉水而过：不成立
    temperance: [{ pos: 'adj.', drop: true }],    // 温暖的：temperate 的误义
    transgression: [{ pos: 'v.', drop: true }],   // 侵越, 超过：名词误作动词
    zesty: [
      { pos: 'adj.', def: '味道浓的，有滋味的；热情洋溢的' }, // 原释义是名词 zest 的意思
      { pos: 'v.', drop: true }                    // 给…加香味：不成立
    ],
    fallow: [{ pos: 'v.', def: '使（土地）休耕' }],  // 原「潜伏」
    fella: [{ pos: 'n.', def: '小伙子；伙伴，伙计' }], // 去掉 [俚] 标签
    sandal: [{ pos: 'v.', def: '给…穿凉鞋' }],      // 原「穿以便鞋」是错字
    spoof: [{ pos: 'adj.', def: '哄骗的' }],         // 原「哄骗认的」是错字
    shotgun: [{ pos: 'n.', def: '散弹猎枪，霰弹枪' }], // 去掉「媒人」错义
    natal: [{ pos: 'n.', drop: true }],               // 法, 西：形容词词条混入国家简称
    pence: [{ pos: 'n.', def: '便士，分币' }] // 去掉「copper便士」
  }
}

// 词形变化说明：datum 的复数 / be的现在分词 / aerobic（…）的变形 / (abseil的变形)
const FORM_NOTE = '(复数|变形|现在分词|过去式|过去分词|比较级|最高级|第三人称单数|ing形式)'
const POS_LABEL = /\b(?:n|v|vt|vi|adj|adv|prep|conj|pron|det|art|int|interj|aux|abbr)\.\s*/gi

// 去掉释义里的杂音：
// 1) 词形变化提示（整段「X（…）的变形」、括号里的「的复数」）
// 2) 专业与语体标签（[化] [动] [the]），以及没闭合的标签残片（[点）
// 3) 交叉引用（=accessorize → 同 accessorize）与串进释义里的词性标签
// 语体/地域标签（<口> <美> <英方> …）只是标记，去掉；<圣经> <启示录> 这类
// 是释义的一部分（圣经之首五卷），只脱掉尖括号保留文字
const REGISTER_TAG = /^(?:主英|英方|英俚|英口|英|美俚|美口|美|俚|口|古|贬|褒|方|非正|非规范|苏格兰|主苏格兰|苏|澳俚|澳|新西兰|加拿大|粗|旧|罕|正|谑|喻|诗|儿|西|日|德|意|俄|阿|印|法|主美)$/

function stripAngleTags(text) {
  return String(text)
    .replace(/<<([^<>]*)>>/g, '$1')
    .replace(/<([^<>]*)>/g, (match, inner) => {
      const tag = String(inner || '').trim()
      return REGISTER_TAG.test(tag) || tag.indexOf('、') >= 0 ? '' : tag
    })
}

function stripNoise(def) {
  return stripAngleTags(
    String(def)
      // 半角括号统一成中文括号，避免 (职业性的）这种半开半闭
      .replace(/\(/g, '（')
      .replace(/\)/g, '）')
      // 整个「原形（释义）的变形」都是词形说明，不是词义
      .replace(new RegExp(`（[^（）]*）\\s*的?${FORM_NOTE}`, 'g'), '')
      .replace(new RegExp(`[\\u4e00-\\u9fa5A-Za-z'’\\-，,]+\\s*的${FORM_NOTE}`, 'g'), '')
      // 括号内部的词形说明
      .replace(new RegExp(`（[^（）]*${FORM_NOTE}[^（）]*）`, 'g'), '')
      // 没闭合的词形说明（…过去式disassociated, 过去分词… 一直到结尾）
      .replace(new RegExp(`（[^（）]*${FORM_NOTE}[^（）]*$`, 'g'), '')
      // 专业标签 [化] [动] [the]，以及没闭合的残片
      .replace(/\[[^\]]*\]/g, '')
      .replace(/\[[^\]]*$/g, '')
      .replace(/【[^】]*】/g, '')
      // 交叉引用括注（=academy）（＝alderman），以及义项末尾的 ；=copyread
      .replace(/（\s*[=＝][^（）]*）/g, '')
      .replace(/[；;]\s*[=＝][A-Za-z][A-Za-z'’\-\s]*$/g, '')
      // 词形说明（biochemical的副词形式）放到 tidyFormNotes 里单独处理：
      // 去掉后若一个中文都不剩（photonic / laywoman），保留原文交给 PATCH 重写
      // 串进释义的词性标签与连接符
      .replace(POS_LABEL, '')
      .replace(/^[&＆]\s*/, '')
      // 英文拼写变体直接用「同 X」说明
      .replace(/^\s*[=＝]\s*/, '同 ')
      // 逗号分隔的纯词形说明片段
      .split(/([,，、;；])/)
      .filter((seg) => !new RegExp(`^\\s*(?:[A-Za-z'’\\-]+)?\\s*的?${FORM_NOTE}\\s*$`).test(seg))
      .join('')
      .replace(/[，,、]\s*(?=[，,、;；]|$)/g, '')
      .replace(/^[\s，,、;；]+|[\s，,、;；]+$/g, '')
  )
}

// 去掉词形说明：「由生化反应产生（biochemical的副词形式）」→「由生化反应产生」。
// 如果去掉后一个中文都不剩（photonic → photon的形容词形式），保留原文交给 PATCH 重写
function tidyFormNotes(def) {
  const out = String(def)
    .replace(/（[^（）]*的(?:副词|形容词|名词|动词|女性|阴性)形[式]?[^（）]*）/g, '')
    .replace(/[A-Za-z'’\-]+\s*的(?:副词|形容词|名词|动词|女性|阴性)形[式]?/g, '')
    .replace(/[，,、]\s*(?=[，,、;；]|$)/g, '')
    .replace(/^[\s，,、;；]+|[\s，,、;；]+$/g, '')
  return /[\u4e00-\u9fa5]/.test(out) ? out : def
}

function dedupeGroup(group) {
  const parts = String(group).split(/([,，、])/)
  const out = []
  const seen = new Set()
  let sep = ''
  parts.forEach((token) => {
    if (/^[,，、]$/.test(token)) {
      sep = token
      return
    }
    const key = token.trim()
    if (!key) return
    if (seen.has(key)) {
      sep = ''
      return
    }
    seen.add(key)
    if (out.length) out.push(sep || '，')
    out.push(token)
    sep = ''
  })
  return out.join('')
}

// 只在「；」分隔的同一个义项组内去重，避免把两个不同义项合并
function dedupeDef(def) {
  const next = String(def).split(/([；;])/).map((part, i) => (i % 2 ? part : dedupeGroup(part))).join('')
  return next === def ? def : next
}

// 去掉释义开头残留的词性标签（base-ecdict 里有一批 "adj. xxx的变形"）
function stripLeadingLabel(def) {
  return String(def)
    .replace(/^\s+/, '')
    .replace(/^(?:n|v|vt|vi|adj|adv|prep|conj|pron|det|art|int|interj|aux|abbr)\.\s*/i, '')
}

function argOf(name) {
  const at = process.argv.indexOf(name)
  return at >= 0 ? process.argv[at + 1] : ''
}

// 外部补丁：--patch <file>，结构与 PATCH 相同，用于分批核对后累计修正
const EXTRA_PATCH = (() => {
  const file = argOf('--patch')
  if (!file) return {}
  return JSON.parse(fs.readFileSync(file, 'utf8'))
})()

function patchFor(name) {
  const out = {}
  const base = PATCH[name] || {}
  Object.keys(base).forEach((word) => {
    out[word] = base[word].slice()
  })
  const extra = EXTRA_PATCH[name] || {}
  Object.keys(extra).forEach((word) => {
    out[word] = (out[word] || []).concat(extra[word])
  })
  return out
}

// 同一释义挂了多个词性时并成一行：okay adj./adv. 好, 可以, 行
// 既保留两种词性，又不会在卡片上重复展示同一串中文
function mergeCrossPos(dict) {
  let changed = 0
  Object.keys(dict).forEach((word) => {
    const means = dict[word] && dict[word].meanings
    if (!Array.isArray(means) || means.length < 2) return
    const out = []
    means.forEach((m) => {
      if (!m || typeof m.def !== 'string' || !m.def) return
      const key = m.def.replace(/[\s，,、;；]/g, '')
      const hit = out.find((item) => item.def.replace(/[\s，,、;；]/g, '') === key)
      if (!hit) {
        out.push({ pos: m.pos, def: m.def, rare: !!m.rare })
        return
      }
      const posList = String(hit.pos).split('/')
      if (posList.indexOf(m.pos) < 0) hit.pos = `${hit.pos}/${m.pos}`
      hit.rare = hit.rare || !!m.rare
      changed += 1
    })
    if (out.length !== means.length) dict[word].meanings = out
  })
  return changed
}

let total = 0
FILES.forEach((name) => {
  const file = path.join(DIR, `${name}.json`)
  const raw = fs.readFileSync(file, 'utf8')
  const dict = JSON.parse(raw.replace(/^\uFEFF/, ''))
  let changed = 0
  const notes = []

  // 1) 重复片段去重 + 去掉词形变化提示、专业标签
  Object.keys(dict).forEach((word) => {
    const means = dict[word] && dict[word].meanings
    if (!Array.isArray(means)) return
    means.forEach((m) => {
      if (!m || typeof m.def !== 'string') return
      const next = dedupeDef(tidyFormNotes(stripNoise(stripLeadingLabel(m.def))))
      if (next !== m.def) {
        notes.push(`${word} ${m.pos} 去重: ${m.def} -> ${next}`)
        m.def = next
        changed += 1
      }
    })
  })

  // 清洗后没有中文义项的（纯词形说明、纯英文交叉引用）直接丢掉，避免卡片出现空释义
  Object.keys(dict).forEach((word) => {
    const entry = dict[word]
    if (!entry || !Array.isArray(entry.meanings)) return
    const kept = entry.meanings.filter((m) => m && typeof m.def === 'string' && /[\u4e00-\u9fa5]/.test(m.def))
    if (kept.length !== entry.meanings.length) {
      notes.push(`${word} 丢弃无中文的义项 ${entry.meanings.length - kept.length} 条`)
      changed += 1
    }
    if (!kept.length) delete dict[word]
    else entry.meanings = kept
  })

  // 2) 人工修正
  const patch = patchFor(name)
  Object.keys(patch).forEach((word) => {
    const entry = dict[word]
    if (!entry || !Array.isArray(entry.meanings)) {
      console.warn(`[skip] ${name}.${word} 不存在`)
      return
    }
    patch[word].forEach((op) => {
      // 同一词性有多条义项时按 nth 指定第几条（从 1 开始），默认取第一条
      const hits = []
      entry.meanings.forEach((m, i) => {
        if (m && m.pos === op.pos) hits.push(i)
      })
      const at = op.nth ? hits[op.nth - 1] : hits[0]
      if (typeof at !== 'number') return
      if (op.drop) {
        notes.push(`${word} ${op.pos} 删除: ${entry.meanings[at].def}`)
        entry.meanings.splice(at, 1)
        changed += 1
      } else if (op.toPos) {
        // 词性标错：把义项整体改到正确词性（ECDICT 里副词/形容词串位的很多）
        notes.push(`${word} ${op.pos} -> ${op.toPos} 修正: ${entry.meanings[at].def} -> ${op.def || entry.meanings[at].def}`)
        entry.meanings[at].pos = op.toPos
        if (op.def) entry.meanings[at].def = op.def
        changed += 1
      } else if (op.def && entry.meanings[at].def !== op.def) {
        notes.push(`${word} ${op.pos} 修正: ${entry.meanings[at].def} -> ${op.def}`)
        entry.meanings[at].def = op.def
        changed += 1
      }
    })
    if (!entry.meanings.length) delete dict[word]
  })

  // 3) 跨词性重复义项合并（n./v. 耸肩 → 一行）
  const mergedPos = mergeCrossPos(dict)
  if (mergedPos) {
    changed += mergedPos
    notes.push(`跨词性重复义项合并 ${mergedPos} 处`)
  }

  if (changed) {
    fs.writeFileSync(file, JSON.stringify(dict), 'utf8')
    total += changed
    console.log(`\n${name}.json 修改 ${changed} 处（重复键已合并）`)
    notes.slice(0, 20).forEach((n) => console.log('  ' + n))
    if (notes.length > 20) console.log(`  ... 其余 ${notes.length - 20} 条`)
  } else {
    console.log(`${name}.json 无需修改`)
  }
})

console.log(`\n完成，共修改 ${total} 处`)
