const ZAPIER_WEBHOOK = 'https://hooks.zapier.com/hooks/catch/27048774/ungz5jj/'

export async function saveWaitlist(name: string, email: string) {
  const response = await fetch(ZAPIER_WEBHOOK, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name,
      email,
      date: new Date().toISOString(),
      source: 'landing',
    }),
  })

  if (!response.ok) {
    throw new Error('Error al guardar')
  }
}

