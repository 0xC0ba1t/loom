import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { KEYS, storage } from './storage'

type A11y = { highContrast: boolean; setHighContrast: (on: boolean) => void }
const Ctx = createContext<A11y>({ highContrast: false, setHighContrast: () => {} })
export const useA11y = () => use(Ctx)

/** Accessibility preferences. High contrast darkens secondary text and thickens outlines and handles. */
export function A11yProvider({ children }: { children: ReactNode }) {
  const [highContrast, setHC] = useState(false)
  useEffect(() => {
    void storage.get<boolean>(KEYS.a11y).then((v) => setHC(!!v))
  }, [])
  const setHighContrast = useCallback((on: boolean) => {
    setHC(on)
    void storage.set(KEYS.a11y, on)
  }, [])
  const value = useMemo(() => ({ highContrast, setHighContrast }), [highContrast, setHighContrast])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
