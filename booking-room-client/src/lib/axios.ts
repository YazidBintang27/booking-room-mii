import axios, { AxiosError } from 'axios'

export interface ApiErrorResponse {
  success: false
  status: number
  message: string
  errorCode?: string
  errors?: Record<string, string>
}

export const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    const data = error.response?.data

    // Jika ada validation errors per field dari @Valid Spring Boot, gabungkan pesannya
    if (data?.errors && Object.keys(data.errors).length > 0) {
      const fieldMessages = Object.values(data.errors).join(', ')
      return Promise.reject(new Error(fieldMessages))
    }

    const message =
      data?.message || error.message || 'Terjadi kesalahan pada server'
    return Promise.reject(new Error(message))
  },
)
