import { useState, useEffect } from 'react'

export default function App() {
  const [email, setEmail] = useState('treasurer@hoa.com')
  const [password, setPassword] = useState('password')
  const [user, setUser] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState('dues')
  const [dues, setDues] = useState([])
  const [lots, setLots] = useState([])
  const [payments, setPayments] = useState([])

  const API = 'http://localhost/it304-3c-visitacion-kylle-froi/api'

  async function login(e) {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      const res = await fetch(`${API}/login.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Login failed')
      setUser(data.user)
    } catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }

  useEffect(() => {
    if (!user) return
    fetch(`${API}/dues.php`).then(r => r.json()).then(d => setDues(d.dues || []))
    fetch(`${API}/lots.php`).then(r => r.json()).then(d => setLots(d.lots || []))
    fetch(`${API}/payments.php`).then(r => r.json()).then(d => setPayments(d.payments || []))
    

  }, [user])

  if (!user) {
    return (
      <div style={{ fontFamily: 'sans-serif', maxWidth: 400, margin: '60px auto', padding: 20, border: '1px solid #ddd', borderRadius: 12 }}>
        <h1 style={{ textAlign: 'center' }}>🏠 HOA Dues Tracker</h1>
        <p style={{ textAlign: 'center', color: '#666' }}>Visitacion HOA - Login</p>
        <form onSubmit={login}>
          <label>Email</label>
          <input value={email} onChange={e => setEmail(e.target.value)} style={{ display: 'block', width: '100%', padding: 10, margin: '5px 0 15px', boxSizing: 'border-box' }} />
          <label>Password</label>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} style={{ display: 'block', width: '100%', padding: 10, margin: '5px 0 15px', boxSizing: 'border-box' }} />
          {error && <p style={{ color: 'red' }}>{error}</p>}
          <button disabled={loading} style={{ width: '100%', padding: 12, background: '#2e7d32', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer' }}>{loading ? 'Logging in...' : 'Login'}</button>
        </form>
        <div style={{ marginTop: 15, fontSize: 13, background: '#f5f5f5', padding: 10, borderRadius: 8 }}>
          <b>Test (password: password)</b><br />Treasurer: treasurer@hoa.com<br />Homeowner: maria@gmail.com
        </div>
      </div>
    )
  }

  const btn = (active) => ({ padding: '10px 16px', marginRight: 8, background: active ? '#2e7d32' : '#eee', color: active ? 'white' : 'black', border: 'none', borderRadius: 8, cursor: 'pointer' })

  return (
    <div style={{ fontFamily: 'sans-serif', maxWidth: 900, margin: '20px auto', padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>🏠 HOA Dues Tracker</h1>
        <button onClick={() => setUser(null)} style={{ padding: '8px 16px', background: '#c62828', color: 'white', border: 'none', borderRadius: 8 }}>Logout</button>
      </div>
      <p>Welcome, <b>{user.name}</b> ({user.role}) - {user.email}</p>

      <div style={{ margin: '20px 0' }}>
        <button style={btn(tab === 'dues')} onClick={() => setTab('dues')}>💰 Dues ({dues.length})</button>
        <button style={btn(tab === 'lots')} onClick={() => setTab('lots')}>🏘️ Lots ({lots.length})</button>
        <button style={btn(tab === 'payments')} onClick={() => setTab('payments')}>🧾 Payments ({payments.length})</button>
      </div>


      {tab === 'dues' && (
        <div>
          <h2>Monthly Dues</h2>
          {dues.length === 0 ? <p>Walay dues pa.</p> : dues.map(d => (
            <div key={d.id} style={{ border: '1px solid #ddd', padding: 15, borderRadius: 10, marginBottom: 10, display: 'flex', justifyContent: 'space-between' }}>
              <div><b>{d.month}</b><br /><span style={{ color: '#666' }}>{d.description}</span></div>
              <b style={{ color: '#2e7d32', fontSize: 18 }}>₱{Number(d.monthly_amount).toLocaleString()}</b>
            </div>
          ))}
        </div>
      )}

      {tab === 'lots' && (
        <div>
          <h2>Lots / Homeowners</h2>
          {lots.length === 0 ? <p>Walay lots pa.</p> : lots.map(l => (
            <div key={l.id} style={{ border: '1px solid #ddd', padding: 15, borderRadius: 10, marginBottom: 10, display: 'flex', justifyContent: 'space-between' }}>
              <div><b>Block {l.block} - Lot {l.lot}</b><br /><span style={{ color: '#666' }}>{l.owner || 'No owner'}</span></div>
              <span style={{ background: l.status === 'occupied' ? '#e8f5e9' : '#fff3e0', padding: '4px 10px', borderRadius: 20, height: 'fit-content' }}>{l.status}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'payments' && (
        <div>
          <h2>Payments</h2>
          {payments.length === 0 ? <p>Walay payments pa.</p> : payments.map(p => (
            <div key={p.id} style={{ border: '1px solid #ddd', padding: 15, borderRadius: 10, marginBottom: 10, display: 'flex', justifyContent: 'space-between' }}>
              <div><b>{p.owner || 'Unknown'} - Block {p.block} Lot {p.lot}</b><br /><span style={{ color: '#666' }}>{p.month} • {p.payment_date} • {p.method}</span></div>
              <b style={{ color: '#2e7d32' }}>₱{Number(p.amount).toLocaleString()}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}