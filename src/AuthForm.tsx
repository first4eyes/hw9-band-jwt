import { useState, type FormEvent } from 'react'
import { messageOf, signIn, type User } from './api'

export default function AuthForm({ onSuccess }: { onSuccess: (user: User) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      onSuccess(await signIn(mode, username.trim(), password))
    } catch (reason) {
      setError(messageOf(reason))
      setBusy(false)
    }
  }

  const isLogin = mode === 'login'
  return (
    <form onSubmit={submit}>
      <h2>{isLogin ? 'Вход' : 'Регистрация'}</h2>
      <label>
        Логин
        <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
      </label>
      <label>
        {isLogin ? 'Пароль' : 'Пароль, от 6 символов'}
        <input
          type="password" value={password} onChange={(e) => setPassword(e.target.value)}
          autoComplete={isLogin ? 'current-password' : 'new-password'} required
          minLength={isLogin ? undefined : 6}
        />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="submit" disabled={busy}>
        {busy ? 'Подождите…' : isLogin ? 'Войти' : 'Зарегистрироваться'}
      </button>
      <button type="button" className="quiet" onClick={() => { setMode(isLogin ? 'register' : 'login'); setError('') }}>
        {isLogin ? 'Создать аккаунт' : 'Уже есть аккаунт'}
      </button>
    </form>
  )
}
