import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// Admin UI color constants — change these to update admin editing colors
const ADMIN_BG = '#f9f9f6'
const ADMIN_BG_ALT = '#26e815'
const ADMIN_TEXT = '#000'
const ADMIN_EMAIL = 'mdabdullah2002111@gmail.com'
// Supabase storage buckets (set VITE_SUPABASE_BUCKET in env or dashboard)
const SUPABASE_BUCKET = import.meta.env.VITE_SUPABASE_BUCKET || 'project-images'
const WRITEUPS_BUCKET = 'writeups' // Separate bucket for writeup PDFs
const PROJECT_STATUS_PRESETS = ['DEPLOYED', 'NOT DEPLOYED', 'IN PROGRESS', 'SOURCE CODE', 'ANDROID APP']

function errorMessage(error, fallback) {
  const usable = value => typeof value === 'string' && value.trim() && value.trim() !== '{}'
  if (usable(error)) return error
  if (usable(error?.message)) return error.message
  if (usable(error?.msg)) return error.msg
  return fallback
}

// ─── Auth Shell ────────────────────────────────────────────────────────────────
export default function Admin() {
  const [session, setSession] = useState(null)
  const [sessionLoaded, setSessionLoaded] = useState(false)
  const [email, setEmail] = useState(ADMIN_EMAIL)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [passwordRecovery, setPasswordRecovery] = useState(false)
  const [msg, setMsg] = useState('')
  const [adminChecked, setAdminChecked] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    const applySession = (nextSession, resetAccessCheck = true) => {
      setSession(nextSession)
      setSessionLoaded(true)
      if (resetAccessCheck) {
        setAdminChecked(false)
        setIsAdmin(false)
      }
    }

    supabase.auth.getSession().then(({ data: { session } }) => applySession(session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, s) => {
      setPasswordRecovery(event === 'PASSWORD_RECOVERY')
      applySession(s, event !== 'TOKEN_REFRESHED')
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) {
      queueMicrotask(() => setAdminChecked(true))
      return undefined
    }

    let active = true
    supabase.rpc('is_admin').then(({ data, error }) => {
      if (!active) return
      if (error) {
        setMsg(errorMessage(error, 'Unable to verify admin access.'))
        setIsAdmin(false)
      } else {
        setIsAdmin(data === true)
      }
      setAdminChecked(true)
    })

    return () => { active = false }
  }, [session])

  const login = async (e) => {
    e.preventDefault()
    setMsg('')
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
    if (error) setMsg(errorMessage(error, 'Login failed. Check your email and password.'))
    else setMsg('Logged in!')
    setLoading(false)
  }

  const updatePassword = async (newPassword) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) return error
    setPasswordRecovery(false)
    await supabase.auth.signOut()
    return null
  }

  if (!sessionLoaded) {
    return (
      <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:'var(--bg)',color:'var(--text-primary)',fontFamily:'var(--mono)'}}>
        <div style={{fontSize:'13px',letterSpacing:'0.08em',textTransform:'uppercase',color:'var(--text-dim)'}}>Checking session…</div>
      </div>
    )
  }

  if (passwordRecovery && session) {
    return <PasswordResetForm onSubmit={updatePassword} />
  }

  if (!session) {
    return (
      <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:'var(--bg)'}}>
        <form onSubmit={login} style={{width:'340px',border:'1px solid var(--line)',padding:'48px',background:'var(--bg-alt)'}}>
          <h2 style={{marginBottom:'8px',fontSize:'18px',textTransform:'uppercase',letterSpacing:'0.06em'}}>Admin Login</h2>
          <p style={{fontSize:'12px',color:'var(--text-faint)',marginBottom:'32px'}}>Portfolio CMS</p>
          <input type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)}
            style={{width:'100%',padding:'12px',marginBottom:'12px',background:'var(--bg)',border:'1px solid var(--line)',color:'var(--text-primary)',fontFamily:'var(--mono)',fontSize:'13px'}} required />
          <div style={{position:'relative',marginBottom:'24px'}}>
            <input type={showPassword ? 'text' : 'password'} placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)}
              style={{width:'100%',padding:'12px 42px 12px 12px',background:'var(--bg)',border:'1px solid var(--line)',color:'var(--text-primary)',fontFamily:'var(--mono)',fontSize:'13px'}} required />
            <button type="button" onClick={() => setShowPassword(value => !value)}
              aria-label={showPassword ? 'Hide password' : 'Show password'} title={showPassword ? 'Hide password' : 'Show password'}
              style={{position:'absolute',top:'50%',right:'10px',transform:'translateY(-50%)',padding:'4px',border:'none',background:'transparent',color:'var(--text-dim)',fontSize:'16px',lineHeight:1,cursor:'pointer'}}>
              {showPassword ? '◉' : '◌'}
            </button>
          </div>
          <button type="submit" disabled={loading}
            style={{width:'100%',padding:'13px',background:'var(--accent-blue)',color:'#000',border:'none',fontFamily:'var(--mono)',fontSize:'12px',fontWeight:'700',letterSpacing:'0.06em',cursor:'pointer',textTransform:'uppercase'}}>
            {loading ? 'Loading...' : 'Login'}
          </button>
          {msg && <div style={{marginTop:'12px',fontSize:'11px',color:'#ff4444'}}>{msg}</div>}
        </form>
      </div>
    )
  }

  if (!adminChecked) {
    return (
      <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:'var(--bg)',color:'var(--text-primary)',fontFamily:'var(--mono)'}}>
        <div style={{fontSize:'13px',letterSpacing:'0.08em',textTransform:'uppercase',color:'var(--text-dim)'}}>Checking access…</div>
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:'var(--bg)',color:'var(--text-primary)',fontFamily:'var(--mono)'}}>
        <div style={{textAlign:'center'}}>
          <h2 style={{fontSize:'18px',marginBottom:'12px'}}>Admin access required</h2>
          <p style={{fontSize:'12px',color:'var(--text-dim)',marginBottom:'20px'}}>This account is not authorized to manage the portfolio.</p>
          <button onClick={() => supabase.auth.signOut()} style={{padding:'10px 16px',border:'none',background:'var(--accent-blue)',color:'#000',fontFamily:'var(--mono)',fontSize:'11px',fontWeight:'700',cursor:'pointer'}}>LOG OUT</button>
        </div>
      </div>
    )
  }

  return <AdminDashboard logout={() => supabase.auth.signOut()} />
}

function PasswordResetForm({ onSubmit }) {
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setMessage('')
    if (newPassword.length < 8) {
      setMessage('Password must be at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setMessage('Passwords do not match.')
      return
    }

    setLoading(true)
    const error = await onSubmit(newPassword)
    setMessage(error ? error.message : 'Password updated. You can now log in.')
    setLoading(false)
  }

  return (
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:'var(--bg)'}}>
      <form onSubmit={submit} style={{width:'340px',border:'1px solid var(--line)',padding:'48px',background:'var(--bg-alt)'}}>
        <h2 style={{marginBottom:'8px',fontSize:'18px',textTransform:'uppercase',letterSpacing:'0.06em'}}>Set New Password</h2>
        <p style={{fontSize:'12px',color:'var(--text-faint)',marginBottom:'32px'}}>Choose a new password for your admin account.</p>
        <input type="password" placeholder="New password" value={newPassword} onChange={event => setNewPassword(event.target.value)} style={{width:'100%',padding:'12px',marginBottom:'12px',background:'var(--bg)',border:'1px solid var(--line)',color:'var(--text-primary)',fontFamily:'var(--mono)',fontSize:'13px'}} required />
        <input type="password" placeholder="Confirm password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} style={{width:'100%',padding:'12px',marginBottom:'24px',background:'var(--bg)',border:'1px solid var(--line)',color:'var(--text-primary)',fontFamily:'var(--mono)',fontSize:'13px'}} required />
        <button type="submit" disabled={loading} style={{width:'100%',padding:'13px',background:'var(--accent-blue)',color:'#000',border:'none',fontFamily:'var(--mono)',fontSize:'12px',fontWeight:'700',letterSpacing:'0.06em',cursor:'pointer',textTransform:'uppercase'}}>
          {loading ? 'Updating...' : 'Update Password'}
        </button>
        {message && <div style={{marginTop:'12px',fontSize:'11px',color:'var(--text-dim)'}}>{message}</div>}
      </form>
    </div>
  )
}

// ─── ListEditor (moved outside AdminDashboard so it isn't recreated on every render) ──
function ListEditor({ contentKey, content, sc, label = 'Item' }) {
  const raw = content[contentKey] || ''
  const items = typeof raw === 'string' ? raw.split('\n').filter(l => l.trim()) : Array.isArray(raw) ? raw : []
  const [local, setLocal] = useState(items)

  return (
    <div style={{border:'1px solid var(--line)',padding:'12px',marginBottom:'16px',background:'rgba(255,255,255,0.01)'}}>
      <div style={{display:'flex',flexDirection:'column',gap:'8px'}}>
        {/* List of bullet points - displayed vertically */}
        <div style={{display:'flex',flexDirection:'column',gap:'12px'}}>
          {local.map((it, idx) => (
            <div key={idx} style={{display:'flex',gap:'8px',alignItems:'center'}}>
              <div style={{width:18,textAlign:'center',color:'var(--accent-blue)',fontWeight:700,fontSize:'16px',flexShrink:0}}>•</div>
              <input value={it} onChange={e => setLocal(l => l.map((x,i) => i===idx ? e.target.value : x))} style={{padding:'8px',flex:1,background:ADMIN_BG,color:ADMIN_TEXT,border:'1px solid rgba(0,0,0,0.12)',fontFamily:'var(--mono)',fontSize:'13px'}} placeholder={`${label} ${idx + 1}`} />
              <button onClick={() => {
                if (!window.confirm(`Remove this ${label.toLowerCase()}?`)) return
                const next = local.filter((_,i) => i!==idx)
                setLocal(next)
                sc(contentKey, next.join('\n'))
              }} style={{padding:'6px 10px',cursor:'pointer',background:'var(--accent-blue)',color:ADMIN_TEXT,border:'none',fontSize:'11px',fontWeight:'700',flexShrink:0}}>Remove</button>
            </div>
          ))}
          {local.length === 0 && (
            <div style={{padding:'20px',textAlign:'center',color:'var(--text-faint)',fontSize:'12px'}}>
              No {label.toLowerCase()}s yet. Click "+ Add {label}" to get started.
            </div>
          )}
        </div>
        {/* Action buttons */}
        <div style={{display:'flex',gap:'8px',marginTop:'8px'}}>
          <button onClick={() => setLocal(l => [...l, ''])} style={{padding:'8px 12px',cursor:'pointer',background:'var(--accent-blue)',color:ADMIN_TEXT,border:'none',fontSize:'12px',fontWeight:'700'}}>+ Add {label}</button>
          <button onClick={() => sc(contentKey, local.join('\n'))} style={{padding:'8px 12px',background:'var(--accent-blue)',cursor:'pointer',color:ADMIN_TEXT,border:'none',fontSize:'12px',fontWeight:'700'}}>Save All</button>
        </div>
        <div style={{fontSize:'11px',color:'var(--text-faint)'}}>Hint: Add multiple {label.toLowerCase()}s and press "Save All" to persist all changes.</div>
      </div>
    </div>
  )
}

// ─── Dashboard ─────────────────────────────────────────────────────────────────
function AdminDashboard({ logout }) {
  const [content, setContent]           = useState({})
  const [skills, setSkills]             = useState([])
  const [, setAchievements]             = useState([])
  const [projects, setProjects]         = useState([])
  const [msg, setMsg]                   = useState('')
  const [activeSection, setActiveSection] = useState(() => {
    try {
      return window.localStorage.getItem('admin-active-section') || 'header'
    } catch {
      return 'header'
    }
  })
  const [achTab, setAchTab] = useState('achievements')
  const [experienceCount, setExperienceCount] = useState(3)

  useEffect(() => {
    try {
      window.localStorage.setItem('admin-active-section', activeSection)
    } catch {
      // Ignore storage restrictions; the dashboard still works in memory.
    }
  }, [activeSection])

  const load = async () => {
    try {
      const [cRes, sRes, aRes, prRes] = await Promise.allSettled([
        supabase.from('site_content').select('*'),
        supabase.from('skills').select('*').order('order'),
        supabase.from('achievements').select('*').order('order'),
        supabase.from('projects').select('*').order('order'),
      ])

      if (cRes.status === 'fulfilled' && !cRes.value.error && cRes.value.data) {
        const nextContent = Object.fromEntries(cRes.value.data.map(r => [r.key, r.value]))
        setContent(nextContent)
        try {
          localStorage.setItem('portfolio_site_content', JSON.stringify(nextContent))
        } catch (err) {
          console.debug(err)
        }
        setExperienceCount(nextContent.experience_count !== undefined
          ? Math.max(0, Number(nextContent.experience_count) || 0)
          : 3)
      } else if (cRes.status === 'fulfilled' && cRes.value.error) {
        console.error('Failed to load site_content:', cRes.value.error)
      }

      if (sRes.status === 'fulfilled' && !sRes.value.error && sRes.value.data) {
        setSkills(sRes.value.data)
      }
      if (aRes.status === 'fulfilled' && !aRes.value.error && aRes.value.data) {
        setAchievements(aRes.value.data)
      }
      if (prRes.status === 'fulfilled' && !prRes.value.error && prRes.value.data) {
        setProjects(prRes.value.data)
      }
    } catch (error) {
      console.error('Failed to load admin data:', error)
    }
  }

  useEffect(() => {
    Promise.resolve().then(load)
  }, [])

  const toast = (err) => {
    if (err) setMsg('Error: ' + err.message)
    else { setMsg('✓ Saved'); setTimeout(() => setMsg(''), 2000) }
  }

  // site_content upsert or delete with instant cross-tab sync
  const sc = async (key, value) => {
    setContent(c => {
      const next = { ...c }
      if (value === '' || value === null) {
        delete next[key]
      } else {
        next[key] = value
      }
      try {
        localStorage.setItem('portfolio_site_content', JSON.stringify(next))
        if (typeof BroadcastChannel !== 'undefined') {
          const bc = new BroadcastChannel('portfolio_sync_channel')
          bc.postMessage({ key, value, content: next })
          bc.close()
        }
      } catch (err) {
        console.debug(err)
      }
      return next
    })

    let error
    if (value === '') {
      const res = await supabase.from('site_content').delete().eq('key', key)
      error = res.error
    } else {
      const res = await supabase
        .from('site_content')
        .upsert({ key, value, updated_at: new Date().toISOString() })
      error = res.error
    }
    toast(error)
  }

  const removeExperience = async (number) => {
    if (!window.confirm(`Remove experience ${String(number).padStart(2, '0')}?`)) return

    const nextCount = experienceCount - 1
    const experienceFields = ['period', 'company', 'role', 'description']
    const keysToDelete = []
    const nextContent = { ...content }

    for (let sourceNumber = number; sourceNumber <= experienceCount; sourceNumber += 1) {
      experienceFields.forEach(field => {
        keysToDelete.push(`experience_${sourceNumber}_${field}`)
        delete nextContent[`experience_${sourceNumber}_${field}`]
      })
    }
    keysToDelete.push('experience_count')
    delete nextContent.experience_count

    for (let targetNumber = number; targetNumber <= nextCount; targetNumber += 1) {
      const sourceNumber = targetNumber + 1
      experienceFields.forEach(field => {
        const sourceKey = `experience_${sourceNumber}_${field}`
        const targetKey = `experience_${targetNumber}_${field}`
        if (content[sourceKey] !== undefined && content[sourceKey] !== '') {
          nextContent[targetKey] = content[sourceKey]
        } else {
          delete nextContent[targetKey]
        }
      })
    }
    nextContent.experience_count = String(nextCount)

    const { error: deleteError } = await supabase
      .from('site_content')
      .delete()
      .in('key', keysToDelete)
    if (deleteError) {
      toast(deleteError)
      return
    }

    const updates = [{ key: 'experience_count', value: String(nextCount), updated_at: new Date().toISOString() }]
    for (let numberToSave = 1; numberToSave <= nextCount; numberToSave += 1) {
      experienceFields.forEach(field => {
        const key = `experience_${numberToSave}_${field}`
        if (nextContent[key] !== undefined) {
          updates.push({ key, value: nextContent[key], updated_at: new Date().toISOString() })
        }
      })
    }

    const { error: updateError } = await supabase.from('site_content').upsert(updates)
    if (updateError) {
      toast(updateError)
      return
    }

    setContent(nextContent)
    setExperienceCount(Math.max(0, nextCount))
    toast(null)
  }

  // generic table row update
  const updateRow = async (table, rows, setRows, id, field, raw) => {
    // For tags: convert to array only when the existing row stores tags as an array
    let value = raw
    if (field === 'tags') {
      const existing = rows.find(r => r.id === id)
      const existingIsArray = existing && Array.isArray(existing.tags)
      if (existingIsArray) {
        value = typeof raw === 'string' ? raw.split(',').map(t => t.trim()).filter(Boolean) : (Array.isArray(raw) ? raw : [])
      } else {
        // keep raw string (or whatever was passed) when DB expects a string
        value = raw
      }
    }
    const updated = rows.map(r => r.id === id ? { ...r, [field]: value } : r)
    setRows(updated)
    const row = updated.find(r => r.id === id)
    const previous = rows.find(r => r.id === id)
    const { error } = await supabase.from(table).update(row).eq('id', id)
    if (error) {
      setRows(current => current.map(r => r.id === id ? { ...r, [field]: previous?.[field] } : r))
      toast(error)
    } else {
      toast(null)
    }
  }

  // save a field value after editing (used for tags to avoid converting on every keystroke)
  const saveField = async (table, rows, setRows, id, field, raw) => {
    let value = raw
    if (field === 'tags') {
      const existing = rows.find(r => r.id === id)
      const existingIsArray = existing && Array.isArray(existing.tags)
      if (existingIsArray) value = typeof raw === 'string' ? raw.split(',').map(t => t.trim()).filter(Boolean) : (Array.isArray(raw) ? raw : [])
    }
    const updated = rows.map(r => r.id === id ? { ...r, [field]: value, _tags_edit: undefined } : r)
    setRows(updated)
    const row = updated.find(r => r.id === id)
    const previous = rows.find(r => r.id === id)
    const { error } = await supabase.from(table).update(row).eq('id', id)
    if (error) {
      setRows(current => current.map(r => r.id === id ? { ...r, [field]: previous?.[field], _tags_edit: undefined } : r))
      toast(error)
    } else {
      toast(null)
    }
  }

  // save writeups (array of {label,url}). Persists to `writeups` column if existing row has it,
  // otherwise falls back to storing the first writeup in `writeup_label`/`writeup_url`.
  const saveWriteups = async (table, rows, setRows, id, rawArray) => {
    const existing = rows.find(r => r.id === id) || {}
    const existingHasWriteups = Array.isArray(existing.writeups)
    const valueForUpdate = {}
    if (existingHasWriteups) {
      valueForUpdate.writeups = rawArray
    } else {
      // fallback: set first item into legacy fields
      const first = (rawArray && rawArray.length > 0) ? rawArray[0] : { label: '', url: '' }
      valueForUpdate.writeup_label = first.label || ''
      valueForUpdate.writeup_url = first.url || ''
    }
    // update local rows
    const updated = rows.map(r => r.id === id ? { ...r, writeups: rawArray, _writeups_edit: undefined, writeup_label: valueForUpdate.writeup_label ?? r.writeup_label, writeup_url: valueForUpdate.writeup_url ?? r.writeup_url } : r)
    setRows(updated)
    const row = { ...updated.find(r => r.id === id), ...valueForUpdate }
    const { error } = await supabase.from(table).update(row).eq('id', id)
    if (error) {
      setRows(current => current.map(r => r.id === id ? { ...r, ...existing } : r))
      toast(error)
    } else {
      toast(null)
    }
  }

  // save custom links for projects (array of {label,url})
  const saveProjectLinks = async (id, rawArray) => {
    const previous = projects.find(r => r.id === id)
    const updated = projects.map(r => r.id === id ? { ...r, links: rawArray, _links_edit: undefined } : r)
    setProjects(updated)
    const { error } = await supabase.from('projects').update({ links: rawArray }).eq('id', id)
    if (error) {
      setProjects(current => current.map(r => r.id === id ? { ...r, links: previous?.links } : r))
      toast(error)
    } else {
      toast(null)
    }
  }

  // add new row
  const addRow = async (table, defaults) => {
    // attach owner_id from current session when available to satisfy RLS owner policies
    const { data: sessionData } = await supabase.auth.getSession()
    const uid = sessionData?.session?.user?.id
    const payload = uid ? { ...defaults, owner_id: uid } : defaults
    const { error } = await supabase.from(table).insert(payload).select()
    if (error) return toast(error)
    toast(null)
    load()
  }

  // Upload a file to Supabase Storage and return public URL
  const uploadFileToStorage = async (bucket, path, file) => {
    if (!file) return null
    const { error } = await supabase.storage.from(bucket).upload(path, file, {
      cacheControl: '3600',
      contentType: file.type || undefined,
      upsert: true,
    })
    if (error) {
      // Provide clearer guidance when bucket is missing
      if (error.message && error.message.toLowerCase().includes('bucket not found')) {
        throw new Error(`Upload storage is not configured. In Supabase, run the storage setup in complete-setup.sql or create a public '${bucket}' bucket in Storage -> Buckets.`)
      } else {
        throw error
      }
    }
    // get public URL
    const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(path)
    return publicData?.publicUrl || null
  }

  // Extract bucket and storage path from Supabase public URL or relative path
  const parseStorageUrl = (url) => {
    if (!url || typeof url !== 'string') return { bucket: null, path: null }
    try {
      const cleanUrl = url.split('?')[0].split('#')[0]
      // Match /storage/v1/object/{public|sign|authenticated}/{bucket}/{path}
      const match = cleanUrl.match(/\/storage\/v1\/object\/(?:public|sign|authenticated)\/([^/]+)\/(.+)$/)
      if (match) {
        return {
          bucket: match[1],
          path: decodeURIComponent(match[2]),
        }
      }
      // If already a relative storage path (e.g. 'hero/hero_123.jpg')
      if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://') && !cleanUrl.startsWith('/')) {
        return {
          bucket: null,
          path: decodeURIComponent(cleanUrl),
        }
      }
      return { bucket: null, path: null }
    } catch {
      return { bucket: null, path: null }
    }
  }

  // Delete file from Supabase Storage
  const deleteFileFromStorage = async (fallbackBucket, url) => {
    if (!url || typeof url !== 'string') return null
    const { bucket: extractedBucket, path } = parseStorageUrl(url)
    const targetBucket = extractedBucket || fallbackBucket
    if (!targetBucket || !path) {
      console.warn('Could not parse storage path from URL:', url)
      return null
    }

    let { error } = await supabase.storage.from(targetBucket).remove([path])
    // If error and fallbackBucket is different, try fallbackBucket as well
    if (error && fallbackBucket && fallbackBucket !== targetBucket) {
      const fallbackResult = await supabase.storage.from(fallbackBucket).remove([path])
      if (!fallbackResult.error) {
        error = null
      }
    }

    if (error) {
      console.error(`Failed to delete "${path}" from storage bucket "${targetBucket}":`, error)
      return error
    }
    console.log(`Successfully deleted "${path}" from storage bucket "${targetBucket}"`)
    return null
  }

  // handlers for project image file selection and upload
  const handleProjectFileSelect = (projectId, file) => {
    setProjects(rows => rows.map(r => r.id === projectId ? { ...r, _file: file } : r))
  }

  const handleProjectMultipleFilesSelect = (projectId, files) => {
    setProjects(rows => rows.map(r => r.id === projectId ? { ...r, _files: Array.from(files) } : r))
  }

  const uploadProjectImage = async (project) => {
    const file = project._file
    if (!file) return toast(new Error('No file selected'))
    if (!file.type.startsWith('image/')) return toast(new Error('Please select an image file'))
    const filename = file.name.replace(/[^a-z0-9._-]/gi, '') || 'image'
    const path = `projects/${project.id}/${crypto.randomUUID()}_${filename}`
    try {
      const publicUrl = await uploadFileToStorage(SUPABASE_BUCKET, path, file)
      // Delete old image from storage if replacing an existing image
      if (project.image_url) {
        await deleteFileFromStorage(SUPABASE_BUCKET, project.image_url)
      }
      // update DB with the new image_url (exclude _file from update)
      const { error } = await supabase.from('projects').update({ image_url: publicUrl }).eq('id', project.id)
      if (error) {
        await deleteFileFromStorage(SUPABASE_BUCKET, publicUrl)
        return toast(error)
      }
      // update local state
      setProjects(rows => rows.map(r => r.id === project.id ? { ...r, image_url: publicUrl, _file: undefined } : r))
      toast(null)
    } catch (error) {
      toast(error)
    }
  }

  const uploadProjectImages = async (project) => {
    const files = project._files
    if (!files || files.length === 0) return toast(new Error('No files selected'))
    
    setMsg(`Uploading ${files.length} images...`)
    const uploadedUrls = []
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      setMsg(`Uploading image ${i + 1} of ${files.length}...`)
      if (!file.type.startsWith('image/')) {
        toast(new Error(`${file.name} is not an image file`))
        continue
      }
      const filename = file.name.replace(/[^a-z0-9._-]/gi, '') || 'image'
      const path = `projects/${project.id}/${crypto.randomUUID()}_${filename}`
      try {
        const publicUrl = await uploadFileToStorage(SUPABASE_BUCKET, path, file)
        if (publicUrl) uploadedUrls.push(publicUrl)
      } catch (error) {
        toast(error)
      }
    }
    
    if (uploadedUrls.length > 0) {
      // append to existing images array
      const existingImages = Array.isArray(project.images) ? project.images : []
      const newImages = [...existingImages, ...uploadedUrls]
      const { error } = await supabase.from('projects').update({ images: newImages }).eq('id', project.id)
      if (error) {
        await Promise.all(uploadedUrls.map(url => deleteFileFromStorage(SUPABASE_BUCKET, url)))
        return toast(error)
      }
      setProjects(rows => rows.map(r => r.id === project.id ? { ...r, images: newImages, _files: undefined } : r))
      setMsg(`✓ Uploaded ${uploadedUrls.length} images successfully`)
      setTimeout(() => setMsg(''), 3000)
    }
  }

  const removeProjectImage = async (projectId, imageUrl) => {
    if (!window.confirm('Delete this image from storage?')) return
    const project = projects.find(p => p.id === projectId)
    if (!project) return
    
    // Remove from DB
    const newImages = (project.images || []).filter(img => img !== imageUrl)
    const { error } = await supabase.from('projects').update({ images: newImages }).eq('id', projectId)
    if (error) return toast(error)

    setProjects(rows => rows.map(r => r.id === projectId ? { ...r, images: newImages } : r))
    const storageError = await deleteFileFromStorage(SUPABASE_BUCKET, imageUrl)
    toast(storageError || null)
  }

  const removeSingleProjectImage = async (projectId) => {
    if (!window.confirm('Delete featured image from storage and database?')) return
    const project = projects.find(p => p.id === projectId)
    if (!project || !project.image_url) return
    
    // Remove from DB
    const { error } = await supabase.from('projects').update({ image_url: null }).eq('id', projectId)
    if (error) return toast(error)

    setProjects(rows => rows.map(r => r.id === projectId ? { ...r, image_url: null } : r))
    const storageError = await deleteFileFromStorage(SUPABASE_BUCKET, project.image_url)
    toast(storageError || null)
  }

  // delete row - special handling for projects to clean up images
  const deleteRow = async (table, id, setRows, rows) => {
    const storageFiles = []

    // Special handling for projects: delete all images from Storage
    if (table === 'projects') {
      const project = rows.find(r => r.id === id)
      if (project) {
        if (!window.confirm(`Delete project "${project.title}" and all its images from storage?`)) return
        
        if (project.image_url) storageFiles.push({ bucket: SUPABASE_BUCKET, url: project.image_url })
        if (Array.isArray(project.images)) project.images.forEach(url => storageFiles.push({ bucket: SUPABASE_BUCKET, url }))
      }
    }
    
    // Special handling for skills: delete image and writeups from Storage
    if (table === 'skills') {
      const skill = rows.find(r => r.id === id)
      if (skill) {
        if (!window.confirm(`Delete skill "${skill.category}" and all its files?`)) return
        
        if (skill.image_url) storageFiles.push({ bucket: SUPABASE_BUCKET, url: skill.image_url })
        if (Array.isArray(skill.writeups)) {
          skill.writeups.forEach(writeup => {
            if (writeup.url && writeup.url.includes('/storage/v1/object/public/')) {
              const bucket = writeup.url.includes('/writeups/') ? WRITEUPS_BUCKET : SUPABASE_BUCKET
              storageFiles.push({ bucket, url: writeup.url })
            }
          })
        }
      }
    }
    
    // Delete from database
    const { error } = await supabase.from(table).delete().eq('id', id)
    if (error) return toast(error)
    setRows(rows.filter(r => r.id !== id))
    if (table === 'projects' && content[`project_status_${id}`] !== undefined) {
      sc(`project_status_${id}`, '')
    }

    const cleanupErrors = await Promise.all(
      storageFiles.map(({ bucket, url }) => deleteFileFromStorage(bucket, url))
    )
    const cleanupError = cleanupErrors.find(Boolean)
    toast(cleanupError || null)
  }

  const navItems = [
    { id: 'header',       label: '◆ Header' },
    { id: 'home',         label: '01 Home' },
    { id: 'about',        label: '02 About' },
    { id: 'education',    label: '03 Education' },
    { id: 'experience',   label: '04 Working Experience' },
    { id: 'skills',       label: '05 Skills' },
    { id: 'projects',     label: '06 Projects' },
    { id: 'achievements', label: '07 Achievements' },
    { id: 'contact',      label: '08 Contact' },
    { id: 'footer',       label: 'Footer' },
  ]

  return (
    <div style={{display:'flex',minHeight:'100vh',background:'var(--bg)',color:'var(--text-primary)',fontFamily:'var(--mono)'}}>

      {/* Sidebar */}
      <aside style={{width:'220px',borderRight:'1px solid var(--line)',padding:'32px 0',display:'flex',flexDirection:'column',position:'sticky',top:0,height:'100vh',overflowY:'auto',flexShrink:0}}>
        <div style={{padding:'0 24px 32px',fontSize:'12px',fontWeight:'700',letterSpacing:'0.08em',color:'var(--text-faint)'}}>ADMIN PANEL</div>
        {navItems.map(n => (
          <button key={n.id} onClick={() => setActiveSection(n.id)}
            style={{textAlign:'left',padding:'12px 24px',background: activeSection===n.id ? 'rgba(94,200,248,0.08)' : 'transparent',
              border:'none',borderLeft: activeSection===n.id ? '2px solid var(--accent-blue)' : '2px solid transparent',
              color: activeSection===n.id ? 'var(--accent-blue)' : 'var(--text-dim)',
              fontFamily:'var(--mono)',fontSize:'12px',letterSpacing:'0.04em',cursor:'pointer',transition:'all 0.2s'}}>
            {n.label}
          </button>
        ))}
        <div style={{marginTop:'auto',padding:'24px'}}>
          <button onClick={logout}
            style={{width:'100%',padding:'10px',border:'none',background:'var(--accent-blue)',color:ADMIN_TEXT,fontFamily:'var(--mono)',fontSize:'11px',cursor:'pointer',letterSpacing:'0.04em'}}>
            LOGOUT
          </button>
        </div>
      </aside>

      {/* Main */}
      <main style={{flex:1,padding:'48px 60px',overflowY:'auto',maxWidth:'900px'}}>
        {msg && (
          <div style={{position:'fixed',top:'24px',right:'24px',padding:'12px 20px',background: msg.startsWith('Error') ? '#ff4444' : 'var(--accent-blue)',
            color:'#000',fontSize:'12px',fontWeight:'700',zIndex:999,letterSpacing:'0.04em'}}>
            {msg}
          </div>
        )}

        {/* ── HEADER ── */}
        {activeSection === 'header' && (
          <Section title="Header">
            <Row>
              <Field label="Logo Name" value={content.header_name || ''} onChange={v => sc('header_name', v)} hint="Shown next to the ◆ diamond in the top-left" />
              <Field label="Status Tag" value={content.header_status_tag || ''} onChange={v => sc('header_status_tag', v)} hint="Top-left status badge (default: SYS.ON)" />
            </Row>
            <Divider label="Resume" />
            
            {content.resume_url && (
              <div style={{marginBottom:'16px',border:'1px solid var(--line)',padding:'16px',background:'rgba(0,0,0,0.02)'}}>
                <div style={{fontSize:'13px',color:'var(--text-dim)',marginBottom:'8px'}}>Current Resume:</div>
                <div style={{display:'flex',gap:'12px',alignItems:'center'}}>
                  <a href={content.resume_url} target="_blank" rel="noopener" style={{color:'var(--accent-blue)',fontSize:'13px',textDecoration:'underline'}}>
                    View Resume →
                  </a>
                  <button 
                    onClick={async () => {
                      if (!window.confirm('Delete current resume from storage?')) return
                      await deleteFileFromStorage('resumes', content.resume_url)
                      sc('resume_url', '')
                      toast(null)
                    }}
                    style={{padding:'6px 12px',background:'#ff4444',color:'#fff',border:'none',cursor:'pointer',fontSize:'11px',fontWeight:'700'}}>
                    DELETE
                  </button>
                </div>
              </div>
            )}
            
            <div style={{marginBottom:'16px'}}>
              <label style={{display:'block',fontSize:'12px',marginBottom:'8px',color:'var(--text-dim)'}}>Upload Resume (PDF)</label>
              <div style={{display:'flex',gap:'8px',alignItems:'center'}}>
                <input 
                  type="file" 
                  accept=".pdf,application/pdf" 
                  onChange={async (e) => {
                    const file = e.target.files[0]
                    if (!file) return
                    
                    if (!file.type.includes('pdf')) {
                      toast(new Error('Please upload a PDF file'))
                      return
                    }
                    
                    setMsg('Uploading resume...')
                    const path = `Abdullah_Al_Ifaque_Resume.pdf`
                    const publicUrl = await uploadFileToStorage('resumes', path, file)
                    
                    if (publicUrl) {
                      sc('resume_url', publicUrl)
                      setMsg('✓ Resume uploaded successfully')
                      setTimeout(() => setMsg(''), 3000)
                    }
                    e.target.value = '' // Reset input
                  }}
                />
              </div>
              <div style={{fontSize:'11px',color:'var(--text-faint)',marginTop:'8px'}}>PDF files only. Will be saved to Supabase Storage.</div>
            </div>
          </Section>
        )}

        {/* ── HOME ── */}
        {activeSection === 'home' && (
          <Section title="01 — Home Hero">
            <Row>
              <Field label="Script Greeting" value={content.hero_script_greeting || ''} onChange={v => sc('hero_script_greeting', v)} hint="e.g. Hello, I'm" />
              <Field label="HUD Status Badge" value={content.hero_hud_status || ''} onChange={v => sc('hero_hud_status', v)} hint="e.g. STATUS: ACTIVE // FULL-STACK & CYBERSECURITY" />
            </Row>
            <Field label="Bottom HUD Dock Name / Label" value={content.hud_dock_label || ''} onChange={v => sc('hud_dock_label', v)} hint="Bottom toolbar dock label (default: ABDULLAH)" />
            <Field label="Giant Background Wordmark" value={content.hero_bg_wordmark || ''} onChange={v => sc('hero_bg_wordmark', v)} hint="Huge outlined background text (default: PORTFOLIO)" />
            <Field label="Headline (HTML allowed)" value={content.hero_headline || ''} onChange={v => sc('hero_headline', v)} hint="Use <br/> for line breaks and <span class='accent-text'> for highlighted text" />
            <Field label="Subtext" value={content.hero_subtext || ''} onChange={v => sc('hero_subtext', v)} multiline />
            
            <Divider label="Action Buttons" />
            <Row>
              <Field label="Resume Button Label" value={content.hero_resume_btn_text || ''} onChange={v => sc('hero_resume_btn_text', v)} hint="default: DOWNLOAD RESUME" />
              <Field label="Explore Work Button Label" value={content.hero_explore_btn_text || ''} onChange={v => sc('hero_explore_btn_text', v)} hint="default: EXPLORE WORK" />
            </Row>

            <Divider label="Hero Portrait Card Tags" />
            <Field label="Portrait Top Tag" value={content.hero_portrait_tag || ''} onChange={v => sc('hero_portrait_tag', v)} hint="e.g. # SOVEREIGN SILICON ACTIVE" />
            <Field label="Portrait Identity Tag (Bottom)" value={content.hero_identity_tag || ''} onChange={v => sc('hero_identity_tag', v)} hint="e.g. IDENTITY: IFAQUE // VERIFIED" />

            <Divider label="Hero Portrait Card Photo (Place 1)" />
            {(content.hero_image_url || content.profile_image_url) && (
              <div style={{marginBottom:'16px',border:'1px solid var(--line)',padding:'16px',background:'rgba(0,0,0,0.02)'}}>
                <div style={{fontSize:'13px',color:'var(--text-dim)',marginBottom:'8px'}}>
                  {content.hero_image_url ? 'Current Hero Card Photo (Custom):' : 'Current Hero Card Photo (Using About Photo as Fallback):'}
                </div>
                <div style={{display:'flex',gap:'12px',alignItems:'center'}}>
                  <img 
                    src={content.hero_image_url || content.profile_image_url} 
                    alt="Hero Portrait" 
                    style={{width:'110px',height:'140px',objectFit:'cover',border:'2px solid var(--accent-blue)',borderRadius:'4px'}} 
                  />
                  {content.hero_image_url ? (
                    <button 
                      onClick={async () => {
                        if (!window.confirm('Delete custom Hero portrait photo from Supabase storage and database?')) return
                        setMsg('Deleting Hero photo from Supabase storage...')
                        const urlToDelete = content.hero_image_url
                        if (urlToDelete) {
                          await deleteFileFromStorage(SUPABASE_BUCKET, urlToDelete)
                        }
                        await sc('hero_image_url', '')
                        setMsg('✓ Hero portrait photo deleted from Supabase storage and database')
                        setTimeout(() => setMsg(''), 3000)
                      }}
                      style={{padding:'6px 12px',background:'#ff4444',color:'#fff',border:'none',cursor:'pointer',fontSize:'11px',fontWeight:'700'}}>
                      DELETE CUSTOM PHOTO
                    </button>
                  ) : (
                    <div style={{fontSize:'11px',color:'var(--text-faint)'}}>
                      Upload a dedicated photo below if you want Place 1 (Hero) to show a different photo than Place 2 (About).
                    </div>
                  )}
                </div>
              </div>
            )}
            
            <div style={{marginBottom:'16px'}}>
              <label style={{display:'block',fontSize:'12px',marginBottom:'8px',color:'var(--text-dim)'}}>Upload Hero Portrait Photo (Place 1)</label>
              <div style={{display:'flex',gap:'8px',alignItems:'center'}}>
                <input 
                  type="file" 
                  accept="image/jpeg,image/jpg,image/png,image/webp" 
                  onChange={async (e) => {
                    const file = e.target.files[0]
                    if (!file) return
                    
                    if (!file.type.startsWith('image/')) {
                      toast(new Error('Please upload an image file (JPG, PNG, WebP)'))
                      return
                    }
                    
                    setMsg('Uploading Hero portrait photo to Supabase storage...')
                    const path = `hero/hero_${Date.now()}.${file.name.split('.').pop()}`
                    try {
                      const publicUrl = await uploadFileToStorage(SUPABASE_BUCKET, path, file)
                      if (publicUrl) {
                        // Delete previous custom Hero photo from storage if existed
                        if (content.hero_image_url) {
                          await deleteFileFromStorage(SUPABASE_BUCKET, content.hero_image_url)
                        }
                        await sc('hero_image_url', publicUrl)
                        setMsg('✓ Hero portrait photo uploaded to Supabase storage and saved')
                        setTimeout(() => setMsg(''), 3000)
                      }
                    } catch (err) {
                      toast(err)
                    }
                    e.target.value = ''
                  }}
                />
              </div>
              <div style={{fontSize:'11px',color:'var(--text-faint)',marginTop:'8px'}}>Recommended: Portrait aspect ratio (3:4 or 4:5). JPG, PNG, or WebP.</div>
            </div>
          </Section>
        )}

        {/* ── ABOUT ── */}
        {activeSection === 'about' && (
          <Section title="02 — About">
            <Divider label="About Section Profile Photo (Place 2)" />
            
            {(content.about_image_url || content.profile_image_url) && (
              <div style={{marginBottom:'16px',border:'1px solid var(--line)',padding:'16px',background:'rgba(0,0,0,0.02)'}}>
                <div style={{fontSize:'13px',color:'var(--text-dim)',marginBottom:'8px'}}>Current About Section Photo:</div>
                <div style={{display:'flex',gap:'12px',alignItems:'center'}}>
                  <img 
                    src={content.about_image_url || content.profile_image_url} 
                    alt="About Profile" 
                    style={{width:'120px',height:'120px',objectFit:'cover',borderRadius:'50%',border:'2px solid var(--accent-blue)'}} 
                  />
                  <button 
                    onClick={async () => {
                      if (!window.confirm('Delete About profile photo from Supabase storage and database?')) return
                      setMsg('Deleting About photo from Supabase storage...')
                      const urlsToDelete = Array.from(new Set([content.about_image_url, content.profile_image_url].filter(Boolean)))
                      for (const url of urlsToDelete) {
                        await deleteFileFromStorage(SUPABASE_BUCKET, url)
                      }
                      await sc('about_image_url', '')
                      await sc('profile_image_url', '')
                      setMsg('✓ About profile photo deleted from Supabase storage and database')
                      setTimeout(() => setMsg(''), 3000)
                    }}
                    style={{padding:'6px 12px',background:'#ff4444',color:'#fff',border:'none',cursor:'pointer',fontSize:'11px',fontWeight:'700'}}>
                    DELETE
                  </button>
                </div>
              </div>
            )}
            
            <div style={{marginBottom:'16px'}}>
              <label style={{display:'block',fontSize:'12px',marginBottom:'8px',color:'var(--text-dim)'}}>Upload About Section Photo (Place 2)</label>
              <div style={{display:'flex',gap:'8px',alignItems:'center'}}>
                <input 
                  type="file" 
                  accept="image/jpeg,image/jpg,image/png,image/webp" 
                  onChange={async (e) => {
                    const file = e.target.files[0]
                    if (!file) return
                    
                    if (!file.type.startsWith('image/')) {
                      toast(new Error('Please upload an image file (JPG, PNG, WebP)'))
                      return
                    }
                    
                    setMsg('Uploading About profile photo to Supabase storage...')
                    const path = `profile/about_${Date.now()}.${file.name.split('.').pop()}`
                    try {
                      const publicUrl = await uploadFileToStorage(SUPABASE_BUCKET, path, file)
                      if (publicUrl) {
                        // Delete old profile photos from storage if existed
                        const oldUrls = Array.from(new Set([content.about_image_url, content.profile_image_url].filter(Boolean)))
                        for (const oldUrl of oldUrls) {
                          await deleteFileFromStorage(SUPABASE_BUCKET, oldUrl)
                        }
                        await sc('about_image_url', publicUrl)
                        await sc('profile_image_url', publicUrl)
                        setMsg('✓ About profile photo uploaded to Supabase storage and saved')
                        setTimeout(() => setMsg(''), 3000)
                      }
                    } catch (err) {
                      toast(err)
                    }
                    e.target.value = '' // Reset input
                  }}
                />
              </div>
              <div style={{fontSize:'11px',color:'var(--text-faint)',marginTop:'8px'}}>Recommended: Square 1:1 image. JPG, PNG, or WebP.</div>
            </div>
            
            <Divider label="About Info" />
            <Field label="Name (HTML allowed)" value={content.about_name || ''} onChange={v => sc('about_name', v)} hint="Use <br> for line breaks" />
            <Field label="Bio" value={content.about_bio || ''} onChange={v => sc('about_bio', v)} multiline />
            <Divider label="About Stats Box (Image 2 style: CSE / BUP / 2022)" />
            <Row>
              <Field label="Degree / Field (Col 1 Value)" value={content.stat_degree || ''} onChange={v => sc('stat_degree', v)} hint="e.g. CSE" />
              <Field label="Degree Label (Col 1 Subtitle)" value={content.stat_degree_label || ''} onChange={v => sc('stat_degree_label', v)} hint="e.g. STUDENT" />
            </Row>
            <Row>
              <Field label="University (Col 2 Value)" value={content.stat_university || ''} onChange={v => sc('stat_university', v)} hint="e.g. BUP" />
              <Field label="University Label (Col 2 Subtitle)" value={content.stat_university_label || ''} onChange={v => sc('stat_university_label', v)} hint="e.g. UNIVERSITY" />
            </Row>
            <Row>
              <Field label="Batch Year (Col 3 Value)" value={content.stat_year || ''} onChange={v => sc('stat_year', v)} hint="e.g. 2022" />
              <Field label="Batch Year Label (Col 3 Subtitle)" value={content.stat_year_label || ''} onChange={v => sc('stat_year_label', v)} hint="e.g. BATCH" />
            </Row>
          </Section>
        )}

        {/* ── EDUCATION ── */}
        {activeSection === 'education' && (
          <Section title="03 — Education">
            <Field label="Section Heading (HTML allowed)" value={content.edu_heading || ''} onChange={v => sc('edu_heading', v)} hint="Use <br/> and <span class='accent'> for styling. default: ACADEMIC<br/><span class='accent'>BACKGROUND</span>" />
            
            <Divider label="Degree Card" />
            <Row>
              <Field label="Degree Badge" value={content.edu_degree_badge || ''} onChange={v => sc('edu_degree_badge', v)} hint="e.g. B.Sc." />
              <Field label="Year Range" value={content.edu_year_range || ''} onChange={v => sc('edu_year_range', v)} hint="e.g. 2022 — 2026" />
            </Row>
            <Field label="Institution Full Name" value={content.edu_inst_name || ''} onChange={v => sc('edu_inst_name', v)} hint="e.g. Bangladesh University of Professionals" />
            <Row>
              <Field label="Abbreviation" value={content.edu_inst_abbr || ''} onChange={v => sc('edu_inst_abbr', v)} hint="e.g. BUP" />
              <Field label="Department/Program" value={content.edu_program || ''} onChange={v => sc('edu_program', v)} hint="e.g. Computer Science & Engineering" />
            </Row>
            <Row>
              <Field label="CGPA" value={content.edu_cgpa || ''} onChange={v => sc('edu_cgpa', v)} hint="e.g. 3.39" />
              <Field label="CGPA Max" value={content.edu_cgpa_max || ''} onChange={v => sc('edu_cgpa_max', v)} hint="e.g. 4.00" />
              <Field label="Status" value={content.edu_status || ''} onChange={v => sc('edu_status', v)} hint="e.g. ONGOING / COMPLETED" />
            </Row>
            <Row>
              <Field label="Degree Meta Label" value={content.edu_meta_degree || ''} onChange={v => sc('edu_meta_degree', v)} hint="e.g. Bachelor of Science" />
              <Field label="Department Meta Label" value={content.edu_meta_dept || ''} onChange={v => sc('edu_meta_dept', v)} hint="e.g. CSE" />
            </Row>

            <Divider label="3D Holographic Globe HUD" />
            <Row>
              <Field label="Globe HUD Title" value={content.edu_globe_title || ''} onChange={v => sc('edu_globe_title', v)} hint="default: 3D HOLOGRAPHIC // GLOBE" />
              <Field label="Globe Coordinates" value={content.edu_globe_coord || ''} onChange={v => sc('edu_globe_coord', v)} hint="default: LOC: 23.81°N, 90.41°E" />
            </Row>

            <Divider label="Thesis Card" />
            <Row>
              <Field label="Thesis Badge" value={content.thesis_badge || ''} onChange={v => sc('thesis_badge', v)} hint="default: THESIS DOCUMENT" />
              <Field label="Thesis Title" value={content.thesis_title || ''} onChange={v => sc('thesis_title', v)} hint="e.g. University Thesis" />
            </Row>
            <Field label="Thesis Description" value={content.thesis_desc || ''} onChange={v => sc('thesis_desc', v)} multiline />
            <Field label="Thesis Google Drive URL" value={content.thesis_url || ''} onChange={v => sc('thesis_url', v)} hint="Full https://drive.google.com/... link" />
          </Section>
        )}

        {/* ── WORKING EXPERIENCE ── */}
        {activeSection === 'experience' && (
          <Section title="04 — Working Experience">
            <Field label="Section Heading (HTML allowed)" value={content.experience_heading || ''} onChange={v => sc('experience_heading', v)} hint="Use <br/> and <span class='accent'> for styling. default: WORKING<br/><span class='accent'>EXPERIENCE</span>" />
            <p style={{fontSize:'12px',color:'var(--text-faint)',marginBottom:'24px'}}>Add as many roles as needed. These entries appear in the public working experience section.</p>
            {Array.from({ length: experienceCount }, (_, index) => index + 1).map(number => (
              <div key={number} style={{border:'1px solid var(--line)',padding:'24px',marginBottom:'20px'}}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'16px'}}>
                  <Label>EXPERIENCE {String(number).padStart(2, '0')}</Label>
                  <button
                    type="button"
                    onClick={() => removeExperience(number)}
                    style={{padding:'6px 10px',background:'#ff4444',color:'#fff',border:'none',fontFamily:'var(--mono)',fontSize:'11px',fontWeight:'700',cursor:'pointer'}}
                  >
                    REMOVE
                  </button>
                </div>
                <Row>
                  <Field label="Period" value={content[`experience_${number}_period`] || ''} onChange={v => sc(`experience_${number}_period`, v)} hint="e.g. 2024 — PRESENT" />
                  <Field label="Company / Context" value={content[`experience_${number}_company`] || ''} onChange={v => sc(`experience_${number}_company`, v)} />
                </Row>
                <Field label="Role" value={content[`experience_${number}_role`] || ''} onChange={v => sc(`experience_${number}_role`, v)} />
                <Field label="Description" value={content[`experience_${number}_description`] || ''} onChange={v => sc(`experience_${number}_description`, v)} multiline />
              </div>
            ))}
            <button
              type="button"
              onClick={async () => {
                const nextCount = experienceCount + 1
                setExperienceCount(nextCount)
                await sc('experience_count', String(nextCount))
              }}
              style={{padding:'12px 16px',background:'var(--accent-blue)',color:'#000',border:'none',fontFamily:'var(--mono)',fontSize:'12px',fontWeight:'700',cursor:'pointer',letterSpacing:'0.04em'}}
            >
              + ADD WORK EXPERIENCE
            </button>
          </Section>
        )}

        {/* ── SKILLS ── */}
        {activeSection === 'skills' && (
          <Section title="05 — Skills">
            <Field label="Section Heading" value={content.skills_heading || ''} onChange={v => sc('skills_heading', v)} hint="e.g. THREE-LAYER SKILL SET" />
            {skills.map((s, i) => (
                <div key={s.id} style={{border:'1px solid var(--line)',padding:'28px',marginBottom:'24px',background:'rgba(12, 11, 11, 0.01)'}}>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'16px'}}>
                    <Label>SKILL {i + 1}</Label>
                    <DeleteButton onClick={() => deleteRow('skills', s.id, setSkills, skills)} />
                  </div>
                <Field label="Category Name" value={s.category || ''} onChange={v => updateRow('skills', skills, setSkills, s.id, 'category', v)} />
                <Field label="Description" value={s.description || ''} onChange={v => updateRow('skills', skills, setSkills, s.id, 'description', v)} multiline />
                <Field label="Tags (comma separated)"
                  value={s._tags_edit !== undefined ? s._tags_edit : (Array.isArray(s.tags) ? s.tags.join(', ') : (s.tags || ''))}
                  onChange={v => setSkills(rows => rows.map(r => r.id === s.id ? { ...r, _tags_edit: v } : r))}
                  onBlur={v => saveField('skills', skills, setSkills, s.id, 'tags', v)}
                  hint="e.g. React, TypeScript, CSS" />
                
                <Divider label="Skill Image (shows in black box)" />
                
                {s.image_url && (
                  <div style={{marginBottom:'16px',border:'1px solid var(--line)',padding:'16px',background:'rgba(0,0,0,0.02)'}}>
                    <div style={{fontSize:'13px',color:'var(--text-dim)',marginBottom:'8px'}}>Current Image:</div>
                    <div style={{display:'flex',gap:'12px',alignItems:'center'}}>
                      <img src={s.image_url} alt={s.category} style={{width:'100px',height:'100px',objectFit:'cover',border:'2px solid var(--accent-blue)'}} />
                      <button 
                        onClick={async () => {
                          if (!window.confirm('Delete this skill image from storage?')) return
                          const { error } = await supabase.from('skills').update({ image_url: '' }).eq('id', s.id)
                          if (error) {
                            toast(error)
                            return
                          }
                          setSkills(rows => rows.map(r => r.id === s.id ? { ...r, image_url: '' } : r))
                          const storageError = await deleteFileFromStorage(SUPABASE_BUCKET, s.image_url)
                          toast(storageError || null)
                        }}
                        style={{padding:'6px 12px',background:'#ff4444',color:'#fff',border:'none',cursor:'pointer',fontSize:'11px',fontWeight:'700'}}>
                        DELETE IMAGE
                      </button>
                    </div>
                  </div>
                )}
                
                <div style={{marginBottom:'16px'}}>
                  <label style={{display:'block',fontSize:'12px',marginBottom:'8px',color:'var(--text-dim)'}}>Upload Skill Image</label>
                  <div style={{display:'flex',gap:'8px',alignItems:'center'}}>
                    <input 
                      type="file" 
                      accept="image/jpeg,image/jpg,image/png,image/webp" 
                      onChange={async (e) => {
                        const file = e.target.files[0]
                        if (!file) return
                        
                        if (!file.type.startsWith('image/')) {
                          toast(new Error('Please upload an image file (JPG, PNG, WebP)'))
                          return
                        }
                        
                        setMsg('Uploading skill image...')
                        const path = `skills/${s.id}_${Date.now()}.${file.name.split('.').pop()}`
                        const publicUrl = await uploadFileToStorage(SUPABASE_BUCKET, path, file)
                        
                        if (publicUrl) {
                          // Delete old image if exists
                          if (s.image_url) {
                            await deleteFileFromStorage(SUPABASE_BUCKET, s.image_url)
                          }
                          updateRow('skills', skills, setSkills, s.id, 'image_url', publicUrl)
                          setMsg('✓ Skill image uploaded successfully')
                          setTimeout(() => setMsg(''), 3000)
                        }
                        e.target.value = '' // Reset input
                      }}
                    />
                  </div>
                  <div style={{fontSize:'11px',color:'var(--text-faint)',marginTop:'8px'}}>Upload an image to show in the black box. JPG, PNG, or WebP. Leave empty to use SVG icon below.</div>
                </div>
                
                <Field label="Icon SVG / HTML (fallback)" value={s.icon_svg || ''} onChange={v => updateRow('skills', skills, setSkills, s.id, 'icon_svg', v)} multiline hint="Raw SVG or <i> tag — used when no image is uploaded" />
                <Divider label="Writeup Links (optional)" />
                
                {(() => {
                  const existing = s._writeups_edit !== undefined ? s._writeups_edit : (
                    Array.isArray(s.writeups) ? s.writeups : (
                      s.writeup ? [s.writeup] : (
                        (s.writeup_label || s.writeup_url) ? [{ label: s.writeup_label || '', url: s.writeup_url || '' }] : []
                      )
                    )
                  )
                  
                  // Helper to check if URL is from Supabase Storage
                  const isSupabaseStorageUrl = (url) => {
                    if (!url) return false
                    return url.includes('/storage/v1/object/public/')
                  }
                  
                  return (
                    <div style={{marginBottom:'12px'}}>
                      {existing.map((w, wi) => (
                        <div key={wi} style={{marginBottom:'8px'}}>
                          <div style={{display:'grid',gridTemplateColumns:'1fr 360px 80px',gap:'8px'}}>
                            <input placeholder="Label" value={w.label || ''} onChange={e => setSkills(rows => rows.map(r => r.id === s.id ? { ...r, _writeups_edit: (r._writeups_edit || existing).map((x,ii) => ii===wi ? { ...x, label: e.target.value } : x) } : r))} style={{padding:'8px',background:ADMIN_BG_ALT,color:ADMIN_TEXT,border:'1px solid rgba(88, 221, 39, 0.12)'}} />
                            <input placeholder="URL" value={w.url || ''} onChange={e => setSkills(rows => rows.map(r => r.id === s.id ? { ...r, _writeups_edit: (r._writeups_edit || existing).map((x,ii) => ii===wi ? { ...x, url: e.target.value } : x) } : r))} style={{padding:'8px',background:ADMIN_BG,color:ADMIN_TEXT,border:'1px solid rgba(35, 245, 39, 0.12)'}} />
                            <button 
                              onClick={async () => {
                                if (!window.confirm('Remove this writeup? (Files in Supabase Storage will be deleted)')) return
                                
                                // Delete from storage if it's a Supabase Storage URL
                                if (isSupabaseStorageUrl(w.url)) {
                                  // Detect which bucket the file is in from the URL
                                  const bucket = w.url.includes('/writeups/') ? WRITEUPS_BUCKET : SUPABASE_BUCKET
                                  await deleteFileFromStorage(bucket, w.url)
                                }
                                
                                // Remove from array
                                const updatedWriteups = (s._writeups_edit || existing).filter((_,ii) => ii!==wi)
                                
                                // Save to database immediately
                                const { error } = await supabase.from('skills').update({ writeups: updatedWriteups }).eq('id', s.id)
                                if (error) {
                                  toast(error)
                                  return
                                }
                                
                                // Update local state
                                setSkills(rows => rows.map(r => r.id === s.id ? { ...r, writeups: updatedWriteups, _writeups_edit: undefined } : r))
                                toast(null)
                              }} 
                              style={{padding:'6px 10px',cursor:'pointer',background:'var(--accent-blue)',color:ADMIN_TEXT,border:'none'}}>
                              Remove
                            </button>
                          </div>
                          {isSupabaseStorageUrl(w.url) && (
                            <div style={{fontSize:'10px',color:'var(--accent-blue)',marginTop:'4px',marginLeft:'4px'}}>
                              📁 Stored in Supabase (will be deleted when removed)
                            </div>
                          )}
                          {w.url && w.url.includes('drive.google.com') && (
                            <div style={{fontSize:'10px',color:'var(--text-faint)',marginTop:'4px',marginLeft:'4px'}}>
                              🔗 External Google Drive link (not stored in Supabase)
                            </div>
                          )}
                        </div>
                      ))}
                      <div style={{display:'flex',gap:'8px',marginTop:'12px'}}>
                        <button onClick={() => setSkills(rows => rows.map(r => r.id === s.id ? { ...r, _writeups_edit: [...(r._writeups_edit || existing), { label: '', url: '' }] } : r))} style={{padding:'8px 12px',cursor:'pointer',background:'var(--accent-blue)',color:ADMIN_TEXT,border:'none'}}>+ Add Manual Link</button>
                        <button onClick={() => saveWriteups('skills', skills, setSkills, s.id, (s._writeups_edit !== undefined ? s._writeups_edit : existing))} style={{padding:'8px 12px',cursor:'pointer',background:'var(--accent-blue)',color:ADMIN_TEXT,border:'none'}}>Save Writeups</button>
                      </div>
                      <div style={{fontSize:'11px',color:'var(--text-faint)',marginTop:'8px'}}>
                        Click "+ Add Manual Link" to add external URLs like Google Drive, PDFs, or articles.
                      </div>
                    </div>
                  )
                })()}
              </div>
            ))}
            <AddButton onClick={() => addRow('skills', { order: skills.length + 1, category: 'New Skill', description: '', tags: [], icon_svg: '', image_url: '' }, setSkills)}>
              + Add Skill
            </AddButton>
          </Section>
        )}

        {/* ── PROJECTS ── */}
        {activeSection === 'projects' && (
          <Section title="06 — Projects">
            {projects.map((pr, i) => (
              <div key={pr.id} style={{border:'1px solid var(--line)',padding:'28px',marginBottom:'24px',background:'rgba(255,255,255,0.01)'}}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'16px'}}>
                  <Label>PROJECT {i + 1}</Label>
                  <DeleteButton onClick={() => deleteRow('projects', pr.id, setProjects, projects)} />
                </div>
                <Field label="Title" value={pr.title || ''} onChange={v => updateRow('projects', projects, setProjects, pr.id, 'title', v)} />
                {(() => {
                  const statusKey = `project_status_${pr.id}`
                  const rawStatus = content[statusKey]
                  const isHidden = rawStatus === '__HIDDEN__'
                  const activeLabel = isHidden ? '__HIDDEN__' : (rawStatus || 'DEPLOYED').toUpperCase()
                  return (
                    <div style={{marginBottom:'20px'}}>
                      <Field
                        label="Status Badge (shown on card header)"
                        value={isHidden ? '' : (rawStatus || '')}
                        onChange={v => sc(statusKey, v)}
                        hint={isHidden ? 'Currently hidden on homepage. Type a label or click a preset below to show.' : 'Default: DEPLOYED. Type any custom label (e.g. NOT DEPLOYED, IN PROGRESS) or choose a preset.'}
                      />
                      <div style={{display:'flex',flexWrap:'wrap',gap:'6px',marginTop:'-12px'}}>
                        {PROJECT_STATUS_PRESETS.map(preset => {
                          const selected = activeLabel === preset
                          return (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => sc(statusKey, preset)}
                              style={{
                                padding:'4px 10px',
                                fontSize:'10px',
                                fontFamily:'var(--mono)',
                                fontWeight:'700',
                                letterSpacing:'0.04em',
                                cursor:'pointer',
                                border:'1px solid rgba(255,255,255,0.18)',
                                background: selected ? 'var(--accent-blue)' : 'transparent',
                                color: selected ? ADMIN_TEXT : 'var(--text-dim)',
                              }}
                            >
                              {preset}
                            </button>
                          )
                        })}
                        <button
                          type="button"
                          onClick={() => sc(statusKey, isHidden ? 'DEPLOYED' : '__HIDDEN__')}
                          style={{
                            padding:'4px 10px',
                            fontSize:'10px',
                            fontFamily:'var(--mono)',
                            fontWeight:'700',
                            letterSpacing:'0.04em',
                            cursor:'pointer',
                            border:'1px solid rgba(255,68,68,0.45)',
                            background: isHidden ? '#ff4444' : 'transparent',
                            color: isHidden ? '#fff' : '#ff6b6b',
                          }}
                        >
                          {isHidden ? 'HIDDEN (CLICK TO SHOW)' : 'HIDE BADGE'}
                        </button>
                      </div>
                    </div>
                  )
                })()}
                <Field label="Description" value={pr.description || ''} onChange={v => updateRow('projects', projects, setProjects, pr.id, 'description', v)} multiline />
                <Field label="Tags (comma separated)"
                  value={pr._tags_edit !== undefined ? pr._tags_edit : (Array.isArray(pr.tags) ? pr.tags.join(', ') : (pr.tags || ''))}
                  onChange={v => setProjects(rows => rows.map(r => r.id === pr.id ? { ...r, _tags_edit: v } : r))}
                  onBlur={v => saveField('projects', projects, setProjects, pr.id, 'tags', v)} />
                
                <Divider label="Project Logo/Thumbnail (shows on home page)" />
                <Field label="Image URL (optional)" value={pr.image_url || ''} onChange={v => updateRow('projects', projects, setProjects, pr.id, 'image_url', v)} hint="Main project image shown on homepage" />
                
                {pr.image_url && (
                  <div style={{marginBottom:'12px',border:'1px solid var(--line)',padding:'8px',background:'rgba(0,0,0,0.02)',display:'inline-block'}}>
                    <div style={{position:'relative',display:'inline-block'}}>
                      <img src={pr.image_url} alt="Featured" style={{width:'200px',height:'120px',objectFit:'cover',display:'block'}} />
                      <button onClick={() => removeSingleProjectImage(pr.id)} 
                        style={{position:'absolute',top:'8px',right:'8px',padding:'4px 8px',background:'#ff4444',color:'#fff',border:'none',cursor:'pointer',fontSize:'10px',fontWeight:'700'}}>
                        DELETE
                      </button>
                    </div>
                  </div>
                )}
                
                <div style={{display:'flex',gap:'8px',alignItems:'center',marginBottom:'12px'}}>
                  <input type="file" accept="image/*" onChange={e => handleProjectFileSelect(pr.id, e.target.files[0])} />
                  <button onClick={() => uploadProjectImage(pr)} style={{padding:'8px 12px',background:'var(--accent-blue)',color:ADMIN_TEXT,border:'none',cursor:'pointer'}}>Upload Single Image</button>
                  <div style={{fontSize:'12px',color:'var(--text-faint)'}}>{pr._file ? pr._file.name : ''}</div>
                </div>

                <Divider label="Project Gallery (click 'Images' tag on homepage to view)" />
                <div style={{display:'flex',gap:'8px',alignItems:'center',marginBottom:'12px'}}>
                  <input type="file" accept="image/*" multiple onChange={e => handleProjectMultipleFilesSelect(pr.id, e.target.files)} />
                  <button onClick={() => uploadProjectImages(pr)} style={{padding:'8px 12px',background:'var(--accent-blue)',color:ADMIN_TEXT,border:'none',cursor:'pointer'}}>Upload Multiple Images</button>
                  <div style={{fontSize:'12px',color:'var(--text-faint)'}}>{pr._files ? `${pr._files.length} file(s) selected` : ''}</div>
                </div>
                {Array.isArray(pr.images) && pr.images.length > 0 && (
                  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill, minmax(120px, 1fr))',gap:'12px',marginBottom:'12px'}}>
                    {pr.images.map((imgUrl, idx) => (
                      <div key={idx} style={{position:'relative',border:'1px solid var(--line)',padding:'4px',background:'rgba(0,0,0,0.05)'}}>
                        <img src={imgUrl} alt={`Project ${i+1} - ${idx+1}`} style={{width:'100%',height:'100px',objectFit:'cover',display:'block'}} />
                        <button onClick={() => removeProjectImage(pr.id, imgUrl)} 
                          style={{position:'absolute',top:'8px',right:'8px',padding:'4px 8px',background:'#ff4444',color:'#fff',border:'none',cursor:'pointer',fontSize:'10px'}}>
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <Row>
                  <Field label="Live Demo URL" value={pr.live_url || ''} onChange={v => updateRow('projects', projects, setProjects, pr.id, 'live_url', v)} hint="Live project/demo URL" />
                </Row>

                <Divider label="Custom Links (GitHub, YouTube, Documentation, etc.)" />
                {(() => {
                  const existing = pr._links_edit !== undefined ? pr._links_edit : (
                    Array.isArray(pr.links) ? pr.links : []
                  )
                  return (
                    <div style={{marginBottom:'12px'}}>
                      {existing.map((link, li) => (
                        <div key={li} style={{display:'grid',gridTemplateColumns:'200px 1fr 80px',gap:'8px',marginBottom:'8px'}}>
                          <input placeholder="Label (e.g. GitHub)" value={link.label || ''} 
                            onChange={e => setProjects(rows => rows.map(r => r.id === pr.id ? { ...r, _links_edit: (r._links_edit || existing).map((x,ii) => ii===li ? { ...x, label: e.target.value } : x) } : r))} 
                            style={{padding:'8px',background:ADMIN_BG,color:ADMIN_TEXT,border:'1px solid rgba(0,0,0,0.12)'}} />
                          <input placeholder="URL" value={link.url || ''} 
                            onChange={e => setProjects(rows => rows.map(r => r.id === pr.id ? { ...r, _links_edit: (r._links_edit || existing).map((x,ii) => ii===li ? { ...x, url: e.target.value } : x) } : r))} 
                            style={{padding:'8px',background:ADMIN_BG,color:ADMIN_TEXT,border:'1px solid rgba(0,0,0,0.12)'}} />
                          <button onClick={() => setProjects(rows => rows.map(r => r.id === pr.id ? { ...r, _links_edit: (r._links_edit || existing).filter((_,ii) => ii!==li) } : r))} 
                            style={{padding:'6px 10px',cursor:'pointer',background:'var(--accent-blue)',color:ADMIN_TEXT,border:'none'}}>Remove</button>
                        </div>
                      ))}
                      <div style={{display:'flex',gap:'8px'}}>
                        <button onClick={() => setProjects(rows => rows.map(r => r.id === pr.id ? { ...r, _links_edit: [...(r._links_edit || existing), { label: '', url: '' }] } : r))} 
                          style={{padding:'8px 12px',cursor:'pointer',background:'var(--accent-blue)',color:ADMIN_TEXT,border:'none'}}>+ Add Link</button>
                        <button onClick={() => saveProjectLinks(pr.id, (pr._links_edit !== undefined ? pr._links_edit : existing))} 
                          style={{padding:'8px 12px',cursor:'pointer',background:'var(--accent-blue)',color:ADMIN_TEXT,border:'none'}}>Save Links</button>
                      </div>
                      <div style={{fontSize:'11px',color:'var(--text-faint)',marginTop:'8px'}}>Examples: GitHub, YouTube Demo, Live Site, Documentation, etc.</div>
                    </div>
                  )
                })()}
              </div>
            ))}
            <AddButton onClick={() => addRow('projects', { order: projects.length ? Math.min(...projects.map(project => Number(project.order) || 0)) - 1 : 0, title: 'New Project', description: '', tags: [], live_url: '', repo_url: '' }, setProjects)}>
              + Add Project
            </AddButton>
          </Section>
        )}

        {/* ── ACHIEVEMENTS ── */}
        {activeSection === 'achievements' && (
          <Section title="07 — Achievements & Certificates" titleColor={'var(--accent-blue)'}>
            <Divider label="Drive Folder Links (overview cards)" />
            <Field label="Achievements Drive URL" value={content.achievements_drive_url || ''} onChange={v => sc('achievements_drive_url', v)} hint="Google Drive folder for achievements" />
            <Field label="Certificates Drive URL" value={content.certificates_drive_url || ''} onChange={v => sc('certificates_drive_url', v)} hint="Google Drive folder for certificates" />

            <Divider label="Drive Repository Cards (Overview)" />
            <Row>
              <Field label="Card 1 Badge" value={content.achievements_card_badge || ''} onChange={v => sc('achievements_card_badge', v)} hint="default: DRIVE REPOSITORY" />
              <Field label="Card 1 Title" value={content.achievements_card_title || ''} onChange={v => sc('achievements_card_title', v)} hint="default: Achievements" />
            </Row>
            <Field label="Card 1 Description" value={content.achievements_card_desc || ''} onChange={v => sc('achievements_card_desc', v)} multiline />
            
            <Row>
              <Field label="Card 2 Badge" value={content.certificates_card_badge || ''} onChange={v => sc('certificates_card_badge', v)} hint="default: ACADEMIC & CTF" />
              <Field label="Card 2 Title" value={content.certificates_card_title || ''} onChange={v => sc('certificates_card_title', v)} hint="default: Certificates" />
            </Row>
            <Field label="Card 2 Description" value={content.certificates_card_desc || ''} onChange={v => sc('certificates_card_desc', v)} multiline />

            <Divider label="Achievements / Certificates Lists" />
            <div>
              <div style={{display:'flex',gap:'8px',marginBottom:'16px'}}>
                <button onClick={() => setAchTab('achievements')}
                  style={{padding:'10px 16px',background: achTab==='achievements' ? 'var(--accent-blue)' : 'transparent',border:'1px solid var(--line)',cursor:'pointer',color: achTab==='achievements' ? ADMIN_TEXT : 'var(--text-dim)',fontWeight: achTab==='achievements' ? '700' : '400',fontSize:'12px',fontFamily:'var(--mono)',letterSpacing:'0.04em'}}>
                  1. ACHIEVEMENTS
                </button>
                <button onClick={() => setAchTab('certificates')}
                  style={{padding:'10px 16px',background: achTab==='certificates' ? 'var(--accent-blue)' : 'transparent',border:'1px solid var(--line)',cursor:'pointer',color: achTab==='certificates' ? ADMIN_TEXT : 'var(--text-dim)',fontWeight: achTab==='certificates' ? '700' : '400',fontSize:'12px',fontFamily:'var(--mono)',letterSpacing:'0.04em'}}>
                  2. CERTIFICATES
                </button>
              </div>
              
              {/* Display current section label */}
              <div style={{padding:'12px',marginBottom:'12px',background:'rgba(94,200,248,0.08)',border:'1px solid var(--accent-blue)',fontSize:'13px',fontWeight:'700',color:'var(--accent-blue)',letterSpacing:'0.04em'}}>
                {achTab === 'achievements' ? '📋 Editing: ACHIEVEMENTS (Section 1)' : '🎓 Editing: CERTIFICATES (Section 2)'}
              </div>
              
              {achTab === 'achievements'
                ? <ListEditor key="achievements_list" contentKey={'achievements_list'} content={content} sc={sc} label="Achievement" />
                : <ListEditor key="certificates_list" contentKey={'certificates_list'} content={content} sc={sc} label="Certificate" />}
            </div>
          </Section>
        )}

        {/* ── CONTACT ── */}
        {activeSection === 'contact' && (
          <Section title="08 — Contact">
            <Field label="Section Headline (HTML allowed)" value={content.contact_headline || ''} onChange={v => sc('contact_headline', v)} hint="Use <br/> for line breaks. e.g. Have a project idea<br/>in mind?" />
            <Field label="Section Subtext" value={content.contact_subtext || ''} onChange={v => sc('contact_subtext', v)} multiline />
            
            <Divider label="Status Info Pills" />
            <Row>
              <Field label="Info Pill 1 (Red Dot)" value={content.contact_pill_1 || ''} onChange={v => sc('contact_pill_1', v)} hint="default: RESPONSE TIME: < 24H" />
              <Field label="Info Pill 2 (Green Dot)" value={content.contact_pill_2 || ''} onChange={v => sc('contact_pill_2', v)} hint="default: AVAILABILITY: SELECT PROJECTS" />
            </Row>

            <Divider label="Direct Call Booking" />
            <Row>
              <Field label="Call Prompt Text" value={content.contact_call_prompt || ''} onChange={v => sc('contact_call_prompt', v)} hint="default: Prefer direct scheduling?" />
              <Field label="Call Button Text" value={content.contact_call_btn_text || ''} onChange={v => sc('contact_call_btn_text', v)} hint="default: Book A Call Directly →" />
            </Row>
          </Section>
        )}

        {/* ── FOOTER ── */}
        {activeSection === 'footer' && (
          <Section title="Footer">
            <Row>
              <Field label="Wordmark (big text)" value={content.footer_wordmark || ''} onChange={v => sc('footer_wordmark', v)} hint="e.g. IFAQUE" />
              <Field label="Wordmark Tagline" value={content.footer_tagline || ''} onChange={v => sc('footer_tagline', v)} hint="e.g. CYBERSECURITY PRACTITIONER & DEVELOPER" />
            </Row>
            <Field label="Copyright" value={content.footer_copyright || ''} onChange={v => sc('footer_copyright', v)} hint="e.g. ©2026" />
            <Divider label="Contact Info" />
            <Field label="Email" value={content.footer_email || ''} onChange={v => sc('footer_email', v)} hint="e.g. mdabdullah2002111@gmail.com" />
            <Field label="Phone / WhatsApp" value={content.footer_phone || ''} onChange={v => sc('footer_phone', v)} hint="e.g. 01701826202" />
            <Field label="Location" value={content.footer_location || ''} onChange={v => sc('footer_location', v)} hint="e.g. Dhaka, Bangladesh" />
            <Divider label="Social Links" />
            <Field label="LinkedIn URL" value={content.social_linkedin || ''} onChange={v => sc('social_linkedin', v)} />
            <Field label="GitHub URL" value={content.social_github || ''} onChange={v => sc('social_github', v)} />
          </Section>
        )}
      </main>
    </div>
  )
}

// ─── UI Primitives ──────────────────────────────────────────────────────────────
function Section({ title, children, titleColor }) {
  return (
    <div>
      <h2 style={{fontSize:'20px',fontWeight:'800',textTransform:'uppercase',letterSpacing:'0.04em',marginBottom:'8px',color: titleColor || 'var(--text-primary)'}}>{title}</h2>
      <div style={{height:'2px',background:'var(--accent-blue)',width:'40px',marginBottom:'40px'}} />
      {children}
    </div>
  )
}

function Divider({ label }) {
  return (
    <div style={{display:'flex',alignItems:'center',gap:'12px',margin:'28px 0 20px'}}>
      <div style={{fontSize:'10px',color:'var(--accent-blue)',letterSpacing:'0.1em',fontWeight:'700',whiteSpace:'nowrap'}}>{label}</div>
      <div style={{flex:1,height:'1px',background:'var(--line)'}} />
    </div>
  )
}

function Row({ children }) {
  return <div style={{display:'grid',gridTemplateColumns:`repeat(${Array.isArray(children) ? children.length : 1}, 1fr)`,gap:'16px'}}>{children}</div>
}

function Label({ children }) {
  return <div style={{fontSize:'10px',color:'var(--text-faint)',letterSpacing:'0.1em',marginBottom:'16px',fontWeight:'700'}}>{children}</div>
}

function Field({ label, value, onChange, onBlur, hint, multiline }) {
  const base = {width:'100%',padding:'10px 12px',background:ADMIN_BG,border:'1px solid rgba(0,0,0,0.12)',color:ADMIN_TEXT,fontSize:'13px',fontFamily:'var(--mono)',boxSizing:'border-box',outline:'none',transition:'border-color 0.2s'}
  return (
    <div style={{marginBottom:'20px'}}>
      <label style={{display:'block',fontSize:'11px',marginBottom:'6px',color:'var(--text-dim)',letterSpacing:'0.04em'}}>{label}</label>
      {multiline
        ? <textarea value={value || ''} onChange={e => onChange(e.target.value)} onBlur={e => onBlur && onBlur(e.target.value)}
            style={{...base,minHeight:'90px',resize:'vertical'}} />
        : <input value={value || ''} onChange={e => onChange(e.target.value)} onBlur={e => onBlur && onBlur(e.target.value)}
            style={base} />
      }
      {hint && <div style={{fontSize:'10px',color:'var(--text-faint)',marginTop:'5px'}}>{hint}</div>}
    </div>
  )
}

function AddButton({ onClick, children }) {
  return (
    <button onClick={onClick}
      style={{padding:'12px 24px',border:'none',background:'var(--accent-blue)',color:ADMIN_TEXT,fontFamily:'var(--mono)',fontSize:'12px',letterSpacing:'0.06em',cursor:'pointer',transition:'all 0.2s',width:'100%',marginTop:'8px'}}>
      {children}
    </button>
  )
}

function DeleteButton({ onClick }) {
  return (
    <button onClick={() => { if (window.confirm('Delete this item?')) onClick() }}
      style={{padding:'6px 14px',border:'none',background:'var(--accent-blue)',color:ADMIN_TEXT,fontFamily:'var(--mono)',fontSize:'10px',letterSpacing:'0.06em',cursor:'pointer'}}>
      DELETE
    </button>
  )
}
