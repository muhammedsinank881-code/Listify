import { useCallback, useEffect, useMemo, useState } from 'react'
import api, { setCsrfToken } from '../services/api.js'
import { AuthContext } from './authContext.js'

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    let isMounted = true

    api
      .get('/csrf-token')
      .then(({ data }) => {
        setCsrfToken(data.csrfToken)
        return api.get('/auth/me')
      })
      .then(({ data }) => {
        if (isMounted) setCurrentUser(data.user)
      })
      .catch((error) => {
        if (!isMounted || error.response?.status === 401) return

        setAuthError(
          error.response?.data?.message ||
            'Unable to connect to the authentication service.',
        )
      })
      .finally(() => {
        if (isMounted) setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const login = useCallback(async (credentials) => {
    setAuthError('')
    await api.post('/auth/login', credentials)
    const { data } = await api.get('/auth/me')
    setCurrentUser(data.user)
    return data.user
  }, [])

  const register = useCallback(async (credentials) => {
    setAuthError('')
    await api.post('/auth/register', credentials)
    const { data } = await api.get('/auth/me')
    setCurrentUser(data.user)
    return data.user
  }, [])

  const logout = useCallback(async () => {
    await api.post('/auth/logout')
    setCurrentUser(null)
    setAuthError('')
  }, [])

  const value = useMemo(
    () => ({
      currentUser,
      isLoading,
      authError,
      login,
      register,
      logout,
    }),
    [authError, currentUser, isLoading, login, logout, register],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
