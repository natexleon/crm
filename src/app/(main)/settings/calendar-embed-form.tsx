'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function CalendarEmbedForm() {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'calendar_embed_url')
      .single()
      .then(({ data }) => {
        const v = (data?.value as { url?: string })?.url
        if (v) setUrl(v)
      })
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setSaved(false)
    const supabase = createClient()
    await supabase.from('app_settings').upsert(
      {
        key: 'calendar_embed_url',
        value: { url: url.trim() },
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    )
    setLoading(false)
    setSaved(true)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="calendar_embed_url">Calendar embed URL</Label>
        <Input
          id="calendar_embed_url"
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://cal.com/your-link or Calendly/Google Calendar embed URL"
          className="mt-1"
        />
        <p className="mt-1 text-xs text-zinc-500">
          Paste the embed URL from Cal.com, Calendly, or Google Calendar. It will show on the Meetings page.
        </p>
      </div>
      <Button type="submit" disabled={loading}>
        {loading ? 'Saving...' : 'Save'}
      </Button>
      {saved && <span className="ml-2 text-sm text-amber-500">Saved.</span>}
    </form>
  )
}
