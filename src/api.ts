// Работа с бэкендом и JWT.
// access-токен живёт несколько минут и хранится только в памяти.
// refresh-токен сервер кладёт в HttpOnly cookie, из JavaScript он не виден.
const API_URL = import.meta.env.VITE_API_URL ?? 'https://inai-col3.fishrungames.com'

export interface User {
  id: number
  username: string
  profile: { first_name: string; specialization: string; specialization_display?: string; bio: string }
}

interface AuthResponse {
  access: string
  user?: User
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

let accessToken: string | null = null
let refreshing: Promise<string> | null = null

/** Достаёт текст ошибки из ответа вида {detail: "..."} или {username: ["..."]} */
function errorText(body: unknown, status: number): string {
  if (status >= 500) return 'Сервер временно не работает. Попробуйте позже.'
  if (body && typeof body === 'object') {
    const first: unknown = Object.values(body).flat()[0]
    if (typeof first === 'string') return first
  }
  return `Запрос не выполнен (код ${status})`
}

async function send<T>(path: string, method: string, body?: object): Promise<T> {
  const headers: Record<string, string> = {}
  if (body) headers['Content-Type'] = 'application/json'
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`

  let response: Response
  try {
    response = await fetch(API_URL + path, {
      method,
      headers,
      body: body && JSON.stringify(body),
      credentials: 'include', // чтобы браузер отправлял cookie с refresh-токеном
    })
  } catch {
    throw new ApiError('Сервер не отвечает. Проверьте интернет или попробуйте позже.', 0)
  }
  const data: unknown = await response.json().catch(() => null)
  if (!response.ok) throw new ApiError(errorText(data, response.status), response.status)
  return data as T
}

/** Получает новый access-токен. Одновременные вызовы ждут один и тот же запрос. */
function refresh(): Promise<string> {
  refreshing ??= (async () => {
    accessToken = null
    const { access } = await send<AuthResponse>('/api/token/refresh/', 'POST')
    accessToken = access
    return access
  })().finally(() => {
    refreshing = null
  })
  return refreshing
}

function secondsLeft(token: string): number {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return (JSON.parse(atob(payload)) as { exp: number }).exp - Date.now() / 1000
  } catch {
    return 0
  }
}

/** Возвращает access-токен, который точно не истечёт в ближайшие 20 секунд. */
export async function getFreshToken(): Promise<string> {
  return accessToken && secondsLeft(accessToken) > 20 ? accessToken : refresh()
}

/** Запрос от имени пользователя: при ответе 401 обновляет токен и повторяет один раз. */
async function authorized<T>(path: string, method: string, body?: object): Promise<T> {
  await getFreshToken()
  try {
    return await send<T>(path, method, body)
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error
    await refresh()
    return send<T>(path, method, body)
  }
}

export interface Role {
  value: string
  label: string
}

/** Список ролей открыт для всех, токен не нужен. */
export const loadRoles = () => send<Role[]>('/api/specializations/', 'GET')

export const loadProfile = () => authorized<User>('/api/profile/', 'GET')

export const saveProfile = (changes: Partial<User['profile']>) =>
  authorized<User>('/api/profile/', 'PATCH', changes)

export async function signIn(mode: 'login' | 'register', username: string, password: string): Promise<User> {
  accessToken = null
  const { access, user } = await send<AuthResponse>(`/api/${mode}/`, 'POST', { username, password })
  accessToken = access
  return user ?? loadProfile()
}

/** Восстанавливает вход после перезагрузки страницы. null — пользователь не вошёл. */
export async function restoreSession(): Promise<User | null> {
  try {
    await refresh()
    return await loadProfile()
  } catch (error) {
    if (error instanceof ApiError && error.status >= 400 && error.status < 500) return null
    throw error
  }
}

export async function signOut(): Promise<void> {
  try {
    await authorized('/api/logout/', 'POST')
  } catch (error) {
    // 401 значит, что сессии уже нет. Остальные ошибки показываем пользователю.
    if (!(error instanceof ApiError) || error.status !== 401) throw error
  }
  accessToken = null
}

export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Что-то пошло не так'
