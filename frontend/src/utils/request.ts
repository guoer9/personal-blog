import axios, { type AxiosInstance, type AxiosResponse } from 'axios'
import { useUserStore } from '@/stores/user'
import router from '@/router'
import { showError } from '@/ui/feedback'

const request: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

request.interceptors.request.use(
  (config) => {
    const userStore = useUserStore()
    if (userStore.token) {
      config.headers.Authorization = `Bearer ${userStore.token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

request.interceptors.response.use(
  (response: AxiosResponse) => {
    return response
  },
  async (error) => {
    const { response } = error
    const suppressErrorToast = error.config?.suppressErrorToast === true

    if (response) {
      const { status, data } = response
      
      switch (status) {
        case 401:
          const userStore = useUserStore()
          if (userStore.refreshToken) {
            try {
              await userStore.refreshAccessToken()
              return request(error.config)
            } catch {
              userStore.logout()
              if (router.currentRoute.value.path.startsWith('/admin')) {
                router.push('/admin/login')
              }
            }
          } else {
            userStore.logout()
            if (router.currentRoute.value.path.startsWith('/admin')) {
              router.push('/admin/login')
            }
          }
          break
        default:
          if (!suppressErrorToast) {
            const messages: Record<number, string> = {
              403: data.detail || '没有权限',
              404: data.detail || '资源不存在',
              422: '请求参数错误',
            }
            try {
              await showError(messages[status] || data.detail || '服务器错误')
            } catch {
            }
          }
      }
    } else if (!suppressErrorToast) {
      try {
        await showError('网络错误，请检查网络连接')
      } catch {
      }
    }
    
    return Promise.reject(error)
  }
)

export default request
