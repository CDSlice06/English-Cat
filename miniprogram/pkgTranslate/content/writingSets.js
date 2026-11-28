// 四六级真题作文手账内容
// 题目整理自公开真题与机构解析（新东方、无忧考网、新东方在线等），仅用于练习。
// 有考场原文的题目 exact: true；只找到题目要点的标 exact: false，页面会显示「题目要点」。
// 写作提纲与高分句式为练习建议，不是官方答案；机构范文为公开渠道版本，仅供练习参考。
// 真题原文里明显的录入拼写错误已按正确拼写修正。

const essays = [
  // ==================== 四级 ====================
  {
    id: 'c4-2026-06-1',
    level: '四级',
    date: '2026.06',
    setLabel: '第一套',
    topic: '大学生参与科研项目',
    kind: 'opinion',
    type: '回应提议',
    exact: true,
    prompt: 'Suppose it is proposed that university students should be required to participate in at least one research project. You are now to write a response by stating what you think of the proposal in terms of its necessity and practicality. You will have 30 minutes to write the response. You should write at least 120 words but not more than 180 words.',
    zh: '是否应要求大学生至少参加一项科研项目？从必要性与可行性两方面回应。',
    outline: [
      '开头：转述提议，明确立场（支持有条件参与，不赞成强制全员）。',
      '主体：① 必要性：连接课本知识与真实问题，训练提问、查资料与批判思考 ② 可行性：学校已有实验室、导师和课程项目 ③ 强制全员会带来兴趣与资源错配。',
      '结尾：鼓励自愿参与，把项目嵌入现有课程，配学分与导师支持。'
    ],
    src: '新东方《2026年6月四级作文真题（三套）》'
  },
  {
    id: 'c4-2026-06-2',
    level: '四级',
    date: '2026.06',
    setLabel: '第二套',
    topic: '机器人进校园',
    kind: 'opinion',
    type: '校报投稿',
    exact: true,
    prompt: 'Suppose your university newspaper is inviting submissions from the students for its coming edition on future applications of robots on campus. You are now to write an essay for submission. You will have 30 minutes to write the essay. You should write at least 120 words but not more than 180 words.',
    zh: '校报征稿：畅想机器人在未来校园中的应用。',
    outline: [
      '开头：机器人正从科幻走进校园，点明它将改变学习与生活。',
      '主体：① 图书馆找书、答疑 ② 实验室处理重复或危险操作 ③ 配送、巡逻与校园导览。',
      '结尾：机器人应服务人而不是取代人际交流，学校要有使用规范。'
    ],
    src: '新东方《2026年6月四级作文真题（三套）》'
  },
  {
    id: 'c4-2026-06-3',
    level: '四级',
    date: '2026.06',
    setLabel: '第三套',
    topic: '让校园生活更便利',
    kind: 'letter',
    type: '提案',
    exact: true,
    prompt: 'Suppose you are invited to put forward a proposal to the university on how to make students’ campus life easier. You are now to write an essay to make your proposal. You will have 30 minutes to write the essay. You should write at least 120 words but not more than 180 words.',
    zh: '向学校提交提案：如何让学生校园生活更方便。',
    outline: [
      '开头：说明提案目的，概括学生日常最耗时的琐事。',
      '主体：① 整合线上办事与缴费入口 ② 优化食堂、快递与宿舍设施 ③ 延长图书馆和场馆开放时间。',
      '结尾：建议先小范围试点，再根据反馈推广。'
    ],
    src: '新东方《2026年6月四级作文真题（三套）》'
  },
  {
    id: 'c4-2025-12-1',
    level: '四级',
    date: '2025.12',
    setLabel: '第一套',
    topic: '丰富学生生活',
    kind: 'letter',
    type: '建议信',
    exact: false,
    prompt: '（题目要点）假设你是学生会成员，就如何丰富学生生活向学生会提出建议。',
    zh: '给学生会提建议：如何丰富学生生活。',
    outline: [
      '开头：表明写信目的，肯定现有活动，再提出建议。',
      '主体：① 增加社团与实践活动 ② 丰富文体赛事 ③ 关注心理健康与朋辈交流。',
      '结尾：表达愿意协助落实，礼貌收束。'
    ],
    src: '无忧考网《2025年12月四级作文题目（三套）》'
  },
  {
    id: 'c4-2025-12-2',
    level: '四级',
    date: '2025.12',
    setLabel: '第二套',
    topic: '学术写作必修',
    kind: 'opinion',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）论述学术写作是否应成为大学必修课，并说明理由。',
    zh: '学术写作是否应设为大学必修课。',
    outline: [
      '开头：表明立场（如支持设为必修），给出核心理由。',
      '主体：① 训练逻辑与规范表达 ② 为论文和就业打基础 ③ 需要配套师资与分层教学。',
      '结尾：承认实施成本，但强调长期收益，提出改进建议。'
    ],
    src: '无忧考网《2025年12月四级作文题目（三套）》'
  },
  {
    id: 'c4-2025-12-3',
    level: '四级',
    date: '2025.12',
    setLabel: '第三套',
    topic: '利用校园资源',
    kind: 'opinion',
    type: '议论文',
    exact: true,
    prompt: 'Suppose your university is organizing a forum on how students can make the best use of on-campus resources for academic development. You are now to write an essay to express your view. You will have 30 minutes for the task. You should write at least 120 words but no more than 180 words.',
    zh: '如何利用校园资源促进学术发展。',
    outline: [
      '开头：充分利用校园资源对学业与成长很重要，引出下文做法。',
      '主体：① 图书馆与数据库 ② 讲座、研讨会等学术活动 ③ 主动找老师与学长学姐请教。',
      '结尾：资源摆在那里，关键在学生主动、有目的地使用。'
    ],
    src: '新东方四六级真题（第三套）'
  },
  {
    id: 'c4-2025-06-1',
    level: '四级',
    date: '2025.06',
    setLabel: '第一套',
    topic: '跨文化交流能力',
    kind: 'importance',
    type: '议论文',
    exact: true,
    prompt: 'Suppose your university is organizing a forum on the development of students’ cross-cultural communication abilities. You are now to write an essay to express your view. You should write at least 120 words but no more than 180 words.',
    zh: '大学举办论坛，谈培养学生跨文化交际能力。',
    outline: [
      '开头：全球化背景下，跨文化交际能力越来越重要。',
      '主体：① 减少误解与偏见 ② 提升就业竞争力 ③ 学校可开设课程、办交流活动。',
      '结尾：个人主动了解不同文化，学校提供实践平台。'
    ],
    src: '无忧考网《2025年6月四级作文题目（三套）》'
  },
  {
    id: 'c4-2025-06-2',
    level: '四级',
    date: '2025.06',
    setLabel: '第二套',
    topic: '大学语文必修',
    kind: 'opinion',
    type: '议论文',
    exact: true,
    prompt: 'Suppose your university is seeking students’ opinions on the necessity of making College Chinese a compulsory course. You are now to write an essay to express your view. You should write at least 120 words but no more than 180 words.',
    zh: '大学语文是否有必要设为必修课。',
    outline: [
      '开头：明确观点，大学语文不该被边缘化。',
      '主体：① 提升母语表达与写作 ② 传承文化与审美 ③ 可与专业结合，避免变成应试课。',
      '结尾：支持必修，但课程内容要贴近现实、考核方式要灵活。'
    ],
    src: '无忧考网《2025年6月四级作文题目（三套）》'
  },
  {
    id: 'c4-2025-06-3',
    level: '四级',
    date: '2025.06',
    setLabel: '第三套',
    topic: 'AI 辅助学习',
    kind: 'opinion',
    type: '议论文',
    exact: true,
    prompt: 'Suppose your university is conducting a survey to collect students’ opinions on the appropriate use of AI technology in assisting learning. You are now to write an essay to express your view. You should write at least 120 words but no more than 180 words.',
    zh: '如何恰当使用 AI 技术辅助学习。',
    outline: [
      '开头：AI 已成为学习工具，关键在「恰当使用」。',
      '主体：① 用它查资料、改语法、做练习 ② 不能代替独立思考 ③ 注意信息核实与学术诚信。',
      '结尾：把 AI 当助手而不是替身，学校应给出使用规范。'
    ],
    src: '无忧考网《2025年6月四级作文题目（三套）》'
  },
  {
    id: 'c4-2024-12-1',
    level: '四级',
    date: '2024.12',
    setLabel: '第一套',
    topic: '快递服务与生活',
    kind: 'phenomenon',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）写一篇短文，谈快递服务对日常生活的影响，并说明它带来便利的同时需要注意的问题。',
    zh: '快递服务对日常生活的影响。',
    outline: [
      '开头：快递已成为日常消费的基础设施，几乎人人都在用。',
      '主体：① 节省时间、覆盖偏远地区 ② 促进电商与就业 ③ 包装浪费、隐私与配送安全等问题。',
      '结尾：享受便利的同时，推动绿色包装和规范配送。'
    ],
    src: '无忧考网《2024年12月四级作文题目（三套）》'
  },
  {
    id: 'c4-2024-12-2',
    level: '四级',
    date: '2024.12',
    setLabel: '第二套',
    topic: '弘扬传统文化',
    kind: 'importance',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）写一篇短文，谈大学生应如何传承和弘扬中国传统文化。',
    zh: '大学生如何传承和弘扬中国传统文化。',
    outline: [
      '开头：文化自信来自对自身传统的理解，青年是传承主力。',
      '主体：① 读经典、了解节日与非遗 ② 用新媒体讲好中国故事 ③ 把文化融入专业与日常。',
      '结尾：传承不是复古，而是让传统在当代生活里继续生长。'
    ],
    src: '无忧考网《2024年12月四级作文题目（三套）》'
  },
  {
    id: 'c4-2024-12-3',
    level: '四级',
    date: '2024.12',
    setLabel: '第三套',
    topic: '绿色校园',
    kind: 'opinion',
    type: '征文投稿',
    exact: true,
    prompt: 'Suppose the university newspaper is inviting submissions from the students for its coming edition on how the students can contribute to a green campus. You are now to write an essay for submission. You will have 30 minutes to write the essay. You should write at least 120 words but no more than 180 words.',
    zh: '大学生如何为绿色校园建设出力。',
    outline: [
      '开头：绿色校园不是口号，而是每个学生的日常选择。',
      '主体：① 减少浪费、做好分类 ② 节约水电、绿色出行 ③ 参与环保宣传与志愿活动。',
      '结尾：小习惯汇聚成大改变，绿色校园从自己做起。'
    ],
    src: '新东方在线《2024年12月四级作文原文（第三套）》'
  },
  {
    id: 'c4-2024-06-1',
    level: '四级',
    date: '2024.06',
    setLabel: '第一套',
    topic: '图书馆向公众开放',
    kind: 'opinion',
    type: '议论文',
    exact: true,
    prompt: 'Suppose your university is seeking students’ opinions on whether university libraries should be open to the public. You are now to write an essay to express your view. You will have 30 minutes for the task. You should write at least 120 words but no more than 180 words.',
    zh: '大学图书馆是否应向公众开放。',
    outline: [
      '开头：表明立场（支持有条件开放或反对无限制开放）。',
      '主体：① 资源利用率与社会效益 ② 学生座位与安静环境 ③ 管理、安全与借阅规则。',
      '结尾：关键在于分时段、分区域、实名登记等配套管理。'
    ],
    src: '公开真题（2024年6月第一套）'
  },
  {
    id: 'c4-2024-06-2',
    level: '四级',
    date: '2024.06',
    setLabel: '第二套',
    topic: '食堂向公众开放',
    kind: 'opinion',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）大学食堂是否应向公众开放？写一篇短文表达你的观点并说明理由。',
    zh: '大学食堂是否应向公众开放。',
    outline: [
      '开头：明确观点，开放与否要看承载能力和管理方式。',
      '主体：① 方便周边居民、增加收入 ② 学生用餐高峰拥挤 ③ 食品安全与价格管理。',
      '结尾：可在非高峰时段开放，并保留学生优先窗口。'
    ],
    src: '公开真题汇总（2024年6月第二套）'
  },
  {
    id: 'c4-2024-06-3',
    level: '四级',
    date: '2024.06',
    setLabel: '第三套',
    topic: '体育设施向公众开放',
    kind: 'opinion',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）大学体育设施是否应向公众开放？写一篇短文表达你的观点并说明理由。',
    zh: '大学体育设施是否应向公众开放。',
    outline: [
      '开头：公共健身需求增长，高校场馆是否共享值得讨论。',
      '主体：① 提高场馆利用率 ② 维护成本与安全责任 ③ 学生课程和训练优先。',
      '结尾：预约制、收费与保险配套，才能开放得可持续。'
    ],
    src: '公开真题汇总（2024年6月第三套）'
  },
  {
    id: 'c4-2023-12-1',
    level: '四级',
    date: '2023.12',
    setLabel: '第一套',
    topic: '印象最深的校园活动',
    kind: 'narrative',
    type: '征文投稿',
    exact: false,
    prompt: '（题目要点）校报征稿：写一件给你印象最深的校园活动，说明经过和你的感受。',
    zh: '印象最深刻的一次校园活动。',
    outline: [
      '开头：点明活动名称、时间和参与身份。',
      '主体：① 活动过程的关键场景 ② 你承担的角色 ③ 遇到的困难与解决。',
      '结尾：这次活动带来的改变或启发。'
    ],
    src: '无忧考网《2023年12月四级作文题目（三套）》'
  },
  {
    id: 'c4-2023-12-2',
    level: '四级',
    date: '2023.12',
    setLabel: '第二套',
    topic: '家乡的近期发展',
    kind: 'narrative',
    type: '征文投稿',
    exact: false,
    prompt: '（题目要点）校报征稿：介绍家乡近几年的发展变化，并谈谈你的感受。',
    zh: '家乡近几年的发展变化。',
    outline: [
      '开头：概括家乡的位置与过去的样子。',
      '主体：① 交通与基础设施 ② 产业与就业 ③ 环境与生活方式的改变。',
      '结尾：变化背后的原因，以及你对家乡的期待。'
    ],
    src: '无忧考网《2023年12月四级作文题目（三套）》'
  },
  {
    id: 'c4-2023-12-3',
    level: '四级',
    date: '2023.12',
    setLabel: '第三套',
    topic: '大学最深刻的印象',
    kind: 'narrative',
    type: '征文投稿',
    exact: false,
    prompt: '（题目要点）校报征稿：写大学里给你印象最深的一个方面（课程、老师、社团或校园生活）。',
    zh: '大学里给你印象最深的方面。',
    outline: [
      '开头：直接点出印象最深的方面。',
      '主体：① 具体经历 ② 它和中学的不同 ③ 对你的影响。',
      '结尾：这段经历让你如何理解大学生活。'
    ],
    src: '无忧考网《2023年12月四级作文题目（三套）》'
  },
  {
    id: 'c4-2023-06-1',
    level: '四级',
    date: '2023.06',
    setLabel: '第三套',
    topic: '网课的优缺点',
    kind: 'opinion',
    type: '调查回应',
    exact: true,
    prompt: 'Suppose your university is conducting a survey to collect students’ opinions of online classes. You are to write a response to the survey about their advantages and disadvantages, and what improvements can be made. You will have 30 minutes for the task. You should write at least 120 words but no more than 180 words.',
    zh: '网课的优点、缺点与改进建议。',
    outline: [
      '开头：说明这是对学校网课调查的回应。',
      '主体：① 优点：灵活、可回看、资源多 ② 缺点：互动少、易分心、网络不稳定 ③ 改进：混合教学、增加互动、统一平台。',
      '结尾：网课不是替代课堂，而是补充。'
    ],
    src: '新东方在线《2023年6月四级真题（第三套）》'
  },
  {
    id: 'c4-2023-06-2',
    level: '四级',
    date: '2023.06',
    setLabel: '第一套',
    topic: '大学生人际关系',
    kind: 'opinion',
    type: '讨论文',
    exact: false,
    prompt: '（题目要点）学生会组织线上讨论：大学生应如何处理人际关系？写一篇短文谈你的看法。',
    zh: '大学生如何处理人际关系。',
    outline: [
      '开头：大学是独立生活的开始，人际关系直接影响状态。',
      '主体：① 尊重差异、保持边界 ② 主动沟通、及时化解误会 ③ 宿舍与小组合作中的责任分担。',
      '结尾：真诚与分寸感，是长期相处的关键。'
    ],
    src: '公开真题汇总（2023年6月第一套）'
  },
  {
    id: 'c4-2023-06-3',
    level: '四级',
    date: '2023.06',
    setLabel: '第三套',
    topic: '大学生社区服务',
    kind: 'opinion',
    type: '讨论文',
    exact: true,
    prompt: 'Suppose the student union of your university is organizing an online discussion on college students doing community service. You are to write an essay on its benefits and the service you can provide to the community. You will have 30 minutes for the task. You should write at least 120 words but no more than 180 words.',
    zh: '大学生参加社区服务的益处，以及你能提供的服务。',
    outline: [
      '开头：社区服务是把课堂能力用到真实社会的机会。',
      '主体：① 对社区：弥补人力、带来新方法 ② 对学生：责任感、沟通与解决问题的能力 ③ 你能做的：支教、助老、科普。',
      '结尾：服务要持续、具体，而不是一次性打卡。'
    ],
    src: '新东方在线《2023年6月四级真题（第三套）》'
  },
  {
    id: 'c4-2022-12-1',
    level: '四级',
    date: '2022.12',
    setLabel: '第一套',
    topic: '大学生社交能力',
    kind: 'importance',
    type: '议论文',
    exact: true,
    prompt: 'In this task, you are to write an essay on the necessity of developing social skills for college students. You will have 30 minutes for the task. You should write at least 120 words but no more than 180 words.',
    zh: '大学生培养社交能力的必要性。',
    outline: [
      '开头：社交能力不是可有可无的软技能，而是大学生活的必修课。',
      '主体：① 与同学、老师沟通，获得帮助与信息 ② 团队协作与社团活动 ③ 为求职和步入社会做准备。',
      '结尾：主动走出舒适区，多参加集体活动，逐步练习表达与倾听。'
    ],
    src: '新东方在线《2022年12月四级真题（三套）》'
  },
  {
    id: 'c4-2022-12-2',
    level: '四级',
    date: '2022.12',
    setLabel: '第二套',
    topic: '健康生活方式',
    kind: 'importance',
    type: '议论文',
    exact: true,
    prompt: 'In this task, you are to write an essay on the importance of developing a healthy lifestyle among college students. You will have 30 minutes for the task. You should write at least 120 words but no more than 180 words.',
    zh: '大学生养成健康生活方式的重要性。',
    outline: [
      '开头：大学阶段习惯一旦养成，会影响此后几十年的身体状态。',
      '主体：① 规律运动 ② 合理饮食、少熬夜 ③ 睡眠与情绪管理。',
      '结尾：健康不是短期冲刺，而是长期自律，从小习惯开始。'
    ],
    src: '新东方在线《2022年12月四级真题（三套）》'
  },
  {
    id: 'c4-2022-12-3',
    level: '四级',
    date: '2022.12',
    setLabel: '第三套',
    topic: '体育锻炼与大学成功',
    kind: 'importance',
    type: '议论文',
    exact: true,
    prompt: 'In this task, you are to write an essay on the role of physical exercise in achieving success at college. You will have 30 minutes for the task. You should write at least 120 words but no more than 180 words.',
    zh: '体育锻炼在大学取得成中的作用。',
    outline: [
      '开头：大学不只是学知识，身体状态直接决定学习与生活的质量。',
      '主体：① 增强体质、缓解压力 ② 锻炼意志与坚持 ③ 运动中结识朋友、学会协作。',
      '结尾：把运动排进日程，像对待课程一样对待锻炼。'
    ],
    src: '新东方在线《2022年12月四级真题（三套）》'
  },
  {
    id: 'c4-2022-06-1',
    level: '四级',
    date: '2022.06',
    setLabel: '第一套',
    topic: '给图书馆的建议信',
    kind: 'letter',
    type: '建议信',
    exact: false,
    prompt: '（题目要点）给学校图书馆写一封建议信，指出服务中的问题并提出改进建议。',
    zh: '给学校图书馆写建议信。',
    outline: [
      '开头：说明身份与写信目的。',
      '主体：① 座位与开放时间 ② 图书更新与检索 ③ 安静环境与服务态度。',
      '结尾：希望建议被考虑，表达感谢。'
    ],
    src: '无忧考网《2022年6月四级作文题目（三套）》'
  },
  {
    id: 'c4-2022-06-2',
    level: '四级',
    date: '2022.06',
    setLabel: '第二套',
    topic: '给学生会的建议信',
    kind: 'letter',
    type: '建议信',
    exact: false,
    prompt: '（题目要点）给学生会写一封建议信，就丰富课外活动提出建议。',
    zh: '给学生会写建议信：丰富课外活动。',
    outline: [
      '开头：肯定学生会工作，说明写信目的。',
      '主体：① 活动类型要多样 ② 时间安排避开考试周 ③ 增加报名透明度与反馈渠道。',
      '结尾：愿意参与组织，表达感谢。'
    ],
    src: '无忧考网《2022年6月四级作文题目（三套）》'
  },
  {
    id: 'c4-2022-06-3',
    level: '四级',
    date: '2022.06',
    setLabel: '第三套',
    topic: '给校医院的建议信',
    kind: 'letter',
    type: '建议信',
    exact: false,
    prompt: '（题目要点）给校医院写一封建议信，指出就医过程中的问题并提出改进建议。',
    zh: '给校医院写建议信。',
    outline: [
      '开头：说明写信目的，语气礼貌。',
      '主体：① 预约与排队 ② 药品与科室配置 ③ 健康宣传与隐私保护。',
      '结尾：希望改进，表达感谢。'
    ],
    src: '无忧考网《2022年6月四级作文题目（三套）》'
  },
  {
    id: 'c4-2021-12-1',
    level: '四级',
    date: '2021.12',
    setLabel: '第一套',
    topic: '新生入学指导项目',
    kind: 'letter',
    type: '建议书',
    exact: false,
    prompt: '（题目要点）写一份建议书，建议学校组织新生入学指导项目（orientation program），并说明活动内容与作用。',
    zh: '建议学校组织新生入学指导项目。',
    outline: [
      '开头：说明目的——帮助新生适应大学。',
      '主体：① 校园与资源介绍 ② 学习方法与选课指导 ③ 学长学姐经验分享与心理适应。',
      '结尾：说明预期效果，表达愿意协助。'
    ],
    src: '公开真题汇总（2021年12月第一套）'
  },
  {
    id: 'c4-2021-12-2',
    level: '四级',
    date: '2021.12',
    setLabel: '第二套',
    topic: '组织演讲比赛',
    kind: 'letter',
    type: '建议书',
    exact: false,
    prompt: '（题目要点）写一份建议书，就学校举办英语演讲比赛提出策划建议，包括主题、目的、流程和选手选拔。',
    zh: '建议学校组织英语演讲比赛。',
    outline: [
      '开头：说明写信目的，提出举办演讲比赛的建议。',
      '主体：① 主题贴近学生生活 ② 赛制与时间安排 ③ 评委、培训与奖励。',
      '结尾：强调对表达能力和自信心的锻炼，期待回复。'
    ],
    src: '新东方《2021年12月四级写作真题解析》'
  },
  {
    id: 'c4-2021-12-3',
    level: '四级',
    date: '2021.12',
    setLabel: '第三套',
    topic: '旧书回收项目报告',
    kind: 'letter',
    type: '报告',
    exact: false,
    prompt: '（题目要点）写一份校园旧书回收项目的报告，内容包括活动目的、组织者、参与者与具体活动。',
    zh: '写一份校园旧书回收项目报告。',
    outline: [
      '开头：说明报告目的，交代项目背景。',
      '主体：① 组织者与参与者 ② 回收时间、地点与数量 ③ 旧书去向与效果。',
      '结尾：总结成效，建议定期举办。'
    ],
    src: '新东方《2021年12月四级写作真题解析》'
  },
  {
    id: 'c4-2021-06-1',
    level: '四级',
    date: '2021.06',
    setLabel: '第一套',
    topic: '对电脑科技上瘾',
    kind: 'phenomenon',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）写一篇短文，谈人们过度依赖电脑科技的现象、原因与影响。',
    zh: '人们是否对电脑科技上瘾。',
    outline: [
      '开头：描述现象——工作、学习、娱乐都离不开屏幕。',
      '主体：① 原因：便利、社交与信息需求 ② 影响：注意力下降、作息紊乱、现实交往减少。',
      '结尾：提出合理使用科技的建议。'
    ],
    src: '公开真题汇总（2021年6月第一套）'
  },
  {
    id: 'c4-2021-06-2',
    level: '四级',
    date: '2021.06',
    setLabel: '第二套',
    topic: '暴力游戏与攻击性',
    kind: 'opinion',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）暴力电子游戏是否会导致学生更具攻击性？写一篇短文表达你的看法。',
    zh: '暴力游戏会导致学生暴力吗。',
    outline: [
      '开头：表明立场——不能简单归因，需辩证看待。',
      '主体：① 游戏可能影响情绪与模仿 ② 家庭、同伴与个性才是主因 ③ 分级与引导比一味禁止更有效。',
      '结尾：关键在监管与媒介素养教育。'
    ],
    src: '公开真题汇总（2021年6月第二套）'
  },
  {
    id: 'c4-2021-06-3',
    level: '四级',
    date: '2021.06',
    setLabel: '第三套',
    topic: '科技使人变懒',
    kind: 'opinion',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）科技是否让人变懒？写一篇短文表达你的观点并举例说明。',
    zh: '科技使人变懒吗。',
    outline: [
      '开头：给出观点——科技替代了部分劳动，但懒不懒取决于人。',
      '主体：① 便利减少体力与思考投入 ② 也释放时间做更有价值的事 ③ 过度依赖导航、搜索、外卖的副作用。',
      '结尾：把科技当工具，保持主动思考与运动习惯。'
    ],
    src: '公开真题汇总（2021年6月第三套）'
  },
  {
    id: 'c4-2020-12-1',
    level: '四级',
    date: '2020.12',
    setLabel: '第一套',
    topic: '教育方式的改变',
    kind: 'phenomenon',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write on the topic Changes in the Way of Education. You should write at least 120 words but no more than 180 words.',
    zh: '教育方式的改变。',
    outline: [
      '开头：在线教育、混合教学改变了传统课堂。',
      '主体：① 技术让学习更灵活 ② 资源更公平 ③ 也带来自律与互动问题。',
      '结尾：技术与传统课堂结合，才是更好的教育。'
    ],
    src: '新东方在线《2020年12月四级作文真题》'
  },
  {
    id: 'c4-2020-12-2',
    level: '四级',
    date: '2020.12',
    setLabel: '第二套',
    topic: '交流方式的改变',
    kind: 'phenomenon',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write on the topic Changes in the Way of Communication. You should write at least 120 words but no more than 180 words.',
    zh: '交流方式的改变。',
    outline: [
      '开头：即时通讯和视频通话取代了书信与面对面。',
      '主体：① 跨越距离、提高效率 ② 表情与语气缺失 ③ 信息过载与社交疲劳。',
      '结尾：线上高效，线下深聊，两者都要保留。'
    ],
    src: '新东方在线《2020年12月四级作文真题》'
  },
  {
    id: 'c4-2020-12-3',
    level: '四级',
    date: '2020.12',
    setLabel: '第三套',
    topic: '交通方式的改变',
    kind: 'phenomenon',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write on the topic Changes in the Way of Transportation. You should write at least 120 words but no more than 180 words.',
    zh: '交通方式的改变。',
    outline: [
      '开头：高铁、网约车、共享单车改变了出行。',
      '主体：① 更快更便捷 ② 绿色出行选择增多 ③ 拥堵、停车与安全问题仍在。',
      '结尾：发展公共交通与绿色出行是方向。'
    ],
    src: '新东方在线《2020年12月四级作文真题》'
  },
  {
    id: 'c4-2020-09-1',
    level: '四级',
    date: '2020.09',
    setLabel: '第一套',
    topic: '在线词典',
    kind: 'phenomenon',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay on online dictionaries. You can start your essay with the sentence "Online dictionaries are becoming increasingly popular." You should write at least 120 words but no more than 180 words.',
    zh: '在线词典越来越流行。',
    outline: [
      '开头：用给定句开头，描述在线词典的普及。',
      '主体：① 便携、更新快、有发音 ② 纸质词典更系统、少干扰 ③ 学生应各取所长。',
      '结尾：工具无所谓高低，关键看使用目的。'
    ],
    src: '环球网校《2020年9月四级作文真题（三套）》'
  },
  {
    id: 'c4-2020-09-2',
    level: '四级',
    date: '2020.09',
    setLabel: '第二套',
    topic: '课堂使用 PPT',
    kind: 'opinion',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay on the use of PowerPoint (PPT) in class. You can start your essay with the sentence "The use of PowerPoint is becoming increasingly popular in class." You should write at least 120 words but no more than 180 words.',
    zh: '课堂使用 PPT 越来越普遍。',
    outline: [
      '开头：用给定句开头，说明 PPT 已成为课堂常态。',
      '主体：① 结构清晰、图文直观 ② 容易照屏念、信息过载 ③ 好的 PPT 应服务讲解。',
      '结尾：工具要用得克制，课堂核心仍是互动与思考。'
    ],
    src: '环球网校《2020年9月四级作文真题（三套）》'
  },
  {
    id: 'c4-2020-09-3',
    level: '四级',
    date: '2020.09',
    setLabel: '第三套',
    topic: '在线图书馆',
    kind: 'phenomenon',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay on online libraries. You can start your essay with the sentence "Online libraries are becoming increasingly popular." You should write at least 120 words but no more than 180 words.',
    zh: '在线图书馆越来越流行。',
    outline: [
      '开头：用给定句开头，描述在线图书馆的普及。',
      '主体：① 随时检索、资源丰富 ② 缺少纸质阅读体验 ③ 版权与网络依赖问题。',
      '结尾：线上线下结合，满足不同阅读需求。'
    ],
    src: '环球网校《2020年9月四级作文真题（三套）》'
  },
  {
    id: 'c4-2020-07-1',
    level: '四级',
    date: '2020.07',
    setLabel: '第一套',
    topic: '翻译 App 的使用',
    kind: 'opinion',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay on the use of translation apps. You can start your essay with the sentence "The use of translation apps is becoming increasingly popular." You should write at least 120 words but no more than 180 words.',
    zh: '翻译 App 越来越流行，谈其利与弊。',
    outline: [
      '开头：用给定句开头，描述翻译 App 的普及。',
      '主体：① 提高阅读与沟通效率 ② 让人减少背单词和开口练习的动力 ③ 适合应急，不适合替代学习。',
      '结尾：把 App 当工具，关键场合仍要靠自己的语言能力。'
    ],
    src: '新东方《2020年7月四级作文真题（三套）》'
  },
  {
    id: 'c4-2020-07-2',
    level: '四级',
    date: '2020.07',
    setLabel: '第二套',
    topic: '制定计划的重要性',
    kind: 'importance',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay commenting on the importance of making plans. You can give one or two examples to illustrate your point. You should write at least 120 words but no more than 180 words.',
    zh: '制定计划的重要性。',
    outline: [
      '开头：任务多、时间有限，计划是把目标落地的第一步。',
      '主体：① 明确优先级，减少拖延 ② 把大目标拆成可执行的小步 ③ 举例：备考、健身。',
      '结尾：计划不是束缚，而是让努力更有方向。'
    ],
    src: '新东方《2020年7月四级作文真题（三套）》'
  },
  {
    id: 'c4-2020-07-3',
    level: '四级',
    date: '2020.07',
    setLabel: '第三套',
    topic: '今天做到最好',
    kind: 'prepare',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay on the saying "The best preparation for future is doing your best today." You should write at least 120 words but no more than 180 words.',
    zh: '点评谚语：对未来最好的准备，是把今天做到最好。',
    outline: [
      '开头：解释谚语——未来由当下的行动决定。',
      '主体：① 只空想未来容易拖延 ② 今天的积累会形成优势 ③ 学习与工作中的具体例子。',
      '结尾：与其焦虑明天，不如先把今天的事做到位。'
    ],
    src: '新东方《2020年7月四级作文真题（三套）》'
  },
  {
    id: 'c4-2019-12-1',
    level: '四级',
    date: '2019.12',
    setLabel: '第一套',
    topic: '推荐城市学汉语',
    kind: 'letter',
    type: '推荐信',
    exact: false,
    prompt: '（题目要点）外国朋友想学汉语，写一封信推荐一座中国城市，并说明推荐理由。',
    zh: '向外国朋友推荐一座适合学汉语的城市。',
    outline: [
      '开头：问候并说明写信目的。',
      '主体：① 语言环境与高校资源 ② 生活成本与交通 ③ 文化氛围与方言差异。',
      '结尾：给出具体建议，欢迎对方来访。'
    ],
    src: '无忧考网《2019年12月四级作文真题（三套）》'
  },
  {
    id: 'c4-2019-12-2',
    level: '四级',
    date: '2019.12',
    setLabel: '第二套',
    topic: '推荐地方学汉语',
    kind: 'letter',
    type: '推荐信',
    exact: false,
    prompt: '（题目要点）外国朋友想学汉语，写一封信推荐一个中国地方，并说明推荐理由。',
    zh: '向外国朋友推荐一个适合学汉语的地方。',
    outline: [
      '开头：问候并说明写信目的。',
      '主体：① 语言环境 ② 生活与文化体验 ③ 学习资源与费用。',
      '结尾：表达欢迎与祝福。'
    ],
    src: '无忧考网《2019年12月四级作文真题（三套）》'
  },
  {
    id: 'c4-2019-12-3',
    level: '四级',
    date: '2019.12',
    setLabel: '第三套',
    topic: '推荐大学学汉语',
    kind: 'letter',
    type: '推荐信',
    exact: false,
    prompt: '（题目要点）外国朋友想学汉语，写一封信推荐一所中国大学，并说明推荐理由。',
    zh: '向外国朋友推荐一所适合学汉语的大学。',
    outline: [
      '开头：问候并说明写信目的。',
      '主体：① 汉语课程与师资 ② 留学生服务 ③ 校园与城市环境。',
      '结尾：提供申请建议，表达欢迎。'
    ],
    src: '无忧考网《2019年12月四级作文真题（三套）》'
  },
  {
    id: 'c4-2019-06-1',
    level: '四级',
    date: '2019.06',
    setLabel: '第一套',
    topic: '参观希望小学',
    kind: 'narrative',
    type: '记叙文',
    exact: false,
    prompt: '（题目要点）写一篇短文，记叙你参观一所希望小学的经历与感受。',
    zh: '参观希望小学的经历。',
    outline: [
      '开头：交代时间、地点和同行的人。',
      '主体：① 学校环境与孩子状态 ② 你参与的活动 ③ 让你触动的细节。',
      '结尾：这次经历带给你的思考或行动。'
    ],
    src: '无忧考网《2019年6月四级作文真题（三套）》'
  },
  {
    id: 'c4-2019-06-2',
    level: '四级',
    date: '2019.06',
    setLabel: '第二套',
    topic: '参观农场',
    kind: 'narrative',
    type: '记叙文',
    exact: false,
    prompt: '（题目要点）写一篇短文，记叙你参观一个农场的经历与感受。',
    zh: '参观农场的经历。',
    outline: [
      '开头：交代参观的时间、地点和目的。',
      '主体：① 农场见闻 ② 参与的农活或体验 ③ 印象最深的场景。',
      '结尾：对劳动或农业的新认识。'
    ],
    src: '无忧考网《2019年6月四级作文真题（三套）》'
  },
  {
    id: 'c4-2019-06-3',
    level: '四级',
    date: '2019.06',
    setLabel: '第三套',
    topic: '参观敬老院',
    kind: 'narrative',
    type: '记叙文',
    exact: false,
    prompt: '（题目要点）写一篇短文，记叙你参观敬老院的经历与感受。',
    zh: '参观敬老院的经历。',
    outline: [
      '开头：交代时间、地点与活动背景。',
      '主体：① 与老人交流的内容 ② 你做的志愿服务 ③ 让你印象深刻的老人或故事。',
      '结尾：对陪伴与尊老的体会。'
    ],
    src: '无忧考网《2019年6月四级作文真题（三套）》'
  },
  {
    id: 'c4-2022-09-1',
    level: '四级',
    date: '2022.09',
    setLabel: '第一套',
    topic: '申请假期支教',
    kind: 'letter',
    type: '申请信',
    exact: true,
    prompt: 'Suppose your university is selecting some students to teach kids in remote rural areas during the coming vacation. You are now to write an application letter to the university to explain why you want to take part and what you can do for the kids. You will have 30 minutes to write the letter. You should write at least 120 words but no more than 180 words.',
    zh: '申请参加假期到偏远山区支教的选拔。',
    outline: [
      '开头：说明写信目的，表达对支教项目的兴趣。',
      '主体：① 为什么想去：把所学用于实践、回馈社会 ② 你能做什么：授课、组织课外活动 ③ 相关经历与能力。',
      '结尾：表达愿意接受培训与安排，礼貌收束。'
    ],
    src: '新东方在线《2022年9月四级真题（三套）》'
  },
  {
    id: 'c4-2022-09-2',
    level: '四级',
    date: '2022.09',
    setLabel: '第二套',
    topic: '教师节活动报道',
    kind: 'narrative',
    type: '报道',
    exact: true,
    prompt: 'Suppose your class has just finished celebrating the Teacher’s Day. You are now to write a report to the university newspaper on the celebration activities organized by your class.',
    zh: '向校报报道班级教师节庆祝活动。',
    outline: [
      '开头：交代活动时间、地点、主办班级与主题。',
      '主体：① 活动流程：致辞、表演、送祝福 ② 师生互动的具体场景 ③ 活动效果。',
      '结尾：用一句话总结活动的意义。'
    ],
    src: '沪江英语《2022年9月四级写作真题》'
  },
  {
    id: 'c4-2022-09-3',
    level: '四级',
    date: '2022.09',
    setLabel: '第三套',
    topic: '邀请校友分享经验',
    kind: 'letter',
    type: '邀请信',
    exact: true,
    prompt: 'Suppose your class plans to invite some former graduates to share their job experiences with the students. As the organizer of the activity, you are now to write an invitation letter to the invited speakers on behalf of your class.',
    zh: '代表班级邀请往届毕业生回校分享求职与工作经验。',
    outline: [
      '开头：问候，说明邀请事由与活动时间地点。',
      '主体：① 希望对方分享的内容 ② 听众情况与活动形式 ③ 时间安排与接待说明。',
      '结尾：期待回复，表达感谢。'
    ],
    src: '沪江英语《2022年9月四级写作真题》'
  },
  {
    id: 'c4-2023-03-1',
    level: '四级',
    date: '2023.03',
    setLabel: '第一套',
    topic: '推荐一本书',
    kind: 'letter',
    type: '推荐信',
    exact: false,
    prompt: '（题目要点）向同学推荐一本你喜欢的书，说明这本书的内容和推荐理由。',
    zh: '向同学推荐一本好书。',
    outline: [
      '开头：点明书名与作者，说明推荐对象。',
      '主体：① 书的主要内容 ② 你喜欢它的原因 ③ 它适合什么样的读者。',
      '结尾：建议对方读完后一起交流。'
    ],
    src: '新东方在线《2023年3月四级作文题目（三套）》'
  },
  {
    id: 'c4-2023-03-2',
    level: '四级',
    date: '2023.03',
    setLabel: '第二套',
    topic: '职业规划讲座',
    kind: 'narrative',
    type: '记叙文',
    exact: true,
    prompt: 'Suppose you have taken part in a career planning seminar. Write an account of the seminar and summarize what you have learned from it. You will have 30 minutes for this task and should write at least 120 words but no more than 180 words.',
    zh: '记录一次职业规划讲座，并总结你的收获。',
    outline: [
      '开头：交代讲座的时间、主讲人和主题。',
      '主体：① 讲座的核心内容 ② 让你印象最深的一点 ③ 它如何影响你的规划。',
      '结尾：你接下来准备采取的具体行动。'
    ],
    src: '新东方在线《2023年3月四级真题（第二套）》'
  },
  {
    id: 'c4-2023-03-3',
    level: '四级',
    date: '2023.03',
    setLabel: '第三套',
    topic: '校庆邀请留学生',
    kind: 'letter',
    type: '通知/邀请信',
    exact: true,
    prompt: 'Suppose you are a member of the Students’ Union and your university is going to hold an anniversary celebration. On behalf of the Students’ Union, please write a notice to inform the international students of this celebration. You will have 30 minutes to write the invitation letter. You should write at least 120 words but no more than 180 words.',
    zh: '代表学生会通知留学生参加校庆活动。',
    outline: [
      '开头：说明写信身份与通知目的。',
      '主体：① 校庆时间、地点 ② 主要活动安排 ③ 报名或咨询方式。',
      '结尾：欢迎参加，留下联系方式。'
    ],
    src: '新东方在线《2023年3月四级真题（第三套）》'
  },
  // ==================== 六级 ====================
  {
    id: 'c6-2026-06-1',
    level: '六级',
    date: '2026.06',
    setLabel: '第一套',
    topic: '城市化与热爱自然',
    kind: 'opinion',
    type: '议论文',
    exact: true,
    prompt: 'With the rapid urbanization, explain why city residents should develop a strong love for nature.',
    zh: '城市化背景下，为什么城市居民应培养对自然的热爱。',
    outline: [
      '开头：城市化带来便利，也挤压了人与自然的接触。',
      '主体：① 身心健康与减压 ② 生态保护意识 ③ 城市规划与绿色空间。',
      '结尾：热爱自然不是远离城市，而是在城市里重建与自然的联系。'
    ],
    src: '新东方《2026年6月六级作文完整解析（三套）》'
  },
  {
    id: 'c6-2026-06-2',
    level: '六级',
    date: '2026.06',
    setLabel: '第二套',
    topic: '传统文化与文化自信',
    kind: 'importance',
    type: '议论文',
    exact: true,
    prompt: 'How traditional Chinese culture helps college students build cultural confidence against the background of globalization.',
    zh: '全球化背景下，中华传统文化如何帮助大学生建立文化自信。',
    outline: [
      '开头：全球化带来多元文化冲击，文化自信更显重要。',
      '主体：① 传统文化提供身份认同 ② 帮助理性看待外来文化 ③ 用当代方式传播传统文化。',
      '结尾：文化自信不是排斥外来文化，而是有根基地交流。'
    ],
    src: '新东方《2026年6月六级作文完整解析（三套）》'
  },
  {
    id: 'c6-2026-06-3',
    level: '六级',
    date: '2026.06',
    setLabel: '第三套',
    topic: '青年责任感',
    kind: 'importance',
    type: '引言作文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay that begins with the sentence "In an era of rapid social development, it is vitally important to enhance young people’s sense of responsibility." You can make comments, cite examples or use your personal experiences to develop your essay. You should write at least 150 words but no more than 200 words.',
    zh: '社会发展越快，越需要增强青年的责任感。',
    outline: [
      '开头：用给定句开头，说明责任感为何在快速变化的社会里更重要。',
      '主体：① 对个人：让选择有底线、行动有坚持 ② 对他人与社会：合作、守信、公共意识 ③ 举例：志愿服务、环保与社区参与。',
      '结尾：责任感不是口号，而是从身边小事做起的习惯。'
    ],
    src: '新东方《2026年6月六级作文完整解析（三套）》'
  },
  {
    id: 'c6-2025-12-1',
    level: '六级',
    date: '2025.12',
    setLabel: '第一套',
    topic: '中国梦与青年责任',
    kind: 'importance',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）写一篇短文，谈青年应如何把个人成长融入中国梦，承担时代责任。',
    zh: '中国梦与青年责任。',
    outline: [
      '开头：个人理想与国家发展并不矛盾。',
      '主体：① 打好专业基础 ② 参与社会实践 ③ 传承文化、保持文化自信。',
      '结尾：把宏大目标落到每天的具体行动。'
    ],
    src: '无忧考网《2025年12月六级作文题目（三套）》'
  },
  {
    id: 'c6-2025-12-2',
    level: '六级',
    date: '2025.12',
    setLabel: '第二套',
    topic: '老师的影响',
    kind: 'narrative',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）写一篇短文，谈一位老师对你的影响，并说明这种影响为什么重要。',
    zh: '一位老师对你的影响。',
    outline: [
      '开头：点出这位老师和一件具体的事。',
      '主体：① 他/她如何对待学生 ② 对你的观念或选择的影响 ③ 这种影响延续到现在。',
      '结尾：好老师改变的不只是成绩。'
    ],
    src: '无忧考网《2025年12月六级作文题目（三套）》'
  },
  {
    id: 'c6-2025-12-3',
    level: '六级',
    date: '2025.12',
    setLabel: '第三套',
    topic: '应对挑战的准备',
    kind: 'prepare',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）写一篇短文，谈大学生应如何为未来的挑战做准备。',
    zh: '大学生应如何为应对挑战做准备。',
    outline: [
      '开头：不确定性增加，准备不等于预测未来。',
      '主体：① 专业能力与跨学科学习 ② 抗压与沟通能力 ③ 实践、实习与国际视野。',
      '结尾：真正的准备是持续学习的能力。'
    ],
    src: '无忧考网《2025年12月六级作文题目（三套）》'
  },
  {
    id: 'c6-2025-06-1',
    level: '六级',
    date: '2025.06',
    setLabel: '第一套',
    topic: 'AI 与创造力',
    kind: 'opinion',
    type: '议论文',
    exact: true,
    prompt: 'Nowadays more and more people rely on AI to do their work and study. Some people worry that this trend will make us less creative. What is your opinion? You should write at least 150 words but no more than 200 words.',
    zh: '过度依赖 AI 是否会让人失去创造力。',
    outline: [
      '开头：明确观点——AI 本身不消灭创造力，依赖方式才会。',
      '主体：① AI 降低执行成本，释放时间 ② 过度依赖导致思维惰性 ③ 用 AI 做初稿、人来判断与创新。',
      '结尾：把 AI 当协作者，保留提问和批判的能力。'
    ],
    src: '新东方四六级真题（2025年6月第一套）'
  },
  {
    id: 'c6-2025-06-2',
    level: '六级',
    date: '2025.06',
    setLabel: '第二套',
    topic: '社交媒体沉迷',
    kind: 'phenomenon',
    type: '议论文',
    exact: true,
    prompt: 'Nowadays more and more people are addicted to social media. What do you think are the main causes of this phenomenon and how can we solve the problem? You should write at least 150 words but no more than 200 words.',
    zh: '社交媒体沉迷的原因与解决办法。',
    outline: [
      '开头：描述现象，指出它已成普遍问题。',
      '主体：① 原因：即时反馈、算法推荐、社交压力 ② 影响：注意力与情绪 ③ 对策：限时、关闭推送、线下活动。',
      '结尾：平台责任与个人自律要同时发力。'
    ],
    src: '新东方四六级真题（2025年6月第二套）'
  },
  {
    id: 'c6-2025-06-3',
    level: '六级',
    date: '2025.06',
    setLabel: '第三套',
    topic: '职业准备',
    kind: 'prepare',
    type: '议论文',
    exact: true,
    prompt: 'Suppose you are a college student who is going to graduate soon. Write an essay on how to prepare yourself for the job market. You should write at least 150 words but no more than 200 words.',
    zh: '大学生应如何为就业做准备。',
    outline: [
      '开头：就业竞争加剧，准备要趁早且有方向。',
      '主体：① 明确职业方向与能力差距 ② 实习与项目经历 ③ 简历、面试与软技能。',
      '结尾：准备是持续迭代，不是毕业前突击。'
    ],
    src: '新东方四六级真题（2025年6月第三套）'
  },
  {
    id: 'c6-2024-12-1',
    level: '六级',
    date: '2024.12',
    setLabel: '第一套',
    topic: '自律',
    kind: 'importance',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）越来越多大学生意识到自律（self-discipline）对个人成长的重要性。写一篇短文谈你的看法。',
    zh: '自律对大学生个人成长的重要性。',
    outline: [
      '开头：自律是把目标变成结果的能力。',
      '主体：① 时间管理与执行力 ② 抵制即时诱惑 ③ 长期坚持带来的复利。',
      '结尾：自律不是压抑，而是把选择权握在自己手里。'
    ],
    src: '无忧考网《2024年12月六级作文题目（三套）》'
  },
  {
    id: 'c6-2024-12-2',
    level: '六级',
    date: '2024.12',
    setLabel: '第二套',
    topic: '大学的可能性与选择',
    kind: 'opinion',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）大学为学生提供了更多可能性，也提供了找到正确道路的机会。写一篇短文谈你的理解。',
    zh: '大学提供更多可能性与选择正确道路的机会。',
    outline: [
      '开头：大学的价值不只是课程，更是探索的空间。',
      '主体：① 跨学科课程与社团 ② 试错成本低 ③ 在尝试中认识自己。',
      '结尾：机会多不等于盲目，需要主动规划与复盘。'
    ],
    src: '无忧考网《2024年12月六级作文题目（三套）》'
  },
  {
    id: 'c6-2024-12-3',
    level: '六级',
    date: '2024.12',
    setLabel: '第三套',
    topic: '目标与坚持',
    kind: 'prepare',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）制定目标并朝着目标持续努力，可以提高成功的可能性。写一篇短文谈你的看法。',
    zh: '设定目标并坚持努力能提高成功率。',
    outline: [
      '开头：目标是方向，坚持是到达的方式。',
      '主体：① 具体可衡量的目标 ② 拆解与阶段反馈 ③ 面对挫折的调整能力。',
      '结尾：目标要现实，坚持要方法。'
    ],
    src: '无忧考网《2024年12月六级作文题目（三套）》'
  },
  {
    id: 'c6-2024-06-1',
    level: '六级',
    date: '2024.06',
    setLabel: '第一套',
    topic: '自主学习',
    kind: 'importance',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）在快速变化的世界里，自主学习能力对个人发展越来越重要。写一篇短文谈你的看法。',
    zh: '自主学习能力的重要性。',
    outline: [
      '开头：知识更新加快，课堂教育只是起点。',
      '主体：① 主动设目标与找资源 ② 独立思考与解决问题 ③ 按自己的节奏持续学习。',
      '结尾：自主学习是终身成长的基础能力。'
    ],
    src: '无忧考网《2024年6月六级作文题目（三套）》'
  },
  {
    id: 'c6-2024-06-2',
    level: '六级',
    date: '2024.06',
    setLabel: '第二套',
    topic: '社会实践与理论学习',
    kind: 'opinion',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）社会实践与理论学习同样重要。写一篇短文表达你的观点并说明理由。',
    zh: '社会实践和理论学习一样重要。',
    outline: [
      '开头：两者不是二选一，而是互相支撑。',
      '主体：① 理论提供框架 ② 实践检验并补充理论 ③ 实习、志愿活动中的真实问题。',
      '结尾：大学应给学生创造把知识用起来的机会。'
    ],
    src: '无忧考网《2024年6月六级作文题目（三套）》'
  },
  {
    id: 'c6-2024-06-3',
    level: '六级',
    date: '2024.06',
    setLabel: '第三套',
    topic: '数字素养',
    kind: 'importance',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）数字素养与技能在当今世界越来越重要。写一篇短文谈你的看法。',
    zh: '数字素养与技能的重要性。',
    outline: [
      '开头：数字技术渗透学习、工作与生活。',
      '主体：① 信息检索与辨别 ② 工具使用与数据意识 ③ 网络安全与隐私保护。',
      '结尾：数字素养不是会玩手机，而是会用技术解决问题。'
    ],
    src: '无忧考网《2024年6月六级作文题目（三套）》'
  },
  {
    id: 'c6-2023-12-1',
    level: '六级',
    date: '2023.12',
    setLabel: '第一套',
    topic: '给孩子更多空间',
    kind: 'opinion',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）父母越来越意识到，给孩子更多自由探索的空间有助于培养独立性和自信。写一篇短文谈你的看法。',
    zh: '给孩子更多自由空间有助于培养独立与自信。',
    outline: [
      '开头：过度保护与适度放手之间的平衡。',
      '主体：① 自主探索培养判断力 ② 试错带来韧性 ③ 放手不等于放任，需要边界与支持。',
      '结尾：好的教育是逐步把选择权交给孩子。'
    ],
    src: '无忧考网《2023年12月六级作文题目（三套）》'
  },
  {
    id: 'c6-2023-12-2',
    level: '六级',
    date: '2023.12',
    setLabel: '第二套',
    topic: '基础知识的重要性',
    kind: 'importance',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）写一篇短文，谈学习基础知识的重要性。',
    zh: '学习基础知识的重要性。',
    outline: [
      '开头：新知识层出不穷，但基础知识决定学习上限。',
      '主体：① 基础知识是理解复杂问题的框架 ② 迁移能力来自扎实功底 ③ 急于求成容易基础不牢。',
      '结尾：打基础看似慢，长期看最快。'
    ],
    src: '无忧考网《2023年12月六级作文题目（三套）》'
  },
  {
    id: 'c6-2023-12-3',
    level: '六级',
    date: '2023.12',
    setLabel: '第三套',
    topic: '老年人的贡献',
    kind: 'importance',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）老年人对社会仍能作出重要贡献。写一篇短文谈你的看法。',
    zh: '老年人的重要贡献。',
    outline: [
      '开头：老龄化社会里，老年人不是负担。',
      '主体：① 经验与技能传承 ② 家庭照料与社区参与 ③ 志愿服务与文化传播。',
      '结尾：社会应提供继续参与的机会与保障。'
    ],
    src: '无忧考网《2023年12月六级作文题目（三套）》'
  },
  {
    id: 'c6-2023-06-1',
    level: '六级',
    date: '2023.06',
    setLabel: '第一套',
    topic: '心理健康与身体健康',
    kind: 'opinion',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay that begins with the sentence "Today there is a growing awareness that mental well-being needs to be given as much attention as physical health." You can make comments, cite examples or use your personal experiences to develop your essay. You should write at least 150 words but no more than 200 words.',
    zh: '心理健康应得到与身体健康同等的重视。',
    outline: [
      '开头：用给定句开头，指出心理健康长期被忽视。',
      '主体：① 压力与情绪问题的普遍性 ② 心理状态影响学习与生活 ③ 学校与社会应提供支持。',
      '结尾：把心理健康当作日常维护，而不是出了问题才处理。'
    ],
    src: '公开真题（2023年6月第一套）'
  },
  {
    id: 'c6-2023-06-2',
    level: '六级',
    date: '2023.06',
    setLabel: '第二套',
    topic: '友好讨论化解分歧',
    kind: 'opinion',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay that begins with the sentence "When faced with differing opinions, we should try to reach agreement through friendly discussion and reasonable argument." You can make comments, cite examples or use your personal experiences to develop your essay. You should write at least 150 words but no more than 200 words.',
    zh: '面对分歧，应通过友好讨论和理性论证达成一致。',
    outline: [
      '开头：用给定句开头，说明分歧不可避免。',
      '主体：① 情绪化争论只会加深对立 ② 倾听与证据让讨论有效 ③ 网络争论中的反面例子。',
      '结尾：讨论的目的是解决问题，而不是赢。'
    ],
    src: '公开真题（2023年6月第二套）'
  },
  {
    id: 'c6-2023-06-3',
    level: '六级',
    date: '2023.06',
    setLabel: '第三套',
    topic: '学会如何学习',
    kind: 'importance',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay that begins with the sentence "It is widely accepted that an important goal of education is to help students learn how to learn." You can make comments, cite examples or use your personal experiences to develop your essay. You should write at least 150 words but no more than 200 words.',
    zh: '教育的重要目标是帮助学生学会如何学习。',
    outline: [
      '开头：用给定句开头，解释「学会学习」的含义。',
      '主体：① 知识会过时，方法可迁移 ② 提问、检索与复盘 ③ 教师角色从灌输转向引导。',
      '结尾：会学习的人才能在变化中持续成长。'
    ],
    src: '公开真题（2023年6月第三套）'
  },
  {
    id: 'c6-2023-03',
    level: '六级',
    date: '2023.03',
    setLabel: '第一套',
    topic: '外貌焦虑',
    kind: 'phenomenon',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay that begins with the sentence "People are now increasingly aware of the danger of ‘appearance anxiety’ or being obsessed with one’s looks." You can make comments, cite examples or use your personal experiences to develop your essay. You should write at least 150 words but no more than 200 words.',
    zh: '外貌焦虑的危害。',
    outline: [
      '开头：用给定句开头，描述社交媒体放大的外貌焦虑。',
      '主体：① 单一审美标准 ② 对自信与消费的影响 ③ 多元审美与自我接纳。',
      '结尾：外表重要，但不该成为衡量人的唯一尺度。'
    ],
    src: '公开真题（2023年3月）'
  },
  {
    id: 'c6-2023-03-2',
    level: '六级',
    date: '2023.03',
    setLabel: '第二套',
    topic: '选择太多的困扰',
    kind: 'opinion',
    type: '引言作文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay that begins with the sentence "People are now increasingly aware of the challenges in making a decision when faced with too many choices." You can make comments, cite examples or use your personal experiences to develop your essay. You should write at least 150 words but no more than 200 words.',
    zh: '选择过多反而让人难以做决定。',
    outline: [
      '开头：用给定句开头，描述选项爆炸带来的决策压力。',
      '主体：① 信息过载与比较成本 ② 害怕选错的焦虑 ③ 跟风选择、忽视自身特点。',
      '结尾：先明确目标与优先级，接受“够好”的选择，必要时小步试错。'
    ],
    src: '新东方在线《2023年3月六级真题（第二套）》'
  },
  {
    id: 'c6-2023-03-3',
    level: '六级',
    date: '2023.03',
    setLabel: '第三套',
    topic: '老年人的数字鸿沟',
    kind: 'phenomenon',
    type: '引言作文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay that begins with the sentence "People are now increasingly aware of the ‘digital gap’ or challenges the elderly face in a digital world." You can make comments, cite examples or use your personal experiences to develop your essay. You should write at least 150 words but no more than 200 words.',
    zh: '老年人在数字世界面临的“数字鸿沟”。',
    outline: [
      '开头：用给定句开头，说明数字化生活已成常态。',
      '主体：① 设备与网络接入不足 ② 操作复杂、害怕出错 ③ 影响就医、出行与社交。',
      '结尾：产品做适老化、家人耐心教学、社区提供帮助，让老年人共享数字化便利。'
    ],
    src: '新东方在线《2023年3月六级真题（第三套）》'
  },
  {
    id: 'c6-2022-12-1',
    level: '六级',
    date: '2022.12',
    setLabel: '第一套',
    topic: '团队精神',
    kind: 'importance',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay that begins with the sentence "Today increasing importance is being attached to cultivating college students’ team spirit." You can make statements, give reasons, or cite examples to develop your essay. You should write at least 150 words but no more than 200 words.',
    zh: '培养大学生团队精神的重要性。',
    outline: [
      '开头：用给定句开头，说明团队精神为何被重视。',
      '主体：① 合作提高效率 ② 互补与沟通能力 ③ 职场与科研都依赖团队。',
      '结尾：团队精神要在真实协作中练出来。'
    ],
    src: '公开真题（2022年12月第一套）'
  },
  {
    id: 'c6-2022-12-2',
    level: '六级',
    date: '2022.12',
    setLabel: '第二套',
    topic: '批判性思维',
    kind: 'importance',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay that begins with the sentence "In an era of information explosion, it is vitally important to develop the ability to think critically and make rational choices." You can make statements, give reasons, or cite examples to develop your essay. You should write at least 150 words but no more than 200 words.',
    zh: '信息爆炸时代，批判性思维与理性选择的重要性。',
    outline: [
      '开头：用给定句开头，指出信息多不等于判断准。',
      '主体：① 辨别来源与证据 ② 识别情绪化表达 ③ 独立判断后再做选择。',
      '结尾：批判性思维是信息时代的防身术。'
    ],
    src: '公开真题（2022年12月第二套）'
  },
  {
    id: 'c6-2022-12-3',
    level: '六级',
    date: '2022.12',
    setLabel: '第三套',
    topic: '信息技术与学习',
    kind: 'phenomenon',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay that begins with the sentence "With the application of information technology in education, college students can now learn in more diverse and efficient ways." You can make statements, give reasons, or cite examples to develop your essay. You should write at least 150 words but no more than 200 words.',
    zh: '信息技术让大学生学习更多样、更高效。',
    outline: [
      '开头：用给定句开头，列举在线课程、平台与工具。',
      '主体：① 资源与方式更多样 ② 效率提升 ③ 自律、信息筛选与屏幕疲劳。',
      '结尾：技术是放大器，学习方法才是核心。'
    ],
    src: '公开真题（2022年12月第三套）'
  },
  {
    id: 'c6-2022-09-1',
    level: '六级',
    date: '2022.09',
    setLabel: '第一套',
    topic: '数字技能',
    kind: 'importance',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay that begins with the sentence "Nowadays more and more students are becoming increasingly aware of the importance of developing digital skills." You can make comments, cite examples or use your personal experiences to develop your essay. You should write at least 150 words but no more than 200 words.',
    zh: '学生越来越意识到数字技能的重要性。',
    outline: [
      '开头：用给定句开头，说明数字技能已成基础能力。',
      '主体：① 学习与研究中的工具使用 ② 就业市场的硬性要求 ③ 信息辨别与安全。',
      '结尾：数字技能要和批判性思维一起培养。'
    ],
    src: '公开真题（2022年9月第一套）'
  },
  {
    id: 'c6-2022-09-2',
    level: '六级',
    date: '2022.09',
    setLabel: '第二套',
    topic: '合作中的信任与开放',
    kind: 'importance',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）写一篇短文，谈合作中相互信任与坦诚开放的重要性。',
    zh: '合作中信任与坦诚的重要性。',
    outline: [
      '开头：合作的基础不是能力，而是信任。',
      '主体：① 信任降低沟通成本 ② 坦诚让问题早暴露 ③ 隐瞒与猜忌会拖垮团队。',
      '结尾：信任靠一次次兑现承诺积累。'
    ],
    src: '新东方在线《2022年9月六级作文真题》'
  },
  {
    id: 'c6-2022-09-3',
    level: '六级',
    date: '2022.09',
    setLabel: '第三套',
    topic: '线下社交的乐趣',
    kind: 'opinion',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）写一篇短文，谈线下社交活动不可替代的乐趣。',
    zh: '线下社交活动的乐趣。',
    outline: [
      '开头：线上联系方便，但线下相处有独特价值。',
      '主体：① 表情、语气与肢体语言 ② 共同经历带来的连接 ③ 线上社交的局限。',
      '结尾：别让屏幕代替真实的见面。'
    ],
    src: '新东方在线《2022年9月六级作文真题》'
  },
  {
    id: 'c6-2022-06-1',
    level: '六级',
    date: '2022.06',
    setLabel: '第一套',
    topic: '学习新技能',
    kind: 'importance',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay that begins with the sentence "Nowadays more and more people keep learning new skills to adapt to a fast-changing world." You can make comments, cite examples or use your personal experiences to develop your essay. You should write at least 150 words but no more than 200 words.',
    zh: '不断学习新技能以适应快速变化的世界。',
    outline: [
      '开头：用给定句开头，说明变化速度加快。',
      '主体：① 技能更新与职业安全 ② 学习能力本身是竞争力 ③ 如何持续学习。',
      '结尾：把学习变成习惯，而不是危机时才补课。'
    ],
    src: '公开真题（2022年6月第一套）'
  },
  {
    id: 'c6-2022-06-2',
    level: '六级',
    date: '2022.06',
    setLabel: '第二套',
    topic: '环保生活方式',
    kind: 'phenomenon',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay that begins with the sentence "Nowadays more and more people choose to live an environmentally friendly lifestyle." You can make comments, cite examples or use your personal experiences to develop your essay. You should write at least 150 words but no more than 200 words.',
    zh: '越来越多人选择环保的生活方式。',
    outline: [
      '开头：用给定句开头，描述绿色消费与低碳出行。',
      '主体：① 原因：意识提升、政策与成本 ② 具体做法 ③ 绿色洗白与执行难。',
      '结尾：环保不是牺牲生活质量，而是更聪明的选择。'
    ],
    src: '公开真题（2022年6月第二套）'
  },
  {
    id: 'c6-2022-06-3',
    level: '六级',
    date: '2022.06',
    setLabel: '第三套',
    topic: '帮助有需要的人',
    kind: 'importance',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay that begins with the sentence "More and more people take delight in helping the needy." You can make comments, cite examples or use your personal experiences to develop your essay. You should write at least 150 words but no more than 200 words.',
    zh: '越来越多人乐于帮助有需要的人。',
    outline: [
      '开头：用给定句开头，说明互助氛围在形成。',
      '主体：① 帮助他人也滋养自己 ② 志愿服务的具体形式 ③ 善意需要理性和可持续。',
      '结尾：真正的帮助是尊重对方、解决实际问题。'
    ],
    src: '公开真题（2022年6月第三套）'
  },
  {
    id: 'c6-2021-12-1',
    level: '六级',
    date: '2021.12',
    setLabel: '第一套',
    topic: '虚假信息',
    kind: 'phenomenon',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）网络虚假信息传播迅速，写一篇短文谈如何应对这一问题。',
    zh: '如何应对网络虚假信息。',
    outline: [
      '开头：虚假信息传播快、危害大。',
      '主体：① 核实来源与交叉验证 ② 平台审核与算法治理 ③ 提高媒介素养。',
      '结尾：不信、不传、敢举报，是每个人的责任。'
    ],
    src: '新东方在线《2021年12月六级作文真题》'
  },
  {
    id: 'c6-2021-12-2',
    level: '六级',
    date: '2021.12',
    setLabel: '第二套',
    topic: '追星现象',
    kind: 'phenomenon',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）写一篇短文，谈年轻人追星现象的利与弊。',
    zh: '年轻人追星现象的利与弊。',
    outline: [
      '开头：追星是普遍现象，不必一概否定。',
      '主体：① 正面：榜样激励、社群归属 ② 负面：过度消费、网络互撕 ③ 理性追星的标准。',
      '结尾：喜欢一个人，不该失去自己的判断。'
    ],
    src: '新东方在线《2021年12月六级作文真题》'
  },
  {
    id: 'c6-2021-12-3',
    level: '六级',
    date: '2021.12',
    setLabel: '第三套',
    topic: '父母过度保护',
    kind: 'phenomenon',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）写一篇短文，谈父母过度保护孩子（overprotective parents）的现象与影响。',
    zh: '父母过度保护孩子的现象与影响。',
    outline: [
      '开头：过度保护在升学压力下更常见。',
      '主体：① 包办代替削弱独立性 ② 抗挫能力不足 ③ 放手需要边界与支持。',
      '结尾：保护孩子的最好方式，是教他自己面对世界。'
    ],
    src: '新东方在线《2021年12月六级作文真题》'
  },
  {
    id: 'c6-2021-06-1',
    level: '六级',
    date: '2021.06',
    setLabel: '第一套',
    topic: '城市化',
    kind: 'chart',
    type: '图表作文',
    exact: false,
    prompt: '（题目要点）根据图表描述中国城市化进程的变化，解释其含义并给出评论。',
    zh: '图表作文：中国城市化进程。',
    outline: [
      '开头：描述图表趋势（城镇人口比例持续上升）。',
      '主体：① 原因：产业与就业、基础设施 ② 影响：生活便利与城市压力 ③ 城乡差距与流动。',
      '结尾：城市化要重视质量，而不只是速度。'
    ],
    src: '公开真题（2021年6月第一套）'
  },
  {
    id: 'c6-2021-06-2',
    level: '六级',
    date: '2021.06',
    setLabel: '第二套',
    topic: '脱贫攻坚',
    kind: 'chart',
    type: '图表作文',
    exact: false,
    prompt: '（题目要点）根据图表描述中国农村贫困人口减少的变化，解释原因并给出评论。',
    zh: '图表作文：农村贫困人口脱贫。',
    outline: [
      '开头：描述贫困人口数量持续下降的趋势。',
      '主体：① 政策与产业扶持 ② 基础设施与教育医疗 ③ 防止返贫与可持续发展。',
      '结尾：脱贫不是终点，共同富裕还要继续努力。'
    ],
    src: '公开真题（2021年6月第二套）'
  },
  {
    id: 'c6-2021-06-3',
    level: '六级',
    date: '2021.06',
    setLabel: '第三套',
    topic: '高等教育',
    kind: 'chart',
    type: '图表作文',
    exact: false,
    prompt: '（题目要点）根据图表描述中国高等教育毛入学率的变化，解释原因并给出评论。',
    zh: '图表作文：高等教育毛入学率。',
    outline: [
      '开头：描述毛入学率持续上升的趋势。',
      '主体：① 投入与扩招 ② 家庭重视教育 ③ 质量、就业与教育公平。',
      '结尾：规模扩大之后，更要关注培养质量。'
    ],
    src: '公开真题（2021年6月第三套）'
  },
  {
    id: 'c6-2020-12-1',
    level: '六级',
    date: '2020.12',
    setLabel: '第一套',
    topic: '沟通技巧',
    kind: 'importance',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay on why students should be encouraged to develop effective communication skills. You should write at least 150 words but no more than 200 words.',
    zh: '为什么应鼓励学生培养有效的沟通技巧。',
    outline: [
      '开头：沟通能力影响学习、合作与生活。',
      '主体：① 表达清楚减少误会 ② 倾听与反馈 ③ 课堂展示、团队项目都能练。',
      '结尾：沟通不是天赋，是可以训练的能力。'
    ],
    src: '公开真题（2020年12月第一套）'
  },
  {
    id: 'c6-2020-12-2',
    level: '六级',
    date: '2020.12',
    setLabel: '第二套',
    topic: '创造力',
    kind: 'importance',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay on why students should be encouraged to develop creativity. You should write at least 150 words but no more than 200 words.',
    zh: '为什么应鼓励学生培养创造力。',
    outline: [
      '开头：创造力不只是艺术，而是解决问题的能力。',
      '主体：① 提出新方案 ② 适应变化 ③ 教育要允许试错与提问。',
      '结尾：创造力需要空间，也需要扎实的基础。'
    ],
    src: '公开真题（2020年12月第二套）'
  },
  {
    id: 'c6-2020-12-3',
    level: '六级',
    date: '2020.12',
    setLabel: '第三套',
    topic: '应对挑战的能力',
    kind: 'importance',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay on why students should be encouraged to develop the ability to meet challenges. You should write at least 150 words but no more than 200 words.',
    zh: '为什么应鼓励学生培养应对挑战的能力。',
    outline: [
      '开头：未来充满不确定性，逃避不如面对。',
      '主体：① 抗压与情绪调节 ② 分析问题、寻求资源 ③ 在失败中复盘。',
      '结尾：能力是在一次次挑战中长出来的。'
    ],
    src: '公开真题（2020年12月第三套）'
  },
  {
    id: 'c6-2020-09-1',
    level: '六级',
    date: '2020.09',
    setLabel: '第一套',
    topic: '精神的财富',
    kind: 'opinion',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay commenting on the saying "Wealth of mind is the only true wealth." You can cite examples to illustrate your views. You should write at least 150 words but no more than 200 words.',
    zh: '点评谚语：精神的财富才是真正的财富。',
    outline: [
      '开头：解释谚语含义，精神富足不随外物得失。',
      '主体：① 知识与见识 ② 品格与心态 ③ 物质富有但精神空虚的反例。',
      '结尾：物质是条件，精神才是底色。'
    ],
    src: '公开真题（2020年9月第一套）'
  },
  {
    id: 'c6-2020-09-2',
    level: '六级',
    date: '2020.09',
    setLabel: '第二套',
    topic: '值得做就做好',
    kind: 'opinion',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay commenting on the saying "Whatever is worth doing at all is worth doing well." You can cite examples to illustrate your views. You should write at least 150 words but no more than 200 words.',
    zh: '点评谚语：值得做的事就值得做好。',
    outline: [
      '开头：解释谚语——做事的态度决定结果。',
      '主体：① 敷衍的代价 ② 认真带来的积累 ③ 学习与工作中的例子。',
      '结尾：把小事做好，才有能力做大事。'
    ],
    src: '公开真题（2020年9月第二套）'
  },
  {
    id: 'c6-2020-09-3',
    level: '六级',
    date: '2020.09',
    setLabel: '第三套',
    topic: '心灵美',
    kind: 'opinion',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay commenting on the saying "Beauty of the soul is the essential beauty." You can cite examples to illustrate your views. You should write at least 150 words but no more than 200 words.',
    zh: '点评谚语：心灵美才是本质的美。',
    outline: [
      '开头：解释谚语，外表会变，品格更持久。',
      '主体：① 善良与责任感 ② 社交媒体时代的容貌焦虑 ③ 内在美如何体现。',
      '结尾：真正的美，是让人愿意靠近的品质。'
    ],
    src: '公开真题（2020年9月第三套）'
  },
  {
    id: 'c6-2020-07',
    level: '六级',
    date: '2020.07',
    setLabel: '',
    topic: '今天做到最好',
    kind: 'opinion',
    type: '议论文',
    exact: true,
    prompt: 'For this part, you are allowed 30 minutes to write an essay commenting on the saying "The best preparation for tomorrow is doing your best today." You can cite examples to illustrate your views. You should write at least 150 words but no more than 200 words.',
    zh: '点评谚语：对明天最好的准备，是把今天做到最好。',
    outline: [
      '开头：解释谚语——未来由当下的行动决定。',
      '主体：① 空想计划的陷阱 ② 今天的小行动积累优势 ③ 学习与健身的例子。',
      '结尾：与其焦虑明天，不如把今天的事做好。'
    ],
    src: '公开真题（2020年7月）'
  },
  {
    id: 'c6-2019-12-1',
    level: '六级',
    date: '2019.12',
    setLabel: '第一套',
    topic: '社会责任感',
    kind: 'importance',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）写一篇短文，谈社会责任感的重要性。',
    zh: '社会责任感的重要性。',
    outline: [
      '开头：个人与社会相互依存，责任感是纽带。',
      '主体：① 遵守规则与公德 ② 参与公共事务 ③ 企业与社会组织的责任。',
      '结尾：责任感不是负担，而是共同生活的基础。'
    ],
    src: '无忧考网《2019年12月六级作文真题（三套）》'
  },
  {
    id: 'c6-2019-12-2',
    level: '六级',
    date: '2019.12',
    setLabel: '第二套',
    topic: '家庭责任感',
    kind: 'importance',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）写一篇短文，谈家庭责任感的重要性。',
    zh: '家庭责任感的重要性。',
    outline: [
      '开头：家庭是责任教育的第一课堂。',
      '主体：① 分担家务与照顾家人 ② 理解与沟通 ③ 责任感应从小培养。',
      '结尾：有责任感的家庭关系更稳固。'
    ],
    src: '无忧考网《2019年12月六级作文真题（三套）》'
  },
  {
    id: 'c6-2019-12-3',
    level: '六级',
    date: '2019.12',
    setLabel: '第三套',
    topic: '集体责任感',
    kind: 'importance',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）写一篇短文，谈集体责任感的重要性。',
    zh: '集体责任感的重要性。',
    outline: [
      '开头：团队与集体需要成员共同承担。',
      '主体：① 主动补位而非旁观 ② 对结果负责 ③ 集体荣誉与个人成长。',
      '结尾：集体责任感让合作从口号变成行动。'
    ],
    src: '无忧考网《2019年12月六级作文真题（三套）》'
  },
  {
    id: 'c6-2019-06-1',
    level: '六级',
    date: '2019.06',
    setLabel: '第一套',
    topic: '学习动力与方法',
    kind: 'importance',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）写一篇短文，谈学习动力与学习方法的重要性。',
    zh: '学习动力与方法的重要性。',
    outline: [
      '开头：动力决定愿不愿学，方法决定学不学得会。',
      '主体：① 目标与兴趣提供动力 ② 计划、复盘与刻意练习 ③ 只靠意志力难以持久。',
      '结尾：好方法让努力更有效。'
    ],
    src: '公开真题（2019年6月第一套）'
  },
  {
    id: 'c6-2019-06-2',
    level: '六级',
    date: '2019.06',
    setLabel: '第二套',
    topic: '相互理解与尊重',
    kind: 'importance',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）写一篇短文，谈人际关系中相互理解与尊重的重要性。',
    zh: '相互理解和尊重的重要性。',
    outline: [
      '开头：关系质量取决于能否换位思考。',
      '主体：① 理解减少冲突 ② 尊重边界与差异 ③ 网络争论中的反面例子。',
      '结尾：理解不等于认同，但能让对话继续。'
    ],
    src: '公开真题（2019年6月第二套）'
  },
  {
    id: 'c6-2019-06-3',
    level: '六级',
    date: '2019.06',
    setLabel: '第三套',
    topic: '团队精神与沟通',
    kind: 'importance',
    type: '议论文',
    exact: false,
    prompt: '（题目要点）写一篇短文，谈职场中团队精神与沟通的重要性。',
    zh: '职场中团队精神与沟通的重要性。',
    outline: [
      '开头：现代工作大多靠协作完成。',
      '主体：① 共同目标与分工 ② 及时沟通避免返工 ③ 冲突处理与信任。',
      '结尾：团队精神不是讨好，而是把事做成。'
    ],
    src: '公开真题（2019年6月第三套）'
  },
]

// 高分句式：按用途分类，勾选后仅保存在本地
const patterns = [
  // 开头
  { id: 'p01', cat: '开头', en: 'It is widely acknowledged that ... plays an indispensable role in our daily life.', zh: '人们普遍认为，……在我们的日常生活中不可或缺。' },
  { id: 'p02', cat: '开头', en: 'In recent years, ... has aroused widespread concern among the public.', zh: '近年来，……引起了公众的广泛关注。' },
  { id: 'p03', cat: '开头', en: 'There is a growing awareness that ... is more than a personal choice.', zh: '越来越多的人意识到，……不只是个人选择。' },
  { id: 'p04', cat: '开头', en: 'With the rapid development of ..., ... has become an inseparable part of our life.', zh: '随着……的快速发展，……已成为我们生活中不可分割的一部分。' },
  { id: 'p05', cat: '开头', en: 'When it comes to ..., opinions vary from person to person.', zh: '谈到……，人们看法各异。' },
  { id: 'p06', cat: '开头', en: 'Few issues are as controversial as ... in today’s society.', zh: '当今社会，很少有话题像……这样充满争议。' },

  // 观点
  { id: 'p07', cat: '观点', en: 'From my perspective, ... is a double-edged sword.', zh: '在我看来，……是一把双刃剑。' },
  { id: 'p08', cat: '观点', en: 'I am firmly convinced that ... deserves more attention than ever before.', zh: '我坚信，……比以往任何时候都更值得重视。' },
  { id: 'p09', cat: '观点', en: 'As far as I am concerned, the benefits of ... far outweigh its drawbacks.', zh: '就我而言，……的利远大于弊。' },
  { id: 'p10', cat: '观点', en: 'Personally, I hold the view that ... should be encouraged rather than restricted.', zh: '我个人认为，……应被鼓励而非限制。' },
  { id: 'p11', cat: '观点', en: 'It is my firm belief that ... is not a luxury but a necessity.', zh: '我坚信，……不是奢侈品，而是必需品。' },
  { id: 'p12', cat: '观点', en: 'I tend to agree with those who argue that ... is worth the effort.', zh: '我更认同那些认为……值得付出努力的人。' },

  // 原因
  { id: 'p13', cat: '原因', en: 'The reasons behind this phenomenon are twofold.', zh: '这一现象背后的原因有两个方面。' },
  { id: 'p14', cat: '原因', en: 'Several factors contribute to this trend, and the most fundamental one is ...', zh: '多种因素促成了这一趋势，最根本的是……' },
  { id: 'p15', cat: '原因', en: 'This can be attributed to a combination of ... and ...', zh: '这可以归因于……和……的共同作用。' },
  { id: 'p16', cat: '原因', en: 'One primary reason is that ...; another lies in ...', zh: '一个主要原因是……；另一个在于……' },
  { id: 'p17', cat: '原因', en: 'Behind this change lies a deeper social reality: ...', zh: '这一变化的背后是更深层的社会现实：……' },
  { id: 'p18', cat: '原因', en: 'What makes the situation worse is that ...', zh: '让情况更糟的是……' },

  // 举例
  { id: 'p19', cat: '举例', en: 'A case in point is ...', zh: '一个恰当的例子是……' },
  { id: 'p20', cat: '举例', en: 'Take ... as an example. It clearly demonstrates that ...', zh: '以……为例，它清楚地表明……' },
  { id: 'p21', cat: '举例', en: 'This is well illustrated by the fact that ...', zh: '……这一事实很好地说明了这一点。' },
  { id: 'p22', cat: '举例', en: 'Consider the experience of ..., who ...', zh: '看看……的经历，他/她……' },
  { id: 'p23', cat: '举例', en: 'A typical example can be found in ...', zh: '在……中可以看到一个典型例子。' },
  { id: 'p24', cat: '举例', en: 'My own experience serves as a convincing example.', zh: '我自己的经历就是一个有说服力的例子。' },

  // 对比让步
  { id: 'p25', cat: '对比让步', en: 'Although ... has brought considerable convenience, it is by no means free of problems.', zh: '尽管……带来了很大便利，但绝非没有问题。' },
  { id: 'p26', cat: '对比让步', en: 'While some people regard ... as a blessing, others view it as a curse.', zh: '有人把……视为福音，也有人视之为祸害。' },
  { id: 'p27', cat: '对比让步', en: 'Admittedly, ...; nevertheless, ...', zh: '诚然，……；然而，……' },
  { id: 'p28', cat: '对比让步', en: 'On the one hand, ...; on the other hand, ...', zh: '一方面，……；另一方面，……' },
  { id: 'p29', cat: '对比让步', en: 'Compared with ..., ... is more ...', zh: '与……相比，……更……' },
  { id: 'p30', cat: '对比让步', en: 'It is true that ..., but this does not mean that ...', zh: '……确实如此，但这并不意味着……' },

  // 建议
  { id: 'p31', cat: '建议', en: 'It is high time that we took effective measures to ...', zh: '是时候采取有效措施去……了。' },
  { id: 'p32', cat: '建议', en: 'Both individuals and the government should make concerted efforts to ...', zh: '个人和政府都应共同努力去……' },
  { id: 'p33', cat: '建议', en: 'Universities ought to provide students with more opportunities to ...', zh: '大学应为学生提供更多……的机会。' },
  { id: 'p34', cat: '建议', en: 'We should strike a balance between ... and ...', zh: '我们应在……与……之间取得平衡。' },
  { id: 'p35', cat: '建议', en: 'Only by ... can we ...', zh: '只有通过……，我们才能……' },
  { id: 'p36', cat: '建议', en: 'A well-designed policy would be to ...', zh: '一个设计良好的政策应该是……' },

  // 结尾
  { id: 'p37', cat: '结尾', en: 'In conclusion, ... is not an overnight task but a long-term commitment.', zh: '总之，……不是一蹴而就的任务，而是长期承诺。' },
  { id: 'p38', cat: '结尾', en: 'To sum up, the advantages of ... outweigh its disadvantages when properly managed.', zh: '总之，管理得当时，……利大于弊。' },
  { id: 'p39', cat: '结尾', en: 'Therefore, it is essential that we view ... in a rational light.', zh: '因此，我们有必要理性看待……' },
  { id: 'p40', cat: '结尾', en: 'Ultimately, ... is a matter of choice rather than fate.', zh: '归根结底，……是选择问题，而非命运。' },
  { id: 'p41', cat: '结尾', en: 'Only in this way can we embrace a more promising future.', zh: '只有这样，我们才能拥抱更有希望的未来。' },
  { id: 'p42', cat: '结尾', en: 'The key lies not in avoiding ... but in learning to live with it wisely.', zh: '关键不在于逃避……，而在于学会明智地与之共处。' },

  // 过渡
  { id: 'p43', cat: '过渡', en: 'What deserves special attention is that ...', zh: '特别值得注意的是……' },
  { id: 'p44', cat: '过渡', en: 'More importantly, ...', zh: '更重要的是，……' },
  { id: 'p45', cat: '过渡', en: 'In addition, ...', zh: '此外，……' },
  { id: 'p46', cat: '过渡', en: 'By contrast, ...', zh: '相比之下，……' },
  { id: 'p47', cat: '过渡', en: 'As a consequence, ...', zh: '结果，……' },
  { id: 'p48', cat: '过渡', en: 'To put it another way, ...', zh: '换句话说，……' },

  // 高级结构
  { id: 'p49', cat: '高级结构', en: 'Not until we ... can we truly understand ...', zh: '直到我们……，才能真正理解……（not until 倒装）' },
  { id: 'p50', cat: '高级结构', en: 'Only when ... can we ...', zh: '只有当……，我们才能……（only 倒装）' },
  { id: 'p51', cat: '高级结构', en: 'It is ... that ...', zh: '正是……才……（强调句）' },
  { id: 'p52', cat: '高级结构', en: 'What matters most is not ..., but ...', zh: '最重要的不是……，而是……（主语从句）' },
  { id: 'p53', cat: '高级结构', en: 'There is no denying that ...', zh: '不可否认……' },
  { id: 'p54', cat: '高级结构', en: 'Given the fact that ..., it follows that ...', zh: '鉴于……这一事实，可以推断……（given 分词状语）' },
  { id: 'p55', cat: '高级结构', en: 'So important is ... that ...', zh: '……如此重要，以至于……（so 倒装）' },
  { id: 'p56', cat: '高级结构', en: 'Should we ..., we would ...', zh: '如果我们……，就会……（虚拟条件倒装）' },
  { id: 'p57', cat: '高级结构', en: 'Were it not for ..., ...', zh: '要不是……，……（虚拟语气）' },
  { id: 'p58', cat: '高级结构', en: 'The more ..., the more ...', zh: '越……，越……（比较级连用）' },
  { id: 'p59', cat: '高级结构', en: 'Faced with ..., we have no choice but to ...', zh: '面对……，我们别无选择只能……（过去分词状语）' },
  { id: 'p60', cat: '高级结构', en: 'What impresses me most is ...', zh: '最令我印象深刻的是……（what 主语从句）' }
]

const note =
  '题目整理自公开真题与机构解析，个别套次只找到题目要点；范文为机构公开版本，仅供练习参考。句式是通用句型，考场需替换话题词。'

const samples = require('./writingSamples')

// 有机构范文的挂上 sample，没有的保持原样
function withSample(essay) {
  const hit = samples[essay.id]
  return hit ? Object.assign({}, essay, { sample: hit }) : essay
}

module.exports = {
  essays: essays.map(withSample),
  patterns,
  note
}

