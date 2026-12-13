import { TextureLoader } from 'three'

/** One timeout for the transfer, including its body. The caller chooses a
 * material-specific fallback so one missing detail cannot hold up the city. */
export async function fetchArt(path: string) {
  const response = await fetch(path, { signal: AbortSignal.timeout(22000) })
  if (!response.ok) throw Error('Missing art: ' + path)
  return response
}

export async function readTexture(path: string) {
  const res = await fetchArt(path)
  const local = URL.createObjectURL(await res.blob())
  try {
    return await new TextureLoader().loadAsync(local)
  } finally {
    URL.revokeObjectURL(local)
  }
}
