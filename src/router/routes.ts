import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

import LoginView from '@/views/auth/LoginView.vue'
import MainLayout from '@/layouts/MainLayout.vue'
import UserLayout from '@/layouts/UserLayout.vue'
import ReportLayout from '@/layouts/ReportLayout.vue'
import DashboardView from '@/views/dashboard/DashboardView.vue'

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
          roles: ['Staff', 'Admin'],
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
        path: 'majors',
        name: 'majors',
        component: () => import('@/views/curriculum/major/MajorView.vue'),
        meta: {
          roles: ['Staff', 'Admin'],
        },
      },
      {
        path: 'majors/create',
        name: 'major-create',
        component: () => import('@/views/curriculum/major/MajorFormView.vue'),
        meta: { roles: ['Staff', 'Admin'], hideSidebar: true },
      },
      {
        path: 'majors/:majorId/edit',
        name: 'major-edit',
        component: () => import('@/views/curriculum/major/MajorFormView.vue'),
        meta: { roles: ['Staff', 'Admin'], hideSidebar: true },
      },
      {
        path: 'curriculums/:curriculumId/majors',
        name: 'curriculum-majors',
        component: () => import('@/views/curriculum/major/MajorView.vue'),
        meta: { requiresAuth: true, roles: ['Staff', 'Admin'] },
      },
      {
        path: 'curriculums/:curriculumId/majors/create',
        name: 'curriculum-major-create',
        component: () => import('@/views/curriculum/major/MajorFormView.vue'),
        meta: { requiresAuth: true, roles: ['Staff', 'Admin'], hideSidebar: true },
      },
      {
        path: 'component-types',
        name: 'component-types',
        component: () => import('@/views/master/component-type/ComponentTypeView.vue'),
        meta: {
          roles: ['Admin'],
        },
      },
      {
        path: 'group-types',
        name: 'group-types',
        component: () => import('@/views/master/group-type/GroupTypeView.vue'),
        meta: {
          roles: ['Admin'],
        },
      },
      {
        path: 'component-types/:componentTypeId/group-types',
        name: 'component-type-group-types',
        component: () => import('@/views/master/group-type/GroupTypeView.vue'),
        meta: {
          requiresAuth: true,
          roles: ['Admin'],
        },
      },
      {
        path: 'component-groups',
        name: 'component-groups',
        component: () => import('@/views/curriculum/major/component-group/ComponentGroupView.vue'),
        meta: {
          roles: ['Staff', 'Admin'],
        },
      },
      {
        path: 'component-groups/create',
        name: 'component-group-create',
        component: () =>
          import('@/views/curriculum/major/component-group/ComponentGroupFormView.vue'),
        meta: { roles: ['Staff', 'Admin'], hideSidebar: true },
      },
      {
        path: 'component-groups/:componentGroupId/edit',
        name: 'component-group-edit',
        component: () =>
          import('@/views/curriculum/major/component-group/ComponentGroupFormView.vue'),
        meta: { roles: ['Staff', 'Admin'], hideSidebar: true },
      },
      {
        path: 'component-groups/sync',
        name: 'component-groups-sync',
        component: () => import('@/views/ComponentGroupSyncView.vue'),
        meta: {
          requiresAuth: true,
          roles: ['Staff', 'Admin'],
        },
      },
      {
        path: 'majors/:majorId/component-groups',
        name: 'major-component-groups',
        component: () => import('@/views/curriculum/major/component-group/ComponentGroupView.vue'),
        meta: { requiresAuth: true, roles: ['Staff', 'Admin'] },
      },
      {
        path: 'majors/:majorId/component-groups/create',
        name: 'major-component-group-create',
        component: () =>
          import('@/views/curriculum/major/component-group/ComponentGroupFormView.vue'),
        meta: { requiresAuth: true, roles: ['Staff', 'Admin'], hideSidebar: true },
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
        path: 'similarity-check',
        name: 'similarity-check',
        component: () => import('@/views/similarity/SimilarityCheckView.vue'),
        meta: {
          roles: ['Staff', 'Admin'],
        },
      },
      {
        path: 'courses/create',
        name: 'course-create',
        component: () => import('@/views/course/CourseFormView.vue'),
        meta: { roles: ['Staff', 'Admin'], hideSidebar: true },
      },
      {
        path: 'courses/:courseId/edit',
        name: 'course-edit',
        component: () => import('@/views/course/CourseFormView.vue'),
        meta: { roles: ['Staff', 'Admin'], hideSidebar: true },
      },
      {
        path: 'course-code-requests',
        name: 'course-code-requests',
        component: () => import('@/views/course/course-code-request/CourseCodeRequestView.vue'),
        meta: {
          roles: ['Staff', 'Admin'],
        },
      },
      {
        path: 'component-courses',
        name: 'component-courses',
        component: () =>
          import('@/views/curriculum/major/component-group/component-course/ComponentCourseView.vue'),
        meta: {
          roles: ['Staff', 'Admin'],
        },
      },
      {
        path: 'component-courses/create',
        name: 'component-course-create',
        component: () =>
          import('@/views/curriculum/major/component-group/component-course/ComponentCourseFormView.vue'),
        meta: { roles: ['Staff', 'Admin'], hideSidebar: true },
      },
      {
        path: 'component-groups/:componentGroupId/courses',
        name: 'component-group-courses',
        component: () =>
          import('@/views/curriculum/major/component-group/component-course/ComponentCourseView.vue'),
        meta: { requiresAuth: true, roles: ['Staff', 'Admin'] },
      },
      {
        path: 'component-groups/:componentGroupId/courses/create',
        name: 'component-group-course-create',
        component: () =>
          import('@/views/curriculum/major/component-group/component-course/ComponentCourseFormView.vue'),
        meta: { requiresAuth: true, roles: ['Staff', 'Admin'], hideSidebar: true },
      },
      {
        path: 'curriculum-transfers',
        name: 'curriculum-transfers',
        component: () => import('@/views/transfer/curriculum-transfer/CurriculumTransferView.vue'),
        meta: { roles: ['Staff', 'Admin'] },
      },
      {
        path: 'course-transfers',
        name: 'course-transfers',
        component: () => import('@/views/transfer/course-transfer/CourseTransferView.vue'),
        meta: { roles: ['Staff', 'Admin'] },
      },
      {
        path: 'short-course-transfers',
        name: 'short-course-transfers',
        component: () =>
          import('@/views/transfer/short-course-transfer/ShortCourseTransferView.vue'),
        meta: { roles: ['Staff', 'Admin'] },
      },
      {
        path: 'short-course-transfers/source/:sourceCourseId',
        name: 'short-course-transfer-detail',
        component: () =>
          import('@/views/transfer/short-course-transfer/ShortCourseTransferDetailView.vue'),
        meta: { requiresAuth: true, roles: ['Staff', 'Admin'] },
      },
      {
        path: 'admin/users',
        name: 'admin-users',
        component: () => import('@/views/admin/UserManagementView.vue'),
        meta: { roles: ['Admin'] },
      },
    ],
  },
  {
    path: '/browse',
    component: UserLayout,
    meta: { requiresAuth: true, roles: ['User', 'Staff', 'Admin'] },
    children: [
      { path: '', name: 'browse-home', component: () => import('@/views/user/UserHomeView.vue') },
      {
        path: 'curriculums',
        name: 'browse-curriculums',
        component: () => import('@/views/user/UserCurriculumView.vue'),
      },
      {
        path: 'curriculums/:id',
        name: 'browse-curriculum-detail',
        component: () => import('@/views/user/UserCurriculumDetailView.vue'),
      },
      {
        path: 'courses',
        name: 'browse-courses',
        component: () => import('@/views/user/UserCourseView.vue'),
      },
      {
        path: 'courses/:id',
        name: 'browse-course-detail',
        component: () => import('@/views/user/UserCourseDetailView.vue'),
      },
      {
        path: 'short-courses',
        name: 'browse-short-courses',
        component: () => import('@/views/user/UserShortCourseView.vue'),
      },
      {
        path: 'short-courses/:id',
        name: 'browse-short-course-detail',
        component: () => import('@/views/user/UserShortCourseDetailView.vue'),
      },
      {
        path: 'course-comparisons',
        name: 'browse-course-comparisons',
        component: () => import('@/views/user/UserCourseComparisonView.vue'),
      },
      { path: 'credit-bank', redirect: '/browse/short-courses' },
    ],
  },
  {
    path: '/profile',
    component: UserLayout,
    meta: { requiresAuth: true, roles: ['User', 'Staff', 'Admin'] },
    children: [
      { path: '', name: 'profile', component: () => import('@/views/user/ProfileView.vue') },
    ],
  },
  {
    path: '/reports',
    component: ReportLayout,
    meta: { requiresAuth: true, roles: ['User', 'Staff', 'Admin'] },
    children: [
      { path: '', name: 'reports', component: () => import('@/views/report/ReportView.vue') },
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

  await authStore.initializeAuth()

  const userHome = authStore.isUser && !authStore.isStaff ? '/browse' : '/dashboard'

  if (to.meta.guestOnly && authStore.isLoggedIn) {
    return userHome
  }

  if (to.meta.requiresAuth && !authStore.isLoggedIn) {
    return '/login'
  }

  const allowedRoles = to.meta.roles as string[] | undefined

  if (allowedRoles && authStore.user) {
    const userRoles = authStore.user.roles ?? []

    const hasPermission = userRoles.some((role) => allowedRoles.includes(role))

    if (!hasPermission) {
      return userHome
    }
  }
})

export default router
