import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import {useProjects} from '../stores/projects'
import {lastWorkspace,rememberWorkspace,forgetWorkspace} from '../services/workspaceSession'
import {loadFurniture} from '../services/resources'
const libraryView=()=>import('../views/LibraryView.vue')
const router = createRouter({history:createWebHashHistory(),routes:[
 {path:'/',name:'home',component:HomeView,meta:{title:'首页'}},
 {path:'/projects',name:'projects',component:()=>import('../views/ProjectsView.vue'),meta:{title:'我的方案'}},
 {path:'/editor/:id?',name:'editor',component:()=>import('../views/EditorView.vue'),meta:{title:'设计工作台'}},
 {path:'/library',name:'library',component:libraryView,meta:{title:'家具资源库'}},
 {path:'/library/:id',name:'furniture-detail',component:()=>import('../views/FurnitureDetailView.vue'),meta:{title:'家具详情'}},
 {path:'/analysis',name:'analysis',component:()=>import('../views/AnalysisView.vue'),meta:{title:'空间分析'}},
 {path:'/compare',name:'compare',component:()=>import('../views/CompareView.vue'),meta:{title:'方案对比'}},
 {path:'/guide',name:'guide',component:()=>import('../views/GuideView.vue'),meta:{title:'设计指南'}},
 {path:'/:pathMatch(.*)*',redirect:'/'}
],scrollBehavior:()=>({top:0})})
router.beforeEach(to=>{
 if(to.name!=='editor'||to.params.id)return
 const store=useProjects(),id=lastWorkspace()
 if(id&&store.projects.value.some(p=>p.id===id))return {name:'editor',params:{id},query:to.query,hash:to.hash,replace:true}
 if(id&&!store.error.value)forgetWorkspace()
})
router.afterEach((to,_,failure)=>{
 if(failure)return
 if(to.name==='editor'&&typeof to.params.id==='string'&&useProjects().projects.value.some(p=>p.id===to.params.id))rememberWorkspace(to.params.id)
 document.title=String(to.meta.title||'空间设计')+' · RoomLab 筑间'})
export default router

// Preload the route and shared JSON during idle time; never block navigation.
if(typeof window!=='undefined'){const warm=()=>{void libraryView().catch(()=>{});void loadFurniture().catch(()=>{})};if('requestIdleCallback' in window)window.requestIdleCallback(warm,{timeout:2500});else setTimeout(warm,600)}
