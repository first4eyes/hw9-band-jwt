import { useEffect, useState } from 'react'
import { messageOf, restoreSession, signOut, type User } from './api'
import AuthForm from './AuthForm'
import ProfileCard from './ProfileCard'

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    restoreSession()
      .then((found) => active && setUser(found))
      .catch((reason: unknown) => active && setError(messageOf(reason)))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const leave = async () => {
    setError('')
    try {
      await signOut()
      setUser(null)
    } catch (reason) {
      setError(messageOf(reason))
    }
  }

  if (loading) {
    return (
      <div className="loading" role="status">
        <div className="bars"><i /><i /><i /><i /></div>
        Настраиваем инструменты…
      </div>
    )
  }

  return (
    <>
      <header>
        <strong>Медная сойка</strong>
        {user && <div>{user.username} <button type="button" className="quiet" onClick={leave}>Выйти</button></div>}
      </header>
      <main>
        <section className="intro">
          <h1>{user ? `Привет, ${user.profile.first_name || user.username}` : 'Играем инди-фолк и ищем своих'}</h1>
          <p>
            {user
              ? 'Здесь ваша анкета участника группы. Её можно изменить в любой момент.'
              : 'Репетируем в Бишкеке по выходным. Зарегистрируйтесь и расскажите, на чём играете.'}
          </p>
        </section>
        <section className="card">
          {error && <p className="error" role="alert">{error}</p>}
          {user
            ? <ProfileCard user={user} onSaved={setUser} />
            : <AuthForm onSuccess={(next) => { setError(''); setUser(next) }} />}
        </section>
      </main>
    </>
  )
}
