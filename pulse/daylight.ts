import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

export function daylight(scene: T.Scene) {
  const sun = new T.DirectionalLight(0xffefd5, 2.45);
  sun.position.set(-78, 82, -55);
  sun.castShadow = true;
  sun.shadow.mapSize.set(3072, 3072);
  Object.assign(sun.shadow.camera, {
    left: -63,
    right: 63,
    top: 57,
    bottom: -57,
    near: 1,
    far: 238,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.038;
  sun.shadow.bias = -0.00016;
  sun.shadow.radius = 2;
  // Only static street furniture, buildings and foliage cast into this map.
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  scene.add(sun, new T.HemisphereLight(0xc7ddff, 0xe2d5bf, 1.48));
  scene.fog = new T.FogExp2(0xccdae6, 0.0042);
  const sky = new T.Mesh(
    new T.SphereGeometry(375, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 direction;
    void main(){direction=position-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 direction;
    float hash(vec2 p){return fract(sin(dot(p,vec2(47.25,85.38)))*43117.52);}
    float noise(vec2 p){
      vec2 f=fract(p),i=floor(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
      vec3 d=normalize(direction);
      float h=max(0.,d.y);
      vec3 col=mix(vec3(.72,.8,.9),vec3(.047,.21,.56),1.-exp(-3.6*h));
      float light=max(0.,dot(d,normalize(vec3(-78.,82.,-55.))));
      vec2 p=d.xz/(h+.04)*vec2(1.9,6.);
      float mist=.55*noise(p)+.25*noise(2.6*p)+.13*noise(6.*p)+.07*noise(p*14.);
      col+=.2*smoothstep(.51,.8,mist)*smoothstep(.04,.25,h);
      col+=vec3(1.,.9,.76)*(.28*pow(light,9.)+1.2*pow(light,220.));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  sky.renderOrder = -1;
  scene.add(sky);
  // The west-facing curtain wall follows the first OSM edge, in road coordinates.
  const glass = new Reflector(new T.PlaneGeometry(71.2, 65), {
    textureWidth: 768,
    textureHeight: 512,
    multisample: 0,
    shader: {
      uniforms: {
        color: { value: null },
        textureMatrix: { value: null },
        tDiffuse: { value: null },
      },
      vertexShader: `uniform mat4 textureMatrix;
      varying vec4 reflected;varying vec2 grid;
      void main(){
        reflected=textureMatrix*vec4(position,1.);
        grid=uv*vec2(48.,28.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `uniform sampler2D tDiffuse;varying vec4 reflected;varying vec2 grid;
      float seam(float v,float w){
        float aa=max(fwidth(v),.002);return 1.-smoothstep(w-aa*.5,w+aa*.5,abs(fract(v+.5)-.5));
      }
      void main(){
        if(abs(grid.x-24.)<2.65 && grid.y<1.73)discard;
        vec2 panel=floor(grid);
        float r=fract(sin(dot(panel,vec2(41.1,77.5)))*4332.63);
        vec2 uv=reflected.xy/reflected.w+(r-.5)*.002;
        vec3 raw=texture2D(tDiffuse,uv).rgb;
        vec3 col=pow(raw,vec3(1.22))*vec3(.58,.65,.82)*(.89+r*.16)+vec3(.006,.016,.033);
        if(r>.965)col*=.68;
        if(r<.016)col+=vec3(.18,.17,.13)*seam(grid.y-.78,.035);
        col*=.59+.41*smoothstep(2.5,3.2,grid.y);
        col*=1.-.52*max(seam(grid.x,.018),seam(grid.y,.016));
        vec2 rib=vec2(grid.x/6.+grid.y*3./28.,grid.x/6.-grid.y*3./28.);
        float lines=max(seam(rib.x,.012),seam(rib.y,.012));
        col=mix(col,vec3(.006,.013,.026),lines);
        col+=.16*max(seam(rib.x-.013,.002),seam(rib.y-.013,.002));
        col+=.62*seam(rib.x,.019)*seam(rib.y,.019);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
    },
  });
  glass.position.set(0, 32.5, 34.43);
  glass.rotation.y = Math.PI + 0.00548;
  scene.add(glass);
  return () => {
    glass.dispose();
    sun.shadow.dispose();
  };
}
