import { createRouter, createWebHistory } from 'vue-router'
import Cartela from './views/Cartela.vue'

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Cartela },
    { path: '/pagamento/:id', component: () => import('./views/Pagamento.vue') },
    { path: '/recibo/:id', component: () => import('./views/Recibo.vue') },
    { path: '/termos', component: () => import('./views/Termos.vue') },
    { path: '/admin', component: () => import('./views/Admin.vue') }
  ],
  scrollBehavior: () => ({ top: 0 })
})
