'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  Truck, Bike, Package, MapPin, Shield, Zap, BarChart3, Users,
  ChevronRight, Star, Clock, CheckCircle2, ArrowRight, Navigation,
  TrendingUp, DollarSign, Globe
} from 'lucide-react'

const fadeUp = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } }
const stagger = { show: { transition: { staggerChildren: 0.1 } } }

const DELIVERY_TYPES = [
  { icon: Bike, label: 'Bike Delivery', desc: 'Documents, small packages, food', color: 'bg-orange-50 text-orange-600' },
  { icon: Package, label: 'Van Delivery', desc: 'Furniture, electronics, bulk items', color: 'bg-blue-50 text-blue-600' },
  { icon: Truck, label: 'Truck Logistics', desc: 'Freight, wholesale, interstate', color: 'bg-indigo-50 text-indigo-600' },
]

const STATS = [
  { value: '50,000+', label: 'Deliveries Completed', icon: Package },
  { value: '3,200+', label: 'Verified Drivers', icon: Users },
  { value: '4.8/5', label: 'Customer Rating', icon: Star },
  { value: '36 States', label: 'Coverage Across Nigeria', icon: Globe },
]

const HOW_IT_WORKS = [
  { step: '01', title: 'Book Your Delivery', desc: 'Enter pickup, destination, and cargo details. Our engine calculates a fair minimum price instantly.' },
  { step: '02', title: 'Negotiate Your Rate', desc: 'See offers from multiple verified drivers. Counter-offer or accept — the price is always above the floor.' },
  { step: '03', title: 'Track in Real-Time', desc: 'Follow your driver on a live map. GPS-verified route. Proof of delivery with photos.' },
]

const FEATURES = [
  {
    icon: Shield,
    title: 'Fraud-Protected Escrow',
    desc: 'Payments held in escrow until delivery confirmed. Your money is safe at every step.',
    color: 'text-blue-600 bg-blue-50',
  },
  {
    icon: TrendingUp,
    title: 'Floor Price Protection',
    desc: 'Algorithmic pricing ensures fair rates. No race-to-zero. Drivers earn, you don\'t overpay.',
    color: 'text-green-600 bg-green-50',
  },
  {
    icon: Navigation,
    title: 'Real Road GPS Tracking',
    desc: 'Live tracking on real road distance — not as-the-crow-flies. Lagos traffic accounted for.',
    color: 'text-orange-600 bg-orange-50',
  },
  {
    icon: DollarSign,
    title: 'Multiple Payment Options',
    desc: 'Wallet, card, bank transfer, USSD. Paystack-powered. PCI compliant.',
    color: 'text-purple-600 bg-purple-50',
  },
  {
    icon: Zap,
    title: 'Instant Matching',
    desc: 'Nearby verified drivers see your job in seconds. Average driver response under 90 seconds.',
    color: 'text-yellow-600 bg-yellow-50',
  },
  {
    icon: BarChart3,
    title: 'Business Analytics',
    desc: 'Fleet owners and businesses get delivery insights, spend tracking, and route optimization.',
    color: 'text-indigo-600 bg-indigo-50',
  },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 gradient-brand rounded-lg flex items-center justify-center">
                <Truck className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-bold text-slate-900 tracking-tight">
                SURF <span className="text-primary-600">LOGISTICS</span>
              </span>
            </div>

            <div className="hidden md:flex items-center gap-8">
              {['Features', 'How it Works', 'Pricing', 'For Drivers', 'For Business'].map((item) => (
                <a key={item} href="#" className="text-sm font-medium text-slate-600 hover:text-primary-600 transition-colors">
                  {item}
                </a>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <Link href="/auth/login" className="btn-ghost text-sm hidden sm:flex">
                Sign in
              </Link>
              <Link href="/auth/register" className="btn-primary text-sm">
                Get Started <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="gradient-hero pt-24 pb-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '32px 32px' }} />

        <div className="max-w-7xl mx-auto relative">
          <motion.div
            initial="hidden"
            animate="show"
            variants={stagger}
            className="text-center max-w-4xl mx-auto"
          >
            <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/10 rounded-full text-white/80 text-sm font-medium mb-6 border border-white/20">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              Now operating across Lagos & nationwide freight
            </motion.div>

            <motion.h1 variants={fadeUp} className="text-4xl sm:text-5xl lg:text-7xl font-extrabold text-white leading-tight text-balance mb-6">
              Move Anything.{' '}
              <span className="text-accent-400">Anywhere.</span>
              <br />
              <span className="text-3xl sm:text-4xl lg:text-5xl text-white/70 font-semibold">
                On Your Terms.
              </span>
            </motion.h1>

            <motion.p variants={fadeUp} className="text-lg sm:text-xl text-white/70 max-w-2xl mx-auto mb-10 leading-relaxed">
              Nigeria's first negotiated freight marketplace. Bike dispatch, van delivery, truck logistics —
              algorithmically priced, human-negotiated. Fair for everyone.
            </motion.p>

            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/auth/register" className="btn-accent text-base px-8 py-3.5 w-full sm:w-auto">
                Book a Delivery <ArrowRight className="w-5 h-5" />
              </Link>
              <Link href="/auth/register?as=driver" className="btn text-base px-8 py-3.5 w-full sm:w-auto bg-white/10 text-white border border-white/20 hover:bg-white/20">
                I'm a Driver
              </Link>
            </motion.div>

            {/* Quick stats */}
            <motion.div variants={fadeUp} className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-4">
              {STATS.map((stat) => (
                <div key={stat.label} className="bg-white/10 rounded-xl p-4 border border-white/10 text-center">
                  <stat.icon className="w-5 h-5 text-accent-400 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-white">{stat.value}</div>
                  <div className="text-xs text-white/60 mt-0.5">{stat.label}</div>
                </div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Delivery Types */}
      <section className="py-16 px-4 bg-surface-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-3">Every type of delivery, covered</h2>
            <p className="text-slate-500 max-w-xl mx-auto">From the corner store to cross-country freight — one platform handles it all.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {DELIVERY_TYPES.map((type, i) => (
              <motion.div
                key={type.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
                className="card p-6 hover:shadow-elevated transition-shadow duration-200 cursor-pointer group"
              >
                <div className={`w-12 h-12 rounded-xl ${type.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <type.icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-1">{type.label}</h3>
                <p className="text-sm text-slate-500">{type.desc}</p>
                <div className="flex items-center gap-1.5 mt-4 text-primary-600 text-sm font-medium">
                  Book now <ChevronRight className="w-4 h-4" />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-3">How SURF works</h2>
            <p className="text-slate-500">Three steps to get anything moved — anywhere in Nigeria.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Connecting line */}
            <div className="hidden md:block absolute top-8 left-1/3 right-1/3 h-0.5 bg-gradient-to-r from-primary-200 via-primary-400 to-primary-200" />

            {HOW_IT_WORKS.map((step, i) => (
              <motion.div
                key={step.step}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.15 }}
                viewport={{ once: true }}
                className="text-center px-4"
              >
                <div className="w-16 h-16 rounded-2xl gradient-brand flex items-center justify-center mx-auto mb-5 shadow-lg">
                  <span className="text-white font-bold text-lg">{step.step}</span>
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">{step.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16 px-4 bg-surface-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-3">Built for African logistics realities</h2>
            <p className="text-slate-500 max-w-xl mx-auto">
              Poor networks, Lagos traffic, trust gaps, fraud — we've engineered for all of it.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                viewport={{ once: true }}
                className="card p-6 hover:shadow-elevated transition-shadow"
              >
                <div className={`w-10 h-10 rounded-xl ${feature.color} flex items-center justify-center mb-4`}>
                  <feature.icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-slate-900 mb-2">{feature.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Negotiation Showcase */}
      <section className="py-16 px-4 bg-white overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary-50 rounded-full text-primary-700 text-sm font-medium mb-5">
                <Zap className="w-4 h-4" /> Negotiation Engine
              </div>
              <h2 className="text-3xl font-bold text-slate-900 mb-4">
                inDrive-style negotiation.<br />
                <span className="text-primary-600">With a fair floor.</span>
              </h2>
              <p className="text-slate-500 leading-relaxed mb-6">
                Our algorithm calculates the minimum viable price for every delivery — based on real distance,
                cargo weight, vehicle type, and real-time traffic. Drivers negotiate above that floor. You pick the best offer.
              </p>
              <ul className="space-y-3">
                {[
                  'No race-to-zero pricing',
                  'Multiple drivers compete for your job',
                  'Counter-offer in real-time',
                  'Price locks instantly when you accept',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-3 text-sm text-slate-700">
                    <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Negotiation UI Mockup */}
            <motion.div
              initial={{ opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="relative"
            >
              <div className="card p-6 max-w-sm mx-auto shadow-elevated">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <p className="text-xs text-slate-400 uppercase tracking-wide">Floor price</p>
                    <p className="text-2xl font-bold text-slate-900">₦4,500</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400 uppercase tracking-wide">Your job</p>
                    <p className="text-sm font-medium text-slate-600">Ikeja → VI</p>
                  </div>
                </div>

                <div className="space-y-3 mb-5">
                  {[
                    { name: 'Emeka O.', trips: 342, offer: '₦5,000', time: '2 min ago', badge: 'Lowest', badgeColor: 'bg-green-100 text-green-700' },
                    { name: 'Tunde A.', trips: 180, offer: '₦5,500', time: '4 min ago', badge: '4.9★', badgeColor: 'bg-blue-100 text-blue-700' },
                    { name: 'Chukwuma I.', trips: 520, offer: '₦5,200', time: '5 min ago', badge: '5yr Driver', badgeColor: 'bg-purple-100 text-purple-700' },
                  ].map((offer) => (
                    <div key={offer.name} className="flex items-center justify-between p-3 rounded-lg bg-surface-50 border border-surface-200">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center text-sm font-semibold text-primary-700">
                          {offer.name[0]}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-900">{offer.name}</p>
                          <p className="text-xs text-slate-400">{offer.trips} trips · {offer.time}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-slate-900">{offer.offer}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${offer.badgeColor}`}>{offer.badge}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <button className="btn-primary w-full text-sm">
                  Accept Best Offer (₦5,000)
                </button>
                <button className="btn-ghost w-full text-sm mt-2">
                  Counter Offer
                </button>
              </div>

              {/* Decorative elements */}
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-accent-500/10 rounded-full blur-2xl" />
              <div className="absolute -bottom-4 -left-4 w-32 h-32 bg-primary-500/10 rounded-full blur-2xl" />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Driver CTA */}
      <section className="py-16 px-4 gradient-brand">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Are you a driver or fleet owner?</h2>
          <p className="text-white/70 mb-8 max-w-xl mx-auto">
            Earn more with transparent pricing. No dispatch company middleman. Direct access to customers across Lagos and Nigeria.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/auth/register?as=driver" className="btn bg-white text-primary-700 hover:bg-white/90 text-base px-8 py-3.5">
              Register as Driver
            </Link>
            <Link href="/auth/register?as=fleet" className="btn bg-white/10 text-white border border-white/20 hover:bg-white/20 text-base px-8 py-3.5">
              I Have a Fleet
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 gradient-brand rounded-lg flex items-center justify-center">
                  <Truck className="w-3.5 h-3.5 text-white" />
                </div>
                <span className="font-bold">SURF LOGISTICS</span>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed">
                Africa's freight infrastructure. Built for Lagos. Built to scale.
              </p>
            </div>
            {[
              { title: 'Platform', links: ['Book Delivery', 'Track Order', 'Pricing', 'Driver App'] },
              { title: 'Business', links: ['Enterprise', 'Fleet Management', 'API Access', 'Webhooks'] },
              { title: 'Support', links: ['Help Center', 'Contact Us', 'Safety', 'Terms & Privacy'] },
            ].map((col) => (
              <div key={col.title}>
                <h4 className="text-sm font-semibold mb-4 text-slate-300">{col.title}</h4>
                <ul className="space-y-2">
                  {col.links.map((link) => (
                    <li key={link}>
                      <a href="#" className="text-sm text-slate-400 hover:text-white transition-colors">{link}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-800 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-slate-500">© 2024 SURF LOGISTICS. Lagos, Nigeria. All rights reserved.</p>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Shield className="w-3.5 h-3.5" />
              PCI-DSS Compliant · Paystack Secured · Nigerian Data Protection Regulation (NDPR)
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
