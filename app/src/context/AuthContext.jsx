import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authApi, userApi, TokenStore, UserStore } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // Rehydrate from localStorage on page refresh
  const [user, setUser]         = useState(() => UserStore.get())
  const [isNewUser, setIsNewUser] = useState(false)
  const [loading, setLoading]   = useState(false)

  // On mount: if we have a stored token, verify it's still valid
  useEffect(() => {
    if (!TokenStore.getAccess()) return
    userApi.getMe()
      .then(data => {
        setUser(data.user)
        UserStore.set(data.user)
        setIsNewUser(data.user.isNewUser && !data.user.onboardingCompleted)
      })
      .catch(() => {
        // Token invalid — clear everything
        TokenStore.clear()
        setUser(null)
      })
  }, [])

  // Called after OTP verify — store tokens + user
  const loginWithTokens = useCallback((userData, accessToken, refreshToken) => {
    TokenStore.setTokens(accessToken, refreshToken)
    UserStore.set(userData)
    setUser(userData)
    setIsNewUser(userData.isNewUser && !userData.onboardingCompleted)
  }, [])

  // Called after onboarding completion
  const completeOnboarding = useCallback(async () => {
    await authApi.completeOnboarding()
    const updatedUser = { ...user, isNewUser: false, onboardingCompleted: true }
    setUser(updatedUser)
    UserStore.set(updatedUser)
    setIsNewUser(false)
  }, [user])

  // Refresh user data from server (call after profile update etc.)
  const refreshUser = useCallback(async () => {
    try {
      const data = await userApi.getMe()
      setUser(data.user)
      UserStore.set(data.user)
    } catch { /* silent */ }
  }, [])

  const logout = useCallback(async () => {
    try { await authApi.logout() } catch { /* silent */ }
    TokenStore.clear()
    UserStore.clear()
    setUser(null)
    setIsNewUser(false)
  }, [])

  return (
    <AuthContext.Provider value={{
      user,
      isNewUser,
      loading,
      setLoading,
      loginWithTokens,
      completeOnboarding,
      refreshUser,
      logout,
      // Legacy compat (kept so other pages don't break)
      login: loginWithTokens,
      register: loginWithTokens,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
