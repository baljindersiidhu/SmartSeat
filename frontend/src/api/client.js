import axios from 'axios'

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ''}/api`,
  // the free backend sleeps when idle and takes about a minute to wake up
  timeout: 90000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ss_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem('ss_token')) {
      // token expired: clear it so the app falls back to the login page
      localStorage.removeItem('ss_token')
      localStorage.removeItem('ss_user')
      window.dispatchEvent(new Event('ss:logout'))
    }
    return Promise.reject(err)
  },
)

/** Turns any API error into a sentence the user can act on. */
export function errorMessage(err) {
  const data = err?.response?.data
  if (data?.fieldErrors) {
    const [field, msg] = Object.entries(data.fieldErrors)[0]
    return `${field.replace(/([A-Z])/g, ' $1').toLowerCase()} ${msg}`
  }
  if (data?.message) return data.message
  if (err?.code === 'ERR_NETWORK') return 'Cannot reach the SmartSeat server. Is the backend running on port 8080?'
  return 'Something went wrong. Try again.'
}

export default api
