// Opt into software WebGL in a disposable, headless test browser. Keep the
// default path identical to a normal launch, including when a GPU is available.
export function renderArgs(url) {
  if (process.env.SWIFTSHADER !== '1') return []
  const { hostname, origin } = new URL(url)
  if (
    ['localhost', '127.0.0.1', '[::1]'].includes(hostname) ||
    origin === 'https://echoes-of-velora.kitchen-build.workers.dev'
  ) {
    return ['--use-angle=swiftshader']
  }
  throw Error('Use the local preview or Velora to test the software renderer.')
}
