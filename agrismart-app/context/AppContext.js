import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { initDb, resetDb } from '../db/schema'
import {
  getProfile,
  getProfiles,
  getCurrentStage,
  getStages,
  setActiveProfile,
  deleteProfile,
  openAnomaliesForStage,
} from '../db/repo'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [ready, setReady] = useState(false)
  const [startupError, setStartupError] = useState(false)
  const [profile, setProfile] = useState(null)
  const [profiles, setProfiles] = useState([])
  const [stages, setStages] = useState([])
  const [currentStage, setCurrentStage] = useState(null)
  const [openAnomalyCount, setOpenAnomalyCount] = useState(0)

  const refreshAnomaliesCount = useCallback(async (stage) => {
    if (!stage) {
      setOpenAnomalyCount(0)
      return 0
    }
    const open = await openAnomaliesForStage(stage.id)
    setOpenAnomalyCount(open.length)
    return open.length
  }, [])

  // Reload the active profile, the list of cultures, stages, and open anomaly count.
  const refresh = useCallback(async () => {
    setProfiles(await getProfiles())
    const p = await getProfile()
    setProfile(p)
    if (p) {
      const [stgs, cur] = await Promise.all([getStages(p.id), getCurrentStage(p)])
      setStages(stgs)
      setCurrentStage(cur)
      await refreshAnomaliesCount(cur)
    } else {
      setStages([])
      setCurrentStage(null)
      setOpenAnomalyCount(0)
    }
  }, [refreshAnomaliesCount])

  const switchProfile = useCallback(
    async (id) => {
      await setActiveProfile(id)
      await refresh()
    },
    [refresh]
  )

  const removeProfile = useCallback(
    async (id) => {
      await deleteProfile(id)
      await refresh()
    },
    [refresh]
  )

  const initialize = useCallback(async () => {
    setStartupError(false)
    try {
      await initDb()
      await refresh()
      setReady(true)
    } catch {
      setStartupError(true)
    }
  }, [refresh])

  useEffect(() => {
    initialize()
  }, [initialize])

  const reset = useCallback(async () => {
    await resetDb()
    await refresh()
  }, [refresh])

  const value = {
    ready,
    startupError,
    initialize,
    profile,
    profiles,
    stages,
    currentStage,
    openAnomalyCount,
    hasProfile: !!profile,
    refresh,
    refreshAnomaliesCount,
    switchProfile,
    removeProfile,
    reset,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>')
  return ctx
}
