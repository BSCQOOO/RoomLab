<script setup lang="ts">
import {ref,computed,watch,nextTick,onUnmounted} from 'vue'
import UiIcon from './UiIcon.vue'
import {liquidDuration,liquidEasing} from '../services/liquidMotion'
const props=defineProps<{modelValue:string;options:{id:string;label:string;icon?:string}[];label:string}>()
const emit=defineEmits<{change:[id:string]}>()
const bubble=ref<HTMLElement>(),index=computed(()=>props.options.findIndex(o=>o.id===props.modelValue))
let animation:Animation|undefined,sequence=0
watch(index,async(next,prev)=>{
 const token=++sequence,b=bubble.value;if(!b)return
 const old=b.getBoundingClientRect(),track=b.parentElement!.getBoundingClientRect(),unit=b.offsetWidth||1
 const from=(old.left+old.width/2-track.left-4-unit/2)/unit*100,scale=old.width/unit
 animation?.cancel();await nextTick()
 if(token!==sequence||!bubble.value||next<0||prev<0||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const to=next*100
 animation=b.animate(Array.from({length:13},(_,i)=>{const p=i/12,s=Math.sin(Math.PI*p);return {offset:p,transform:'translateX('+(from+(to-from)*p)+'%) scale('+(scale+(1-scale)*p+.15*s)+','+(1-.08*s)+')'}}),{duration:liquidDuration,easing:liquidEasing})
},{flush:'pre'})
onUnmounted(()=>{sequence++;animation?.cancel()})
</script>
<template><div class="liquid-tabs" role="group" :aria-label="label" :style="{'--tab-count':options.length}"><span ref="bubble" class="liquid-pill" data-testid="liquid-pill" aria-hidden="true" :style="{transform:'translateX('+Math.max(0,index)*100+'%)',opacity:index<0?0:1}"></span><button v-for="o in options" :key="o.id" type="button" :aria-pressed="modelValue===o.id" @click="emit('change',o.id)"><UiIcon v-if="o.icon" :name="o.icon" :size="16"/>{{o.label}}</button></div></template>
<style scoped>.liquid-tabs{position:relative;isolation:isolate;display:grid;grid-template-columns:repeat(var(--tab-count),minmax(0,1fr));padding:4px;background:#f5f5f7;border-radius:999px}.liquid-pill{position:absolute;z-index:0;top:4px;bottom:4px;left:4px;width:calc((100% - 8px)/var(--tab-count));border-radius:999px;background:white;border:1px solid #e4e4e9;box-shadow:0 2px 7px #00000012;pointer-events:none}.liquid-tabs button{position:relative;z-index:1;border:0;background:transparent;display:flex;align-items:center;justify-content:center;gap:5px;min-height:40px;padding:8px 4px;border-radius:999px;font-size:14px;color:var(--muted);font-weight:500;transition:color var(--motion-fast);white-space:nowrap}.liquid-tabs button[aria-pressed=true]{color:var(--accent)}.liquid-tabs button:active{opacity:.65}@media(max-width:600px){.liquid-tabs button{font-size:12px;min-height:44px;white-space:normal}}</style>