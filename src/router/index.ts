import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../views/HomeView.vue')
    },
    {
      path: '/room/:roomId',
      name: 'room',
      component: () => import('../views/RoomView.vue')
    },
    {
      path: '/countdown/:roomId',
      name: 'countdown',
      component: () => import('../views/CountdownView.vue')
    },
    {
      path: '/game/:roomId',
      name: 'game',
      component: () => import('../views/GameView.vue')
    },
    {
      path: '/vote/:roomId',
      name: 'vote',
      component: () => import('../views/VoteView.vue')
    },
    {
      path: '/result/:roomId',
      name: 'result',
      component: () => import('../views/ResultView.vue')
    }
  ],
})

export default router
