import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  Vector4,
  type Vector3,
  type Color,
} from 'three'
import { V, type Joint } from './sculpt'

export type Whisker = [start: Vector3, control: Vector3, end: Vector3, radius: number, colour: Color]

// The two vertices of a section have the same centre. Project its tangent
// with the perspective divide included, then expand perpendicular to it in
// target pixels. The extra margin is for the fragment's coverage filter.
const ribbon = `
 #include <project_vertex>
 vec3 axis = normalize(mat3(modelViewMatrix) * whiskerAxis);
 vec4 slope = projectionMatrix * vec4(axis, 0.);
 vec2 direction = (slope.xy * gl_Position.w - gl_Position.xy * slope.w) * targetSize.zw;
 vec2 across = vec2(-direction.y,direction.x) / max(length(direction), .00001);
 float density = .5 * targetSize.w * projectionMatrix[1].y * length(modelViewMatrix[1].xyz) / max(.001, gl_Position.w);
 float radius = abs(signedRadius) * density;
 float edge = sign(signedRadius) * (radius + .76);
 gl_Position.xy += across * edge * (2. * gl_Position.w) / max(vec2(1.),targetSize.zw);
 band = vec2(edge,radius);
 // Use the lit side of a fine cylinder, with a bias toward the upper half.
 vec3 eye = normalize(-mvPosition.xyz);
 vNormal = normalize(eye - axis*dot(axis,eye) + .43 * vNormal);
`
// Subtracting the two filtered edges gives a fading, area-proportional
// response even when the centre line is thinner than a single pixel.
const coverage = `
 #include <color_fragment>
 float x = abs(band.x);
 float alpha = smoothstep(-.68,.68,band.y - x) - smoothstep(-.68,.68,-band.y - x);
 diffuseColor.a *= alpha;
`

/** Whiskers stay fixed to the skull. The same head transform drives the
 * skinned whisker pads and this single batch of narrow, tapered ribbons. */
export function addWhiskers(head: Joint, guides: Whisker[]) {
  const positions: number[] = [],
    normals: number[] = [],
    axes: number[] = [],
    colours: number[] = [],
    radii: number[] = [],
    indices: number[] = []
  const steps = 12
  const p = V(),
    tangent = V()
  for (const [start, control, end, radius, c] of guides) {
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        u = 1 - t
      p.copy(start)
        .multiplyScalar(u * u)
        .addScaledVector(control, 2 * t * u)
        .addScaledVector(end, t * t)
        .sub(head.rest)
      tangent
        .copy(control)
        .sub(start)
        .multiplyScalar(u)
        .addScaledVector(end, t)
        .addScaledVector(control, -t)
        .normalize()
      const r = radius * (1 - 0.35 * t - 0.63 * t * t)
      const a = radii.length
      const shade = 0.63 + 0.42 * Math.sin(t * 2.35)
      for (const side of [-1, 1]) {
        positions.push(p.x, p.y, p.z)
        normals.push(0.2 * Math.sign(p.x), 0.75, -0.7)
        axes.push(tangent.x, tangent.y, tangent.z)
        colours.push(c.r * shade, c.g * shade, c.b * shade)
        radii.push(r * side)
      }
      if (i < steps) indices.push(a, a + 2, a + 1, a + 2, a + 3, a + 1)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geometry.setAttribute('whiskerAxis', new Float32BufferAttribute(axes, 3))
  geometry.setAttribute('signedRadius', new Float32BufferAttribute(radii, 1))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  const material = new MeshStandardMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.754,
    depthWrite: false,
    side: DoubleSide,
    roughness: 0.65,
  })
  material.forceSinglePass = true
  const viewport = new Vector4(0, 0, 1, 1)
  material.onBeforeCompile = (shader) => {
    shader.uniforms.targetSize = { value: viewport }
    shader.vertexShader =
      `
   uniform vec4 targetSize;
   attribute vec3 whiskerAxis;
   attribute float signedRadius;
   varying vec2 band;
  ` + shader.vertexShader.replace('#include <project_vertex>', ribbon)
    shader.fragmentShader =
      'varying vec2 band;\n' +
      shader.fragmentShader
        .replace('#include <color_fragment>', coverage)
        // Soften the brightest glints before blending into the HDR target.
        .replace(
          '#include <opaque_fragment>',
          `
     outgoingLight /= 1. + .49 * max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b);
     #include <opaque_fragment>`,
        )
        // Negative X scale in the reunion swaps the winding, but the fibre's
        // rounded normal still faces the same way relative to the camera.
        .replace(
          '#include <normal_fragment_begin>',
          '#include <normal_fragment_begin>\nnormal *= faceDirection;',
        )
  }
  material.customProgramCacheKey = () => 'velora-whiskers-v1'
  const mesh = new Mesh(geometry, material)
  mesh.name = 'Whiskers'
  mesh.renderOrder = 2
  mesh.onBeforeRender = (renderer) => {
    renderer.getCurrentViewport(viewport)
  }
  head.add(mesh)
  return () => {
    mesh.removeFromParent()
    geometry.dispose()
    material.dispose()
  }
}
