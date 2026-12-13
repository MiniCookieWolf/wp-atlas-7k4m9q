import { Mesh, SkinnedMesh, type Object3D, type MeshStandardMaterial } from 'three';
import { useLayoutEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';

// Single continuous surface. Paint the eyes after facial shading so the old
// baked lids and highlights never show through. Keep the original blink track.
const eyes = `
  vec2 xy=vec2(abs(socket.x)-.0515,socket.y-.096);
  float u=xy.x/.028;
  float y=xy.y/.028-.14*u;
  float region=length(vec2(xy.x/.04,xy.y/.032));
  float mask=(1.-smoothstep(.84,1.28,region))*smoothstep(.036,.057,socket.z);
  if(mask>0.){
    float arc=sqrt(max(0.,1.-u*u));
    float aa=clamp(fwidth(y)*.56,.008,.12);
    float shut=-.18*arc;
    float top=mix((.352-.092*u)*arc,shut,closing);
    float bottom=mix(-.477*arc,shut,closing);
    float edge=max(max(y-top,bottom-y),abs(u)-1.);
    vec3 fur=mix(vec3(.092,.048,.055),vec3(.147,.092,.097),smoothstep(.37,1.17,region));
    fur+=.018*smoothstep(.36,1.,-y);
    // Feathered plum powder around the moving lid, strongest at the outer corner.
    float dust=exp(-pow(abs(y-top-.105)/.34,2.))*exp(-pow(abs(u-.17)/1.08,4.));
    fur=mix(fur,vec3(.057,.014,.069),dust*(.49+.19*smoothstep(0.,.84,u)));
    vec2 p=vec2(u+.103,y+.012+.14*u);
    float r=length(p)*.955;
    vec3 white=mix(vec3(.45,.32,.32),vec3(.95,.87,.74),smoothstep(0.,.36,top-y));
    vec3 iris=mix(vec3(.014,.036,.041),vec3(.35,.56,.25),smoothstep(-.36,.54,-p.y));
    iris+=.026*sin(atan(p.y,p.x)*33.+r*15.)*smoothstep(.33,.49,r);
    iris=mix(iris,vec3(.012,.026,.024),smoothstep(.46,.552,r));
    vec3 pigment=mix(iris,white,smoothstep(.56-aa,.56+aa,r));
    pigment=mix(vec3(.006,.004,.012),pigment,smoothstep(.33-aa,.33+aa,r));
    vec2 lightPos=p*vec2(sign(socket.x),1.);
    float light=1.-smoothstep(.09-aa,.09+aa,length(lightPos-vec2(-.175,.163)));
    light+=.8*(1.-smoothstep(.04-aa,.04+aa,length(lightPos-vec2(.17,-.158))));
    pigment=mix(pigment,vec3(1.,.988,.963),clamp(light,0.,1.));
    float wing=.26*max(0.,u-1.);
    float line=abs(y-top-wing);
    float lash=(1.-smoothstep(.063-aa,.077+aa,line)) * smoothstep(-1.07,-.24,u)*(1.-smoothstep(.97,1.28,u));
    float rim=1.-smoothstep(.032-aa,.045+aa,edge);
    vec3 result=mix(fur,vec3(.012,.006,.014),max(rim,lash));
    result=mix(result,pigment,(1.-smoothstep(-aa,aa,edge))*(1.-smoothstep(.86,.99,closing)));
    result=mix(result,vec3(.009,.004,.012),lash);
    outgoingLight=mix(outgoingLight,result,mask);
  }
`;
export function useVixenEyes(root: Object3D, variant = '', size?: object) {
  const blink = root
    .getObjectByName('_vixen_eyelids')
    ?.children.find((o) => o instanceof Mesh && o.morphTargetDictionary?.blink !== undefined) as
    Mesh | undefined;
  const closing = useMemo(() => ({ value: 0 }), []);
  useFrame(() => {
    closing.value = blink?.morphTargetInfluences?.[blink.morphTargetDictionary!.blink!] ?? 0;
  });
  useLayoutEffect(() => {
    const restore: (() => void)[] = [];
    root.traverse((o) => {
      if (o.name.startsWith('_vixen_eye')) {
        const old = o.visible;
        o.visible = false;
        restore.push(() => {
          o.visible = old;
        });
        return;
      }
      if (!(o instanceof SkinnedMesh) || !o.name.startsWith('_vixen_body')) return;
      const i = o.skeleton.bones.findIndex((b) => b.name === 'head');
      if (i < 0) return;
      const local = o.skeleton.boneInverses[i]!.clone().multiply(o.bindMatrix);
      const original = o.material as MeshStandardMaterial;
      const paint = original.clone();
      paint.customProgramCacheKey = () => 'vixen-painted-' + variant + original.name;
      paint.onBeforeCompile = (shader, renderer) => {
        original.onBeforeCompile(shader, renderer);
        shader.uniforms.socketLocal = { value: local };
        shader.uniforms.socketInverse = { value: local.clone().invert() };
        shader.uniforms.closing = closing;
        shader.vertexShader =
          'uniform mat4 socketLocal,socketInverse; varying vec3 socket;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
 socket=(socketLocal*vec4(position,1.)).xyz;
 float orbit=length(vec2((abs(socket.x)-.0515)/.041,(socket.y-.096)/.034));
 float front=smoothstep(.034,.054,socket.z)*(1.-smoothstep(.68,1.17,orbit));
 float dz=(.088-.013*orbit*orbit-.27*(abs(socket.x)-.0515)-socket.z)*front;
 transformed+=(socketInverse*vec4(0.,0.,dz,0.)).xyz;`,
          );
        shader.fragmentShader =
          'uniform float closing; varying vec3 socket;\n' +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            eyes + '\n#include <opaque_fragment>',
          );
      };
      o.material = paint;
      restore.push(() => {
        if (o.material === paint) o.material = original;
        paint.dispose();
      });
    });
    return () => restore.forEach((reset) => reset());
  }, [root, variant, size, closing]);
}
