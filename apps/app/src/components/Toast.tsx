import { createContext, use, useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import { colors, radius, shadow, space } from '../core/theme'
import { AppText } from './AppText'
import { Icon } from './Icon'
import { PressableScale } from './PressableScale'
import { Reveal } from './Reveal'

type ToastAction = { label: string; onPress: () => void }
type ToastInput = { message: string; action?: ToastAction; tone?: 'default' | 'error' }
type ActiveToast = ToastInput & { id: number }

const ToastContext = createContext<(toast: ToastInput) => void>(() => {})

export function useToast() {
  return use(ToastContext)
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ActiveToast | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const show = useCallback((input: ToastInput) => {
    if (timer.current) clearTimeout(timer.current)
    setToast({ ...input, id: Date.now() })
    timer.current = setTimeout(() => setToast(null), input.action ? 6000 : 3500)
  }, [])

  const dismiss = useCallback(() => setToast(null), [])
  const value = useMemo(() => show, [show])

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && (
        <View pointerEvents="box-none" style={styles.host}>
          <Reveal kind="rise" key={toast.id} style={{ width: '100%', maxWidth: 460 }}>
          <View style={[styles.toast, toast.tone === 'error' && styles.toastError]} accessibilityLiveRegion="polite">
            <AppText variant="bodySm" style={styles.text} numberOfLines={3}>
              {toast.message}
            </AppText>
            {toast.action ? (
              <PressableScale
                onPress={() => {
                  toast.action?.onPress()
                  dismiss()
                }}
                style={styles.action}
              >
                <AppText variant="label" style={{ color: colors.light, fontFamily: 'Satoshi-Bold' }}>
                  {toast.action.label}
                </AppText>
              </PressableScale>
            ) : (
              <PressableScale onPress={dismiss} style={styles.close} hitSlop={8} accessibilityLabel="Dismiss">
                <Icon name="close" size={14} color={colors.lightMuted} />
              </PressableScale>
            )}
          </View>
          </Reveal>
        </View>
      )}
    </ToastContext.Provider>
  )
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingBottom: 96, paddingHorizontal: space.lg, zIndex: 90 },
  toast: {
    maxWidth: 460,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.walnut,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.walnutLine,
    paddingVertical: 11,
    paddingHorizontal: 14,
    ...shadow('md'),
  },
  toastError: { borderColor: colors.pin },
  text: { color: colors.light, flex: 1 },
  action: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.walnutLine },
  close: { padding: 4 },
})
