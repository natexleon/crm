import { createClient } from '@/lib/supabase/server'
import { HandCoins, UserPlus, Calendar } from 'lucide-react'

export async function CloserDashboard() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [
    { count: dealsCount },
    { count: leadsCount },
    { count: meetingsCount },
  ] = await Promise.all([
    supabase.from('deals').select('*', { count: 'exact', head: true }).eq('closer_id', user?.id ?? ''),
    supabase.from('leads').select('*', { count: 'exact', head: true }),
    supabase.from('meetings').select('*', { count: 'exact', head: true }).eq('closer_id', user?.id ?? ''),
  ])

  const stats = [
    { label: 'My Deals', value: dealsCount ?? 0, icon: HandCoins },
    { label: 'Total Leads', value: leadsCount ?? 0, icon: UserPlus },
    { label: 'My Meetings', value: meetingsCount ?? 0, icon: Calendar },
  ]

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-white/[0.06] bg-zinc-900/40 backdrop-blur-xl p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-zinc-400">{stat.label}</p>
                  <p className="text-2xl font-bold text-zinc-100">{stat.value}</p>
                </div>
                <Icon className="h-8 w-8 text-amber-500" />
              </div>
            </div>
          )
        })}
      </div>
      <div className="rounded-2xl border border-white/[0.06] bg-zinc-900/40 backdrop-blur-xl p-6">
        <h2 className="text-lg font-semibold text-zinc-100 mb-4">Quick Access</h2>
        <p className="text-sm text-zinc-400">
          Navigate to Deals, Leads, Meetings, or Clients from the sidebar.
        </p>
      </div>
    </div>
  )
}
