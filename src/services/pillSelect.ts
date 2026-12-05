// Progressive enhancement: keep the real select, native form validation and Vue bindings.
let sequence=0
type Entry={option:HTMLOptionElement;node:HTMLButtonElement;index:number}
type OpenPicker={select:HTMLSelectElement;popup:HTMLElement;entries:Entry[];active:number;previousControls:string|null}
let current:OpenPicker|undefined
const eligible=(el:EventTarget|null):el is HTMLSelectElement=>el instanceof HTMLSelectElement&&!el.disabled&&!el.multiple&&el.size<=1
function close(restore=false){
 const p=current;if(!p)return;current=undefined
 p.select.removeAttribute('aria-expanded');p.select.removeAttribute('aria-activedescendant');p.select.removeAttribute('data-picker-open')
 if(p.previousControls===null)p.select.removeAttribute('aria-controls');else p.select.setAttribute('aria-controls',p.previousControls)
 p.popup.remove()
 if(restore&&p.select.isConnected)p.select.focus({preventScroll:true})
}
function setActive(p:OpenPicker,i:number,scroll=true){
 if(i<0||i>=p.entries.length)return;p.active=i
 p.entries.forEach((e,j)=>e.node.classList.toggle('highlight',j===i))
 p.select.setAttribute('aria-activedescendant',p.entries[i].node.id)
 if(scroll)p.entries[i].node.scrollIntoView({block:'nearest',inline:'nearest'})
}
function commit(p:OpenPicker,i:number){
 const entry=p.entries[i];if(!entry||entry.node.disabled||!p.select.isConnected)return
 const changed=p.select.selectedIndex!==entry.index
 p.select.selectedIndex=entry.index
 close(true)
 if(changed){p.select.dispatchEvent(new Event('input',{bubbles:true}));p.select.dispatchEvent(new Event('change',{bubbles:true}))}
}
function position(p:OpenPicker){
 const r=p.select.getBoundingClientRect(),v=window.visualViewport
 const vw=v?.width??window.innerWidth,vh=v?.height??window.innerHeight
 const leftOffset=v?.offsetLeft??0,topOffset=v?.offsetTop??0
 const width=Math.min(vw-20,Math.max(r.width,180)),below=topOffset+vh-r.bottom-10,above=r.top-topOffset-10,up=below<Math.min(210,p.popup.scrollHeight)&&above>below
 p.popup.style.width=width+'px'
 p.popup.style.maxHeight=Math.max(80,Math.min(320,up?above:below))+'px'
 p.popup.style.left=Math.max(leftOffset+10,Math.min(r.left,leftOffset+vw-width-10))+'px'
 p.popup.style.top=(up?Math.max(topOffset+10,r.top-p.popup.offsetHeight-5):r.bottom+5)+'px'
 p.popup.style.transformOrigin=up?'bottom center':'top center'
}
function open(select:HTMLSelectElement){
 if(current?.select===select){close(true);return}
 close()
 const popup=document.createElement('div'),id='roomlab-picker-'+ ++sequence
 popup.className='pill-select-menu';popup.id=id;popup.setAttribute('role','listbox')
 popup.setAttribute('aria-label',select.getAttribute('aria-label')||select.labels?.[0]?.textContent?.trim()||'选择选项')
 const p:OpenPicker={select,popup,entries:[],active:0,previousControls:select.getAttribute('aria-controls')}
 for(const [index,option] of Array.from(select.options).entries()){
  if(option.hidden)continue
  const node=document.createElement('button');node.type='button';node.tabIndex=-1;node.className='pill-select-option';node.id=id+'-'+index
  node.setAttribute('role','option');node.setAttribute('aria-selected',String(index===select.selectedIndex))
  node.disabled=option.disabled||(option.parentElement instanceof HTMLOptGroupElement&&option.parentElement.disabled)
  const label=document.createElement('span');label.textContent=option.label;node.append(label)
  if(index===select.selectedIndex){const mark=document.createElement('span');mark.textContent='✓';mark.setAttribute('aria-hidden','true');mark.className='pill-select-check';node.append(mark)}
  const i=p.entries.length;p.entries.push({option,node,index});node.addEventListener('pointerdown',e=>e.preventDefault());node.addEventListener('click',()=>commit(p,i));popup.append(node)
 }
 if(!p.entries.some(e=>!e.node.disabled))return
 // Modal dialogs are in the top layer; keep their popup inside the dialog.
 const host=select.closest('dialog[open]')??document.body;host.append(popup)
 current=p;select.setAttribute('aria-expanded','true');select.setAttribute('aria-controls',id);select.dataset.pickerOpen='true';select.focus({preventScroll:true})
 position(p)
 const i=p.entries.findIndex(e=>e.index===select.selectedIndex&&!e.node.disabled)
 setActive(p,i>=0?i:p.entries.findIndex(e=>!e.node.disabled),false)
 const selected=p.entries[p.active]?.node;if(selected){popup.scrollTop=Math.max(0,selected.offsetTop-popup.clientHeight/2)}
}
function pointer(e:PointerEvent){
 if(e.button!==0||e.ctrlKey||e.metaKey)return
 if(eligible(e.target)){e.preventDefault();open(e.target);return}
 if(current&&!current.popup.contains(e.target as Node))close()
}
function click(e:MouseEvent){if(eligible(e.target))e.preventDefault()}
function key(e:KeyboardEvent){
 const p=current
 if(!p){if(eligible(e.target)&&['Enter',' ','ArrowDown','ArrowUp'].includes(e.key)&&!e.ctrlKey&&!e.metaKey){e.preventDefault();e.stopPropagation();open(e.target)}return}
 if(e.target!==p.select&&!p.popup.contains(e.target as Node))return
 if(e.key==='Tab'){close();return}
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);return}
 if(['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();commit(p,p.active);return}
 if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)){
  e.preventDefault();e.stopPropagation();const enabled=p.entries.map((entry,i)=>entry.node.disabled?-1:i).filter(i=>i>=0),n=enabled.indexOf(p.active)
  const index=e.key==='Home'?enabled[0]:e.key==='End'?enabled[enabled.length-1]:enabled[(n+(e.key==='ArrowDown'?1:-1)+enabled.length)%enabled.length];setActive(p,index);return
 }
 if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
  const needle=e.key.toLocaleLowerCase(),i=p.entries.findIndex(entry=>!entry.node.disabled&&entry.option.label.toLocaleLowerCase().startsWith(needle))
  if(i>=0){e.preventDefault();e.stopPropagation();setActive(p,i)}
 }
}
export function installPillSelect(){
 document.addEventListener('pointerdown',pointer,true);document.addEventListener('click',click,true);document.addEventListener('keydown',key,true)
 document.addEventListener('focusin',e=>{if(current&&e.target!==current.select&&!current.popup.contains(e.target as Node))close()})
 document.addEventListener('scroll',e=>{if(current&&!current.popup.contains(e.target as Node))position(current)},true)
 window.addEventListener('resize',()=>close())
 window.addEventListener('hashchange',()=>close())
 // Close stale popups when the owner is removed (mode switches or route changes).
 new MutationObserver(()=>{if(current&&(!current.select.isConnected||!current.popup.isConnected||current.select.disabled||current.select.getClientRects().length===0))close()}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','hidden','open','class']})
}
