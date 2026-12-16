import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getSetting, updateSetting } from '../api.js'
import {
  DEFAULT_TILLBEHOR_CATALOG,
  mergeTillbehorCatalog,
  extractTillbehorCatalogList,
  tillbehorCatalogSettingsPayload,
} from './tillbehorCatalogDefaults.js'

const TillbehorCatalogContext = createContext({
  tillbehorCatalog: DEFAULT_TILLBEHOR_CATALOG,
  setTillbehorCatalog: () => {},
  reloadTillbehorCatalog: async () => {},
  loading: true,
})

export function TillbehorCatalogProvider({ children }) {
  const [tillbehorCatalog, setTillbehorCatalogState] = useState(DEFAULT_TILLBEHOR_CATALOG)
  const [loading, setLoading] = useState(true)

  const reloadTillbehorCatalog = useCallback(async () => {
    setLoading(true)
    try {
      const row = await getSetting('tillbehorCatalog')
      const list = extractTillbehorCatalogList(row?.value)
      if (list && list.length > 0) {
        setTillbehorCatalogState(mergeTillbehorCatalog(list))
      } else {
        const seeded = mergeTillbehorCatalog(DEFAULT_TILLBEHOR_CATALOG)
        await updateSetting('tillbehorCatalog', tillbehorCatalogSettingsPayload(seeded))
        setTillbehorCatalogState(seeded)
      }
    } catch (err) {
      console.error('Failed to load tillbehorCatalog:', err)
      setTillbehorCatalogState(DEFAULT_TILLBEHOR_CATALOG)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    reloadTillbehorCatalog()
  }, [reloadTillbehorCatalog])

  const setTillbehorCatalog = useCallback((next) => {
    setTillbehorCatalogState(mergeTillbehorCatalog(next))
  }, [])

  const value = useMemo(
    () => ({
      tillbehorCatalog,
      setTillbehorCatalog,
      reloadTillbehorCatalog,
      loading,
    }),
    [tillbehorCatalog, setTillbehorCatalog, reloadTillbehorCatalog, loading]
  )

  return (
    <TillbehorCatalogContext.Provider value={value}>
      {children}
    </TillbehorCatalogContext.Provider>
  )
}

export function useTillbehorCatalog() {
  return useContext(TillbehorCatalogContext)
}
