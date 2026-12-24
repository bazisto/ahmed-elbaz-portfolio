// The GitHub key stays on this device, locked with the owner's password. It is
// opened into memory after login and never written anywhere in plain form.
const PLACE = 'baz.admin', ROUNDS = 600000
const bytes = text => Uint8Array.from(atob(text), c => c.charCodeAt(0))
const text = data => btoa(String.fromCharCode(...new Uint8Array(data)))

async function keyFrom(password, salt, rounds) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
export const known = () => { try { return JSON.parse(localStorage.getItem(PLACE)) } catch { return null } }
export async function lock(secret, password, about = {}) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12))
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(password, salt, ROUNDS), new TextEncoder().encode(secret))
  localStorage.setItem(PLACE, JSON.stringify({ ...about, rounds: ROUNDS, salt: text(salt), iv: text(iv), data: text(data) }))
}
// Returns null when the password is wrong: AES-GCM refuses a wrong key by itself.
export async function unlock(password) {
  const box = known()
  if (!box) return null
  const key = await keyFrom(password, bytes(box.salt), box.rounds)
  try { return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(box.iv) }, key, bytes(box.data))) } catch { return null }
}
export const forget = () => localStorage.removeItem(PLACE)
