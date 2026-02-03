import { createClient } from '@/lib/supabase/server'
import { MeetingsTable } from './meetings-table'
import { MeetingsCalendarEmbed } from './meetings-calendar-embed'

export default async function MeetingsPage() {
  const supabase = await createClient()
  
  const [{ data: meetings }, { data: calendarSetting }] = await Promise.all([
    supabase
      .from('meetings')
      .select('*, lead:leads(name, phone)')
      .order('scheduled_at', { ascending: true }),
    supabase.from('app_settings').select('value').eq('key', 'calendar_embed_url').single(),
  ])

  const embedUrl = (calendarSetting?.value as { url?: string })?.url ?? ''

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-zinc-100">Meetings</h1>
      {embedUrl ? (
        <MeetingsCalendarEmbed embedUrl={embedUrl} />
      ) : (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 text-center text-zinc-400">
          <p>Set a calendar embed URL in Settings (Cal.com, Calendly, or Google Calendar) to show the calendar here.</p>
        </div>
      )}
      <h2 className="text-lg font-semibold text-zinc-100">Scheduled meetings</h2>
      <MeetingsTable initialMeetings={meetings ?? []} />
    </div>
  )
}
