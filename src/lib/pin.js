// PIN-kod ochiq holda saqlanmaydi — faqat SHA-256 xeshi
export async function hashPin(pin, salt = 'bank-tizimi') {
  const data = new TextEncoder().encode(`${salt}:${pin}`)
  const buf = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('')
}
