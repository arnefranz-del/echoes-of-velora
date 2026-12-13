import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3, WebGLRenderTarget } from 'three'
import { sunlight, SunVeil } from '../src/render/sun'

test('Sun shafts use the light bearing and only run in a high-quality view facing it', () => {
  const scene = new WebGLRenderTarget(1281, 721)
  const camera = new PerspectiveCamera(54, 1281 / 721, 0.045, 325)
  const veil = new SunVeil('')
  for (const era of [1926, 2126] as const) {
    const sun = sunlight(era, new Vector3())
    camera.lookAt(sun)
    camera.updateMatrixWorld()
    assert.equal(veil.update(camera, era, scene, false), 0)
    assert.equal(veil.update(camera, era, scene, true), 1)
    assert.deepEqual([veil.target.width, veil.target.height], [321, 181])
    const uv = veil.shader.uniforms.sun.value
    assert.ok(Math.hypot(uv.x - 0.5, uv.y - 0.5) < 1e-6)
    camera.lookAt(sun.negate())
    camera.updateMatrixWorld()
    assert.equal(veil.update(camera, era, scene, true), 0)
  }
  veil.dispose()
  scene.dispose()
})
