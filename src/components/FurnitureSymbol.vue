<script setup lang="ts">
import {computed,useId} from 'vue'
import type {Furniture} from '../models/project'
const props=defineProps<{item:Furniture}>()
const uid=useId()
const id=(n:string)=>uid+'-'+n
const paint=(n:string)=>'url(#'+id(n)+')'
const tint=(v:number)=>{const c=props.item.color.slice(1);return '#'+[0,2,4].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(c.slice(i,i+2),16)*(1-Math.abs(v))+(v>0?255:0)*Math.abs(v)))).toString(16).padStart(2,'0')).join('')}
const shape=computed(()=>({'chair-lounge':'armchair','chair-green':'armchair','chair-office':'deskchair','cabinet-tall':'wardrobe','cabinet-wardrobe':'wardrobe','cabinet-night':'nightstand','desk-dressing':'dressing','desk-console':'console','plant-monstera':'monstera'} as Record<string,string>)[props.item.id]??props.item.shape)
const seats=computed(()=>props.item.width<195?2:3)
</script>
<template><g stroke-linejoin="round">
<defs>
 <linearGradient :id="id('base')" x1="0" y1="0" x2=".85" y2="1"><stop offset="0" :stop-color="tint(.22)"/><stop offset=".25" :stop-color="tint(.04)"/><stop offset=".73" :stop-color="tint(-.04)"/><stop offset="1" :stop-color="tint(-.17)"/></linearGradient>
 <linearGradient :id="id('cushion')" x1="0" y1="0" x2=".15" y2="1"><stop offset="0" :stop-color="tint(.36)"/><stop offset=".13" :stop-color="tint(.15)"/><stop offset=".7" :stop-color="tint(.08)"/><stop offset="1" :stop-color="tint(-.19)"/></linearGradient>
 <linearGradient :id="id('white')" x1="0" y1="0" x2=".75" y2="1"><stop stop-color="#fff"/><stop offset=".55" stop-color="#edece7"/><stop offset="1" stop-color="#b7c0bb"/></linearGradient>
 <linearGradient :id="id('steel')" x1="0" y1="0" x2="1" y2=".3"><stop stop-color="#727b7c"/><stop offset=".15" stop-color="#d8dedc"/><stop offset=".45" stop-color="#aab4b4"/><stop offset=".72" stop-color="#f2f5f2"/><stop offset="1" stop-color="#8c999a"/></linearGradient>
 <linearGradient :id="id('linen')" x1="0" y1="0" x2=".2" y2="1"><stop stop-color="#fcfbf5"/><stop offset=".35" stop-color="#e9e4d9"/><stop offset="1" stop-color="#c8c1b3"/></linearGradient>
 <radialGradient :id="id('basin')" cx=".45" cy=".4" r=".7"><stop stop-color="#a6b8bc"/><stop offset=".75" stop-color="#dce5e2"/><stop offset="1" stop-color="#fff"/></radialGradient>
 <radialGradient :id="id('leaf')" cx=".35" cy=".25" r=".85"><stop :stop-color="tint(.28)"/><stop offset=".5" :stop-color="item.color"/><stop offset="1" :stop-color="tint(-.42)"/></radialGradient>
 <linearGradient :id="id('glass')" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e8f5f5" stop-opacity=".8"/><stop offset=".48" stop-color="#b0c8c9" stop-opacity=".55"/><stop offset="1" stop-color="#f1fbfb" stop-opacity=".9"/></linearGradient>
 <pattern :id="id('grain')" width="100" height="16" patternUnits="userSpaceOnUse"><path d="M0 3C20 0 33 7 50 3S82 0 100 4M0 11C28 6 30 15 60 11S88 8 100 10M12 6Q25 1 40 7" fill="none" stroke="#483422" stroke-width=".55" opacity=".24"/><path d="M0 7Q30 11 60 6T100 8" stroke="#fff" fill="none" opacity=".28" stroke-width=".5"/></pattern>
 <pattern :id="id('weave')" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 0H3M0 1.5H3M0 0V3M1.5 0V3" stroke="#fff" opacity=".15" stroke-width=".45"/><path d="M0 2H3M2 0V3" stroke="#514c41" opacity=".09" stroke-width=".45"/></pattern>
</defs>
<!-- Original orthographic material artwork. Geometry stays inside the actual footprint. -->
<template v-if="shape==='sofa'||shape==='sectional'">
 <path v-if="shape==='sectional'" d="M4 2H96Q99 2 99 7V97H64V54H4Z" fill="#262922" opacity=".16" transform="translate(1 1)"/>
 <rect v-else x="2" y="4" width="97" height="95" rx="9" fill="#292923" opacity=".14"/>
 <path v-if="shape==='sectional'" d="M2 2H98V98H64V56H2Z" :fill="paint('base')" :stroke="tint(-.36)" stroke-width=".8"/>
 <rect v-else x="1" y="1" width="98" height="97" rx="10" :fill="paint('base')" :stroke="tint(-.36)" stroke-width=".8"/>
 <rect x="8" y="4" width="84" :height="shape==='sectional'?16:27" rx="5" :fill="paint('cushion')" :stroke="tint(-.21)" stroke-width=".65"/>
 <template v-if="shape==='sectional'"><rect x="10" y="22" width="27" height="31" rx="3" :fill="paint('cushion')" :stroke="tint(-.2)"/><rect x="38" y="22" width="25" height="31" rx="3" :fill="paint('cushion')" :stroke="tint(-.2)"/><rect x="65" y="22" width="25" height="72" rx="4" :fill="paint('cushion')" :stroke="tint(-.2)"/><rect x="2" y="20" width="7" height="35" rx="3" :fill="paint('base')"/><rect x="91" y="20" width="7" height="77" rx="3" :fill="paint('base')"/></template>
 <template v-else><rect v-for="n in seats" :key="n" :x="10+(n-1)*80/seats" y="34" :width="80/seats-1.5" height="60" rx="5" :fill="paint('cushion')" :stroke="tint(-.25)" stroke-width=".7"/><rect x="1" y="28" width="9" height="68" rx="4" :fill="paint('base')" :stroke="tint(-.2)"/><rect x="90" y="28" width="9" height="68" rx="4" :fill="paint('base')" :stroke="tint(-.2)"/></template>
 <path d="M12 7H88" stroke="#fff" opacity=".46" stroke-width=".7"/>
 <rect x="13" :y="shape==='sectional'?24:39" width="16" height="18" rx="3.5" :fill="paint('linen')" :stroke="tint(-.15)" stroke-width=".6" :transform="shape==='sectional'?'rotate(-8 21 33)':'rotate(-8 21 48)'"/>
 <rect x="71" :y="shape==='sectional'?24:39" width="15" height="19" rx="3.5" :fill="tint(-.2)" :stroke="tint(-.34)" stroke-width=".6" transform="rotate(7 78 48)"/><path d="M12 10Q50 7 88 10M12 90Q50 94 88 90" fill="none" :stroke="tint(-.28)" opacity=".5" stroke-width=".7"/>
 <path v-if="shape==='sectional'" d="M2 2H98V98H64V56H2Z" :fill="paint('weave')"/><rect v-else x="1" y="1" width="98" height="97" rx="10" :fill="paint('weave')"/>
</template>
<template v-else-if="shape==='bed'||shape==='singlebed'">
 <rect x="3" y="2" width="96" height="97" rx="4" fill="#292923" opacity=".16"/>
 <rect x="1" y="1" width="98" height="97" rx="3" :fill="paint('base')" :stroke="tint(-.3)"/>
 <rect x="4" y="2" width="92" height="7" rx="1" :fill="paint('grain')"/>
 <rect x="5" y="10" width="90" height="85" rx="5" :fill="paint('white')" stroke="#b0aaa0" stroke-width=".7"/>
 <template v-if="shape==='singlebed'"><rect x="14" y="13" width="72" height="20" rx="5" :fill="paint('linen')" stroke="#c8c0b4" stroke-width=".6"/></template>
 <template v-else><rect v-for="i in 2" :key="i" :x="10+(i-1)*43" y="13" width="37" height="20" rx="5" :fill="paint('linen')" stroke="#c8c0b4" stroke-width=".6"/></template>
 <path d="M6 38Q20 35 35 38T65 38T94 38V94Q75 97 50 95T6 94Z" :fill="paint('cushion')" :stroke="tint(-.16)" stroke-width=".6"/>
 <path d="M7 46Q50 43 93 46L93 51Q50 49 7 51Z" :fill="paint('linen')" stroke="#c3beb1" stroke-width=".45"/>
 <rect x="8" y="53" width="84" height="38" rx="3" :fill="paint('weave')"/>
 <path v-for="i in 5" :key="i" :d="'M'+(i*15)+' 52Q'+(i*15-4)+' 70 '+(i*15+1)+' 92'" stroke="#fff" opacity=".35" fill="none" stroke-width=".85"/><path d="M7 89Q50 92 93 89M8 39Q50 40 92 39" fill="none" :stroke="tint(-.25)" stroke-width=".65" opacity=".6"/>
</template>
<template v-else-if="shape==='table'||shape==='dining'||shape==='coffee'">
 <ellipse v-if="shape==='table'" cx="51" cy="52" rx="48" ry="47" fill="#2b2924" opacity=".17"/>
 <rect v-else x="2" y="3" width="97" height="96" :rx="shape==='coffee'?16:5" fill="#2b2924" opacity=".17"/>
 <template v-if="shape==='table'"><circle cx="50" cy="50" r="48" :fill="paint('base')" :stroke="tint(-.29)" stroke-width="1"/><circle cx="50" cy="50" r="46" :fill="paint('grain')"/><circle cx="50" cy="50" r="44" fill="none" stroke="#fff" stroke-opacity=".28"/></template>
 <template v-else><rect x="1" y="1" width="98" height="96" :rx="shape==='coffee'?16:5" :fill="paint('base')" :stroke="tint(-.3)" stroke-width=".9"/><rect x="2" y="2" width="96" height="94" :rx="shape==='coffee'?15:4" :fill="paint('grain')"/><rect x="4" y="4" width="92" height="90" :rx="shape==='coffee'?13:4" fill="none" stroke="#fff" opacity=".35"/></template>
 <g v-if="shape==='dining'"><g v-for="i in 3" :key="i"><ellipse :cx="18+(i-1)*32" cy="18" rx="9" ry="12" fill="#f0ece1" stroke="#b5b4a9" stroke-width=".6"/><ellipse :cx="18+(i-1)*32" cy="80" rx="9" ry="12" fill="#f0ece1" stroke="#b5b4a9" stroke-width=".6"/></g></g>
 <g v-if="shape==='coffee'"><rect x="62" y="57" width="24" height="30" rx="1" fill="#b2a997" transform="rotate(9 74 72)"/><rect x="62" y="57" width="21" height="27" rx="1" fill="#eee9de" transform="rotate(9 74 72)"/></g>
 <circle cx="50" cy="50" r="8" fill="#e6dfce" stroke="#a9a08b" stroke-width=".7"/><circle cx="50" cy="50" r="5" fill="#85785f"/><path d="M50 50Q39 41 48 40Q56 39 50 50Q62 43 60 52Q56 59 50 50Q48 62 41 55Q38 49 50 50" fill="#6c875f"/>
</template>
<template v-else-if="shape==='plant'">
 <circle cx="52" cy="53" r="42" fill="#33372d" opacity=".16"/><circle cx="50" cy="50" r="38" fill="#b69a78" stroke="#9b7d5c" stroke-width="1.3"/><circle cx="50" cy="50" r="32" fill="#50493c"/>
 <g v-for="i in 9" :key="i" :transform="'rotate('+(i*40+(i%3)*9)+' 50 50) translate(50 50) scale('+(.75+(i%4)*.08)+') translate(-50 -50)'"><path d="M50 51C31 40 29 19 47 3C65 15 70 34 50 51Z" :fill="paint('leaf')" :stroke="tint(-.32)" stroke-width=".55"/><path d="M50 49L47 7M48 18L39 25M49 28L60 23M50 37L40 32" fill="none" stroke="#d0d9ad" stroke-width=".65" opacity=".6"/></g>
 <g v-for="i in 5" :key="'inner'+i" :transform="'rotate('+(i*72+18)+' 50 50)'"><path d="M50 51C39 43 38 31 48 19C60 28 63 40 50 51Z" :fill="paint('leaf')" stroke="#536d45" stroke-width=".4"/></g>
</template>
<template v-else-if="shape==='cabinet'||shape==='bookshelf'||shape==='tv'||shape==='counter'||shape==='desk'||shape==='bench'">
 <rect x="2" y="4" width="97" height="95" rx="3" fill="#272822" opacity=".14"/>
 <rect x="1" y="1" width="98" height="97" rx="3" :fill="paint('base')" :stroke="tint(-.28)" stroke-width="1"/>
 <rect x="2" y="2" width="96" height="95" rx="2" :fill="paint('grain')"/>
 <template v-if="shape==='cabinet'||shape==='bookshelf'"><rect v-for="i in 3" :key="i" :x="4+(i-1)*31" y="5" width="29" height="89" rx="1" :fill="paint('base')" :stroke="tint(-.22)" stroke-width=".7"/><path d="M15 52H22M46 52H53M77 52H84" stroke="#5c5248" stroke-width="1.7"/><g v-if="shape==='bookshelf'"><rect v-for="i in 12" :key="'book'+i" :x="5+(i-1)*7.5" y="8" width="6" :height="(i%3)*6+42" :fill="['#b2a08d','#748b84','#b9b9a9','#a98b78'][i%4]" stroke="#544f45" stroke-width=".45"/></g></template>
 <template v-else-if="shape==='tv'"><rect x="10" y="9" width="80" height="20" rx="2" fill="#454a49" stroke="#202726"/><rect x="12" y="10" width="76" height="5" rx="1" fill="#76807c"/><path d="M50 28V42M38 42H62" stroke="#454a49" stroke-width="3"/><rect x="12" y="65" width="22" height="12" rx="2" fill="#5f665f"/><rect x="68" y="61" width="10" height="28" rx="3" fill="#3e4441"/></template>
 <template v-else-if="shape==='counter'"><rect x="4" y="4" width="92" height="91" rx="2" :fill="paint('white')" stroke="#a2a49d"/><rect x="13" y="19" width="60" height="62" rx="5" :fill="paint('steel')" stroke="#899494"/><rect x="17" y="24" width="50" height="52" rx="6" :fill="paint('basin')" stroke="#a7b3b3"/><circle cx="43" cy="50" r="4" fill="#7f8b8b"/><path d="M43 17V32" stroke="#929d9d" stroke-width="3"/><path v-for="i in 5" :key="i" :d="'M78 '+(18+i*11)+'H90'" stroke="#afb7b5" stroke-width="1"/></template>
 <template v-else-if="shape==='desk'"><rect x="21" y="8" width="58" height="24" rx="2" fill="#444c4d" stroke="#242c2b"/><rect x="24" y="10" width="52" height="16" fill="#788e91"/><path d="M50 31V42M39 42H61" stroke="#545e5d" stroke-width="2"/><rect x="25" y="51" width="46" height="19" rx="2" :fill="paint('white')" stroke="#929b99"/><path v-for="i in 3" :key="i" :d="'M28 '+(51+i*4)+'H68'" stroke="#9ba4a2" stroke-width=".65"/><ellipse cx="81" cy="60" rx="5" ry="8" fill="#dcded9" stroke="#929b99"/><rect x="7" y="68" width="13" height="22" rx="1" fill="#e9e2d4" stroke="#b0a48e"/></template>
 <template v-else><rect x="7" y="10" width="86" height="80" rx="4" :fill="paint('cushion')" :stroke="tint(-.17)"/><rect x="8" y="11" width="84" height="78" rx="4" :fill="paint('weave')"/></template>
</template>
<template v-else-if="shape==='chair'">
 <rect x="9" y="7" width="84" height="92" rx="14" fill="#33342e" opacity=".16"/>
 <rect x="8" y="3" width="84" height="94" rx="13" :fill="paint('base')" :stroke="tint(-.31)" stroke-width=".9"/>
 <rect x="9" y="3" width="82" height="23" rx="8" :fill="paint('cushion')" :stroke="tint(-.2)" stroke-width=".65"/>
 <rect x="16" y="28" width="68" height="62" rx="8" :fill="paint('cushion')" :stroke="tint(-.2)" stroke-width=".7"/>
 <rect x="16" y="28" width="68" height="62" rx="8" :fill="paint('weave')"/>
 <path d="M20 32H80V85H20Z" fill="none" stroke="#fff" opacity=".4" stroke-width=".65" stroke-dasharray="1.5 1.5"/>
</template>
<template v-else-if="shape==='rug'">
 <rect x="1" y="2" width="98" height="96" rx="2" :fill="paint('base')" :stroke="tint(-.16)" stroke-width=".6"/><rect x="2" y="3" width="96" height="94" rx="2" :fill="paint('weave')"/><rect x="6" y="8" width="88" height="84" fill="none" :stroke="tint(-.19)" stroke-width="1"/><rect x="9" y="11" width="82" height="78" fill="none" stroke="#fff" opacity=".32" stroke-width=".8"/>
 <path v-for="i in 19" :key="i" :d="'M'+i*5+' 0V5M'+i*5+' 95V100'" :stroke="tint(-.1)" stroke-width=".85"/>
</template>
<template v-else-if="shape==='fridge'||shape==='washer'||shape==='stove'">
 <rect x="3" y="3" width="96" height="96" rx="3" fill="#252b2a" opacity=".16"/><rect x="1" y="1" width="98" height="97" rx="3" :fill="paint('steel')" stroke="#818b8b" stroke-width=".9"/>
 <template v-if="shape==='fridge'"><rect x="4" y="5" width="92" height="88" rx="2" :fill="paint('base')" :stroke="tint(-.24)"/><path d="M4 70H96M50 5V70" stroke="#737e7d" stroke-width="1.2"/><path d="M45 53V65M55 53V65M36 77H64" stroke="#e8eeec" stroke-width="2.5"/><rect x="11" y="12" width="16" height="8" rx="1" fill="#64797c"/></template>
 <template v-else-if="shape==='washer'"><rect x="5" y="4" width="90" height="91" rx="3" :fill="paint('white')" stroke="#929d9b"/><rect x="8" y="8" width="84" height="18" rx="2" fill="#b9c3c1"/><circle cx="28" cy="17" r="5" :fill="paint('steel')" stroke="#737d7d"/><rect x="59" y="12" width="24" height="9" rx="1" fill="#4e5f60"/><circle cx="50" cy="62" r="30" :fill="paint('steel')" stroke="#7a8584"/><circle cx="50" cy="62" r="23" :fill="paint('basin')" stroke="#56696e"/><path d="M36 52Q47 44 58 51" stroke="#fff" opacity=".7" fill="none" stroke-width="2"/></template>
 <template v-else><rect x="4" y="4" width="92" height="91" rx="3" fill="#303637" stroke="#838f8f"/><g v-for="n in 4" :key="n"><circle :cx="n%2?27:73" :cy="n<=2?28:72" r="19" fill="#444e50" stroke="#687476" stroke-width="1.4"/><circle :cx="n%2?27:73" :cy="n<=2?28:72" r="12" fill="#282e2f" stroke="#929d9d" stroke-width=".8"/></g><path d="M8 28H46M54 28H92M8 72H46M54 72H92" stroke="#879494" opacity=".6" stroke-width="1"/></template>
</template>
<template v-else-if="shape==='shower'">
 <rect x="1" y="1" width="98" height="98" rx="2" :fill="paint('white')" stroke="#9ca9aa"/><path d="M3 4H97V97H3Z" :fill="paint('glass')" stroke="#a0b2b4" stroke-width="1.4"/><path d="M4 50H96M50 4V96" stroke="#b5c5c6" stroke-width=".8"/><path d="M3 95L96 3" stroke="#fff" opacity=".8" stroke-width="2"/><path d="M4 4H96V96H4Z" stroke="#738d8f" fill="none" stroke-width="2"/><circle cx="50" cy="50" r="5" :fill="paint('steel')" stroke="#758584"/><path d="M72 90H88" stroke="#72888a" stroke-width="2"/>
</template>
<template v-else-if="shape==='toilet'">
 <rect x="12" y="2" width="76" height="27" rx="5" :fill="paint('white')" stroke="#b2b9b7"/><ellipse cx="50" cy="62" rx="39" ry="37" :fill="paint('white')" stroke="#a6afac"/><ellipse cx="50" cy="61" rx="28" ry="27" :fill="paint('basin')" stroke="#b5c2bf"/><ellipse cx="50" cy="67" rx="12" ry="11" fill="#c1d8dc" stroke="#a1b7bb"/><circle cx="50" cy="14" r="4" :fill="paint('steel')" stroke="#969f9e"/>
</template>
<template v-else-if="shape==='bath'||shape==='tubcorner'">
 <path v-if="shape==='tubcorner'" d="M2 2H98V42Q98 98 42 98H2Z" :fill="paint('white')" stroke="#b1bcb8" stroke-width="1.1"/><rect v-else x="1" y="1" width="98" height="98" rx="16" :fill="paint('white')" stroke="#b1bcb8" stroke-width="1.1"/>
 <path v-if="shape==='tubcorner'" d="M12 12H87V43Q87 87 43 87H12Z" :fill="paint('basin')" stroke="#acbab8"/><rect v-else x="11" y="8" width="78" height="84" rx="16" :fill="paint('basin')" stroke="#acbab8"/>
 <circle cx="50" cy="21" r="3" :fill="paint('steel')" stroke="#7d8b8c"/><path d="M44 7V15H56" stroke="#82928f" stroke-width="3" fill="none"/><path d="M18 34V65" stroke="#fff" stroke-width="2" opacity=".6"/>
</template>
<template v-else-if="shape==='sink'">
 <rect x="1" y="1" width="98" height="97" rx="3" :fill="paint('base')" :stroke="tint(-.22)"/><rect x="3" y="3" width="94" height="91" rx="4" :fill="paint('white')" stroke="#b1b9b4"/>
 <g v-for="i in item.width>=120?2:1" :key="i" :transform="item.width>=120?'translate('+((i-1)*49)+' 0) scale(.51 1)':''"><ellipse cx="50" cy="57" rx="36" ry="33" :fill="paint('basin')" stroke="#a6b4b4" stroke-width="1"/><ellipse cx="50" cy="59" rx="5" ry="5" :fill="paint('steel')" stroke="#879695"/><path d="M50 10V34" stroke="#909c9b" stroke-width="4" stroke-linecap="round"/><path d="M48 11V29" stroke="#e7eeee" stroke-width="1.2"/></g>
</template>
<template v-else-if="shape==='piano'">
 <rect x="1" y="1" width="98" height="98" rx="3" :fill="paint('base')" stroke="#303536"/><rect x="3" y="6" width="94" height="46" rx="2" fill="#303535" stroke="#68706c"/><path d="M5 10H95" stroke="#c6ccc4" opacity=".35"/>
 <g v-for="i in 24" :key="i"><rect :x="2+(i-1)*4" y="58" width="3.8" height="38" fill="#f1efe6" stroke="#b0b5b1" stroke-width=".25"/><rect v-if="![3,7].includes(i%7)" :x="2+i*4-1.2" y="58" width="2.4" height="23" fill="#343939"/></g>
</template>

<template v-else-if="shape==='ottoman'||shape==='stool'">
 <ellipse cx="51" cy="53" rx="46" ry="45" fill="#393329" opacity=".15"/><template v-if="shape==='stool'||item.id.includes('round')"><circle cx="50" cy="50" r="47" :fill="paint('base')" :stroke="tint(-.3)"/><circle cx="50" cy="50" r="43" :fill="paint(shape==='stool'?'grain':'weave')"/><circle cx="50" cy="50" r="42" fill="none" :stroke="tint(.25)" stroke-width=".8"/></template><template v-else><rect x="3" y="3" width="94" height="94" rx="15" :fill="paint('cushion')" :stroke="tint(-.3)"/><rect x="7" y="7" width="86" height="86" rx="12" :fill="paint('weave')"/><rect x="9" y="9" width="82" height="82" rx="10" fill="none" :stroke="tint(-.18)" stroke-dasharray="2 1"/></template>
</template>
<template v-else-if="shape==='armchair'">
 <path d="M9 16Q50-4 91 16L98 86Q98 98 85 98H15Q2 98 2 86Z" :fill="paint('base')" :stroke="tint(-.35)" stroke-width="1.1"/><path d="M12 15Q50 1 88 15L84 30Q50 21 16 30Z" :fill="paint('cushion')" :stroke="tint(-.18)"/><rect x="19" y="29" width="62" height="63" rx="15" :fill="paint('cushion')" :stroke="tint(-.24)"/><rect x="19" y="29" width="62" height="63" rx="15" :fill="paint('weave')"/><path d="M7 27Q17 23 19 33V85Q12 96 6 88ZM93 27Q83 23 81 33V85Q88 96 94 88Z" :fill="paint('base')" :stroke="tint(-.25)"/><path d="M26 38Q50 32 74 38" fill="none" stroke="#fff" opacity=".4"/>
</template>
<template v-else-if="shape==='roundrug'||shape==='mat'">
 <ellipse v-if="shape==='roundrug'" cx="50" cy="50" rx="49" ry="49" :fill="paint('base')" :stroke="tint(-.2)"/><rect v-else x="1" y="2" width="98" height="96" rx="6" :fill="paint('base')" :stroke="tint(-.2)"/><template v-if="shape==='roundrug'"><circle v-for="i in 15" :key="i" cx="50" cy="50" :r="i*3.1" fill="none" :stroke="tint(i%2?-.12:.18)" stroke-width="1.4" stroke-dasharray="2 1"/></template><template v-else><rect x="5" y="6" width="90" height="88" rx="4" :fill="paint('weave')"/><path v-for="i in 15" :key="i" :d="'M'+i*6+' 10V90'" :stroke="tint(-.12)" stroke-width=".8"/></template>
</template>
<template v-else-if="shape==='lamp'">
 <circle cx="52" cy="53" r="46" fill="#423b31" opacity=".15"/><circle cx="50" cy="50" r="47" :fill="paint('linen')" stroke="#a9a28f"/><circle cx="50" cy="50" r="36" :fill="paint('base')" :stroke="tint(-.16)"/><path v-for="i in 24" :key="i" d="M50 4V14" :transform="'rotate('+i*15+' 50 50)'" stroke="#a49782" opacity=".45" stroke-width="1"/><circle cx="50" cy="50" r="10" fill="#eee8d6" stroke="#b0a68d"/><circle cx="50" cy="50" r="4" :fill="paint('steel')"/>
</template>
<template v-else-if="shape==='vase'">
 <circle cx="52" cy="54" r="40" fill="#393129" opacity=".18"/><circle cx="50" cy="50" r="42" :fill="paint('base')" :stroke="tint(-.28)"/><circle cx="50" cy="50" r="23" :fill="paint('cushion')" :stroke="tint(-.12)"/><circle cx="50" cy="50" r="16" :fill="tint(-.45)"/><path v-for="i in 5" :key="i" d="M50 50Q36 33 48 12" :transform="'rotate('+i*71+' 50 50)'" fill="none" stroke="#6b8057" stroke-width="2"/><g v-for="i in 5" :key="'flower'+i" :transform="'rotate('+i*71+' 50 50)'"><circle cx="48" cy="12" r="8" :fill="i%2?'#e8d5bc':'#eee7d9'" stroke="#bba793" stroke-width=".7"/><circle cx="48" cy="12" r="2.5" fill="#a88c59"/></g>
</template>
<template v-else-if="shape==='books'">
 <template v-if="item.id.includes('open')"><path d="M2 10Q24 1 50 12Q76 1 98 10V91Q75 81 50 94Q25 81 2 91Z" fill="#eee9dc" stroke="#b6ac9a"/><path d="M50 12V94" stroke="#a79d8b"/><path v-for="i in 9" :key="i" :d="'M8 '+(16+i*7)+'H44M56 '+(16+i*7)+'H91'" stroke="#948b7e" stroke-width=".7" opacity=".7"/></template><template v-else><rect x="3" y="14" width="90" height="80" rx="2" fill="#8b7864" transform="rotate(-5 50 50)"/><rect x="8" y="9" width="86" height="78" rx="2" fill="#f0ead9" stroke="#a59b88"/><rect x="8" y="5" width="86" height="78" rx="2" :fill="paint('base')" :stroke="tint(-.24)" transform="rotate(5 50 50)"/><path d="M19 21H78M19 27H67M19 68H81" stroke="#faf4e7" stroke-width="1.8"/><rect x="22" y="35" width="51" height="24" rx="1" fill="#9aab9e"/></template>
</template>
<template v-else-if="shape==='tray'">
 <rect x="2" y="5" width="96" height="91" rx="12" :fill="paint('base')" :stroke="tint(-.3)" stroke-width="1.5"/><rect x="8" y="11" width="84" height="79" rx="9" :fill="paint('grain')"/><path d="M7 29V70M93 29V70" stroke="#756452" stroke-width="4" stroke-linecap="round"/><g v-for="i in 2" :key="i" :transform="'translate('+(i*32-11)+' 0)'"><circle cx="0" cy="48" r="15" fill="#f3ede0" stroke="#b8b2a6"/><circle cx="0" cy="48" r="11" fill="#ae8555"/><path d="M14 44Q25 44 20 54H14" fill="none" stroke="#f3ede0" stroke-width="4"/></g><rect x="76" y="23" width="10" height="49" rx="3" fill="#e6dfcd" transform="rotate(8 81 48)"/>
</template>
<template v-else-if="shape==='laptop'">
 <rect x="2" y="3" width="96" height="94" rx="5" :fill="paint('steel')" stroke="#808789"/><rect x="5" y="5" width="90" height="40" rx="2" fill="#293334"/><rect x="9" y="9" width="82" height="31" rx="1" fill="#768e93"/><path d="M7 46H93" stroke="#4b5253" stroke-width="2"/><rect x="11" y="51" width="78" height="28" rx="2" fill="#343b3c"/><path v-for="i in 5" :key="i" :d="'M14 '+(53+i*4)+'H86'" stroke="#aab2b1" stroke-width=".6" stroke-dasharray="4 1.5"/><rect x="35" y="82" width="30" height="12" rx="2" fill="none" stroke="#838b8b"/>
</template>
<template v-else-if="shape==='basket'">
 <ellipse cx="50" cy="50" rx="48" ry="47" :fill="paint('base')" :stroke="tint(-.25)" stroke-width="2"/><ellipse cx="50" cy="50" rx="38" ry="37" :fill="tint(-.32)"/><ellipse v-for="i in 5" :key="i" cx="50" cy="50" :rx="39+i*1.6" :ry="38+i*1.6" fill="none" :stroke="tint(i%2?.2:-.18)" stroke-width="1.3" stroke-dasharray="3 1"/><path d="M8 38Q-2 50 8 62M92 38Q102 50 92 62" fill="none" :stroke="tint(-.3)" stroke-width="3"/>
</template>
<template v-else-if="shape==='petbed'">
 <ellipse cx="50" cy="50" rx="49" ry="48" :fill="paint('base')" :stroke="tint(-.28)"/><ellipse cx="50" cy="50" rx="36" ry="35" :fill="paint('cushion')" :stroke="tint(-.18)"/><ellipse cx="50" cy="50" rx="33" ry="32" :fill="paint('weave')"/><path v-for="i in 10" :key="i" d="M50 4V13" :transform="'rotate('+i*36+' 50 50)'" :stroke="tint(-.22)" stroke-width=".8"/>
</template>
<template v-else-if="shape==='robot'||shape==='fan'||shape==='speaker'">
 <circle cx="51" cy="53" r="46" fill="#272b29" opacity=".16"/><circle cx="50" cy="50" r="48" :fill="paint('base')" :stroke="tint(-.32)" stroke-width="1.2"/>
 <template v-if="shape==='robot'"><circle cx="50" cy="50" r="42" fill="none" :stroke="tint(-.14)"/><circle cx="50" cy="32" r="13" :fill="paint('cushion')" :stroke="tint(-.22)"/><circle cx="50" cy="32" r="8" fill="#43494a"/><rect x="38" y="62" width="24" height="8" rx="4" :fill="tint(-.2)"/><circle cx="44" cy="66" r="1.5" fill="#80b0a1"/><path d="M8 60Q50 99 92 60" fill="none" :stroke="tint(-.28)"/></template>
 <template v-else-if="shape==='fan'"><circle cx="50" cy="50" r="39" :fill="paint('steel')"/><path v-for="i in 5" :key="i" d="M50 50Q24 20 49 15Q70 16 50 50Z" :transform="'rotate('+i*72+' 50 50)'" fill="#e5e6e0" stroke="#a4adaa"/><circle cx="50" cy="50" r="9" :fill="paint('white')"/><path v-for="i in 30" :key="'wire'+i" d="M50 9V41" :transform="'rotate('+i*12+' 50 50)'" stroke="#858f8c" opacity=".5" stroke-width=".6"/></template>
 <template v-else><circle cx="50" cy="50" r="42" :fill="paint('weave')"/><circle cx="50" cy="50" r="31" fill="none" :stroke="tint(-.14)" stroke-width="2"/><path d="M40 35H60M50 25V45M40 66H60" stroke="#e4e6df" stroke-width="2" stroke-linecap="round"/></template>
</template>
<template v-else-if="shape==='towel'">
 <rect v-for="i in 3" :key="i" :x="3+i*2" :y="4+i*3" :width="96-i*4" :height="94-i*6" rx="6" :fill="paint('linen')" stroke="#bcb3a3"/><rect x="10" y="14" width="80" height="74" rx="4" :fill="paint('weave')"/><path d="M15 23H85M15 27H85M15 75H85M15 79H85" stroke="#b2aa98" stroke-width="1"/>
</template>
<template v-else-if="shape==='coffeeMachine'||shape==='microwave'">
 <rect x="2" y="2" width="96" height="96" rx="5" :fill="paint('steel')" stroke="#858f8e"/><rect x="7" y="7" width="86" height="73" rx="3" :fill="paint('base')" :stroke="tint(-.22)"/>
 <template v-if="shape==='coffeeMachine'"><rect x="16" y="12" width="68" height="35" rx="3" fill="#424b4b"/><circle cx="29" cy="24" r="5" :fill="paint('steel')"/><circle cx="71" cy="24" r="5" :fill="paint('steel')"/><rect x="25" y="51" width="50" height="38" rx="4" fill="#a1a9a7"/><path v-for="i in 5" :key="i" :d="'M29 '+(53+i*6)+'H71'" stroke="#697777" stroke-width="1"/><circle cx="50" cy="70" r="15" fill="#f7f3e8" stroke="#b0aca1"/><circle cx="50" cy="70" r="11" fill="#886044"/><path d="M64 66Q74 66 70 75H64" fill="none" stroke="#f7f3e8" stroke-width="4"/></template><template v-else><path d="M8 83H92" stroke="#788181" stroke-width="3"/><rect x="9" y="10" width="66" height="65" rx="3" fill="#4d5757"/><rect x="13" y="14" width="58" height="57" rx="2" :fill="paint('glass')"/><rect x="78" y="16" width="12" height="19" rx="1" fill="#424b4b"/><circle cx="84" cy="54" r="5" :fill="paint('steel')"/></template>
</template>
<template v-else-if="shape==='wardrobe'||shape==='nightstand'||shape==='dressing'||shape==='console'">
 <rect x="2" y="2" width="96" height="96" rx="3" :fill="paint('base')" :stroke="tint(-.31)"/><rect x="4" y="4" width="92" height="92" rx="2" :fill="paint('grain')"/>
 <template v-if="shape==='wardrobe'"><g v-for="i in item.width>180?3:2" :key="i"><rect :x="4+(i-1)*92/(item.width>180?3:2)" y="5" :width="92/(item.width>180?3:2)-1" height="85" :fill="paint('base')" :stroke="tint(-.18)" stroke-width=".6"/><path :d="'M'+(4+(i-.5)*92/(item.width>180?3:2)-6)+' 83h12'" stroke="#625448" stroke-width="1.8"/></g></template>
 <template v-else-if="shape==='nightstand'"><rect x="5" y="5" width="90" height="90" rx="3" fill="none" :stroke="tint(-.15)"/><circle cx="29" cy="32" r="19" :fill="paint('linen')" stroke="#b7ab99"/><circle cx="29" cy="32" r="4" :fill="paint('steel')"/><rect x="57" y="61" width="27" height="25" rx="2" fill="#eee6d4" transform="rotate(7 70 73)"/><path d="M58 69H80M58 74H75" stroke="#a89f90" stroke-width=".8"/></template>
 <template v-else-if="shape==='dressing'"><rect x="16" y="6" width="68" height="17" rx="8" :fill="paint('glass')" stroke="#989e9c"/><path d="M18 12H82" stroke="#fff" opacity=".7"/><ellipse cx="50" cy="49" rx="19" ry="20" fill="#e8e3d7" stroke="#b7a994"/><rect v-for="i in 3" :key="i" :x="9+i*9" y="68" width="6" height="17" rx="2" :fill="['#d1b5a2','#b8b2a6','#eee7dc'][i%3]"/></template>
 <template v-else><rect x="10" y="16" width="37" height="65" rx="3" :fill="paint('linen')" stroke="#a79d8b"/><circle cx="73" cy="32" r="16" :fill="paint('base')" :stroke="tint(-.3)"/><circle cx="73" cy="32" r="9" :fill="tint(-.25)"/><path d="M73 32Q58 16 68 14M73 32Q87 12 86 24" stroke="#6d835e" stroke-width="3" fill="none"/></template>
</template>
<template v-else-if="shape==='bunkbed'">
 <rect x="2" y="2" width="96" height="96" rx="3" :fill="paint('base')" :stroke="tint(-.27)"/><rect x="8" y="6" width="77" height="88" rx="4" :fill="paint('white')" stroke="#a79f92"/><rect x="17" y="11" width="59" height="21" rx="5" :fill="paint('linen')" stroke="#c0b7a8"/><path d="M11 38Q45 34 82 38V92H11Z" :fill="paint('cushion')"/><rect x="14" y="43" width="65" height="46" :fill="paint('weave')"/><path d="M89 7V94M96 7V94" stroke="#8d7257" stroke-width="2"/><path v-for="i in 8" :key="i" :d="'M88 '+(i*11)+'H97'" stroke="#8d7257" stroke-width="1.6"/>
</template>
<template v-else-if="shape==='deskchair'">
 <g v-for="i in 5" :key="i" :transform="'rotate('+i*72+' 50 50)'"><path d="M50 53V91" stroke="#687271" stroke-width="5" stroke-linecap="round"/><rect x="44" y="86" width="12" height="11" rx="3" fill="#424b4a"/></g><rect x="19" y="22" width="62" height="63" rx="15" :fill="paint('cushion')" :stroke="tint(-.28)"/><rect x="20" y="23" width="60" height="61" rx="14" :fill="paint('weave')"/><path d="M16 12Q50-1 84 12L79 31Q50 22 21 31Z" :fill="paint('base')" :stroke="tint(-.26)"/><path d="M13 32V70M87 32V70" stroke="#687271" stroke-width="7" stroke-linecap="round"/>
</template>
<template v-else-if="shape==='monstera'||shape==='palm'||shape==='cactus'">
 <circle cx="52" cy="53" r="40" fill="#302d25" opacity=".15"/><circle cx="50" cy="50" r="35" fill="#b89d80" stroke="#917b61"/><circle cx="50" cy="50" r="29" fill="#554c3b"/>
 <template v-if="shape==='monstera'"><g v-for="i in 7" :key="i" :transform="'rotate('+(i*51+(i%2)*13)+' 50 50) translate(50 50) scale('+(.8+(i%3)*.1)+') translate(-50 -50)'"><path d="M50 55C25 44 20 18 42 6Q49 2 51 13Q60 1 70 14C82 33 70 45 50 55Z" :fill="paint('leaf')" :stroke="tint(-.32)" stroke-width=".8"/><path d="M50 53L50 13M50 25L36 16M50 32L67 22M50 40L32 34M50 45L67 37" fill="none" stroke="#c1cd9d" opacity=".65" stroke-width="1"/><path d="M33 23L42 29M64 31L56 36" stroke="#554c3b" stroke-width="2.5" stroke-linecap="round"/></g></template>
 <template v-else-if="shape==='palm'"><g v-for="i in 8" :key="i" :transform="'rotate('+i*45+' 50 50)'"><path d="M50 53Q38 24 50 2Q62 24 50 53" :fill="paint('leaf')" :stroke="tint(-.22)" stroke-width=".5"/><path v-for="j in 6" :key="j" :d="'M50 '+(7+j*6)+'l-7 -5M50 '+(7+j*6)+'l7 -5'" fill="none" stroke="#b9c894" stroke-width=".7"/><path d="M50 5V52" stroke="#bed09b" stroke-width="1"/></g></template>
 <template v-else><circle cx="50" cy="50" r="27" :fill="paint('leaf')" :stroke="tint(-.3)"/><path v-for="i in 12" :key="i" d="M50 24Q43 39 50 50" :transform="'rotate('+i*30+' 50 50)'" fill="none" :stroke="tint(.28)" stroke-width="2"/><circle cx="50" cy="50" r="8" :fill="tint(.15)"/><path v-for="i in 12" :key="'spine'+i" d="M50 24L47 17M50 24L53 17" :transform="'rotate('+i*30+' 50 50)'" stroke="#e9dfc6" stroke-width=".8"/></template>
</template>
<template v-else-if="shape==='diningOval'">
 <ellipse cx="50" cy="50" rx="49" ry="48" :fill="paint('base')" :stroke="tint(-.28)"/><ellipse cx="50" cy="50" rx="47" ry="46" :fill="paint('grain')"/><ellipse cx="50" cy="50" rx="45" ry="44" fill="none" stroke="#fff" opacity=".4"/><g v-for="i in 6" :key="i" :transform="'rotate('+i*60+' 50 50)'"><circle cx="50" cy="18" r="10" fill="#f5f0e4" stroke="#b9b3a6"/><circle cx="50" cy="18" r="7" fill="none" stroke="#d5ccbc" stroke-width=".7"/></g><circle cx="50" cy="50" r="9" fill="#b8ab96"/><circle cx="50" cy="50" r="6" fill="#6d855e"/>
</template>
<template v-else-if="shape==='mirror'||shape==='hanger'">
 <template v-if="shape==='mirror'"><rect x="2" y="10" width="96" height="80" rx="12" :fill="paint('base')" :stroke="tint(-.25)"/><rect x="7" y="16" width="86" height="68" rx="8" :fill="paint('glass')" stroke="#a5b5b5"/><path d="M16 72L60 20M32 80L83 24" stroke="#fff" stroke-width="3" opacity=".8"/></template><template v-else><circle cx="50" cy="50" r="35" :fill="paint('base')" :stroke="tint(-.3)"/><path v-for="i in 4" :key="i" d="M50 50L50 8Q60 3 61 13" :transform="'rotate('+i*90+' 50 50)'" stroke="#897056" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="50" cy="50" r="10" :fill="paint('cushion')"/></template>
</template>
<rect v-else x="1" y="1" width="98" height="98" rx="4" :fill="paint('base')" :stroke="tint(-.3)"/>
</g></template>
