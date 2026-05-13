import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext({})

// Simple hash function for demo (in production, use proper backend hashing)
const hashPassword = (password) => {
  // This is just for demo - in production, hash on backend
  return btoa(password) // Base64 encode (not secure, demo only)
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check localStorage for saved user
    const savedUser = localStorage.getItem('tuleh_user')
    if (savedUser) {
      setUser(JSON.parse(savedUser))
    }
    setLoading(false)
  }, [])

  const signIn = async (email, password) => {
    try {
      const hashedPassword = hashPassword(password)
      
      // Query not_users table
      const { data, error } = await supabase
        .from('not_users')
        .select('id, email, name, role, created_at')
        .eq('email', email)
        .eq('password', hashedPassword)
        .single()

      if (error || !data) {
        return { error: { message: 'Email atau password salah' } }
      }

      // Save user to localStorage
      localStorage.setItem('tuleh_user', JSON.stringify(data))
      setUser(data)
      return { data: { user: data }, error: null }
    } catch (err) {
      return { error: { message: err.message } }
    }
  }

  const signUp = async (email, password, metadata) => {
    try {
      const hashedPassword = hashPassword(password)
      
      // Check if email exists
      const { data: existingUser } = await supabase
        .from('not_users')
        .select('id')
        .eq('email', email)
        .single()

      if (existingUser) {
        return { error: { message: 'Email sudah terdaftar' } }
      }

      // Insert new user
      const { data, error } = await supabase
        .from('not_users')
        .insert([{
          email,
          password: hashedPassword,
          name: metadata.name,
          role: 'USER',
        }])
        .select('id, email, name, role, created_at')
        .single()

      if (error) throw error

      // Auto login after signup
      localStorage.setItem('tuleh_user', JSON.stringify(data))
      setUser(data)
      return { data: { user: data }, error: null }
    } catch (err) {
      return { error: { message: err.message } }
    }
  }

  const signOut = async () => {
    localStorage.removeItem('tuleh_user')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, signIn, signUp, signOut, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  return useContext(AuthContext)
}
