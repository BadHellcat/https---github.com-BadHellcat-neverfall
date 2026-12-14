<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { PhArrowRight, PhCheck, PhInfo, PhWarningCircle } from '@phosphor-icons/vue'

import StorageBuilder from '../components/builder/StorageBuilder.vue'
import CaseBuilder from '../components/builder/CaseBuilder.vue'
import CustomBuilder from '../components/builder/CustomBuilder.vue'
import CaravanBuilder from '../components/builder/CaravanBuilder.vue'
import { kinds } from '../data/builder.js'

const props = defineProps({
  request: { type: Object, default: null },
})
const emit = defineEmits(['order', 'open'])

const STORE = 'hex-builder-kind'

const saved = (() => {
  try {
    return localStorage.getItem(STORE)
  } catch {
    return null
  }
})()

const kind = ref(kinds.some((k) => k.id === saved) ? saved : 'storage')
const summaries = reactive({})
const storageRequest = ref(null)
const caravanRequest = ref(null)

const views = { storage: StorageBuilder, case: CaseBuilder, custom: CustomBuilder, caravan: CaravanBuilder }
const current = computed(() => kinds.find((k) => k.id === kind.value))
const summary = computed(() => summaries[kind.value])

watch(kind, (k) => {
  try {
    localStorage.setItem(STORE, k)
  } catch {}
})

watch(
  () => props.request,
  (r) => {
    if (!r) return
    kind.value = r.kind
    if (r.scene) storageRequest.value = { scene: r.scene }
    if (r.kind === 'caravan') caravanRequest.value = { layout: r.layout, token: r.token }
  },
)

function order() {
  if (summary.value?.ready) emit('order', summary.value.text)
}
</script>

<template>
  <section id="builder" class="section section-soft builder">
    <div class="wrap">
      <div class="section-head section-head-row section-head-first">
        <div>
          <!-- <p class="eyebrow">Order configurator</p> -->
          <h2 class="section-title" data-split>Build your order in a couple of minutes</h2>
        </div>
        <p class="section-lede" data-reveal>
          No drawings or technical jargon: choose what you need and customise it. We will receive a clear
          request, prepare a project for free and tell you the price.
        </p>
      </div>

      <div class="bld-block" data-reveal>
        <h3 class="bld-step"><i>1</i> What do you need made?</h3>
        <div class="bld-kinds" role="radiogroup" aria-label="What do you need made">
          <button
            v-for="k in kinds"
            :key="k.id"
            type="button"
            role="radio"
            class="bld-kind"
            :class="{ 'is-on': kind === k.id }"
            :aria-checked="kind === k.id"
            @click="kind = k.id"
          >
            <svg class="bld-kind-art" viewBox="0 0 120 84" aria-hidden="true">
              <template v-if="k.id === 'caravan'">
                <path d="M28 34 h58 a8 8 0 0 1 8 8 v12 a6 6 0 0 1 -6 6 h-70 a6 6 0 0 1 -6 -6 v-8 a12 12 0 0 1 8 -12 z" class="ka-face" />
                <path d="M20 34 l8 -10 h22 l6 10" class="ka-line" />
                <rect x="40" y="38" width="14" height="10" rx="1.5" class="ka-line" />
                <rect x="58" y="38" width="16" height="10" rx="1.5" class="ka-line" />
                <circle cx="40" cy="62" r="7" class="ka-face" />
                <circle cx="78" cy="62" r="7" class="ka-face" />
                <circle cx="40" cy="62" r="2.2" class="ka-accent" />
                <circle cx="78" cy="62" r="2.2" class="ka-accent" />
              </template>
              <template v-else-if="k.id === 'storage'">
                <rect x="14" y="8" width="92" height="70" rx="6" class="ka-frame" />
                <rect x="20" y="14" width="25" height="27" rx="3" class="ka-face" />
                <rect x="48" y="14" width="25" height="27" rx="3" class="ka-face" />
                <rect x="76" y="14" width="24" height="58" rx="3" class="ka-face" />
                <rect x="20" y="45" width="25" height="27" rx="3" class="ka-face" />
                <rect x="48" y="45" width="25" height="27" rx="3" class="ka-face" />
                <rect x="27" y="25" width="11" height="3" rx="1.5" class="ka-accent" />
                <rect x="55" y="25" width="11" height="3" rx="1.5" class="ka-accent" />
                <rect x="27" y="56" width="11" height="3" rx="1.5" class="ka-accent" />
                <rect x="55" y="56" width="11" height="3" rx="1.5" class="ka-accent" />
                <rect x="94" y="34" width="3" height="16" rx="1.5" class="ka-accent" />
              </template>
              <template v-else-if="k.id === 'case'">
                <path d="M 48 20 v -8 h 24 v 8" class="ka-line" />
                <rect x="16" y="20" width="88" height="56" rx="9" class="ka-face" />
                <line x1="16" y1="38" x2="104" y2="38" class="ka-line" />
                <rect x="30" y="34" width="9" height="8" rx="2" class="ka-accent" />
                <rect x="81" y="34" width="9" height="8" rx="2" class="ka-accent" />
                <polygon points="60,46 70,51.5 70,62.5 60,68 50,62.5 50,51.5" class="ka-line" />
              </template>
              <template v-else>
                <rect x="14" y="56" width="86" height="16" rx="3" class="ka-face" transform="rotate(-12 57 64)" />
                <path d="M 26 62 v 6 M 38 60 v 4 M 50 57 v 6 M 62 55 v 4 M 74 52 v 6 M 86 50 v 4" class="ka-line" transform="rotate(-2 57 64)" />
                <path d="M 70 10 l 14 -2 l 2 14 l -36 40 l -14 4 l 2 -14 z" class="ka-face" />
                <path d="M 70 10 l 16 12" class="ka-line" />
                <path d="M 36 62 l 4 -4" class="ka-accent-line" />
              </template>
            </svg>
            <span class="bld-kind-text">
              <strong>{{ k.title }}</strong>
              <span>{{ k.text }}</span>
            </span>
            <i class="bld-card-check"><PhCheck :size="12" weight="bold" /></i>
          </button>
        </div>
      </div>

      <div class="bld" data-reveal>
        <div class="bld-panel bld-main">
          <h3 class="bld-step"><i>2</i> Configure: {{ current.title.toLowerCase() }}</h3>
          <KeepAlive>
            <component
              :is="views[kind]"
              :key="kind"
              v-bind="kind === 'storage' ? { request: storageRequest } : kind === 'caravan' ? { request: caravanRequest } : {}"
              @change="summaries[kind] = $event"
            />
          </KeepAlive>
        </div>

        <aside class="bld-panel bld-summary" aria-label="Your order">
          <h3 class="bld-step"><i>3</i> Review and send</h3>
          <template v-if="summary">
            <p class="bld-sum-title">{{ summary.title }}</p>
            <dl class="bld-specs">
              <div v-for="[label, value] in summary.rows" :key="label">
                <dt>{{ label }}</dt>
                <dd>{{ value }}</dd>
              </div>
            </dl>
            <ul v-if="summary.list.length" class="bld-list">
              <li v-for="l in summary.list" :key="l.title">
                <span>{{ l.title }}</span>
                <button v-if="l.product" type="button" class="bld-list-info" :aria-label="`${l.title}: details`" @click="emit('open', l.product)">
                  <PhInfo :size="14" weight="bold" />
                </button>
                <b>{{ l.n }} pcs</b>
              </li>
            </ul>
            <p v-if="!summary.ready" class="bld-missing">
              <PhWarningCircle :size="18" weight="bold" />
              {{ summary.missing }}
            </p>
          </template>
          <button type="button" class="btn btn-primary btn-block" :disabled="!summary?.ready" @click="order">
            Place request
            <PhArrowRight :size="18" weight="bold" />
          </button>
          <p class="bld-note">
            All that is left is to give your name and phone number. It is free and non-binding — an engineer
            will call you back, clarify the details and tell you the price.
          </p>
        </aside>
      </div>
    </div>
  </section>
</template>
