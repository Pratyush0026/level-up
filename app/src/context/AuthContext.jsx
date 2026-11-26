import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authApi, userApi, TokenStore, UserStore } from '../services/api'
import { useAppDispatch } from '../store/hooks'
import { historyCleared as financialAgentHistoryCleared } from '../store/financialAgentSlice'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // Rehydrate from localStorage on page refresh
  const [user, setUser]         = useState(() => UserStore.get())
  const [isNewUser, setIsNewUser] = useState(false)
  const [loading, setLoading]   = useState(false)
  const dispatch = useAppDispatch()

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
    // Defensive: drop any previous session's Financial Agent chat state
    // still sitting in the Redux store (SPA login, no page reload) so it
    // can't leak into this user's chat sheet — see logout() below too.
    dispatch(financialAgentHistoryCleared())
  }, [dispatch])

  // Called after onboarding completion.
  // Builds off setUser's functional-update form (not the `user` closed over
  // above) so this can't clobber a change made moments earlier by
  // savePreferences — e.g. OnboardingPage awaits savePreferences() then
  // immediately calls completeOnboarding(); with a closed-over `user` here,
  // this would overwrite that fresh preferencesCompleted:true with a stale
  // copy from before it was set.
  const completeOnboarding = useCallback(async () => {
    await authApi.completeOnboarding()
    setUser(prev => {
      const updatedUser = { ...prev, isNewUser: false, onboardingCompleted: true }
      UserStore.set(updatedUser)
      return updatedUser
    })
    setIsNewUser(false)
  }, [])

  // Called from the category/goal personalization screen during onboarding.
  // Same functional-update reasoning as completeOnboarding above.
  const savePreferences = useCallback(async ({ categories, financialGoal }) => {
    const { user: saved } = await userApi.updatePreferences({ categories, financialGoal })
    let updatedUser
    setUser(prev => {
      updatedUser = {
        ...prev,
        preferences: { ...prev?.preferences, ...saved.preferences },
        preferencesCompleted: saved.preferencesCompleted,
      }
      UserStore.set(updatedUser)
      return updatedUser
    })
    return updatedUser
  }, [])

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
    // Clear the Financial Agent chat slice so the next login (same tab)
    // doesn't briefly show this user's messages to whoever logs in next.
    dispatch(financialAgentHistoryCleared())
  }, [dispatch])

  return (
    <AuthContext.Provider value={{
      user,
      isNewUser,
      loading,
      setLoading,
      loginWithTokens,
      completeOnboarding,
      savePreferences,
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
