/**
 * One opt-in featured-Journal compositor. Native photos remain authoritative.
 * No network requests, encodes, generated content, persistent files or frames
 * between actual source/size changes. Cache is scoped to this mounted canvas.
 */
export const TEXTURE_LIMIT = 768;
export const CACHE_LIMIT = 4;
export function coverTextureRegion(sourceWidth: number, sourceHeight: number, slotWidth: number, slotHeight: number, focalX = .5, focalY = .5) {
  if (![sourceWidth, sourceHeight, slotWidth, slotHeight].every(value => Number.isFinite(value) && value > 0)) return null;
  const sourceAspect = sourceWidth / sourceHeight, slotAspect = slotWidth / slotHeight;
  const width = Math.min(1, slotAspect / sourceAspect), height = Math.min(1, sourceAspect / slotAspect);
  const clamp = (v: number) => Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : .5;
  return { x: (1 - width) * clamp(focalX), y: (1 - height) * clamp(focalY), width, height };
}
const vertexSource = `
attribute vec2 position;
varying vec2 uv;
void main(){ gl_Position=vec4(position,0.,1.); uv=(position+1.)*.5; }`;
const fragmentSource = `
precision mediump float;
varying vec2 uv;
uniform sampler2D photo;
uniform vec4 crop;
void main(){
  vec2 point=crop.xy+vec2(uv.x,1.-uv.y)*crop.zw;
  vec3 color=texture2D(photo,point).rgb;
  gl_FragColor=vec4(clamp(color*vec3(1.025,1.007,0.985),0.,1.),1.);
}`;

export function createFeaturedCompositor(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const compile = (kind: number, code: string) => {
    const shader=gl.createShader(kind);
    if (!shader) return null;
    gl.shaderSource(shader,code); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) { gl.deleteShader(shader); return null; }
    return shader;
  };
  const vertex=compile(gl.VERTEX_SHADER,vertexSource), fragment=compile(gl.FRAGMENT_SHADER,fragmentSource);
  const program=gl.createProgram(), buffer=gl.createBuffer();
  if (!vertex || !fragment || !program || !buffer) return null;
  gl.attachShader(program,vertex); gl.attachShader(program,fragment); gl.linkProgram(program);
  gl.deleteShader(vertex); gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
  gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const position=gl.getAttribLocation(program,"position");
  const crop=gl.getUniformLocation(program,"crop");
  if (position < 0 || !crop) return null;
  gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  gl.uniform1i(gl.getUniformLocation(program,"photo"),0); gl.activeTexture(gl.TEXTURE0);
  const stage=document.createElement("canvas"), stageContext=stage.getContext("2d");
  if (!stageContext) return null;
  const cache=new Map<string,{texture:WebGLTexture,width:number,height:number}>();
  let disposed=false;
  const draw=(image:HTMLImageElement, slotWidth:number, slotHeight:number, focalX=.5, focalY=.5) => {
    if (disposed || gl.isContextLost() || slotWidth <= 0 || slotHeight <= 0) return false;
    try {
      const url=new URL(image.currentSrc || image.src,window.location.href);
      if (url.origin !== window.location.origin || !/\.jpe?g$/i.test(url.pathname)) return false;
      let photo=cache.get(url.href);
      if (!photo) {
        if (!image.complete || !image.naturalWidth || !image.naturalHeight) return false;
        const scale=Math.min(1,TEXTURE_LIMIT/Math.max(image.naturalWidth,image.naturalHeight));
        stage.width=Math.max(1,Math.round(image.naturalWidth*scale));
        stage.height=Math.max(1,Math.round(image.naturalHeight*scale));
        stageContext.drawImage(image,0,0,stage.width,stage.height);
        const texture=gl.createTexture();
        if (!texture) return false;
        gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,stage);
        if (gl.getError() !== gl.NO_ERROR) { gl.deleteTexture(texture); return false; }
        if (cache.size >= CACHE_LIMIT) {
          const oldest=cache.keys().next().value;
          if (oldest !== undefined) { gl.deleteTexture(cache.get(oldest)!.texture); cache.delete(oldest); }
        }
        photo={texture,width:image.naturalWidth,height:image.naturalHeight};
        cache.set(url.href,photo);
      } else {
        // LRU reuse: a warm swap only binds the existing texture.
        cache.delete(url.href); cache.set(url.href,photo);
      }
      const region=coverTextureRegion(photo.width,photo.height,slotWidth,slotHeight,focalX,focalY);
      if (!region) return false;
      const scale=Math.min(1.5,window.devicePixelRatio || 1,TEXTURE_LIMIT/Math.max(slotWidth,slotHeight));
      const width=Math.max(1,Math.round(slotWidth*scale)),height=Math.max(1,Math.round(slotHeight*scale));
      if (canvas.width!==width) canvas.width=width;
      if (canvas.height!==height) canvas.height=height;
      gl.viewport(0,0,width,height); gl.bindTexture(gl.TEXTURE_2D,photo.texture);
      gl.uniform4f(crop,region.x,region.y,region.width,region.height); gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      return gl.getError()===gl.NO_ERROR && !gl.isContextLost();
    } catch { return false; }
  };
  return {draw,dispose(){disposed=true;cache.forEach(photo=>gl.deleteTexture(photo.texture));cache.clear();gl.deleteProgram(program);gl.deleteBuffer(buffer);}};
}
