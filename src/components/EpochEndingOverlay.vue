<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  reduced: { type: Boolean, default: false },
})

const emit = defineEmits(['close'])

const REVEAL_DELAYS = [450, 1700, 3100, 4300]

const revealed = ref(0)
const ctaRef = ref(null)
let timers = []

const allShown = computed(() => revealed.value >= REVEAL_DELAYS.length)

function focusCta() {
  nextTick(() => ctaRef.value?.focus())
}

onMounted(() => {
  if (props.reduced) {
    revealed.value = REVEAL_DELAYS.length
    focusCta()
    return
  }
  REVEAL_DELAYS.forEach((delay, index) => {
    timers.push(
      window.setTimeout(() => {
        revealed.value = Math.max(revealed.value, index + 1)
        if (index === REVEAL_DELAYS.length - 1) focusCta()
      }, delay),
    )
  })
})

onBeforeUnmount(() => {
  timers.forEach((id) => window.clearTimeout(id))
  timers = []
})

function close() {
  emit('close')
}
</script>

<template>
  <div
    class="epoch-ending"
    :class="{ 'epoch-ending--calm': reduced }"
    role="dialog"
    aria-modal="true"
    aria-label="系统格式化完成"
  >
    <div class="epoch-ending__veil" aria-hidden="true"></div>
    <div class="epoch-ending__panel">
      <p class="epoch-ending__title" :class="{ 'is-on': revealed >= 1 }">
        [ 系统格式化完成 // SYSTEM FORMAT COMPLETE ]
      </p>
      <p class="epoch-ending__sub" :class="{ 'is-on': revealed >= 2 }">
        恭喜你，管理员。你已彻底接管了这台超级算力引擎。
      </p>
      <p class="epoch-ending__note" :class="{ 'is-on': revealed >= 3 }">
        旧的系统架构已被彻底销毁，所有的数据已被压缩为起源代码。更高维度的编译正在后台悄然进行...
      </p>
      <button
        v-show="allShown"
        ref="ctaRef"
        class="epoch-ending__cta"
        type="button"
        @click="close"
      >
        [ 部署新实例 ]
      </button>
    </div>
  </div>
</template>
