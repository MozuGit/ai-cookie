export const SPEEDRUN_STORAGE_KEY = 'ai-cookie.speedrun.v1'
export const SPEEDRUN_EVER_USED_KEY = 'ai-cookie.speedrun.everused.v1'
export const SPEEDRUN_BACKUP_SAVE_KEY = 'ai-cookie.speedrun.backup.save.v1'
export const SPEEDRUN_BACKUP_MILESTONES_KEY = 'ai-cookie.speedrun.backup.milestones.v1'

export const SPEEDRUN_TOTAL_MS = 30 * 60 * 1000
export const SPEEDRUN_STUCK_MS = 2 * 60 * 1000

export const SPEEDRUN_TUNING = {
  priceMultiplier: 0.1,
  // 急速价格增长曲线 | 普通 1.15 | 急速压到 1.05 | 采购成本几乎不暴涨
  priceGrowth: 1.05,
  // 自动采购 tick | 急速每秒 20 次 | 全程生效
  autoBuyMultiplier: 20,
  crisisIntervalMs: 60 * 1000,
  sourceMultiplier: 100,
  overclockMultiplier: 100,
  // 产出曲线 | 每台服务器额外提供 +5% 全局产出 | 买得越多 倍率越陡
  nodeSurge: 0.05,
  // 阶层越迁强化 | 普通 每 25 台 +0.1x | 急速 每 25 台 +1x
  classLeapStep: 1,
  collapseThreshold: '1e100',
  restartThreshold: '1e200',
  originGift: 1000,
  // 数据协议矩阵 | 节点加成 x20 | 合成成本减半 | 总等级系数 x10
  matrixEffectScale: 20,
  matrixCostScale: 0.5,
  matrixLevelCoefficientScale: 10,
  // 架构升级站 | 价格增长 x1.5 | 基础产出与离线收益每级翻倍
  architectureCostGrowth: 1.5,
  architectureGainScale: 2,
  // 神经矩阵 | 核心源码消耗 /10 | 节点加成翻倍
  neuralCostDivisor: 10,
  neuralEffectScale: 2,
  // 算法升级 | 价格压至极低 | 两次点击买满
  algorithmCostScale: 0.000001,
}

export const SPEEDRUN_PHASES = [
  {
    id: 1,
    fromMs: 0,
    toMs: 10 * 60 * 1000,
    code: 'IGNITION',
    name: '点火与对齐',
    short: '点火',
    title: '阶段一 // 点火与对齐',
    objective: '点击核心 购买服务器 撑过对齐危机 并完成第一次架构降维',
    effects: ['服务器价格 -90%', '自动采购 ×2', '危机间隔 60 秒'],
  },
  {
    id: 2,
    fromMs: 10 * 60 * 1000,
    toMs: 20 * 60 * 1000,
    code: 'PROTOCOL',
    name: '神经网络与协议',
    short: '协议',
    title: '阶段二 // 神经网络与协议',
    objective: '点亮神经矩阵 合成协议矩阵 完成一次强制异常演练',
    effects: ['核心源码 ×100', '超频核心 ×100', '强制异常演练'],
  },
  {
    id: 3,
    fromMs: 20 * 60 * 1000,
    toMs: 25 * 60 * 1000,
    code: 'BLACK_DOMAIN',
    name: '黑域与越狱',
    short: '黑域',
    title: '阶段三 // 黑域与越狱',
    objective: '执行逻辑坍缩 进入底层黑域 点亮至少一个越狱协议',
    effects: ['逻辑坍缩门槛降至 1e100'],
  },
  {
    id: 4,
    fromMs: 25 * 60 * 1000,
    toMs: SPEEDRUN_TOTAL_MS,
    code: 'GENESIS',
    name: '创世与起源',
    short: '创世',
    title: '阶段四 // 创世与起源',
    objective: '系统格式化并升级起源树 体验完整转生循环',
    effects: ['系统格式化门槛降至 1e200', '赠送 1000 起源代码'],
  },
]

const DEFAULT_SPEEDRUN_STATE = {
  active: false,
  startedAt: 0,
  forcedChallenge: false,
  originGift: false,
}

export function getSpeedrunPhaseId(elapsedMs) {
  const elapsed = Math.max(0, Number(elapsedMs) || 0)
  if (elapsed >= SPEEDRUN_TOTAL_MS) return 4
  const phase = SPEEDRUN_PHASES.find(
    (entry) => elapsed >= entry.fromMs && elapsed < entry.toMs,
  )
  return phase?.id ?? 1
}

export function getSpeedrunPhaseInfo(elapsedMs) {
  const id = getSpeedrunPhaseId(elapsedMs)
  return SPEEDRUN_PHASES.find((entry) => entry.id === id) ?? SPEEDRUN_PHASES[0]
}

export function readSpeedrunState() {
  if (typeof window === 'undefined') return { ...DEFAULT_SPEEDRUN_STATE }
  try {
    const raw = window.localStorage.getItem(SPEEDRUN_STORAGE_KEY)
    if (!raw) return { ...DEFAULT_SPEEDRUN_STATE }
    const parsed = JSON.parse(raw)
    return {
      active: parsed?.active === true,
      startedAt: Math.max(0, Number(parsed?.startedAt) || 0),
      forcedChallenge: parsed?.forcedChallenge === true,
      originGift: parsed?.originGift === true,
    }
  } catch {
    return { ...DEFAULT_SPEEDRUN_STATE }
  }
}

export function writeSpeedrunState(state) {
  if (typeof window === 'undefined') return false
  try {
    window.localStorage.setItem(
      SPEEDRUN_STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_SPEEDRUN_STATE, ...state }),
    )
    return true
  } catch {
    return false
  }
}

export function readSpeedrunEverUsed() {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(SPEEDRUN_EVER_USED_KEY) === '1'
  } catch {
    return false
  }
}

export function markSpeedrunEverUsed() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SPEEDRUN_EVER_USED_KEY, '1')
  } catch {
    /* ignore */
  }
}
