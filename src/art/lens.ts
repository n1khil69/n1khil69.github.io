import {
  CanvasTexture, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry,
  Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer
} from 'three';

// Only the patch of paper immediately under the lens is rendered on the GPU.
// The heading outside it is always native HTML.
const fragmentShader = /* glsl */ `
  varying vec2 uvTop;
  uniform sampler2D imprint;
  uniform vec2 bounds;
  uniform vec2 center;
  uniform vec2 velocity;
  uniform vec3 paper;
  uniform float radius;
  uniform float dark;

  float band(float x, float at, float width) {
    float t = (x-at)/width;
    return exp(-t*t);
  }

  vec3 page(vec2 offset) {
    vec2 uv = (center + offset * radius) / bounds;
    if (min(uv.x,uv.y) < 0. || max(uv.x,uv.y) > 1.) return paper;
    return texture2D(imprint, vec2(uv.x, 1.-uv.y)).rgb;
  }

  void main() {
    vec2 pos = (uvTop - .5) * 3.;
    vec2 q = pos * (1. + .075 * dot(velocity,velocity))
           - .15 * velocity * dot(velocity,pos);
    float r = length(q);
    vec2 n = q/max(.0001,r);
    float light = dot(n,vec2(-.54,-.842));
    float aa = max(.001, fwidth(r));
    float dr = length(q-vec2(.041,.084));
    float shadow = .155*band(dr, .96, .203) + .095*band(dr,.96,.072);
    if (r > 1.+aa) {
      gl_FragColor = vec4(vec3(.015), shadow * (1. + dark));
      return;
    }

    // The curved bevel bends distant strokes back toward the outer surface.
    // Slightly different focal lengths separate red and blue at oblique angles.
    float bevel = smoothstep(.888,1.,r);
    float r2 = r*r;
    float edge = r2*r2*r2;
    float focus = .86 - .024*r2 + .132*edge;
    focus += .028*bevel - .105*band(r,.943,.025);
    vec2 samplePos = q * focus;
    float fringe = .002 + .003*r2 + .01*edge;
    vec3 glass = vec3(page(samplePos + q*fringe).r,
                      page(samplePos).g, page(samplePos - q*fringe).b);

    // Studio light, internal reflection and a thin meniscus.
    vec3 pearl = vec3(.96,.986,1.);
    glass *= mix(vec3(1.),vec3(.90,.941,.98), .09+.22*r2);
    glass += vec3(.012,.016,.022) * (.35+r2) + .017*dark;
    glass *= 1. - (.105-.07*light)*band(r,.91,.061);
    glass *= 1. - (.46+.23*light)*band(r,.973,.023);
    glass *= 1. - (.52-.27*light)*band(r,.997,.009);
    float glint = pow(max(0.,light),9.);
    float caustic = pow(max(0.,-light),6.);
    float strip = band(n.x,-.58,.38)*step(n.y,0.);
    float shine = (.15+.50*glint+.21*caustic)*band(r,.934,.018)
                + (.46+.45*abs(light))*band(r,.983,.009)
                + .25*caustic*band(r,.868,.062)
                + .33*strip*band(r,.825,.067)
                + .12*glint*band(r,.76,.18)
                + .12*band(light,-.67,.07)*band(r,.949,.032);
    glass = mix(glass, pearl, min(1.,shine));
    glass += .055 * r2 * (1.-bevel) * glint;
    gl_FragColor = vec4(glass, 1.-smoothstep(1.-aa,1.+aa,r));
  }
`;

export function createLens(canvas:HTMLCanvasElement, title:HTMLElement) {
  const renderer = new WebGLRenderer({
    canvas, alpha:true, premultipliedAlpha:false, preserveDrawingBuffer:true
  });
  const scene = new Scene();
  const camera = new OrthographicCamera(-1,1,1,-1,.1,2);
  camera.position.z = 1;
  const stamp = document.createElement('canvas');
  const ctx = stamp.getContext('2d', {alpha:false,willReadFrequently:true})!;
  const texture = new CanvasTexture(stamp);
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  const uniforms = {
    imprint:{value:texture},
    bounds:{value:new Vector2()},
    center:{value:new Vector2()},
    velocity:{value:new Vector2()},
    radius:{value:0},
    paper:{value:new Vector3()},
    dark:{value:0}
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 uvTop;
      void main() {
        uvTop = vec2(uv.x, 1.-uv.y);
        gl_Position = vec4(position.xy,0.,1.);
      }
    `,
    fragmentShader
  });
  scene.add(new Mesh(new PlaneGeometry(2,2), material));
  const words = [...title.querySelectorAll('span')];
  function resize(radius:number) {
    const {offsetWidth:width,offsetHeight:height} = title;
    if (!width || !height) return;
    const scale = Math.min(2.5, renderer.capabilities.maxTextureSize/width);
    // The GPU backing store is immutable once uploaded. Reallocate on resize.
    if (stamp.width !== Math.round(width*scale) || stamp.height !== Math.round(height*scale)) texture.dispose();
    stamp.width = Math.round(width*scale);
    stamp.height = Math.round(height*scale);
    ctx.scale(stamp.width / width, stamp.height / height);
    const style = getComputedStyle(title);
    const dark = document.documentElement.dataset.theme === 'dark';
    uniforms.dark.value = Number(dark);
    ctx.fillStyle = style.getPropertyValue('--background').trim();
    ctx.fillRect(0,0,width,height);
    const rgb = ctx.getImageData(0,0,1,1).data;
    uniforms.paper.value.set(rgb[0]/255, rgb[1]/255, rgb[2]/255);
    ctx.fillStyle = style.color;
    ctx.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
    ctx.letterSpacing = style.letterSpacing;
    // The inline dot (zero-sized in the first word) marks the real baseline.
    for (const word of words) {
      const dot = word.querySelector('i')!;
      const baseline = word.offsetTop + dot.offsetTop + dot.offsetHeight;
      for (const letter of word.querySelectorAll('em')) {
        ctx.fillText(letter.textContent!.toUpperCase(), word.offsetLeft + letter.offsetLeft, baseline);
      }
      if (dot.offsetWidth) {
        const r = dot.offsetWidth / 2;
        ctx.fillStyle = style.getPropertyValue('--signal').trim();
        ctx.beginPath();
        ctx.arc(word.offsetLeft + dot.offsetLeft + r,baseline-r,r,0,2*Math.PI);
        ctx.fill();
      }
    }
    uniforms.bounds.value.set(width,height);
    texture.needsUpdate = true;
    const size = Math.min(1100,Math.ceil(3*radius*Math.max(1.5,devicePixelRatio)));
    renderer.setSize(size,size,false);
    canvas.style.width = canvas.style.height = radius*3+'px';
  }

  function draw(x:number,y:number,vx:number,vy:number,radius:number,amount:number) {
    uniforms.center.value.set(x,y);
    uniforms.velocity.value.set(vx,vy);
    uniforms.radius.value = radius * amount;
    const edge = 1.5 * radius;
    canvas.style.transform = 'translate3d('+(x-edge)+'px,'+(y-edge)+'px,0) scale('+amount+')';
    renderer.render(scene,camera);
  }
  return {resize,draw};
}
