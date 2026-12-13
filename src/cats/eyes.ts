import { Color, MeshStandardMaterial, Vector3 } from 'three'

/** One shared line of sight for two corneas. The iris contracts within
 * the fixed rim. Catchlights come from the front surface, never the iris. */
export function corneas(era: 1926 | 2126) {
  const warm = era === 2126
  const surface = new MeshStandardMaterial({ roughness: 0.559, metalness: 0 })
  const look = new Vector3(0, 0, 0.32)
  const closure = { value: 0 }
  surface.customProgramCacheKey = () => 'velora-corneas-4'
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uRegard = { value: look }
    shader.uniforms.uClosure = closure
    shader.uniforms.uStroma = { value: new Color(warm ? 0xd69845 : 0x829267) }
    shader.uniforms.uAmber = { value: new Color(warm ? 0xb37323 : 0x848f48) }
    shader.vertexShader =
      'varying vec3 vDiscSide;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vDiscSide=vec3(uv.x-sign(uv.x)*2.,uv.y,sign(uv.x));',
      )
    shader.fragmentShader =
      `
  varying vec3 vDiscSide;
  uniform vec3 uStroma;
  uniform vec3 uAmber;
  uniform vec3 uRegard;
  uniform float uClosure;
  ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
   // Iris fibres splay radially. The near-field striations fade at
   // sub-pixel sizes, preserving the colour at normal playing distance.
   vec2 vDisc=vDiscSide.xy;
   float radius=length(vDisc);
   // Compensate for closing eyelids. Only the visible area narrows.
   vec2 cornea=vec2(vDisc.x,(1.-.976*uClosure)*vDisc.y-.181*uClosure);
   vec2 local=cornea-(uRegard.xy+vec2(-.034*vDiscSide.z,.051))*(1.-smoothstep(.69,1.,radius));
   // The iris is round behind the lids. Keep the pupil's long axis
   // upright even where the inner and outer corners of the eyelids rise.
   float temple=vDiscSide.z*vDisc.x;
   local.y=.866*local.y+.058*temple-.021*temple*temple-.074*local.y*local.y;
   local.y-=.031*abs(local.x)*local.y;
   float r=length(local);
   float angle=atan(local.y,local.x+.00001);
   float edge=clamp(fwidth(r),.014,.31);
   float skin=sin(angle*31.+sin(angle*19.+r*3.1))*sin(angle*9.+.8);
   float rays=sin(angle*87.+3.*skin+r*2.)*cos(angle*76.-r*2.7);
   vec3 tint=mix(uStroma,uAmber,(.101+.57*(1.-smoothstep(.32,.68,r+.044*skin))));
   float fibres=1.+(.213*skin+.219*rays+.125*sin(5.*angle+2.*r)+.086*cos(17.*angle+11.*r+2.6*skin))*(1.-smoothstep(.036,.124,edge));
   float penumbra=1.01-.854*smoothstep(-.594,.559,vDisc.y+.197*radius*radius);
   vec3 iris=tint*fibres*penumbra*1.034;
   iris*=.776+.193*cos((r-.61)*5.97);
   iris+=.008*vec3(.73,.85,.67)*(1.-smoothstep(-.54,.18,vDisc.y));
   // The vertical pupil narrows in sunlight and opens in shadow.
   float open=clamp(.125+.81*uRegard.z,.225,.677);
   vec2 ab=abs(local/vec2(open,.527+open*.17));
   float centre=mix(ab.x,ab.x*ab.x,smoothstep(.14,.456,open))+ab.y*ab.y;
   float aa=clamp(fwidth(centre)*.68,.04,.68);
   float hole=1.-smoothstep(.961-aa,1.001+aa,centre);
   iris=mix(iris,vec3(.0045,.0051,.0044),hole);
   diffuseColor.rgb=mix(iris,vec3(.012,.0095,.008),smoothstep(.772,.998,radius+.013*skin));
  `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
   // Reflection of a pale sky and high key on the wet tear film.
   vec3 E=normalize(vViewPosition);
   vec3 ray=reflect(-E,normal);
   float sky=smoothstep(.15,.43,ray.y+.066*sin(ray.x*12.));
   float key=max(0.,dot(ray,normalize(vec3(-.451,.613,1.))));
   // A curved reflection and a smaller glint follow the tear film.
   vec2 glass=cornea-vec2(.281,.31)+.144*ray.xy+.039*uRegard.xy;
   glass.x+=.125*glass.y-.085*glass.y*glass.y;
   float border=length(glass*vec2(.854,.68))-.091;
   border+=.0111*sin(103.*glass.x+glass.y*4.)+.0081*sin(glass.y*113.);
   float softness=clamp(.047+fwidth(glass.y)*.53,.048,.253);
   float reflected=(1.-smoothstep(-softness,softness,border))*(1.-.53*exp(-abs(glass.x+.036)*128.));
   reflected+=.259*exp(-19.*length(glass+vec2(.108,.158)));
   float window=max(0.,dot(ray,normalize(vec3(.39,.29,.87))));
   float glaze=.35+.95*pow(1.-clamp(dot(E,normal),0.,1.),3.);
   // A narrow, more reflective film follows the inside of the lower lid.
   float horizon=1.-smoothstep(-.65,.16,vDisc.y);
   float duct=(1.-smoothstep(-.907,-.66,temple))*(1.-smoothstep(-.21,.185,vDisc.y));
   float inner=1.-smoothstep(.782,.982,radius+.092*duct);
   float tear=smoothstep(.817,.964,radius)*duct;
   outgoingLight+=vec3(.081,.036,.027)*tear;
   outgoingLight+=vec3(.098,.137,.138)*tear*exp(-49.*abs(vDisc.y+.196));
   outgoingLight*=1.-.292*smoothstep(.585,.865,vDisc.y);
   outgoingLight+=inner*((.005+.042*sky)*glaze*vec3(.76,.91,1.06)
      +vec3(1.,.945,.84)*(.698*reflected+.119*pow(key,194.)+.047*pow(window,225.)));
   outgoingLight+=vec3(.024,.028,.031)*(1.-smoothstep(.0,.046+edge,abs(radius-.883)))
      *horizon*(1.-smoothstep(-.52,.04,vDisc.y+.236*temple));
   #include <opaque_fragment>`,
        )
  }
  return { surface, look, closure }
}
