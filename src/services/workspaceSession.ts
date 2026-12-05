const KEY='roomlab.lastWorkspace.v1'
let current:string|undefined
export function lastWorkspace():string|undefined{
 try{return localStorage.getItem(KEY)||current}catch{return current}
}
export function rememberWorkspace(id:string){
 current=id
 try{localStorage.setItem(KEY,id)}catch{/* navigation must work even when storage is unavailable */}
}
export function forgetWorkspace(){
 current=undefined
 try{localStorage.removeItem(KEY)}catch{/* optional metadata */}
}
