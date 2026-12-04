<script setup lang="ts">
import type { Furniture } from '../models/project'
defineProps<{ item: Furniture }>()
</script>
<template><svg viewBox="0 0 200 130" class="furniture-art" role="img" :aria-label="item.name">
<ellipse cx="100" cy="113" rx="65" ry="8" fill="#756b5320"/>
<g v-if="item.shape==='sofa'" :fill="item.color" stroke="#766d5f" stroke-width="1.5"><rect x="28" y="35" width="144" height="68" rx="13"/><rect x="36" y="43" width="128" height="15" rx="6" fill="#f4edda" opacity=".45"/><rect v-for="i in 3" :key="i" :x="42+(i-1)*39" y="62" width="37" height="33" rx="6" fill="#ffffff" fill-opacity=".2"/><rect x="25" y="53" width="14" height="48" rx="6"/><rect x="161" y="53" width="14" height="48" rx="6"/></g>
<g v-else-if="item.shape==='bed'" stroke="#9e8e78" stroke-width="1.4"><rect x="58" y="14" width="84" height="105" rx="5" :fill="item.color"/><rect x="63" y="23" width="74" height="90" rx="6" fill="#fbf8ef"/><rect x="68" y="29" width="30" height="20" rx="4" fill="#e5dfd2"/><rect x="102" y="29" width="30" height="20" rx="4" fill="#e5dfd2"/><rect x="63" y="59" width="74" height="54" rx="4" fill="#abb5a1"/><path d="M64 68H136" stroke="#87937e"/></g>
<g v-else-if="item.shape==='table'" stroke="#a48b6b" stroke-width="1.5"><rect x="86" y="9" width="28" height="22" rx="6" :fill="item.color"/><rect x="86" y="99" width="28" height="22" rx="6" :fill="item.color"/><rect x="43" y="51" width="22" height="28" rx="6" :fill="item.color"/><rect x="135" y="51" width="22" height="28" rx="6" :fill="item.color"/><circle cx="100" cy="65" r="39" :fill="item.color"/><circle cx="100" cy="65" r="34" fill="#fff4d2" fill-opacity=".25"/><circle cx="100" cy="65" r="8" fill="#f8f4e8"/></g>
<g v-else-if="item.shape==='plant'"><circle cx="100" cy="66" r="37" fill="#c8aa88" stroke="#9e876d"/><circle cx="100" cy="66" r="30" fill="#796e55"/><ellipse v-for="i in 7" :key="i" cx="100" cy="48" rx="11" ry="25" :fill="item.color" :transform="'rotate('+i*51+' 100 66)'" stroke="#687b56" stroke-width=".7"/><circle cx="100" cy="66" r="9" fill="#b0bf94"/></g>
<g v-else stroke="#a38f74" stroke-width="1.5"><rect x="32" y="43" width="136" height="49" rx="4" :fill="item.color"/><rect v-for="i in 3" :key="i" :x="36+(i-1)*44" y="47" width="42" height="41" rx="2" fill="#fff4dc" fill-opacity=".16"/><path d="M53 65H63M97 65H107M141 65H151" stroke="#8a765c" stroke-width="2"/></g>
</svg></template>
