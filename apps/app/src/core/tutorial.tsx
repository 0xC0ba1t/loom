import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Platform } from 'react-native'

import { KEYS, storage } from './storage'

export type StepId = 'connect' | 'pan' | 'zoom' | 'note' | 'picture' | 'marquee' | 'move' | 'resize' | 'menu' | 'format' | 'shortcuts' | 'export'

export const isTouchDevice = Platform.OS !== 'web'

export type Step = { id: StepId; title: string; hint: string }

/** The tour. Each step completes by itself when the user does the thing. */
export function tourSteps(touch: boolean): Step[] {
  return touch
    ? [
        { id: 'pan', title: 'Move around', hint: 'Drag on empty space to slide the board.' },
        { id: 'zoom', title: 'Zoom', hint: 'Pinch with two fingers.' },
        { id: 'note', title: 'Add a note', hint: 'Tap Note in the bar at the bottom.' },
        { id: 'picture', title: 'Add a picture', hint: 'Tap Picture and choose a photo.' },
        { id: 'move', title: 'Move something', hint: 'Drag a picture or note.' },
        { id: 'resize', title: 'Resize or turn it', hint: 'Select it, then drag a corner or the round knob.' },
        { id: 'menu', title: 'Open the menu', hint: 'Press and hold on an item.' },
        { id: 'format', title: 'Change how it looks', hint: 'Select an item and tap Format.' },
        { id: 'export', title: 'Back it up', hint: 'Open the board menu and choose Export.' },
      ]
    : [
        { id: 'pan', title: 'Move around', hint: 'Hold Space and drag, press the middle mouse button and drag, or scroll.' },
        { id: 'zoom', title: 'Zoom', hint: 'Hold Ctrl and scroll, or use the + and - buttons.' },
        { id: 'note', title: 'Add a note', hint: 'Press N, or click Note in the bar at the bottom.' },
        { id: 'picture', title: 'Add a picture', hint: 'Press I, or drag a photo in from your computer, or paste one.' },
        { id: 'marquee', title: 'Select several things', hint: 'Drag a box across empty space.' },
        { id: 'move', title: 'Move something', hint: 'Drag a picture or note. It snaps to its neighbours.' },
        { id: 'resize', title: 'Resize or turn it', hint: 'Select it, then drag a corner, or the round knob above it.' },
        { id: 'menu', title: 'Right-click an item', hint: 'Right-click for everything you can do to it.' },
        { id: 'connect', title: 'Connect two things', hint: 'Press L, then drag from one item to another to draw a line between them.' },
        { id: 'format', title: 'Change how it looks', hint: 'Select an item and press F for colours, borders and filters.' },
        { id: 'shortcuts', title: 'See all shortcuts', hint: 'Press ? to open the list.' },
        { id: 'export', title: 'Save a picture', hint: 'Press Ctrl+E for a quick save, or click the download button for options.' },
      ]
}

type Tutorial = {
  ready: boolean
  onboarded: boolean
  finishOnboarding: () => void
  replayOnboarding: () => void
  /** Tour state: 'off' until started, 'on' while running, 'done' once finished or skipped. */
  tour: 'off' | 'on' | 'done'
  done: StepId[]
  startTour: () => void
  skipTour: () => void
  mark: (id: StepId) => void
}

const Ctx = createContext<Tutorial | null>(null)

export function useTutorial() {
  const v = use(Ctx)
  if (!v) throw new Error('useTutorial must be used inside <TutorialProvider>')
  return v
}

export function TutorialProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [onboarded, setOnboarded] = useState(true)
  const [tour, setTour] = useState<'off' | 'on' | 'done'>('off')
  const [done, setDone] = useState<StepId[]>([])
  const doneRef = useRef<StepId[]>([])
  const tourRef = useRef(tour)
  useEffect(() => {
    tourRef.current = tour
  }, [tour])

  useEffect(() => {
    void (async () => {
      const o = await storage.get<boolean>(KEYS.onboarded)
      const t = await storage.get<{ tour: 'off' | 'on' | 'done'; done: StepId[] }>(KEYS.tutorial)
      setOnboarded(!!o)
      if (t) {
        setTour(t.tour)
        setDone(t.done)
        doneRef.current = t.done
      }
      setReady(true)
    })()
  }, [])

  const save = useCallback((t: 'off' | 'on' | 'done', d: StepId[]) => void storage.set(KEYS.tutorial, { tour: t, done: d }), [])

  const finishOnboarding = useCallback(() => {
    setOnboarded(true)
    void storage.set(KEYS.onboarded, true)
  }, [])

  const replayOnboarding = useCallback(() => {
    setOnboarded(false)
    void storage.set(KEYS.onboarded, false)
  }, [])

  const startTour = useCallback(() => {
    doneRef.current = []
    setDone([])
    setTour('on')
    save('on', [])
  }, [save])

  const skipTour = useCallback(() => {
    setTour('done')
    save('done', doneRef.current)
  }, [save])

  const mark = useCallback(
    (id: StepId) => {
      if (tourRef.current !== 'on' || doneRef.current.includes(id)) return
      const next = [...doneRef.current, id]
      doneRef.current = next
      setDone(next)
      const total = tourSteps(isTouchDevice).length
      const all = tourSteps(isTouchDevice).every((s) => next.includes(s.id))
      if (all || next.length >= total) {
        setTour('done')
        save('done', next)
      } else save('on', next)
    },
    [save],
  )

  const value = useMemo<Tutorial>(
    () => ({ ready, onboarded, finishOnboarding, replayOnboarding, tour, done, startTour, skipTour, mark }),
    [ready, onboarded, finishOnboarding, replayOnboarding, tour, done, startTour, skipTour, mark],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
