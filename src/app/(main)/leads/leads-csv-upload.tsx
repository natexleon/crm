'use client'

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog'
import { Upload } from 'lucide-react'

interface LeadsCsvUploadProps {
  leadLists: { id: string; name: string }[]
}

export function LeadsCsvUpload({ leadLists }: LeadsCsvUploadProps) {
  const [open, setOpen] = useState(false)
  const [listId, setListId] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ count: number; columnMap?: Record<string, string | null> } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault()
    if (!file || !listId) return
    setLoading(true)
    setResult(null)
    const form = new FormData()
    form.append('file', file)
    form.append('listId', listId)
    try {
      const res = await fetch('/api/leads/upload-csv', {
        method: 'POST',
        body: form,
      })
      const data = await res.json()
      if (res.ok) {
        setResult({ count: data.count, columnMap: data.columnMap })
        setFile(null)
        setListId('')
        if (inputRef.current) inputRef.current.value = ''
        window.dispatchEvent(new CustomEvent('leads-refresh'))
      } else {
        setResult({ count: 0 })
      }
    } catch {
      setResult({ count: 0 })
    }
    setLoading(false)
  }

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Upload className="mr-2 h-4 w-4" />
        Upload CSV
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogClose onClick={() => setOpen(false)} />
          <DialogHeader>
            <DialogTitle>Upload Leads CSV</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpload} className="space-y-4">
            <div>
              <Label htmlFor="listId">Lead List *</Label>
              <select
                id="listId"
                value={listId}
                onChange={(e) => setListId(e.target.value)}
                required
                className="mt-1 flex h-10 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-100"
              >
                <option value="">Select a list...</option>
                {leadLists.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="file">CSV File *</Label>
              <input
                ref={inputRef}
                id="file"
                type="file"
                accept=".csv"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="mt-1 block w-full text-sm text-zinc-400 file:mr-4 file:rounded-lg file:border-0 file:bg-amber-600 file:px-4 file:py-2 file:text-white"
              />
              <p className="mt-1 text-xs text-zinc-500">
                Headers like name, phone, email, niche are auto-detected. First row = headers.
              </p>
            </div>
            {result && (
              <div className="rounded-lg bg-zinc-800 p-3 text-sm text-zinc-300">
                {result.count > 0 ? (
                  <>
                    <p className="font-medium text-amber-500">Imported {result.count} leads.</p>
                    {result.columnMap && (
                      <p className="mt-1 text-zinc-500">
                        Mapped: name, phone{result.columnMap.email ? ', email' : ''}{result.columnMap.niche ? ', niche' : ''}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-red-400">Upload failed. Check CSV format and try again.</p>
                )}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Close</Button>
              <Button type="submit" disabled={loading || !file || !listId}>
                {loading ? 'Uploading...' : 'Upload'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
