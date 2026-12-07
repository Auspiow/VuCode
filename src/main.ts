import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { RouterView } from 'vue-router'

import router from './router'

// Fonts
import '@fontsource/dm-serif-text/400.css'
import '@fontsource/im-fell-english/400.css'
import '@fontsource/im-fell-english/400-italic.css'
import '@fontsource-variable/jetbrains-mono'

// Global styles
import './assets/styles/global.css'

const app = createApp(RouterView)

app.use(createPinia())
app.use(router)

app.mount('#app')
