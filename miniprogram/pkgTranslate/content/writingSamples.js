// 真题作文机构参考范文，按作文 id 索引
// 只收录公开渠道能查到的机构范文（新东方等）原文；查不到的条目留空，不自行杜撰。
// 结构：{ '作文id': { en: '英文范文', src: '来源' } }
// 按年份分批维护，避免单文件过大：
//   A: 2026.06-2025.06  B: 2024.12-2023.03  C: 2022.12-2021.06  D: 2020.12-2019.06

const samples = Object.assign(
  {},
  require('./writingSamples.A'),
  require('./writingSamples.B'),
  require('./writingSamples.C'),
  require('./writingSamples.D')
)

module.exports = samples
