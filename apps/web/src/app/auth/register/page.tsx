'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Truck, Eye, EyeOff, Phone, Lock, User, Mail, Loader2, ChevronDown } from 'lucide-react'
import { api } from '@/lib/api'
import toast from 'react-hot-toast'

const schema = z.object({
  firstName: z.string().min(2, 'First name too short'),
  lastName:  z.string().min(2, 'Last name too short'),
  phone:     z.string().min(11, 'Enter a valid Nigerian phone number'),
  email:     z.string().email().optional().or(z.literal('')),
  password:  z.string().min(8, 'At least 8 characters'),
  vehicleType: z.string().optional(),
})
type FormData = z.infer<typeof schema>

const VEHICLE_TYPES = [
  { value: 'MOTORCYCLE',  label: 'Motorcycle (Okada)' },
  { value: 'TRICYCLE',    label: 'Tricycle (Keke NAPEP)' },
  { value: 'VAN',         label: 'Van' },
  { value: 'PICKUP_TRUCK',label: 'Pickup Truck' },
  { value: 'SMALL_TRUCK', label: 'Small Truck (1–2 tons)' },
  { value: 'MEDIUM_TRUCK',label: 'Medium Truck (3–5 tons)' },
  { value: 'LARGE_TRUCK', label: 'Large Truck (6–10 tons)' },
  { value: 'ARTICULATED', label: 'Articulated Truck (18-Wheeler)' },
]

export default function RegisterPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const asDriver = searchParams.get('as') === 'driver' || searchParams.get('as') === 'fleet'
  const [showPass, setShowPass] = useState(false)
  const [step, setStep] = useState<'form' | 'otp'>('form')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [verifying, setVerifying] = useState(false)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    try {
      const endpoint = asDriver ? '/auth/register/driver' : '/auth/register/customer'
      await api.post(endpoint, { ...data, email: data.email || undefined })
      setPhone(data.phone)
      setStep('otp')
      toast.success('OTP sent to your phone number')
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Registration failed')
    }
  }

  const verifyOtp = async () => {
    if (otp.length !== 6) return toast.error('Enter the 6-digit code')
    setVerifying(true)
    try {
      await api.post('/auth/verify-otp', { phone, code: otp, purpose: 'PHONE_VERIFY' })
      toast.success('Phone verified! Please sign in.')
      router.push('/auth/login')
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Invalid OTP')
    } finally {
      setVerifying(false)
    }
  }

  if (step === 'otp') {
    return (
      <div className="min-h-screen bg-surface-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Phone className="w-8 h-8 text-primary-600" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Verify your phone</h1>
            <p className="text-slate-500 text-sm mt-1">We sent a 6-digit code to <strong>{phone}</strong></p>
          </div>
          <div className="card p-6 shadow-elevated">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="input text-center text-3xl tracking-widest font-bold mb-5"
            />
            <button onClick={verifyOtp} disabled={verifying || otp.length !== 6} className="btn-primary w-full py-3">
              {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verify Phone'}
            </button>
            <button onClick={() => onSubmit({ firstName: '', lastName: '', phone, password: '', vehicleType: '' })} className="btn-ghost w-full mt-2 text-sm">
              Resend code
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-5">
            <div className="w-9 h-9 gradient-brand rounded-xl flex items-center justify-center shadow-lg">
              <Truck className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-bold text-slate-900">SURF <span className="text-primary-600">LOGISTICS</span></span>
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">
            {asDriver ? 'Register as a Driver' : 'Create your account'}
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            {asDriver ? 'Start earning on SURF LOGISTICS' : 'Book your first delivery in minutes'}
          </p>
        </div>

        <div className="card p-6 shadow-elevated">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">First Name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input {...register('firstName')} placeholder="Emeka" className="input pl-10" />
                </div>
                {errors.firstName && <p className="text-red-500 text-xs mt-1">{errors.firstName.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Last Name</label>
                <input {...register('lastName')} placeholder="Okafor" className="input" />
                {errors.lastName && <p className="text-red-500 text-xs mt-1">{errors.lastName.message}</p>}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Phone Number</label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input {...register('phone')} type="tel" placeholder="+2348012345678" className="input pl-10" />
              </div>
              {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email <span className="text-slate-400">(optional)</span></label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input {...register('email')} type="email" placeholder="emeka@example.com" className="input pl-10" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input {...register('password')} type={showPass ? 'text' : 'password'} placeholder="Min. 8 characters" className="input pl-10 pr-10" />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
            </div>

            {asDriver && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Vehicle Type</label>
                <div className="relative">
                  <select {...register('vehicleType')} className="input appearance-none pr-8">
                    <option value="">Select vehicle type</option>
                    {VEHICLE_TYPES.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}
                  </select>
                  <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
            )}

            <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3 mt-2">
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-5">
            Already have an account?{' '}
            <Link href="/auth/login" className="text-primary-600 font-medium hover:underline">Sign in</Link>
          </p>
        </div>

        <p className="text-center text-xs text-slate-400 mt-4 leading-relaxed">
          By registering you agree to our{' '}
          <a href="#" className="underline">Terms of Service</a> and{' '}
          <a href="#" className="underline">Privacy Policy</a>
        </p>
      </div>
    </div>
  )
}
