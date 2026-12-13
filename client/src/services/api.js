import axios from 'axios'

let csrfToken = ''

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toLowerCase()
  const safeMethods = ['get', 'head', 'options']

  if (csrfToken && !safeMethods.includes(method)) {
    config.headers.set('x-csrf-token', csrfToken)
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config
    const isCsrfFailure =
      error.response?.status === 403 &&
      error.response?.data?.code === 'CSRF_TOKEN_INVALID'

    if (!isCsrfFailure || !request || request.csrfRetry) {
      return Promise.reject(error)
    }

    request.csrfRetry = true
    const { data } = await api.get('/csrf-token')
    csrfToken = data.csrfToken

    return api.request(request)
  },
)

export function setCsrfToken(token) {
  csrfToken = token
}

export default api
