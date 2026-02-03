import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

export async function POST(request: NextRequest) {
  if (!supabaseServiceKey) {
    return NextResponse.json({ error: 'Server not configured' }, { status: 500 })
  }

  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const listId = formData.get('listId') as string | null

    if (!file || !listId) {
      return NextResponse.json(
        { error: 'file and listId are required' },
        { status: 400 }
      )
    }

    const text = await file.text()
    const lines = text.split(/\r?\n/).filter((line) => line.trim())
    if (lines.length < 2) {
      return NextResponse.json(
        { error: 'CSV must have a header row and at least one data row' },
        { status: 400 }
      )
    }

    const header = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/\s+/g, '_'))
    const rows = lines.slice(1).map((line) => {
      const values: string[] = []
      let current = ''
      let inQuotes = false
      for (let i = 0; i < line.length; i++) {
        const c = line[i]
        if (c === '"') {
          inQuotes = !inQuotes
        } else if ((c === ',' && !inQuotes) || (c === '\n' && !inQuotes)) {
          values.push(current.trim())
          current = ''
        } else {
          current += c
        }
      }
      values.push(current.trim())
      return values
    })

    const nameIdx = header.findIndex((h) => /name|full_name|contact/.test(h))
    const phoneIdx = header.findIndex((h) => /phone|mobile|tel|number/.test(h))
    const emailIdx = header.findIndex((h) => /email|e-mail/.test(h))
    const nicheIdx = header.findIndex((h) => /niche|category|type/.test(h))

    const columnMap = {
      name: nameIdx >= 0 ? header[nameIdx] : header[0] ?? 'name',
      phone: phoneIdx >= 0 ? header[phoneIdx] : header[1] ?? 'phone',
      email: emailIdx >= 0 ? header[emailIdx] : null,
      niche: nicheIdx >= 0 ? header[nicheIdx] : null,
    }

    const leads = rows.map((values) => {
      const get = (key: string | null) => {
        if (!key) return null
        const i = header.indexOf(key)
        return i >= 0 && values[i] !== undefined ? values[i].replace(/^"|"$/g, '') : null
      }
      const name = get(columnMap.name) || 'Unknown'
      const phone = get(columnMap.phone) || ''
      if (!phone) return null
      return {
        list_id: listId,
        name,
        phone,
        email: get(columnMap.email) || null,
        niche: get(columnMap.niche) || null,
        status: 'new',
      }
    }).filter(Boolean) as { list_id: string; name: string; phone: string; email: string | null; niche: string | null; status: string }[]

    const supabase = createClient(supabaseUrl, supabaseServiceKey)
    const { data, error } = await supabase.from('leads').insert(leads).select('id')

    if (error) {
      console.error('CSV upload error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const { data: list } = await supabase.from('lead_lists').select('total_count').eq('id', listId).single()
    const prevCount = (list?.total_count as number) ?? 0
    await supabase
      .from('lead_lists')
      .update({ total_count: prevCount + leads.length, csv_column_map: columnMap })
      .eq('id', listId)

    return NextResponse.json({
      ok: true,
      count: data?.length ?? leads.length,
      columnMap,
    })
  } catch (err) {
    console.error('upload-csv error:', err)
    return NextResponse.json({ error: 'Failed to parse CSV' }, { status: 500 })
  }
}
