import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

import LoginView from '@/views/LoginView.vue'
import MainLayout from '@/layouts/MainLayout.vue'
import DashboardView from '@/views/DashboardView.vue'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: {
      guestOnly: true,
    },
  },
  {
    path: '/',
    component: MainLayout,
    meta: {
      requiresAuth: true,
    },
    children: [
      {
        path: '',
        redirect: '/dashboard',
      },
      {
        path: 'dashboard',
        name: 'dashboard',
        component: DashboardView,
        meta: {
          roles: ['User', 'Staff', 'Admin'],
        },
      },
      {
        path: 'curriculums',
        name: 'curriculums',
        component: () => import('@/views/curriculum/CurriculumView.vue'),
        meta: {
          roles: ['Staff', 'Admin'],
        },
      },
      {
        path: 'core-groups',
        name: 'core-groups',
        component: () => import('@/views/coreGroup/CoreGroupView.vue'),
        meta: {
          roles: ['Staff', 'Admin'],
        },
      },
      {
        path: 'majors',
        name: 'majors',
        component: () => import('@/views/major/MajorView.vue'),
        meta: {
          roles: ['Staff', 'Admin'],
        },
      },
      {
        path: 'component-types',
        name: 'component-types',
        component: () => import('@/views/componentType/ComponentTypeView.vue'),
        meta: {
          roles: ['Staff', 'Admin'],
        },
      },
      { 
        path: 'group-types',
        name: 'group-types',
        component: () => import('@/views/groupType/GroupTypeView.vue'),
        meta: {
          roles: ['Staff', 'Admin'],
        },
      },
      {
        path: 'component-groups',
        name: 'component-groups',
        component: () => import('@/views/componentGroup/ComponentGroupView.vue'),
        meta: {
          roles: ['Staff', 'Admin'],
        },
      },
      {
        path: 'courses',
        name: 'courses',
        component: () => import('@/views/course/CourseView.vue'),
        meta: {
          roles: ['Staff', 'Admin'],
        },
      },
      {
  path: 'component-courses',
  name: 'component-courses',
  component: () => import('@/views/componentCourse/ComponentCourseView.vue'),
  meta: {
    roles: ['Staff', 'Admin'],
  },
},
      {
        path: 'curriculum-transfers',
        name: 'curriculum-transfers',
        component: () => import('@/views/curriculumTransfer/CurriculumTransferView.vue'),
        meta: { roles: ['Staff', 'Admin'] },
      },
      {
        path: 'course-transfers',
        name: 'course-transfers',
        component: () => import('@/views/courseTransfer/CourseTransferView.vue'),
        meta: { roles: ['Staff', 'Admin'] },
      },
      {
        path: 'short-course-transfers',
        name: 'short-course-transfers',
        component: () => import('@/views/shortCourseTransfer/ShortCourseTransferView.vue'),
        meta: { roles: ['Staff', 'Admin'] },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/dashboard',
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach(async (to) => {
  const authStore = useAuthStore()

  if (authStore.accessToken && !authStore.user) {
    try {
      await authStore.fetchMe()
    } catch {
      authStore.logout()
    }
  }

  if (to.meta.guestOnly && authStore.isLoggedIn) {
    return '/dashboard'
  }

  if (to.meta.requiresAuth && !authStore.isLoggedIn) {
    return '/login'
  }

  const allowedRoles = to.meta.roles as string[] | undefined

  if (allowedRoles && authStore.user) {
    const userRoles = authStore.user.roles ?? []

    const hasPermission = userRoles.some((role) => allowedRoles.includes(role))

    if (!hasPermission) {
      return '/dashboard'
    }
  }
})

export default router
