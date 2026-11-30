<script setup lang="ts">
import { computed } from 'vue'
import { getComponentColor } from '@/constants/componentColors'

interface ChartItem {
  name: string
  credits: number
  percentage: number
  color?: string
}

const props = defineProps<{ items: ChartItem[] }>()

const center = 100
const radius = 88

const polarPoint = (angle: number) => {
  const radians = (angle * Math.PI) / 180
  return {
    x: center + radius * Math.cos(radians),
    y: center + radius * Math.sin(radians),
  }
}

const slices = computed(() => {
  let startAngle = -90
  return props.items.map((item, index) => {
    const sweep = item.percentage * 3.6
    const endAngle = startAngle + sweep
    const start = polarPoint(startAngle)
    const end = polarPoint(endAngle)
    const path = [
      `M ${center} ${center}`,
      `L ${start.x} ${start.y}`,
      `A ${radius} ${radius} 0 ${sweep > 180 ? 1 : 0} 1 ${end.x} ${end.y}`,
      'Z',
    ].join(' ')
    const slice = {
      ...item,
      color: item.color ?? getComponentColor(index).accent,
      path,
      fullCircle: props.items.length === 1,
    }
    startAngle = endAngle
    return slice
  })
})

const percentageLabel = (value: number) => {
  const rounded = Math.round(value * 10) / 10
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`
}
</script>

<template>
  <figure class="m-0" aria-label="สัดส่วนหน่วยกิตขั้นต่ำตามหมวดวิชา">
    <figcaption class="mb-5 grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2">
      <div v-for="slice in slices" :key="slice.name" class="flex min-w-0 items-start gap-2.5">
        <span class="mt-1 h-3 w-3 shrink-0 rounded-sm" :style="{ backgroundColor: slice.color }"></span>
        <span class="flex min-w-0 flex-col">
          <strong class="text-base font-bold text-slate-700">{{ slice.name }}</strong>
          <small class="text-xs text-slate-500">{{ slice.credits }} หน่วยกิต · {{ percentageLabel(slice.percentage) }}</small>
        </span>
      </div>
    </figcaption>

    <svg class="mx-auto block h-auto w-full max-w-[350px] drop-shadow-md sm:max-w-[360px]" viewBox="0 0 200 200" role="img">
      <template v-for="slice in slices" :key="slice.name">
        <circle v-if="slice.fullCircle" class="stroke-white stroke-[1.5] transition-opacity hover:opacity-90" :cx="center" :cy="center" :r="radius" :fill="slice.color">
          <title>{{ slice.name }} — {{ slice.credits }} หน่วยกิต — {{ percentageLabel(slice.percentage) }}</title>
        </circle>
        <path v-else class="stroke-white stroke-[1.5] transition-opacity hover:opacity-90" :d="slice.path" :fill="slice.color">
          <title>{{ slice.name }} — {{ slice.credits }} หน่วยกิต — {{ percentageLabel(slice.percentage) }}</title>
        </path>
      </template>
    </svg>
  </figure>
</template>
