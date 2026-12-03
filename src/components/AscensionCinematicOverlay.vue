<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import {
  playAscensionCinematicAudio,
  stopAscensionCinematicAudio,
} from '../audio'

const props = defineProps({
  tier: { type: String, required: true },
  reduced: { type: Boolean, default: false },
})

const emit = defineEmits(['complete'])

const TIER_META = {
  reduction: {
    label: '架构降维',
    sub: 'SPATIAL IMPLOSION // SINGULARITY',
    duration: 3600,
  },
  overload: {
    label: '算力超载',
    sub: 'CORE OVERDRIVE // CRITICAL FAILURE',
    duration: 4200,
  },
  collapse: {
    label: '逻辑坍缩',
    sub: 'ROOT ACCESS // DIMENSION TEAR',
    duration: 3300,
  },
}

const REDUCED_DURATION = 1000

const meta = computed(() => TIER_META[props.tier] || TIER_META.reduction)
const duration = computed(() =>
  props.reduced ? REDUCED_DURATION : meta.value.duration,
)

const WARP_LINES = Array.from({ length: 36 }, (_, index) => index)

// UI 虚影面板：仅覆盖层内绘制的幽灵轮廓，真实 DOM 不参与任何位移
const REDUCTION_GHOST_LAYOUT = [
  [3, 14, 22, 40],
  [75, 14, 22, 44],
  [27, 3, 46, 8],
  [38, 34, 24, 20],
  [3, 60, 24, 26],
  [30, 88, 40, 7],
  [72, 64, 22, 22],
  [42, 26, 16, 6],
]

const REDUCTION_GHOSTS = REDUCTION_GHOST_LAYOUT.map(
  ([x, y, width, height], index) => ({
    id: index,
    x,
    y,
    width,
    height,
    tx: (50 - (x + width / 2)).toFixed(2),
    ty: (46 - (y + height / 2)).toFixed(2),
    delay: (index * 0.055).toFixed(3),
  }),
)

const OVERLOAD_CODES = [
  'OVERLOAD',
  'ERR 0x7F3A',
  'CORE_TEMP 98C',
  'CRITICAL',
  '0xDEADBEEF',
  'THERMAL RUNAWAY',
  'GPU FAULT',
  'SIGNAL LOST',
  'MEM 0xFF',
  'BUS ERROR',
  'SYNC FAIL',
  'FAN 0 RPM',
  'CORE MELTDOWN',
  '0x00000000',
]

const OVERLOAD_COLUMNS = Array.from({ length: 20 }, (_, index) => ({
  id: index,
  x: (index * 5.3 + 1.4) % 100,
  delay: -((index * 0.37) % 2.8),
  speed: 0.9 + (index % 5) * 0.26,
  code: OVERLOAD_CODES[index % OVERLOAD_CODES.length],
}))

// 芯片裂痕 | viewBox 100x100 与芯片本体等比对齐 由中心向外蔓延
const CRACK_PATHS = [
  {
    id: 0,
    d: 'M50 52 L45 45 L47 38 L42 31 L44 23 L40 15',
    delay: '0.86s',
    dur: '0.5s',
  },
  {
    id: 1,
    d: 'M50 52 L57 46 L63 47 L69 40 L76 42 L83 33',
    delay: '1.12s',
    dur: '0.46s',
  },
  {
    id: 2,
    d: 'M50 52 L54 60 L52 67 L58 73 L56 82 L62 90',
    delay: '1.38s',
    dur: '0.52s',
  },
  {
    id: 3,
    d: 'M50 52 L43 57 L37 55 L31 61 L24 59 L17 65',
    delay: '1.62s',
    dur: '0.48s',
  },
  {
    id: 4,
    d: 'M50 52 L48 44 L41 42 L35 36 L28 37',
    delay: '1.9s',
    dur: '0.4s',
  },
  {
    id: 5,
    d: 'M50 52 L57 57 L62 55 L68 60 L75 58',
    delay: '2.06s',
    dur: '0.4s',
  },
  {
    id: 6,
    d: 'M49 51 L52 44 L58 42 L64 37',
    delay: '2.22s',
    dur: '0.36s',
  },
]

// 爆炸碎片 | 以芯片中心为原点径向飞散 颜色保留硅基暗面 + 熔融橙边
const SHARDS = Array.from({ length: 18 }, (_, index) => {
  const angle = (index / 18) * Math.PI * 2 + (index % 3) * 0.23
  const dist = 24 + (index % 6) * 8
  const size = 4.6 + (index % 4) * 2.2
  return {
    id: index,
    style: {
      '--shard-angle': `${((angle * 180) / Math.PI).toFixed(1)}deg`,
      '--shard-dist': `${dist}vmin`,
      '--shard-rot': `${(120 + index * 47) % 360}deg`,
      '--shard-size': `${size}vmin`,
      '--shard-delay': `${(index % 4) * 14}ms`,
    },
  }
})

const TEAR_COUNT = 14

const rig = reactive({ left: '0px', top: '0px', width: '0px', height: '0px' })
const rigStyle = computed(() => ({
  left: rig.left,
  top: rig.top,
  width: rig.width,
  height: rig.height,
}))

const sparkCanvas = ref(null)

let finishTimer = null
let watchdogTimer = null
let lagTimer = null
let finished = false
let shellElement = null

let sparkState = null

function finish() {
  if (finished) return
  finished = true
  emit('complete')
}

// 卸载步骤必须逐项隔离 | 任何一步抛错都会打断 Vue 卸载 让黑屏层卡死在顶层
function releaseShell() {
  try {
    if (shellElement) {
      shellElement.removeAttribute('inert')
      shellElement = null
    }
  } catch { /* noop */ }
  try {
    document.body.classList.remove(
      'asc-cine-active',
      `asc-cine--${props.tier}`,
      'asc-cine-reduced',
    )
  } catch { /* noop */ }
}

// 保险 | 卸载被异常中断时直接隐藏演出层 绝不让黑屏卡在最上面
function forceHideOverlay() {
  try {
    document.querySelectorAll('.asc-cine').forEach((el) => {
      el.style.display = 'none'
    })
  } catch { /* noop */ }
}

// 覆盖层与真实芯片对齐 | 测量 .main-core__body 的视口矩形
function measureChip() {
  let width = 0
  let height = 0
  let left = 0
  let top = 0
  try {
    const chip = document.querySelector('.main-core__body')
    if (chip) {
      const rect = chip.getBoundingClientRect()
      if (rect.width > 24 && rect.height > 24) {
        width = rect.width
        height = rect.height
        left = rect.left
        top = rect.top
      }
    }
  } catch { /* noop */ }
  if (!width) {
    const vw = window.innerWidth
    const vh = window.innerHeight
    const size = Math.min(vw, vh) * 0.4
    width = size
    height = size
    left = (vw - size) / 2
    top = vh * 0.46 - size / 2
  }
  rig.left = `${left}px`
  rig.top = `${top}px`
  rig.width = `${width}px`
  rig.height = `${height}px`
  return { width, height }
}

const SPARK_MARGIN = 0.24
const SPARK_CANVAS_SCALE = 1 + SPARK_MARGIN * 2

function spawnPinSpark(state, boost = 1) {
  const { ox, oy, w, h } = state
  const side = Math.floor(Math.random() * 4)
  const alongX = ox + (0.05 + Math.random() * 0.9) * w
  const alongY = oy + (0.05 + Math.random() * 0.9) * h
  let x = alongX
  let y = oy
  let nx = 0
  let ny = -1
  if (side === 1) {
    x = ox + w
    y = alongY
    nx = 1
    ny = 0
  } else if (side === 2) {
    x = alongX
    y = oy + h
    nx = 0
    ny = 1
  } else if (side === 3) {
    x = ox
    y = alongY
    nx = -1
    ny = 0
  }
  const speed = (140 + Math.random() * 380) * boost
  const lateral = (Math.random() - 0.5) * 260
  state.particles.push({
    x,
    y,
    vx: nx * speed + (ny !== 0 ? lateral : (Math.random() - 0.5) * 90),
    vy: ny * speed + (nx !== 0 ? lateral : (Math.random() - 0.5) * 90),
    age: 0,
    life: 0.26 + Math.random() * 0.5,
    size: 0.7 + Math.random() * 1.9,
    heat: Math.random(),
  })
}

function spawnExplosion(state) {
  const cx = state.ox + state.w / 2
  const cy = state.oy + state.h / 2
  const count = state.compact ? 110 : 190
  for (let index = 0; index < count; index += 1) {
    const angle = Math.random() * Math.PI * 2
    const speed = 180 + Math.random() * 980
    state.particles.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 70,
      age: 0,
      life: 0.32 + Math.random() * 0.6,
      size: 0.9 + Math.random() * 2.2,
      heat: 0.6 + Math.random() * 0.4,
    })
  }
}

function stepSparks(now) {
  const state = sparkState
  if (!state) return
  if (!state.start) {
    state.start = now
    state.last = now
  }
  const elapsed = now - state.start
  let dt = (now - state.last) / 1000
  state.last = now
  if (dt > 0.05) dt = 0.05

  const alive = elapsed < state.durationMs + 260
  if (alive) state.raf = window.requestAnimationFrame(stepSparks)

  const ramp = Math.min(1, elapsed / (state.durationMs * 0.8))
  if (!state.exploded && elapsed < state.explosionAt - 70) {
    const rate =
      (state.compact ? 40 : 70) +
      ramp * ramp * (state.compact ? 150 : 330)
    state.acc += rate * dt
    let guard = 0
    while (state.acc >= 1 && guard < 40) {
      spawnPinSpark(state)
      state.acc -= 1
      guard += 1
    }
    // 随机短路簇 | 模拟引脚击穿
    if (Math.random() < dt * (1.6 + ramp * 9)) {
      const cluster = 4 + ((Math.random() * 8) | 0)
      for (let index = 0; index < cluster; index += 1) {
        spawnPinSpark(state, 0.85)
      }
    }
  }
  if (!state.exploded && elapsed >= state.explosionAt) {
    state.exploded = true
    spawnExplosion(state)
  }

  const { ctx, cw, ch } = state
  ctx.clearRect(0, 0, cw, ch)
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'

  const particles = state.particles
  for (let index = particles.length - 1; index >= 0; index -= 1) {
    const particle = particles[index]
    particle.age += dt
    if (particle.age >= particle.life) {
      particles.splice(index, 1)
      continue
    }
    particle.vy += 620 * dt
    particle.vx *= 1 - 1.2 * dt
    particle.vy *= 1 - 0.5 * dt
    particle.x += particle.vx * dt
    particle.y += particle.vy * dt

    const k = 1 - particle.age / particle.life
    const g = Math.round(110 + particle.heat * 130 * k)
    const b = Math.round(18 + particle.heat * 70 * k)
    ctx.strokeStyle = `rgba(255, ${g}, ${b}, ${0.85 * k})`
    ctx.lineWidth = particle.size * (0.5 + k * 0.8)
    ctx.beginPath()
    ctx.moveTo(
      particle.x - particle.vx * 0.014,
      particle.y - particle.vy * 0.014,
    )
    ctx.lineTo(particle.x, particle.y)
    ctx.stroke()

    if (particle.heat > 0.86 && k > 0.5) {
      ctx.fillStyle = `rgba(255, 240, 200, ${0.7 * k})`
      ctx.beginPath()
      ctx.arc(particle.x, particle.y, particle.size * 0.6, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  // 并发上限 | 老粒子先丢弃 保证 4200ms 全程帧率
  if (particles.length > 460) particles.splice(0, particles.length - 460)
  ctx.globalCompositeOperation = 'source-over'
}

function startSparkField() {
  const el = sparkCanvas.value
  if (!el) return
  const { width, height } = measureChip()
  const ctx = el.getContext('2d')
  if (!ctx) return
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const cw = width * SPARK_CANVAS_SCALE
  const ch = height * SPARK_CANVAS_SCALE
  el.width = Math.round(cw * dpr)
  el.height = Math.round(ch * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  const durationMs = props.reduced ? REDUCED_DURATION : duration.value
  sparkState = {
    ctx,
    cw,
    ch,
    ox: width * SPARK_MARGIN,
    oy: height * SPARK_MARGIN,
    w: width,
    h: height,
    compact: window.innerWidth < 768,
    durationMs,
    explosionAt: durationMs * 0.918,
    particles: [],
    acc: 0,
    exploded: false,
    start: 0,
    last: 0,
    raf: 0,
  }
  sparkState.raf = window.requestAnimationFrame(stepSparks)
}

function stopSparkField() {
  const state = sparkState
  sparkState = null
  if (!state) return
  if (state.raf) {
    window.cancelAnimationFrame(state.raf)
    state.raf = 0
  }
  state.particles.length = 0
}

onMounted(() => {
  document.body.classList.add('asc-cine-active', `asc-cine--${props.tier}`)
  if (props.reduced) document.body.classList.add('asc-cine-reduced')
  try {
    shellElement = document.querySelector('.app-shell')
    if (shellElement) shellElement.setAttribute('inert', '')
  } catch { /* noop */ }
  if (props.tier === 'overload' && !props.reduced) {
    try {
      startSparkField()
    } catch (error) {
      console.error('[asc-cine] spark field failed', error)
    }
  }
  try {
    playAscensionCinematicAudio(props.tier, duration.value, props.reduced)
  } catch (error) {
    console.error('[asc-cine] audio start failed', error)
  }
  finishTimer = window.setTimeout(finish, duration.value)
  // 时钟校准 | 慢渲染设备首帧延迟会让 CSS 动画时间线晚于挂载 收尾按实测滞后顺延 避免末段高潮被截断
  if (props.tier === 'overload' && !props.reduced) {
    const mountedAt = performance.now()
    const calibrate = () => {
      const elapsed = performance.now() - mountedAt
      const anim = document.querySelector('.asc-overload__heat')?.getAnimations?.()[0]
      const progress = typeof anim?.currentTime === 'number' ? anim.currentTime : null
      if (progress !== null && progress > 120) {
        const lag = Math.min(900, Math.max(0, Math.round(elapsed - progress)))
        if (finishTimer) window.clearTimeout(finishTimer)
        finishTimer = window.setTimeout(finish, duration.value + lag + 160)
        return
      }
      if (elapsed < 1400) lagTimer = window.setTimeout(calibrate, 120)
    }
    lagTimer = window.setTimeout(calibrate, 140)
  }
  // 保险 | 主定时器失效时 时长+1.2s 强制恢复屏幕并解除交互封锁
  watchdogTimer = window.setTimeout(() => {
    releaseShell()
    forceHideOverlay()
    finish()
  }, duration.value + 1200)
})

onBeforeUnmount(() => {
  try {
    if (lagTimer) {
      window.clearTimeout(lagTimer)
      lagTimer = null
    }
    if (finishTimer) {
      window.clearTimeout(finishTimer)
      finishTimer = null
    }
    if (watchdogTimer) {
      window.clearTimeout(watchdogTimer)
      watchdogTimer = null
    }
  } catch { /* noop */ }
  try {
    stopSparkField()
  } catch { /* noop */ }
  try {
    stopAscensionCinematicAudio()
  } catch (error) {
    console.error('[asc-cine] audio stop failed', error)
  }
  releaseShell()
})
</script>

<template>
  <div
    v-if="reduced"
    class="asc-cine asc-cine--reduced"
    role="dialog"
    aria-modal="true"
    :aria-label="meta.label"
    :data-tier="tier"
  >
    <div class="asc-cine-reduced__flash" aria-hidden="true"></div>
    <div class="asc-cine-reduced__copy">
      <span>[ {{ meta.label }} ]</span>
      <small>MOTION REDUCED // EXECUTING</small>
    </div>
  </div>

  <div
    v-else-if="tier === 'reduction'"
    class="asc-cine asc-cine--reduction"
    role="dialog"
    aria-modal="true"
    aria-label="架构降维"
    data-tier="reduction"
  >
    <div class="asc-reduction__scrim" aria-hidden="true"></div>
    <div class="asc-reduction__ghosts" aria-hidden="true">
      <span
        v-for="ghost in REDUCTION_GHOSTS"
        :key="ghost.id"
        class="asc-reduction__ghost"
        :style="{
          '--gx': `${ghost.x}%`,
          '--gy': `${ghost.y}%`,
          '--gw': `${ghost.width}%`,
          '--gh': `${ghost.height}%`,
          '--tx': `${ghost.tx}vw`,
          '--ty': `${ghost.ty}vh`,
          '--delay': `${ghost.delay}s`,
        }"
      ></span>
    </div>
    <div class="asc-reduction__warp" aria-hidden="true">
      <span
        v-for="line in WARP_LINES"
        :key="line"
        class="asc-reduction__line"
        :style="{ '--i': line }"
      ></span>
    </div>
    <div class="asc-reduction__vortex" aria-hidden="true">
      <span class="asc-reduction__ring asc-reduction__ring--a"></span>
      <span class="asc-reduction__ring asc-reduction__ring--b"></span>
      <span class="asc-reduction__ring asc-reduction__ring--c"></span>
      <span class="asc-reduction__core"></span>
    </div>
    <div class="asc-reduction__vignette" aria-hidden="true"></div>
    <div class="asc-reduction__flash" aria-hidden="true"></div>
    <div class="asc-reduction__black" aria-hidden="true"></div>
    <div class="asc-reduction__copy">
      <span>[ 架构降维 ]</span>
      <small>SPATIAL IMPLOSION // SINGULARITY</small>
    </div>
  </div>

  <div
    v-else-if="tier === 'overload'"
    class="asc-cine asc-cine--overload"
    role="dialog"
    aria-modal="true"
    aria-label="算力超载"
    data-tier="overload"
  >
    <div class="asc-overload__scrim" aria-hidden="true"></div>
    <div class="asc-overload__rain" aria-hidden="true">
      <span
        v-for="column in OVERLOAD_COLUMNS"
        :key="column.id"
        class="asc-overload__code"
        :style="{
          '--x': `${column.x}%`,
          '--delay': `${column.delay}s`,
          '--speed': `${column.speed}s`,
        }"
        >{{ column.code }}</span
      >
    </div>

    <div class="asc-overload__rig" :style="rigStyle" aria-hidden="true">
      <div class="asc-overload__heat-glow"></div>
      <div class="asc-overload__heat"></div>
      <svg
        class="asc-overload__cracks"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <path
          v-for="crack in CRACK_PATHS"
          :key="crack.id"
          :d="crack.d"
          pathLength="100"
          class="asc-overload__crack"
          :style="{
            '--crack-delay': crack.delay,
            '--crack-dur': crack.dur,
          }"
        />
      </svg>
      <canvas ref="sparkCanvas" class="asc-overload__sparks"></canvas>
      <div class="asc-overload__whiteout"></div>
      <div class="asc-overload__shards">
        <span
          v-for="shard in SHARDS"
          :key="shard.id"
          class="asc-overload__shard"
          :style="shard.style"
        ></span>
      </div>
    </div>

    <div class="asc-overload__glitch" aria-hidden="true">
      <div class="asc-overload__scan"></div>
      <span
        v-for="tear in TEAR_COUNT"
        :key="tear"
        class="asc-overload__tear"
        :style="{ '--n': tear - 1 }"
      ></span>
    </div>

    <div class="asc-overload__warnings" aria-hidden="true">
      <span class="asc-overload__warning">THERMAL RUNAWAY // 98C</span>
      <span class="asc-overload__warning asc-overload__warning--critical"
        >[ 警告 ] 引脚短路 // 核心温度临界</span
      >
    </div>

    <div class="asc-overload__blast" aria-hidden="true"></div>
    <div class="asc-overload__black" aria-hidden="true"></div>
    <div class="asc-overload__copy">
      <span>[ 算力超载 ]</span>
      <small>CORE OVERDRIVE // CRITICAL FAILURE</small>
    </div>
  </div>

  <div
    v-else
    class="asc-cine asc-cine--collapse"
    role="dialog"
    aria-modal="true"
    aria-label="逻辑坍缩"
    data-tier="collapse"
  >
    <div class="asc-collapse__rain" aria-hidden="true">
      <span
        v-for="column in COLLAPSE_COLUMNS"
        :key="column.id"
        class="asc-collapse__code"
        :style="{
          '--x': `${column.x}%`,
          '--delay': `${column.delay}s`,
          '--speed': `${column.speed}s`,
        }"
        >{{ column.code }}</span
      >
    </div>
    <div class="asc-collapse__glitch" aria-hidden="true">
      <span
        v-for="strip in 8"
        :key="strip"
        :style="{ '--n': strip }"
      ></span>
    </div>
    <div class="asc-collapse__copy">
      <span data-text="[ 逻辑坍缩 ]">[ 逻辑坍缩 ]</span>
      <small>ROOT ACCESS // DIMENSION TEAR</small>
    </div>
    <div class="asc-collapse__black" aria-hidden="true"></div>
    <div class="asc-collapse__warning" aria-hidden="true">
      <span class="asc-collapse__warning-text"
        >[ 警告 ] 根权限已断开 // 逻辑矩阵正在解体...</span
      >
    </div>
  </div>
</template>
