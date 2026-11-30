import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getSetting, updateSetting } from '../api.js'
import {
  DEFAULT_ARENDE_TYPER,
  mergeArendeTyper,
  extractArendeTyperList,
  arendeTyperSettingsPayload,
} from './arendeTyperDefaults.js'
import { buildTypeColorMap } from './ticketColors.js'

function readIsDarkTheme() {
  if (typeof document === 'undefined') return false
  return document.documentElement.getAttribute('data-theme') === 'dark'
}

const ArendeTyperContext = createContext({
  arendeTyper: DEFAULT_ARENDE_TYPER,
  typeColorMap: buildTypeColorMap(DEFAULT_ARENDE_TYPER, false),
  setArendeTyper: () => {},
  reloadArendeTyper: async () => {},
  loading: true,
})

export function ArendeTyperProvider({ children }) {
  const [arendeTyper, setArendeTyperState] = useState(DEFAULT_ARENDE_TYPER)
  const [loading, setLoading] = useState(true)
  const [isDark, setIsDark] = useState(readIsDarkTheme)

  useEffect(() => {
    const root = document.documentElement
    const sync = () => setIsDark(root.getAttribute('data-theme') === 'dark')
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])

  const reloadArendeTyper = useCallback(async () => {
    setLoading(true)
    try {
      const row = await getSetting('arendeTyper')
      const list = extractArendeTyperList(row?.value)
      if (list && list.length > 0) {
        setArendeTyperState(mergeArendeTyper(list))
      } else {
        const seeded = mergeArendeTyper(DEFAULT_ARENDE_TYPER)
        await updateSetting('arendeTyper', arendeTyperSettingsPayload(seeded))
        setArendeTyperState(seeded)
      }
    } catch (err) {
      console.error('Failed to load arendeTyper:', err)
      setArendeTyperState(DEFAULT_ARENDE_TYPER)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    reloadArendeTyper()
  }, [reloadArendeTyper])

  const setArendeTyper = useCallback((next) => {
    setArendeTyperState(mergeArendeTyper(next))
  }, [])

  const typeColorMap = useMemo(
    () => buildTypeColorMap(arendeTyper, isDark),
    [arendeTyper, isDark]
  )

  const value = useMemo(
    () => ({
      arendeTyper,
      typeColorMap,
      setArendeTyper,
      reloadArendeTyper,
      loading,
    }),
    [arendeTyper, typeColorMap, setArendeTyper, reloadArendeTyper, loading]
  )

  return (
    <ArendeTyperContext.Provider value={value}>
      {children}
    </ArendeTyperContext.Provider>
  )
}

export function useArendeTyper() {
  return useContext(ArendeTyperContext)
}
