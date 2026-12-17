import { useEffect, useState, type FormEvent } from 'react'
import { loadRoles, messageOf, saveProfile, type Role, type User } from './api'

// Запасной список на случай, если сервер не отдал роли
const DEFAULT_ROLES: Role[] = [
  { value: 'vocals', label: 'Вокал' },
  { value: 'guitar', label: 'Гитара' },
  { value: 'bass', label: 'Бас-гитара' },
  { value: 'drums', label: 'Ударные' },
  { value: 'keys', label: 'Клавишные' },
  { value: 'other', label: 'Другое' },
]

interface Props {
  user: User
  onSaved: (user: User) => void
}

export default function ProfileCard({ user, onSaved }: Props) {
  const { first_name, specialization, specialization_display, bio } = user.profile
  const [draft, setDraft] = useState<{ first_name: string; specialization: string; bio: string } | null>(null)
  const [roles, setRoles] = useState(DEFAULT_ROLES)
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    loadRoles().then(setRoles).catch(() => undefined) // останется запасной список
  }, [])

  const roleName = specialization_display || roles.find((role) => role.value === specialization)?.label

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!draft) return
    setBusy(true)
    setError('')
    try {
      onSaved(await saveProfile(draft))
      setDraft(null)
      setSaved(true)
    } catch (reason) {
      setError(messageOf(reason))
    } finally {
      setBusy(false)
    }
  }

  // Режим просмотра
  if (!draft) {
    return (
      <div>
        <h2>Моя анкета</h2>
        {saved && <p className="saved" role="status">Анкета сохранена</p>}
        <dl>
          <dt>Логин</dt><dd>{user.username}</dd>
          <dt>Имя</dt><dd>{first_name || 'не указано'}</dd>
          <dt>Роль в группе</dt><dd>{roleName || 'не указана'}</dd>
          <dt>О себе</dt><dd>{bio || 'пока пусто'}</dd>
        </dl>
        <button type="button" onClick={() => { setSaved(false); setDraft({ first_name, specialization: specialization || 'other', bio }) }}>
          Изменить анкету
        </button>
      </div>
    )
  }

  // Режим редактирования
  return (
    <form onSubmit={submit}>
      <h2>Изменить анкету</h2>
      <label>
        Имя
        <input maxLength={100} value={draft.first_name} onChange={(e) => setDraft({ ...draft, first_name: e.target.value })} />
      </label>
      <label>
        Роль в группе
        <select value={draft.specialization} onChange={(e) => setDraft({ ...draft, specialization: e.target.value })}>
          {roles.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}
        </select>
      </label>
      <label>
        О себе
        <textarea rows={4} value={draft.bio} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="submit" disabled={busy}>{busy ? 'Сохраняем…' : 'Сохранить'}</button>
      <button type="button" className="quiet" onClick={() => { setDraft(null); setError('') }}>Отмена</button>
    </form>
  )
}
