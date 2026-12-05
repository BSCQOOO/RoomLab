import {createApp} from 'vue'
import App from './App.vue'
import {installScrollActivity} from './services/scrollActivity'
import {installPillSelect} from './services/pillSelect'
import router from './router'
import './styles/theme.css'
import './styles/workspace.css'
createApp(App).use(router).mount('#app')
installPillSelect()
installScrollActivity()
