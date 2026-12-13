import * as T from 'three'
import { inscription, isSign, type Sign } from './inscriptions'
import { fetchArt, readTexture } from '../art'
import { cottonShader } from './linen'
import { CitySun } from './citySun'
import { weather } from './weathering'
import { rainUniforms } from './rain'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { rng, type Quality, type Era } from '../core/types'

const tiles = {
  rug: 1.75,
  linen: 1.06,
  stone: 2.6,
  plank: 2.85,
  wall: 3.72,
  bronze: 1.524,
  brick: 3.6,
  clay: 2.65,
  slate: 2.8,
  verdigris: 3.6,
  bark: 1.6,
  grass: 2.3,
  paving: 2.25,
}
type Tile = keyof typeof tiles
export type Paint =
  | Tile
  | Sign
  | 'scree'
  | 'cotton'
  | 'pennant'
  | 'lily'
  | 'iron'
  | 'metal'
  | 'copper'
  | 'plain'
  | 'palazzo'
  | 'window'
  | 'glass'
  | 'gold'
  | 'light'
  | 'water'
  | 'leaf'
  | 'foliage'
  | 'frost'
  | 'black'
  | 'dial'
  | 'mural'
  | 'glow'
  | 'ao'
  | 'fabric'
  | 'far'
  | 'wet'
  | 'dew'
  | 'chalk'
export const scaleOf = (p: Paint) => (p in tiles ? tiles[p as Tile] : 1)
const plane = (w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) => {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  paint(el.getContext('2d')!)
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  return map
}
export function vignette(white = false) {
  return plane(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    const base = white ? '255,255,255' : '21,11,15'
    for (const [p, v] of [
      [0, 1],
      [0.28, 0.6],
      [0.6, 0.19],
      [0.85, 0.04],
      [1, 0],
    ])
      g.addColorStop(p, 'rgba(' + base + ',' + v + ')')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}
/** Light through the telescope's six vanes. A sharp core remains legible
 * across town, with a much fainter skirt close to the glass. */
export function beacon() {
  return plane(256, 256, (c) => {
    const cap = c.createImageData(256, 256)
    for (let i = 0; i < 256 * 256; i++) {
      const x = ((i % 256) - 127.5) / 127.5,
        y = (Math.floor(i / 256) - 127.5) / 127.5
      const radius = Math.hypot(x, y)
      const vanes = Math.pow(Math.abs(Math.cos(3 * Math.atan2(y, x) + 0.36)), 89)
      const intensity =
        1.44 * Math.exp(-radius * 7.7) +
        0.346 * Math.exp(-radius * 3.1) +
        vanes * 0.54 * Math.exp(-radius * 3.16)
      const a = Math.round(255 * Math.min(1, intensity) * Math.max(0, 1 - radius * radius))
      cap.data.set([255, 255, 255, a], 4 * i)
    }
    c.putImageData(cap, 0, 0)
  })
}
function dial() {
  return plane(512, 512, (c) => {
    c.translate(256, 256)
    c.beginPath()
    c.arc(0, 0, 254, 0, 2 * Math.PI)
    c.clip()
    c.fillStyle = '#ffecb7'
    c.fillRect(-256, -256, 512, 512)
    c.strokeStyle = '#422a21'
    c.lineWidth = 7
    for (const r of [237, 209, 94, 12]) {
      c.beginPath()
      c.arc(0, 0, r, 0, Math.PI * 2)
      c.stroke()
    }
    c.lineWidth = 2
    c.fillStyle = '#372827'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 0; i < 60; i++) {
      c.fillRect(-2, -235, i % 5 ? 3 : 6, i % 5 ? 12 : 24)
      if (i % 5 === 0) {
        c.font = 'bold 47px Georgia'
        c.fillText(['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i / 5], 0, -169)
      }
      c.rotate(Math.PI / 30)
    }
    c.rotate(-0.97)
    c.fillRect(-6, -133, 12, 164)
    c.rotate(2.07)
    c.fillRect(-4, -202, 8, 227)
    c.beginPath()
    c.arc(0, 0, 16, 0, Math.PI * 2)
    c.fillStyle = '#bc8130'
    c.fill()
  })
}
function mural() {
  return plane(512, 512, (c) => {
    c.strokeStyle = '#f4dd93'
    c.fillStyle = '#254e58'
    c.fillRect(0, 0, 512, 512)
    c.translate(256, 256)
    c.lineWidth = 3
    for (let i = 0; i < 12; i++) {
      c.beginPath()
      c.arc(0, 0, 247 - i * 17, 0, Math.PI * 2)
      c.stroke()
      c.rotate(2.4)
      c.beginPath()
      c.moveTo(0, -242)
      c.lineTo(0, 242)
      c.stroke()
      c.beginPath()
      c.arc(0, i * 20, 6, 0, Math.PI * 2)
      c.fillStyle = '#efcf7e'
      c.fill()
    }
  })
}
const tinted = (
  color: string,
  roughness: number,
  metalness = 0,
  extra: T.MeshStandardMaterialParameters = {},
) => new T.MeshStandardMaterial({ color, roughness, metalness, vertexColors: true, ...extra })
const basic = (extra: T.MeshBasicMaterialParameters = {}) =>
  new T.MeshBasicMaterial({ vertexColors: true, ...extra })
// Four independent channels of repeatable, mipmapped variation. One 16 KiB
// tile gives us coarse hollows, capillary stains and very fine surface slopes.
function rainGrain() {
  const random = rng(65213)
  const pixels = Uint8Array.from({ length: 64 * 64 * 4 }, () => random() * 256)
  const map = new T.DataTexture(pixels, 64, 64)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.needsUpdate = true
  return map
}
export class Palette {
  private readonly colors = new Map<Paint, T.Material>()
  private readonly textures = new Set<T.Texture>()
  private readonly pool = new Map<string, T.Texture>()
  private readonly skies = new Map<Era, T.Texture>()
  private quality: Quality = 'high'
  readonly warnings = new Set<string>()
  readonly citySun = new CitySun()
  readonly rain = rainUniforms()
  readonly years = { value: 0 }
  readonly detail = { value: 1 }
  readonly time = { value: 0 }
  readonly strength = { value: 1 }
  private disposed = false
  constructor() {
    const local = (map: T.Texture) => {
      this.textures.add(map)
      return map
    }
    const entries: Partial<Record<Paint, T.Material>> = {
      cotton: tinted('#ffffff', 0.94, 0, { side: T.DoubleSide }),
      pennant: tinted('#ffffff', 0.94, 0, { side: T.DoubleSide }),
      scree: tinted('#ffffff', 0.92, 0, { side: T.DoubleSide }),
      palazzo: tinted('#ffffff', 0.86),
      plain: tinted('#ffffff', 0.81),
      fabric: tinted('#ffffff', 0.97, 0, { side: T.DoubleSide }),
      metal: tinted('#ffffff', 0.44, 0.55),
      copper: tinted('#ffffff', 0.43, 0.58),
      iron: tinted('#ffffff', 0.59, 0.48),
      gold: tinted('#ffedc5', 0.26, 0.66),
      glass: tinted('#ceecea', 0.19, 0.44, {
        transparent: true,
        opacity: 0.38,
        side: T.DoubleSide,
        depthWrite: false,
        forceSinglePass: true,
      }),
      window: tinted('#ffffff', 0.14, 0.4, { envMapIntensity: 1.3 }),
      wet: tinted('#ffffff', 0.09, 0.46, { transparent: true, opacity: 0.46, depthWrite: false }),
      lily: tinted('#ffffff', 0.45, 0.02, { side: T.DoubleSide }),
      dew: tinted('#e3fceb', 0.098, 0.39, {
        transparent: true,
        opacity: 0.49,
        envMapIntensity: 1.55,
        depthWrite: false,
      }),
      water: tinted('#8fbec8', 0.125, 0.36, { envMapIntensity: 1.42 }),
      light: basic({ toneMapped: false }),
      glow: basic({
        toneMapped: false,
        blending: T.AdditiveBlending,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        side: T.DoubleSide,
      }),
      frost: tinted('#ffffff', 0.25, 0.25, { side: T.DoubleSide }),
      black: basic(),
      far: tinted('#ffffff', 0.88),
      chalk: tinted('#fff8d5', 0.62, 0, { transparent: true, opacity: 0.83, depthWrite: false }),
      foliage: tinted('#ffffff', 0.88, 0, { side: T.DoubleSide, alphaTest: 0.42 }),
      leaf: tinted('#ffffff', 0.89, 0, { side: T.DoubleSide }),
      dial: tinted('#ffffff', 0.62, 0.12, {
        map: local(dial()),
        alphaTest: 0.47,
        emissive: '#442711',
        emissiveIntensity: 0.3,
      }),
      mural: tinted('#ffffff', 0.4, 0.28, { map: local(mural()) }),
      ao: basic({
        map: local(vignette()),
        depthWrite: false,
        transparent: true,
        opacity: 0.68,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    }
    for (const [k, v] of Object.entries(entries)) this.colors.set(k as Paint, v)
    for (const k of Object.keys(tiles))
      this.colors.set(
        k as Tile,
        tinted(
          '#ffffff',
          k === 'verdigris' ? 0.838 : k === 'bronze' ? 0.61 : 0.97,
          k === 'verdigris' ? 0.48 : k === 'bronze' ? 0.72 : 0,
        ),
      )
    // Use the measured oxidation pattern as a mask for the bell founders'
    // different alloys. Preserve the streak direction and modulate roughness
    // with the material's own ARM texture, including across curved surfaces.
    this.get('bronze').onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
   #ifdef USE_MAP
    vec3 plate=texture2D(map,vMapUv).rgb;
    float polish=smoothstep(.03,.452,plate.r);
    float stain=1.-smoothstep(.017,.059,plate.g);
    diffuseColor.rgb*=mix(vec3(.415,.55,.586),vec3(1.43,1.31,1.06),polish);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.049,.109,.081),stain*.37);
   #endif`,
      )
    }
    this.get('verdigris').onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
   #ifdef USE_MAP
    vec3 plate=texture2D(map,vMapUv).rgb;
    float worn=smoothstep(.026,.154,plate.r);
    vec3 oxide=mix(vec3(.014,.028,.026),vec3(.127,.207,.19),worn);
    diffuseColor.rgb*=mix(oxide,plate*.976,.26);
   #endif`,
      )
    }
    cottonShader(this.get('cotton'), this.time, this.strength)
    cottonShader(this.get('pennant'), this.time, this.strength, true)
    const grain = local(rainGrain()),
      wet = this.get('wet')
    for (const name of ['wall', 'brick', 'palazzo', 'clay', 'slate', 'stone', 'paving'] as const)
      weather(this.get(name), grain, this.years, this.detail)
    this.get('scree').onBeforeCompile = (shader) => {
      shader.uniforms.uPatina = { value: grain }
      shader.vertexShader =
        'varying vec2 vRib; varying vec2 vGrit;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
    vRib=uv; vGrit=position.xz;`,
        )
      shader.fragmentShader =
        'varying vec2 vRib; varying vec2 vGrit;uniform sampler2D uPatina;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
    float mid=.5-vRib.y;
    float rib=1.-smoothstep(.0,.034,mid);
    float sides=1.-smoothstep(0.,.132,abs(fract(vRib.x*6.-mid*2.)-.5));
    float speck=texture2D(uPatina,vGrit*3.48).g;
    diffuseColor.rgb*=.661+.38*speck+.38*vRib.y+rib*.429+sides*.136;`,
        )
    }
    for (const name of [
      'wall',
      'brick',
      'palazzo',
      'clay',
      'slate',
      'stone',
      'paving',
      'far',
      'window',
      'verdigris',
      'metal',
      'plank',
      'bronze',
    ] as const)
      this.citySun.apply(this.get(name))
    const normalMap = () => (this.quality === 'low' ? undefined : this.pool.get('stone-n'))
    wet.customProgramCacheKey = () => 'rain-' + this.pool.has('stone-arm') + '-' + !!normalMap()
    wet.onBeforeCompile = (shader) => {
      const arm = this.pool.get('stone-arm'),
        normal = normalMap()
      shader.uniforms.uGrain = { value: grain }
      Object.assign(shader.uniforms, this.rain)
      if (arm) shader.uniforms.uStoneARM = { value: arm }
      if (normal) shader.uniforms.uStoneNormal = { value: normal }
      shader.vertexShader =
        'varying vec4 vRain; varying vec3 vStreet;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
    #include <begin_vertex>
    vStreet=position;
    vRain=vec4(uv,color.rg+vec2(position.x,-position.z)/max(1.,abs(color.b)));
   `,
        )
      // The rain-catcher's droplet and ripples have ordinary vertex colours.
      // Only the rooftop fans carry a signed, metre-scale tile in the blue channel.
      shader.fragmentShader =
        `
    varying vec4 vRain;
    uniform sampler2D uGrain;
    varying vec3 vStreet;
    uniform mat4 uMirror;
    uniform sampler2D uSheet;
    uniform float uHeight;
    uniform float uRainClock;
    uniform vec4 uDrops[4];
    ${arm ? '#define RAIN_CAVITIES' : ''}
    ${normal ? '#define RAIN_RELIEF' : ''}
    #ifdef RAIN_CAVITIES
     uniform sampler2D uStoneARM;
    #endif
    #ifdef RAIN_RELIEF
     uniform sampler2D uStoneNormal;
    #endif
   ` +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
    #include <color_fragment>
    bool onRoof=abs(vColor.b)>1.5;
    float film=0.,pool=0.,spread=0.;
    vec2 slope=vec2(0.);
    if(onRoof){
     vec2 st=vRain.zw;
     vec4 coarse=texture2D(uGrain,st*.198)-.5;
     vec4 grit=texture2D(uGrain,st*.853)-.5;
     float radial=length(vRain.xy);
     float level=.863-radial+.531*coarse.r+.239*grit.b;
     slope=.052*coarse.gb+.018*grit.rg;
     vec2 relief=vec2(0.);
     #ifdef RAIN_RELIEF
      vec4 pores=texture2D(uGrain,st*3.23)-.5;
      level+=.129*pores.a;
      slope+=.005*pores.gb;
      if(vColor.b>1.5)relief=texture2D(uStoneNormal,st).rg*2.-1.;
     #endif
     #ifdef RAIN_CAVITIES
      if(vColor.b>1.5){
       // Water follows sunken seams first. Leave exposed crowns dry.
       vec2 stone=texture2D(uStoneARM,st).rg;
       level+=.323*(1.-smoothstep(.54,.955,stone.r))+.54*(stone.g-.847);
      }
     #endif
     float aa=clamp(.65*fwidth(radial),.008,.046);
     spread=smoothstep(-.224-aa,-.017+aa,level)*(1.-smoothstep(1.12,1.30,radial));
     if(spread<.007)discard;
     film=smoothstep(-.022-aa,.076+aa,level);
     pool=smoothstep(.03,.394,level);
     slope+=relief*mix(.151,.042,pool);
     if(uRainClock>=0.)for(int i=0;i<4;i++){
      vec4 drop=uDrops[i];
      float age=uRainClock-drop.z;
      if(age>.83 || abs(drop.w-vStreet.y)>.04)continue;
      vec2 d=vStreet.xz-drop.xy;
      float r=length(d),pulse=r-age*.916;
      float amplitude=(1.-smoothstep(.0,.17,abs(pulse)))*(1.-smoothstep(.02,.83,age));
      slope+=vec2(d.x,-d.y)/max(r,.022)*(.174*sin(67.*pulse)*amplitude);
     }
     diffuseColor.rgb=vec3(.076,.111,.125)*(.664+.33*pool);
    }
   `,
          )
          .replace(
            '#include <metalnessmap_fragment>',
            `
    #include <metalnessmap_fragment>
    if(onRoof){
     roughnessFactor=mix(.812,mix(.244,.075,pool),film);
     metalnessFactor=.094;
    }
   `,
          )
          .replace(
            '#include <normal_fragment_maps>',
            `
    #include <normal_fragment_maps>
    if(onRoof)normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,-slope.y));
   `,
          )
          .replace(
            '#include <opaque_fragment>',
            `
    if(onRoof){
     float grazing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
     vec3 reflected=reflectedLight.indirectSpecular*vec3(2.73,2.96,3.1)+reflectedLight.directSpecular*.54;
     float peak=max(reflected.r,max(reflected.g,reflected.b));
     outgoingLight=mix(totalDiffuse*.08,totalDiffuse*.76+reflected/(1.+1.5*peak),film);
     diffuseColor.a=spread*mix(.403,.478+.201*grazing*grazing,film);
     if(abs(vStreet.y-uHeight)<.009){
      vec4 mirror=uMirror*vec4(vStreet,1.);
      vec2 uv=mirror.xy/max(mirror.w,.0001)+slope*.089;
      vec2 edge=min(uv,1.-uv);
      float surface=smoothstep(.002,.047,min(edge.x,edge.y))*film*mix(.44,1.,pool);
      surface*=1.-smoothstep(4.4,8.1,length(vViewPosition));
      vec3 view=texture2D(uSheet,uv).rgb;
      float fresnel=pow(grazing,3.);
      vec3 pane=min(vec3(1.47),view)*vec3(.85,.89,.92);
      outgoingLight=mix(outgoingLight,pane,surface*(.33+.54*fresnel));
      diffuseColor.a+=surface*.134;
     }
    }
    #include <opaque_fragment>
   `,
          )
    }
    this.get('dew').onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    diffuseColor.a=.213+.578*rim*rim;
    outgoingLight=outgoingLight*vec3(.69,.86,.949)+.042;
    #include <opaque_fragment>`,
      )
    }
    this.get('leaf').onBeforeCompile = (shader) => {
      shader.uniforms.uNow = this.time
      shader.uniforms.uWind = this.strength
      shader.vertexShader =
        'uniform float uNow; uniform float uWind;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
   transformed.x += uWind*(.022*sin(uNow*1.6+position.z*2.+position.x*.8)+.008*sin(uNow*2.7+position.y*4.));
   transformed.z += uWind*.017*sin(uNow+position.x*2.8+position.y);`,
        )
    }
    this.get('foliage').onBeforeCompile = this.get('leaf').onBeforeCompile
    this.get('water').onBeforeCompile = (shader) => {
      shader.uniforms.uNow = this.time
      shader.uniforms.uWind = this.strength
      shader.vertexShader =
        'varying vec3 vRipple;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRipple=position;')
      shader.fragmentShader =
        'varying vec3 vRipple; uniform float uNow;uniform float uWind;\n' +
        shader.fragmentShader.replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
   float waves = uWind*uNow*.95;
   float s=sin(vRipple.z*17.+sin(vRipple.x*5.-waves)*2.+waves)*.039+sin(vRipple.x*3.+vRipple.z*7.-waves)*.05;
   normal=normalize(normal+mat3(viewMatrix)*vec3(s*.23,0.,s));`,
        )
    }
  }
  get(k: Paint) {
    if (isSign(k) && !this.colors.has(k)) {
      const tile = inscription(k)
      this.textures.add(tile)
      this.colors.set(k, tinted('#ffffff', 0.42, 0.19, { map: tile }))
    }
    return this.colors.get(k)!
  }
  async load(progress: (percent: number) => void, q: Quality) {
    const jobs: Promise<void>[] = []
    const hdr = new HDRLoader()
    let done = 0
    function report() {
      done++
      progress(done / jobs.length)
    }
    for (const [era, name] of [
      [1926, q === 'low' ? 'sunset' : 'twilight'],
      [2126, q === 'low' ? 'dawn' : 'alpine'],
    ] as const) {
      const url = '/art/' + name + '.hdr'
      jobs.push(
        fetchArt(url)
          .then((res) => res.arrayBuffer())
          .then((buf) => hdr.createDataTexture(buf))
          .then((m) => {
            if (this.disposed) {
              m.dispose()
              return
            }
            m.mapping = T.EquirectangularReflectionMapping
            this.skies.set(era, m)
            this.textures.add(m)
          })
          .catch(() => {
            this.warnings.add(name)
          })
          .finally(report),
      )
    }
    jobs.push(
      readTexture('/art/palazzo.webp')
        .then((m) => {
          if (this.disposed) {
            m.dispose()
            return
          }
          m.colorSpace = T.SRGBColorSpace
          m.wrapS = m.wrapT = T.RepeatWrapping
          m.anisotropy = 4
          this.textures.add(m)
          const mat = this.get('palazzo') as T.MeshStandardMaterial
          mat.map = m
          mat.needsUpdate = true
        })
        .catch(() => {
          this.warnings.add('facade')
        })
        .finally(report),
    )
    jobs.push(
      readTexture('/art/lily.webp')
        .then((m) => {
          if (this.disposed) {
            m.dispose()
            return
          }
          m.colorSpace = T.SRGBColorSpace
          m.anisotropy = 4
          this.textures.add(m)
          const leaf = this.get('lily') as T.MeshStandardMaterial
          leaf.map = m
          leaf.bumpMap = m
          leaf.bumpScale = 0.009
          leaf.needsUpdate = true
        })
        .catch(() => {
          this.warnings.add('lily')
          ;(this.get('lily') as T.MeshStandardMaterial).color.set(0x74a757)
        })
        .finally(report),
    )
    jobs.push(
      readTexture('/art/foliage.webp')
        .then((m) => {
          if (this.disposed) {
            m.dispose()
            return
          }
          m.colorSpace = T.SRGBColorSpace
          this.textures.add(m)
          const leaf = this.get('foliage') as T.MeshStandardMaterial
          leaf.map = m
          leaf.alphaTest = 0.42
          leaf.needsUpdate = true
        })
        .catch(() => {
          this.warnings.add('foliage')
          this.get('foliage').visible = false
        })
        .finally(report),
    )
    for (const tile of Object.keys(tiles))
      for (const suffix of ['', '-n', '-arm']) {
        const key = tile + suffix
        jobs.push(
          readTexture('/art/' + key + '.webp')
            .then((m) => {
              if (this.disposed) {
                m.dispose()
                return
              }
              if (!suffix) m.colorSpace = T.SRGBColorSpace
              m.wrapS = m.wrapT = T.RepeatWrapping
              this.pool.set(key, m)
              this.textures.add(m)
            })
            .catch(() => {
              this.warnings.add(key)
            })
            .finally(report),
        )
      }
    await Promise.all(jobs)
    this.setQuality(q)
  }
  setQuality(q: Quality) {
    this.quality = q
    this.detail.value = q === 'low' ? 0 : 1
    this.get('wet').needsUpdate = true
    for (const tile of Object.keys(tiles) as Tile[]) {
      const mat = this.get(tile) as T.MeshStandardMaterial
      const color = this.pool.get(tile),
        arm = this.pool.get(tile + '-arm'),
        n = this.pool.get(tile + '-n')
      if (color) {
        color.anisotropy = q === 'high' ? 8 : q === 'medium' ? 4 : 2
        color.needsUpdate = true
        mat.map = color
      } else
        mat.color.set(
          {
            rug: '#9b4635',
            linen: '#bd8553',
            wall: '#d7b798',
            bronze: '#d7aa83',
            stone: '#b5a999',
            plank: '#986347',
            brick: '#b96046',
            grass: '#6c8646',
            verdigris: '#579186',
            paving: '#aa7458',
            bark: '#654835',
            slate: '#52616c',
            clay: '#ae5132',
          }[tile],
        )
      mat.normalMap = q === 'low' ? null : n || null
      mat.normalScale.setScalar(
        tile === 'wall' ? 0.77 : tile === 'bronze' ? 1.91 : tile === 'verdigris' ? 1.356 : 0.92,
      )
      mat.roughnessMap = q === 'low' ? null : arm || null
      mat.aoMap = q === 'low' ? null : arm || null
      mat.aoMapIntensity = 0.8
      mat.needsUpdate = true
    }
  }
  sky(era: Era) {
    return this.skies.get(era)
  }
  dispose() {
    this.disposed = true
    this.citySun.dispose()
    this.colors.forEach((m) => m.dispose())
    this.textures.forEach((t) => t.dispose())
    this.skies.clear()
    this.pool.clear()
  }
}
