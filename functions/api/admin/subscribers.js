// functions/api/admin/subscribers.js
import { requireAdmin } from '../_auth.js'
import { isUuid } from '../_email.js'

const CORS = {
  'Access-Control-Allow-Origin': 'https://qa-lens.com',
  'Access-Control-Allow-Methods': 'GET, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS })
}

export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env)
  if (denied) return denied

  const res = await fetch(
    `${env.SUPABASE_URL}/rest/v1/email_subscribers?select=id,email,confirmed,created_at&order=created_at.desc`,
    {
      headers: {
        'apikey': env.SUPABASE_SERVICE_KEY,
        'Authorization': `Bearer ${env.SUPABASE_SERVICE_KEY}`,
      },
    }
  )
  if (!res.ok) return json({ error: 'Failed to fetch subscribers' }, 500)
  const data = await res.json()
  return json(data)
}

export async function onRequestDelete({ request, env }) {
  const denied = await requireAdmin(request, env)
  if (denied) return denied

  let id
  try {
    ;({ id } = await request.json())
  } catch {
    return json({ error: 'Invalid JSON body' }, 400)
  }
  if (!isUuid(id)) return json({ error: 'Invalid id' }, 400)

  const res = await fetch(
    `${env.SUPABASE_URL}/rest/v1/email_subscribers?id=eq.${id}`,
    {
      method: 'DELETE',
      headers: {
        'apikey': env.SUPABASE_SERVICE_KEY,
        'Authorization': `Bearer ${env.SUPABASE_SERVICE_KEY}`,
        'Prefer': 'return=representation',
      },
    }
  )
  if (!res.ok) return json({ error: 'Failed to delete subscriber' }, 500)
  const deleted = await res.json()
  if (!Array.isArray(deleted) || deleted.length === 0) return json({ error: 'Subscriber not found' }, 404)
  return json({ deleted: deleted.length })
}
