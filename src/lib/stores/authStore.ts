import { create } from 'zustand'
import { User } from '@supabase/supabase-js'
import { supabase } from '../supabase'

interface UserData {
  id: string
  name: string
  avatarUrl?: string
  bannerUrl?: string
  bio?: string
  devices: string[]
  createdAt: string
  updatedAt: string
  createdBy: string
  termsAcceptedAt: string
  isFirstLoginComplete: boolean
  inviteCode: string
  usedInviteCode?: string
  deletedAt?: string
  account?: Record<string, unknown>
  gameProfile?: Record<string, unknown>
  settings?: Record<string, unknown>
  profile?: Record<string, unknown>
}

interface UserGameProfile {
  userId: string
  ingameId: Record<string, string>
  vcId: Record<string, string>
  ownedGames: string[]
  ownedVcTools: string[]
  isDiscordLinked: boolean
  lastMatchedUserIds: string[]
  hostedPartyCount: number
  joinedPartyCount: number
  reputationScore: number
  joinedPartyIds: string[]
  updatedAt: string
}

interface AuthState {
  user: User | null
  userData: UserData | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  signup: (email: string, password: string, name: string, inviteCode?: string) => Promise<void>
  setUser: (user: User | null) => void
  fetchUserData: () => Promise<void>
  updateProfile: (data: { name: string; bio?: string; devices?: string[] }) => Promise<void>
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  userData: null,
  isAuthenticated: false,
  isLoading: false,

  setUser: (user) => {
    set({ user, isAuthenticated: !!user })
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true })
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      
      if (error) throw error
      
      set({ 
        user: data.user, 
        isAuthenticated: !!data.user,
        isLoading: false 
      })
      
      // ユーザー情報を取得
      if (data.user) {
        await get().fetchUserData()
      }
    } catch (error) {
      set({ isLoading: false })
      throw error
    }
  },

  logout: async () => {
    set({ isLoading: true })
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      
      set({ 
        user: null, 
        userData: null,
        isAuthenticated: false,
        isLoading: false 
      })
    } catch (error) {
      set({ isLoading: false })
      throw error
    }
  },

  signup: async (email: string, password: string, _name: string, _inviteCode?: string) => {
    set({ isLoading: true })
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      })
      
      if (error) throw error
      
      set({ 
        user: data.user, 
        isAuthenticated: !!data.user,
        isLoading: false 
      })
    } catch (error) {
      set({ isLoading: false })
      throw error
    }
  },

  fetchUserData: async () => {
    const { user } = get()
    if (!user) return

    try {
      const response = await fetch('/api/user/profile', {
        headers: {
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        set({ userData: data.user })
      }
    } catch (error) {
      console.error('Failed to fetch user data:', error)
    }
  },

  updateProfile: async (data: { name: string; bio?: string; devices?: string[] }) => {
    const { user } = get()
    if (!user) throw new Error('User not authenticated')

    try {
      const response = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
        },
        body: JSON.stringify(data),
      })

      if (response.ok) {
        const result = await response.json()
        set({ userData: result.user })
      } else {
        const error = await response.json()
        throw new Error(error.error)
      }
    } catch (error) {
      console.error('Failed to update profile:', error)
      throw error
    }
  },
})) 