const AUTH_ERROR_WORDS = [
  'jwt expired',
  'jwt malformed',
  'invalid token',
  'invalid signature',
  'authtoken is not found',
  'token not found',
  'invilud user',
  'user not found'
]

export const getStoredToken = () => {
  const token = localStorage.getItem('token')

  if (!token || token === 'null' || token === 'undefined') {
    return ''
  }

  return token
}

export const getAuthHeaders = () => {
  const token = getStoredToken()

  return token ? { Authorization: `Bearer ${token}` } : {}
}

export const clearLoginData = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}

export const isAuthError = (status, message = '') => {
  const lowerMessage = message.toLowerCase()

  return (
    status === 401 ||
    status === 403 ||
    AUTH_ERROR_WORDS.some((word) => lowerMessage.includes(word))
  )
}

export const readApiResponse = async (response, navigate) => {
  const data = await response.json().catch(() => ({}))

  if (response.ok) {
    return data
  }

  const message = data.message || data.error || 'Request failed'

  if (isAuthError(response.status, message)) {
    clearLoginData()

    if (navigate) {
      navigate('/login')
    }
  }

  throw new Error(message)
}
