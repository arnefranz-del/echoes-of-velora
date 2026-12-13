import {Color,MeshStandardMaterial,Vector3} from 'three'

/** One shared line of sight for two corneas. The iris contracts within
 * the fixed rim. Catchlights come from the front surface, never the iris. */
export function corneas(era:1926|2126){
 const warm=era===2126
 const surface=new MeshStandardMaterial({roughness:.302,metalness:0})
 const look=new Vector3(0,0,.32)
 surface.customProgramCacheKey=()=> 'velora-corneas-1'
 surface.onBeforeCompile=shader=>{
  shader.uniforms.uRegard={value:look}
  shader.uniforms.uStroma={value:new Color(warm?0xc98946:0x879a71)}
  shader.uniforms.uAmber={value:new Color(warm?0x804122:0xb28949)}
  shader.vertexShader='varying vec2 vDisc;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>', '#include <begin_vertex>\n vDisc=uv;')
  shader.fragmentShader=`
  varying vec2 vDisc;
  uniform vec3 uStroma;
  uniform vec3 uAmber;
  uniform vec3 uRegard;
  `+shader.fragmentShader.replace('#include <color_fragment>',`
   // Iris fibres splay radially. The near-field striations fade at
   // sub-pixel sizes, preserving the colour at normal playing distance.
   float radius=length(vDisc);
   vec2 local=vDisc-(uRegard.xy+vec2(0.,.047))*(1.-smoothstep(.59,.97,radius));
   float r=length(local);
   float angle=atan(local.y,local.x+.00001);
   float edge=clamp(fwidth(r),.014,.31);
   float skin=sin(angle*31.+sin(angle*19.+r*3.1))*sin(angle*9.+.8);
   float rays=sin(angle*87.+3.*skin+r*2.)*cos(angle*76.-r*2.7);
   vec3 tint=mix(uStroma,uAmber,(.117+.63*(1.-smoothstep(.32,.68,r+.044*skin))));
   float fibres=1.+(.16*skin+.22*rays+.101*sin(5.*angle+2.*r))*(1.-smoothstep(.036,.124,edge));
   float penumbra=.859-.591*smoothstep(-.41,.63,vDisc.y);
   vec3 iris=tint*fibres*penumbra*1.034;
   iris*=.82+.18*cos((r-.536)*7.3);
   iris+=.014*vec3(.73,.85,.67)*(1.-smoothstep(-.54,.18,vDisc.y));
   // The pupil is close to a slit in the sunlight and opens in shadow.
   float open=uRegard.z;
   vec2 ab=abs(local/vec2(open,.789+open*.213));
   float centre=mix(ab.x,ab.x*ab.x,smoothstep(.15,.55,open))+ab.y*ab.y;
   float aa=clamp(fwidth(centre)*.68,.04,.68);
   float hole=1.-smoothstep(.961-aa,1.001+aa,centre);
   iris=mix(iris,vec3(.006,.009,.012),hole);
   diffuseColor.rgb=mix(iris,vec3(.0041,.0036,.0038),smoothstep(.612,.923,radius));
  `).replace('#include <opaque_fragment>',`
   // Reflection of a pale sky and high key on the wet tear film.
   vec3 E=normalize(vViewPosition);
   vec3 ray=reflect(-E,normal);
   float sky=smoothstep(.15,.43,ray.y+.066*sin(ray.x*12.));
   float key=max(0.,dot(ray,normalize(vec3(-.32,.49,1.))));
   float window=max(0.,dot(ray,normalize(vec3(.39,.29,.87))));
   float glaze=.35+.95*pow(1.-clamp(dot(E,normal),0.,1.),3.);
   float inner=1.-smoothstep(.876,1.,radius);
   outgoingLight+=inner*((.009+.092*sky)*glaze*vec3(.71,.91,1.17)
      +vec3(1.,.945,.84)*(.752*pow(key,184.)+.212*pow(window,176.)));
   outgoingLight+=vec3(.031,.039,.045)*(1.-smoothstep(.0,.046+edge,abs(radius-.811)))
      *(1.-smoothstep(-.7,-.26,vDisc.y));
   #include <opaque_fragment>`)
 }
 return {surface,look}
}
