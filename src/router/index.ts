import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
const router = createRouter({history:createWebHashHistory(),routes:[
 {path:'/',name:'home',component:HomeView,meta:{title:'首页'}},
 {path:'/projects',name:'projects',component:()=>import('../views/ProjectsView.vue'),meta:{title:'我的方案'}},
 {path:'/editor/:id?',name:'editor',component:()=>import('../views/EditorView.vue'),meta:{title:'设计工作台'}},
 {path:'/library',name:'library',component:()=>import('../views/LibraryView.vue'),meta:{title:'家具资源库'}},
 {path:'/library/:id',name:'furniture-detail',component:()=>import('../views/FurnitureDetailView.vue'),meta:{title:'家具详情'}},
 {path:'/analysis',name:'analysis',component:()=>import('../views/AnalysisView.vue'),meta:{title:'空间分析'}},
 {path:'/compare',name:'compare',component:()=>import('../views/CompareView.vue'),meta:{title:'方案对比'}},
 {path:'/guide',name:'guide',component:()=>import('../views/GuideView.vue'),meta:{title:'设计指南'}},
 {path:'/:pathMatch(.*)*',redirect:'/'}
],scrollBehavior:()=>({top:0})})
router.afterEach(to=>{document.title=String(to.meta.title||'空间设计')+' · RoomLab 筑间'})
export default router
