<script setup lang="ts">
import FurnitureSymbol from './FurnitureSymbol.vue'
import type {Furniture} from '../models/project'
const art=(id:string,shape:Furniture['shape'],color:string,width:number,depth:number):Furniture=>({id,name:id,category:'示例',shape,color,width,depth})
const pieces=[
 {x:110,y:93,w:85,h:119,item:art('bed','bed','#c0b19b',180,210)},
 {x:207,y:94,w:30,h:31,item:art('cabinet','cabinet','#bba07d',48,42)},
 {x:280,y:89,w:81,h:35,item:art('counter','counter','#c6c0b4',120,60)},
 {x:369,y:120,w:55,h:42,item:art('stove','stove','#697375',75,60)},
 {x:304,y:160,w:79,h:45,item:art('dining','dining','#bf9d74',160,85)},
 {x:315,y:137,w:25,h:22,item:art('chair-a','chair','#c5b49e',48,52)},
 {x:348,y:208,w:25,h:22,item:art('chair-b','chair','#c5b49e',48,52)},
 {x:238,y:268,w:183,h:109,item:art('rug','rug','#c7c7b9',180,240)},
 {x:254,y:343,w:143,h:46,item:art('sofa','sofa','#a2ad99',220,88)},
 {x:289,y:287,w:82,h:42,item:art('coffee','coffee','#b99b77',110,55)},
 {x:430,y:345,w:41,h:41,item:art('plant','plant','#648256',65,65)},
 {x:105,y:307,w:35,h:50,item:art('toilet','toilet','#eeeae2',40,68)},
 {x:150,y:357,w:29,h:34,item:art('sink','sink','#c7b49c',80,48)}
]
</script>
<template><svg viewBox="65 50 450 390" role="img" aria-label="彩色室内设计俯视图" class="plan-art">
 <defs><pattern id="home-floor-wood" width="19" height="78" patternUnits="userSpaceOnUse"><rect width="19" height="78" fill="#d7bd97"/><path d="M0 0V78M0 39H19" stroke="#b6a17f" stroke-width=".7"/><path d="M3 0Q7 18 3 39T3 78M12 0Q16 20 11 39T12 78" fill="none" stroke="#b99d78" stroke-width=".5" opacity=".55"/></pattern><pattern id="home-floor-tile" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#e8e7df"/><path d="M0 0H22V22" fill="none" stroke="#c5c5bc" stroke-width=".6"/></pattern></defs>
 <path d="M92 78H344L487 172V401H92Z" transform="translate(5 7)" fill="#34372e" opacity=".16"/>
 <path d="M92 78H344L487 172V401H92Z" fill="url(#home-floor-wood)" stroke="#41463f" stroke-width="7" stroke-linejoin="round"/>
 <path d="M92 78H264V238H92Z" fill="#e6dccb" stroke="#41463f" stroke-width="6"/><path d="M264 78H344L487 172V238H264Z" fill="url(#home-floor-tile)" stroke="#41463f" stroke-width="6"/><path d="M92 300H188V401H92Z" fill="url(#home-floor-tile)" stroke="#41463f" stroke-width="6"/>
 <g v-for="p in pieces" :key="p.item.id" :transform="'translate('+p.x+' '+p.y+') scale('+p.w/100+' '+p.h/100+')'"><FurnitureSymbol :item="p.item"/></g>
 <g stroke="#d5e8e8" stroke-width="5" stroke-linecap="round"><path d="M128 78H219M487 255V336M356 87L430 136"/></g><g fill="none" stroke="#768475" stroke-width="1.2"><path d="M205 238V201A37 37 0 0 1 242 238"/><path d="M188 321H220A32 32 0 0 1 188 353"/></g><path d="M205 238H242M188 321V353" stroke="#d7bd97" stroke-width="7"/>
 </svg></template>
