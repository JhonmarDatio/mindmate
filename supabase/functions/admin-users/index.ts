// MindMate superadmin account management.
// Deleting needs the service role (to remove the auth.users row too),
// so it cannot be done from the browser.
//
// POST { action: 'delete', userId }

import { adminClient, corsHeaders, getCaller, json } from '../_shared/common.ts'

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  try {
    const caller = await getCaller(request)
    if (!caller) return json({ error: 'Unauthorized' }, 401)
    if (caller.role !== 'superadmin') return json({ error: 'Forbidden' }, 403)

    const { action, userId } = await request.json().catch(() => ({}))
    if (typeof userId !== 'string' || !userId) return json({ error: 'userId is required' }, 400)

    if (action === 'delete') {
      if (userId === caller.user.id) {
        return json({ error: 'You cannot delete your own account.' }, 400)
      }

      // Deleting the auth user cascades to profiles, assessments, mood logs and chats.
      const { error } = await adminClient().auth.admin.deleteUser(userId)
      if (error) return json({ error: error.message }, 400)
      return json({ success: true })
    }

    return json({ error: 'Unknown action' }, 400)
  } catch (error) {
    console.error('admin-users error:', error)
    return json({ error: 'Failed to process request' }, 500)
  }
})
