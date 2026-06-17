'use client'

import { useCallback, useEffect, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'

type OnboardingStatus = 'pending' | 'done' | 'skipped'

type StoredState = {
  status: OnboardingStatus
  skippedAt?: string
  completedAt?: string
}

export type UseOnboardingReturn = {
  shouldShow: boolean
  isRelaunched: boolean
  dismiss: (status: 'done' | 'skipped') => void
  clearForRelaunch: () => void
}

const STORAGE_KEY = 'blox_onboarding_v1'
const RELAUNCH_DAYS = 7

function readStoredState(): StoredState {
  if (typeof window === 'undefined') return { status: 'pending' }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { status: 'pending' }
    return JSON.parse(raw) as StoredState
  } catch {
    return { status: 'pending' }
  }
}

function writeStoredState(s: StoredState): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
}

export function useOnboarding(
  supabase: SupabaseClient,
  trainerId: string,
): UseOnboardingReturn {
  const [shouldShow, setShouldShow] = useState(false)
  const [isRelaunched, setIsRelaunched] = useState(false)
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    if (!trainerId) return

    async function evaluate() {
      const stored = readStoredState()

      if (stored.status === 'done') {
        setChecked(true)
        return
      }

      if (stored.status === 'pending') {
        setShouldShow(true)
        setIsRelaunched(false)
        setChecked(true)
        return
      }

      // status === 'skipped' — check re-launch conditions
      const daysSinceSkip = stored.skippedAt
        ? (Date.now() - new Date(stored.skippedAt).getTime()) / (1000 * 60 * 60 * 24)
        : 0

      if (daysSinceSkip >= RELAUNCH_DAYS) {
        const [{ count: clientCount }, { count: routineCount }] = await Promise.all([
          supabase
            .from('clients')
            .select('*', { count: 'exact', head: true })
            .eq('trainer_id', trainerId),
          supabase
            .from('routines')
            .select('*', { count: 'exact', head: true })
            .eq('trainer_id', trainerId)
            .eq('is_template', false)
            .neq('status', 'archived'),
        ])

        if ((clientCount ?? 0) === 0 && (routineCount ?? 0) === 0) {
          setShouldShow(true)
          setIsRelaunched(true)
        }
      }

      setChecked(true)
    }

    void evaluate()
  }, [supabase, trainerId])

  // Listen for manual re-launch trigger (from perfil page)
  useEffect(() => {
    function onReset() {
      setShouldShow(true)
      setIsRelaunched(false)
    }
    window.addEventListener('blox:onboarding-reset', onReset)
    return () => window.removeEventListener('blox:onboarding-reset', onReset)
  }, [])

  const dismiss = useCallback((status: 'done' | 'skipped') => {
    const s: StoredState =
      status === 'done'
        ? { status: 'done', completedAt: new Date().toISOString() }
        : { status: 'skipped', skippedAt: new Date().toISOString() }
    writeStoredState(s)
    setShouldShow(false)
  }, [])

  const clearForRelaunch = useCallback(() => {
    writeStoredState({ status: 'pending' })
    window.dispatchEvent(new CustomEvent('blox:onboarding-reset'))
  }, [])

  return {
    shouldShow: checked && shouldShow,
    isRelaunched,
    dismiss,
    clearForRelaunch,
  }
}
