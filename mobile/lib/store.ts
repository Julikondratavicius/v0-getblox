import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

type ClientStore = {
  /** Token del alumno, persistido en AsyncStorage */
  clientToken: string | null
  setClientToken: (token: string) => void
  clearClientToken: () => void
}

export const useClientStore = create<ClientStore>()(
  persist(
    (set) => ({
      clientToken: null,
      setClientToken: (token) => set({ clientToken: token.trim() }),
      clearClientToken: () => set({ clientToken: null }),
    }),
    {
      name: 'blox-client-token',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
)
