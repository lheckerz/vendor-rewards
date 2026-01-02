'use client'

import { useState, useEffect } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { Gift, LogOut, Phone, Loader2, Star, Trophy, Crown, Sparkles } from 'lucide-react'

const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

type AuthState = 'loading' | 'phone' | 'otp' | 'authenticated'

interface Reward {
  id: string
  name: string
  description: string
  points_required: number
}

interface Profile {
  id: string
  phone: string
  name: string
  role: string
}

interface Customer {
  total_points: number
  lifetime_points: number
}

export default function VendorRewardsApp() {
  const [authState, setAuthState] = useState<AuthState>('loading')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [profile, setProfile] = useState<Profile | null>(null)
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [rewards, setRewards] = useState<Reward[]>([])

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      
      if (session?.user) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single()
        
        if (profileData) {
          setProfile(profileData)
          
          const { data: customerData } = await supabase
            .from('customers')
            .select('*')
            .eq('profile_id', session.user.id)
            .single()
          
          if (customerData) setCustomer(customerData)
          
          const { data: rewardsData } = await supabase
            .from('rewards')
            .select('*')
            .eq('is_active', true)
            .order('points_required', { ascending: true })
          
          if (rewardsData) setRewards(rewardsData)
        }
        setAuthState('authenticated')
      } else {
        setAuthState('phone')
      }
    } catch (err) {
      console.error('Auth error:', err)
      setAuthState('phone')
    }
  }

  const handleSendOtp = async () => {
    if (!phone || phone.length < 10) {
      setError('Please enter a valid phone number')
      return
    }
    
    setLoading(true)
    setError('')
    
    try {
      let formattedPhone = phone.replace(/\D/g, '')
      if (formattedPhone.startsWith('0')) {
        formattedPhone = '6' + formattedPhone
      }
      if (!formattedPhone.startsWith('60')) {
        formattedPhone = '60' + formattedPhone
      }
      formattedPhone = '+' + formattedPhone
      
      const { error } = await supabase.auth.signInWithOtp({ 
        phone: formattedPhone,
      })
      
      if (error) throw error
      setAuthState('otp')
    } catch (err: any) {
      console.error('OTP Error:', err)
      setError(err.message || 'Failed to send OTP')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async () => {
    if (!otp || otp.length !== 6) {
      setError('Please enter 6-digit OTP')
      return
    }
    
    setLoading(true)
    setError('')
    
    try {
      let formattedPhone = phone.replace(/\D/g, '')
      if (formattedPhone.startsWith('0')) {
        formattedPhone = '6' + formattedPhone
      }
      if (!formattedPhone.startsWith('60')) {
        formattedPhone = '60' + formattedPhone
      }
      formattedPhone = '+' + formattedPhone
      
      const { data, error } = await supabase.auth.verifyOtp({
        phone: formattedPhone,
        token: otp,
        type: 'sms'
      })
      
      if (error) throw error
      
      if (data.user) {
        const { data: existingProfile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .single()
        
        if (!existingProfile) {
          await supabase.from('profiles').insert({
            id: data.user.id,
            phone: formattedPhone,
            name: '',
            role: 'customer'
          })
        }
      }
      
      await checkAuth()
    } catch (err: any) {
      console.error('Verify Error:', err)
      setError(err.message || 'Invalid OTP')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setProfile(null)
    setCustomer(null)
    setAuthState('phone')
    setPhone('')
    setOtp('')
  }

  if (authState === 'loading') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Gift className="w-8 h-8 text-white" />
          </div>
          <Loader2 className="w-6 h-6 text-amber-400 animate-spin mx-auto" />
        </div>
      </div>
    )
  }

  if (authState === 'phone') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-gradient-to-br from-amber-400 to-orange-500 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-500/20">
              <Gift className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">VendorRewards</h1>
            <p className="text-slate-400">Earn points. Get rewards.</p>
          </div>
          
          <div className="bg-slate-800/50 backdrop-blur-xl rounded-3xl p-6 border border-slate-700/50">
            <h2 className="text-xl font-semibold text-white mb-4">Login / Register</h2>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm text-slate-400 mb-2 block">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0123456789"
                    className="w-full bg-slate-700/50 border border-slate-600 rounded-xl pl-12 pr-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
              
              {error && <p className="text-red-400 text-sm">{error}</p>}
              
              <button
                onClick={handleSendOtp}
                disabled={loading}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold py-3 rounded-xl hover:from-amber-600 hover:to-orange-600 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Send OTP'}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (authState === 'otp') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-gradient-to-br from-amber-400 to-orange-500 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <Gift className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">Verify OTP</h1>
            <p className="text-slate-400">Enter the 6-digit code sent to your phone</p>
          </div>
          
          <div className="bg-slate-800/50 backdrop-blur-xl rounded-3xl p-6 border border-slate-700/50">
            <div className="space-y-4">
              <input
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                maxLength={6}
                className="w-full bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-3 text-white text-center text-2xl tracking-widest placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
              
              {error && <p className="text-red-400 text-sm">{error}</p>}
              
              <button
                onClick={handleVerifyOtp}
                disabled={loading}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold py-3 rounded-xl hover:from-amber-600 hover:to-orange-600 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Verify'}
              </button>
              
              <button
                onClick={() => { setAuthState('phone'); setOtp(''); setError('') }}
                className="w-full text-slate-400 hover:text-white py-2"
              >
                ← Back
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const points = customer?.total_points || 0

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="bg-slate-800/50 border-b border-slate-700/50 px-4 py-4">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-amber-400 to-orange-500 rounded-xl flex items-center justify-center">
              <Gift className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-white font-bold">VendorRewards</h1>
              <p className="text-slate-400 text-xs">{profile?.phone}</p>
            </div>
          </div>
          <button onClick={handleLogout} className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-xl">
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="max-w-lg mx-auto p-4 space-y-6">
        <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-3xl p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-2">
              <Star className="w-5 h-5 text-amber-200" />
              <span className="text-amber-100 text-sm font-medium">Your Points</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-bold text-white">{points.toLocaleString()}</span>
              <span className="text-amber-200">pts</span>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-200" />
              <span className="text-amber-100 text-sm">Lifetime: {(customer?.lifetime_points || 0).toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2 mb-4">
            <Crown className="w-5 h-5 text-amber-400" />
            <h2 className="text-white font-semibold text-lg">Available Rewards</h2>
          </div>
          
          {rewards.length === 0 ? (
            <div className="bg-slate-800/50 rounded-2xl p-8 text-center border border-slate-700/50">
              <Sparkles className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400">No rewards available yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {rewards.map((reward) => {
                const canRedeem = points >= reward.points_required
                return (
                  <div key={reward.id} className={`bg-slate-800/50 rounded-2xl p-4 border ${canRedeem ? 'border-amber-500/50' : 'border-slate-700/50'}`}>
                    <div className="flex items-center gap-4">
                      <div className={`w-16 h-16 rounded-xl flex items-center justify-center ${canRedeem ? 'bg-gradient-to-br from-amber-500 to-orange-500' : 'bg-slate-700'}`}>
                        <Gift className={`w-7 h-7 ${canRedeem ? 'text-white' : 'text-slate-500'}`} />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-white font-medium">{reward.name}</h3>
                        <p className="text-slate-400 text-sm">{reward.description}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Star className={`w-4 h-4 ${canRedeem ? 'text-amber-400' : 'text-slate-500'}`} />
                          <span className={`text-sm font-medium ${canRedeem ? 'text-amber-400' : 'text-slate-500'}`}>
                            {reward.points_required.toLocaleString()} pts
                          </span>
                        </div>
                      </div>
                      <button
                        disabled={!canRedeem}
                        className={`px-4 py-2 rounded-xl text-sm font-medium ${canRedeem ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}`}
                      >
                        {canRedeem ? 'Redeem' : 'Locked'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}