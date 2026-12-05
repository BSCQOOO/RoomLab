// Scrollbar appearance is independent of the underlying scroll geometry.
export function installScrollActivity(){
 const timers=new WeakMap<HTMLElement,number>()
 document.addEventListener('scroll',event=>{
  const el=event.target instanceof HTMLElement?event.target:document.scrollingElement
  if(!(el instanceof HTMLElement))return
  el.dataset.scrollActive='true'
  const old=timers.get(el);if(old!==undefined)window.clearTimeout(old)
  timers.set(el,window.setTimeout(()=>{delete el.dataset.scrollActive;timers.delete(el)},650))
 },{capture:true,passive:true})
}
