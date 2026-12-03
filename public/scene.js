(() => {
  const canvas = document.getElementById('scene');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const palettes = [
    [[.07,.77,.88],[.54,.19,.9],[.75,.86,.92],[.12,.18,.29]],
    [[.11,.19,.97],[.81,.83,.92],[.14,.16,.21],[.41,.58,.95]],
    [[.98,.44,.22],[.99,.74,.47],[.24,.66,.72],[.22,.21,.34]]
  ];
  // Each piece has a position in the frame, a radius relative to its height, and an initial rotation.
  const pieces = [
    [-.92,-.46,.33,.55,.38,0,2],[-.64,.44,.27,1.07,.58,1,0],
    [-.35,-.36,.41,.35,.62,0,1],[.01,.70,.31,.82,.53,0,0],
    [.20,-.48,.32,.96,-.38,1,2],[.66,.18,.43,.52,-.57,0,1],
    [.95,-.77,.26,1.04,.48,1,0]
  ];
  let colors=0, yaw=0, pitch=0, time=0, frame=0, previous=0, onScreen=false;
  let drag=null, draw;
  function requestFrame(){ if(!frame && onScreen && !document.hidden) frame=requestAnimationFrame(paint); }
  function paint(now){
    frame=0;
    if(!onScreen || document.hidden) return;
    if(previous && !reduce.matches) time+=Math.min((now-previous)/1000,.04);
    previous=now;
    const scale=Math.min(devicePixelRatio||1,2);
    const w=Math.max(1,Math.round(canvas.clientWidth*scale)),h=Math.max(1,Math.round(canvas.clientHeight*scale));
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
    draw();
    if(!reduce.matches) requestFrame();
  }
  function studio(gl){
    const vertex=`attribute vec3 pos; attribute vec3 normal;
    uniform vec2 tilt, axis, center; uniform vec3 projection;
    varying vec3 N; varying vec3 P;
    vec3 turnX(vec3 p,float a){return vec3(p.x,cos(a)*p.y-sin(a)*p.z,sin(a)*p.y+cos(a)*p.z);}
    vec3 turnY(vec3 p,float a){return vec3(cos(a)*p.x+sin(a)*p.z,p.y,-sin(a)*p.x+cos(a)*p.z);}
    vec3 rotate(vec3 p){return turnY(turnX(turnX(turnY(p,axis.y),axis.x),tilt.x),tilt.y);}
    void main(){P=rotate(pos); N=rotate(normal);float perspective=4.8/(4.8-P.z*.26);
    gl_Position=vec4(center+P.xy*projection.xy*perspective,-P.z*.23+projection.z,1.0);}`;
    const fragment=`precision mediump float; varying vec3 N; varying vec3 P; uniform vec3 tint;
    void main(){vec3 n=normalize(N),v=normalize(vec3(-P.xy*.04,1.0)),r=reflect(-v,n);
    vec3 key=normalize(vec3(-.45,.8,.78));
    float light=max(dot(n,key),0.0),edge=pow(1.0-max(dot(n,v),0.0),3.0);
    float strip=exp(-13.0*pow(r.x+.48,2.0)-2.4*pow(r.y-.65,2.0));
    float bounce=exp(-19.0*pow(r.x-.82,2.0)-5.0*pow(r.y+.16,2.0));
    vec3 result=tint*(.25+.67*light+.13*max(n.y,0.0))+vec3(.92,.96,1.)*(.44*strip+.24*bounce)+edge*(.12+tint*.13);
    gl_FragColor=vec4(result,1.);}`;
    const program=gl.createProgram();
    for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type); gl.shaderSource(shader,code); gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const uniform=Object.fromEntries(['tilt','axis','center','projection','tint'].map(k=>[k,gl.getUniformLocation(program,k)]));
    const attributes=['pos','normal'].map(name=>gl.getAttribLocation(program,name));
    function roundedTube(outer,inner,half,bevel){
      // Rounded rectangle swept around the Z axis. Normals follow the bevel and the inner bore.
      const profile=[];
      for(const [radius,z,start] of [[outer-bevel,half-bevel,0],[inner+bevel,half-bevel,90],[inner+bevel,-half+bevel,180],[outer-bevel,-half+bevel,270]]){
        for(let j=0;j<=8;j++){
          const a=(start+j*90/8)*Math.PI/180, nr=Math.cos(a), nz=Math.sin(a);
          profile.push([radius+bevel*nr,z+bevel*nz,nr,nz]);
        }
      }
      const vertices=[],indices=[],segments=96,count=profile.length;
      for(let i=0;i<segments;i++){
        const a=i*Math.PI*2/segments,c=Math.cos(a),s=Math.sin(a);
        for(let j=0;j<count;j++){
          const [r,z,nr,nz]=profile[j];vertices.push(r*c,r*s,z,nr*c,nr*s,nz);
          const next=(i+1)%segments, k=(j+1)%count;
          indices.push(i*count+j,next*count+j,next*count+k,i*count+j,next*count+k,i*count+k);
        }
      }
      const positions=gl.createBuffer(),elements=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,positions);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
      return {positions,elements,count:indices.length};
    }
    const tube=roundedTube(.38,.135,1,.065), ring=roundedTube(1,.52,.30,.105);
    function mesh(geometry,x,y){
      gl.bindBuffer(gl.ARRAY_BUFFER,geometry.positions);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,geometry.elements);
      attributes.forEach((loc,i)=>{gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,i*12);});
      gl.uniform2f(uniform.axis,x,y);gl.drawElements(gl.TRIANGLES,geometry.count,gl.UNSIGNED_SHORT,0);
    }
    gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
    return ()=>{
      const aspect=canvas.width/canvas.height;
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      pieces.forEach(([x,y,size,rx,ry,kind,color],i)=>{
        const radius=size*Math.min(1,aspect*.85);
        gl.uniform3f(uniform.projection,radius/aspect,radius, (i%3)*.09);
        gl.uniform2f(uniform.center,x,y+.037*Math.sin(time*.38+i));
        gl.uniform2f(uniform.tilt,rx+pitch+.15*Math.sin(time*.24+i),ry+yaw+time*.085);
        gl.uniform3fv(uniform.tint,palettes[colors][color]);
        if(kind) mesh(ring,0,0);
        else {mesh(tube,0,0);mesh(tube,Math.PI/2,0);mesh(tube,0,Math.PI/2);}
      });
    };
  }
  function fallback(){
    const replacement=canvas.cloneNode(false);
    replacement.removeAttribute('id');replacement.removeAttribute('tabindex');replacement.removeAttribute('role');
    replacement.setAttribute('aria-hidden','true');
    replacement.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    canvas.after(replacement);
    const ctx=replacement.getContext('2d');
    return ()=>{
      if(replacement.width!==canvas.width||replacement.height!==canvas.height){replacement.width=canvas.width;replacement.height=canvas.height;}
      const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);
      pieces.forEach(([x,y,size,rx,ry,kind,color],i)=>{
        const radius=size*Math.min(w,h)*.49;
        const rgb=palettes[colors][color].map(n=>Math.round(n*255));
        const gradient=ctx.createLinearGradient(-radius,-radius,radius,radius);
        gradient.addColorStop(0,'white');gradient.addColorStop(.25,'rgb('+rgb+')');gradient.addColorStop(1,'#202841');
        ctx.save();ctx.translate((x+1)*w/2,(1-y)*h/2);ctx.rotate(ry+yaw+time*.08+i);ctx.scale(1,.72+.16*Math.sin(rx+pitch));
        ctx.lineCap='round';ctx.lineWidth=radius*.47;ctx.strokeStyle=gradient;ctx.beginPath();
        if(kind)ctx.arc(0,0,radius*.72,0,2*Math.PI);
        else{ctx.moveTo(-radius,0);ctx.lineTo(radius,0);ctx.moveTo(0,-radius);ctx.lineTo(0,radius);}
        ctx.stroke();ctx.restore();
      });
    };
  }
  try {
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true});
    draw=gl?studio(gl):fallback();
    if(gl){
      canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();onScreen=false;});
      canvas.addEventListener('webglcontextrestored',()=>{draw=studio(gl);onScreen=true;requestFrame();});
    }
  }catch{draw=fallback();}
  canvas.addEventListener('pointerdown',e=>{
    if(drag || e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    yaw+=(e.clientX-drag.x)*.008;pitch+=(e.clientY-drag.y)*.008;
    if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5)drag.moved=true;
    drag.x=e.clientX;drag.y=e.clientY;requestFrame();
  });
  function change(){colors=(colors+1)%palettes.length;requestFrame();}
  canvas.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId){if(!drag.moved)change();drag=null;}});
  canvas.addEventListener('pointercancel',()=>drag=null);
  canvas.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();change();}
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();yaw+=e.key==='ArrowRight'?.2:-.2;requestFrame();}
  });
  new ResizeObserver(requestFrame).observe(canvas);
  new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;previous=0;requestFrame();}).observe(canvas);
  document.addEventListener('visibilitychange',()=>{previous=0;requestFrame();});
  reduce.addEventListener('change',requestFrame);
})();
