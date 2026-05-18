import { useState } from 'react'

const CREDS = {
  owner: { username: 'owner', password: 'sgd2026' },
  staff: { username: 'staff', password: 'sgd0000' },
}

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    if (username === CREDS.owner.username && password === CREDS.owner.password) {
      onLogin('owner')
    } else if (username === CREDS.staff.username && password === CREDS.staff.password) {
      onLogin('staff')
    } else {
      setError('Invalid username or password.')
    }
  }

  return (
    <div className="login-screen">
      <div className="page-rim" />
      <div className="login-card">
        <div className="login-header">
          <p className="login-brand">Sufficient Grace</p>
          <h1 className="login-logo">Ledgr</h1>
          <p className="login-tagline">Business Accounting</p>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Username</label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="Enter username"
              autoFocus
              autoComplete="username"
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter password"
              autoComplete="current-password"
            />
          </div>
          {error && <p className="form-error-msg">{error}</p>}
          <button type="submit" className="btn btn-primary btn-full">
            Sign In
          </button>
        </form>
      </div>
    </div>
  )
}
