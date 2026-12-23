// =============================================================================
//  models/forest.js — "Mixed forest" diorama
//
//  OWNER: agent-1 (see CONTACT.md). Do not edit another model's file.
//
//  A valley with a river, gravel bars, and a mixed stand of spruce, birch and
//  oak on a soil plinth. Everything is generated from the shared helpers, so
//  the same seed always grows the same wood.
// =============================================================================
window.MODEL = {
  name: "forest",
  title: "Mixed forest — procedural 3D model",
  hint: "drag to orbit · wheel or pinch to zoom · right-drag to pan",
  camera: { yaw:-0.62, pitch:0.58, dist:165, targetY:9 },
  ground: { pitch:0.075, dist:34, targetY:6 },

  build(ctx) {
    const { THREE, scene, rnd, R, smoothstep, fbm, mergeGeos, mat, T, TR, SC,
            texFromDraw, cardMaterial, crossedCards } = ctx;

    // ---- the valley --------------------------------------------------------
    const SIZE = 190;
    const RIVER_Y = -1.6;
    const riverZ = x => 20*Math.sin(x*0.021) + 7*Math.sin(x*0.063+1.1) + 3*Math.sin(x*0.15);
    const riverHalfWidth = x => 9.8 + 2.6*Math.sin(x*0.05+0.7);
    function distToRiver(x,z){
      const zc = riverZ(x), dz = riverZ(x+0.5)-riverZ(x-0.5);
      return Math.abs(z-zc)/Math.sqrt(1+dz*dz*0.25);
    }
    function terrainHeight(x,z){
      const base = 10.5*fbm(x*0.0075, z*0.0075, 5, 2.05, 0.5)
                 + 3.2*fbm(x*0.028+11, z*0.028-4, 3, 2.1, 0.5);
      const d = distToRiver(x,z), hw = riverHalfWidth(x);
      const plain   = 1 - smoothstep(hw+5, hw+26, d);
      const channel = 1 - smoothstep(hw*0.62, hw, d);
      let h = base + 5.0;
      h = h*(1-plain*0.55) + (RIVER_Y+2.4)*plain*0.55;
      h = h*(1-channel) + (RIVER_Y-1.35)*channel;
      return h;
    }

    // ---- ground ------------------------------------------------------------
    const SEG = 190;
    const groundGeo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
    groundGeo.rotateX(-Math.PI/2);
    {
      const pos = groundGeo.attributes.position;
      const colors = new Float32Array(pos.count*3);
      const cGrass = new THREE.Color(0x4a6b31), cGrass2 = new THREE.Color(0x37502a);
      const cGravel = new THREE.Color(0xa8a396), cGravel2 = new THREE.Color(0x8d8879);
      const cRock = new THREE.Color(0x6d6a60), cMud = new THREE.Color(0x5b5340);
      const tmp = new THREE.Color();
      for (let i=0;i<pos.count;i++){
        const x = pos.getX(i), z = pos.getZ(i);
        pos.setY(i, terrainHeight(x,z));
        const e=1.2;
        const dx = terrainHeight(x+e,z)-terrainHeight(x-e,z);
        const dz = terrainHeight(x,z+e)-terrainHeight(x,z-e);
        const slope = Math.min(1, Math.hypot(dx,dz)/(2*e)*0.55);
        const d = distToRiver(x,z), hw = riverHalfWidth(x);
        const gravel = 1 - smoothstep(hw+1.0, hw+8.0, d);
        const wet    = 1 - smoothstep(hw-0.5, hw+2.2, d);
        const n = fbm(x*0.09, z*0.09, 3, 2.1, 0.5)*0.5+0.5;
        tmp.copy(cGrass).lerp(cGrass2, n);
        if (slope > 0.22) tmp.lerp(cRock, smoothstep(0.22,0.62,slope));
        if (gravel > 0.01) tmp.lerp(new THREE.Color().copy(cGravel).lerp(cGravel2,n), gravel*0.94);
        if (wet > 0.01) tmp.lerp(cMud, wet*0.65);
        tmp.convertSRGBToLinear();
        colors[i*3]=tmp.r; colors[i*3+1]=tmp.g; colors[i*3+2]=tmp.b;
      }
      groundGeo.setAttribute('color', new THREE.BufferAttribute(colors,3));
      groundGeo.computeVertexNormals();
    }
    const ground = new THREE.Mesh(groundGeo, mat({roughness:0.97}));
    ground.receiveShadow = true;
    scene.add(ground);

    // ---- water -------------------------------------------------------------
    {
      const pos=[], idx=[]; const W=SIZE/2, step=1.4; let row=0;
      for (let x=-W; x<=W; x+=step){
        const zc = riverZ(x), hw = riverHalfWidth(x)*0.80;
        pos.push(x, RIVER_Y+0.06, zc-hw);
        pos.push(x, RIVER_Y+0.06, zc+hw);
        if (row>0){ const a=(row-1)*2,b=a+1,c=row*2,d=c+1; idx.push(a,b,c, b,d,c); }
        row++;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
      g.setIndex(idx); g.computeVertexNormals();
      const water = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
        color:new THREE.Color(0x2c5b60).convertSRGBToLinear(),
        roughness:0.04, metalness:0.35, transparent:true, opacity:0.92,
        envMapIntensity:1.2, side:THREE.DoubleSide
      }));
      water.receiveShadow = true;
      scene.add(water);
    }

    // ---- plinth ------------------------------------------------------------
    {
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(SIZE-0.4, 18, SIZE-0.4),
        new THREE.MeshStandardMaterial({
          color:new THREE.Color(0x3a2e23).convertSRGBToLinear(), roughness:1.0 }));
      plinth.position.y = -13.0;
      plinth.receiveShadow = true;
      scene.add(plinth);
    }

    // ---- trees -------------------------------------------------------------
    const makeSpruce = (h, shade) => {
      const parts=[];
      parts.push({g:new THREE.CylinderGeometry(h*0.012, h*0.032, h*0.92, 6, 1),
                  m:T(0,h*0.46,0), c:new THREE.Color(0x4a3a2c)});
      const layers = 9;
      for (let i=0;i<layers;i++){
        const t = i/(layers-1);
        const y = h*(0.16 + t*0.78);
        const r = h*(0.30 - t*0.255) * (1 + 0.16*Math.sin(i*2.7));
        const ch = h*0.20*(1-t*0.35);
        const c = new THREE.Color().copy(shade).multiplyScalar(0.80 + 0.34*t + 0.05*Math.sin(i*1.9));
        parts.push({g:new THREE.ConeGeometry(r, ch, 8, 1, true),
                    m:TR(0, y + ch*0.35, 0, 0, i*0.6, 0), c});
      }
      return mergeGeos(parts);
    };
    const makeBirch = (h, shade) => {
      const parts=[];
      for (let i=0;i<7;i++){
        const t=i/6, y=h*(0.05+t*0.72);
        const c = (i%2===0) ? new THREE.Color(0xd9d6c8) : new THREE.Color(0x6d6a5e);
        parts.push({g:new THREE.CylinderGeometry(h*0.014, h*0.017, h*0.13, 6, 1), m:T(0,y,0), c});
      }
      for (let i=0;i<3;i++){
        const a = i*2.1+0.6;
        parts.push({g:new THREE.CylinderGeometry(h*0.006,h*0.011,h*0.22,5,1),
                    m:TR(Math.cos(a)*h*0.05, h*(0.66+i*0.05), Math.sin(a)*h*0.05,
                         0.42*Math.cos(a), 0, 0.42*Math.sin(a)),
                    c:new THREE.Color(0xc8c4b6)});
      }
      for (let i=0;i<5;i++){
        const a=i*1.4, r=h*0.17*(0.8+0.35*Math.sin(i*2.2));
        const c=new THREE.Color().copy(shade).multiplyScalar(0.88+0.2*Math.sin(i*1.7));
        parts.push({g:new THREE.IcosahedronGeometry(r,1),
                    m:SC(Math.cos(a)*h*0.11, h*(0.70+0.10*Math.sin(i*1.3)), Math.sin(a)*h*0.11, 1,0.78,1), c});
      }
      return mergeGeos(parts);
    };
    const makeOak = (h, shade) => {
      const parts=[];
      parts.push({g:new THREE.CylinderGeometry(h*0.028, h*0.062, h*0.62, 7, 1),
                  m:T(0,h*0.31,0), c:new THREE.Color(0x4e3f30)});
      for (let i=0;i<4;i++){
        const a=i*1.57+0.4;
        parts.push({g:new THREE.CylinderGeometry(h*0.012,h*0.026,h*0.34,5,1),
                    m:TR(Math.cos(a)*h*0.09, h*(0.56+i*0.02), Math.sin(a)*h*0.09,
                         0.55*Math.cos(a+1.57), 0, 0.55*Math.sin(a+1.57)),
                    c:new THREE.Color(0x4e3f30)});
      }
      for (let i=0;i<8;i++){
        const a=i*2.4, ring=0.10+0.14*(i%3);
        const r=h*(0.20+0.07*Math.sin(i*3.1));
        const c=new THREE.Color().copy(shade).multiplyScalar(0.82+0.30*Math.sin(i*2.3));
        parts.push({g:new THREE.IcosahedronGeometry(r,1),
                    m:SC(Math.cos(a)*h*ring, h*(0.72+0.13*Math.sin(i*1.7)), Math.sin(a)*h*ring, 1,0.82,1), c});
      }
      return mergeGeos(parts);
    };
    const makeShrub = (shade) => {
      const parts=[];
      for (let i=0;i<5;i++){
        const a=i*1.9, r=0.32+0.14*Math.sin(i*2.2);
        const c=new THREE.Color().copy(shade).multiplyScalar(0.85+0.25*Math.sin(i*1.4));
        parts.push({g:new THREE.IcosahedronGeometry(r,1),
                    m:SC(Math.cos(a)*0.34, 0.30+0.16*Math.sin(i*1.1), Math.sin(a)*0.34, 1,0.8,1), c});
      }
      return mergeGeos(parts);
    };
    const makeBoulder = () => {
      const g = new THREE.IcosahedronGeometry(1,1);
      const p = g.attributes.position;
      for (let i=0;i<p.count;i++){
        const s = 0.75+0.5*rnd();
        p.setXYZ(i, p.getX(i)*s, p.getY(i)*s*0.72, p.getZ(i)*s);
      }
      g.computeVertexNormals();
      return mergeGeos([{g, c:new THREE.Color(0x8b8b84)}]);
    };

    const G_SPRUCE = makeSpruce(1.0, new THREE.Color(0x2f4a2b));
    const G_BIRCH  = makeBirch(1.0,  new THREE.Color(0x6d9440));
    const G_OAK    = makeOak(1.0,    new THREE.Color(0x486b2a));
    const G_SHRUB  = makeShrub(new THREE.Color(0x3f6329));
    const G_BOULDER = makeBoulder();

    // ---- understory textures ----------------------------------------------
    const FERN_TEX = texFromDraw(128,128,(g,w,h)=>{
      g.clearRect(0,0,w,h);
      for (let f=0; f<6; f++){
        const bx = 18 + f*17, tipX = bx + (f-2.5)*7, tipY = 8 + (f%2)*10;
        g.strokeStyle = `hsl(${96+(f%3)*8},${42+f*3}%,${26+f*3}%)`;
        g.lineWidth = 2.1;
        g.beginPath(); g.moveTo(bx, h); g.quadraticCurveTo(bx+(f-2.5)*10, h*0.55, tipX, tipY); g.stroke();
        for (let i=1;i<11;i++){
          const t=i/11;
          const px = bx + (tipX-bx)*t + Math.sin(t*3)*(f-2.5)*3;
          const py = h - (h-tipY)*t;
          const len = 15*(1-t*0.72)+4;
          g.lineWidth = 2.6*(1-t*0.6);
          g.beginPath(); g.moveTo(px,py); g.lineTo(px-len, py-len*0.42); g.stroke();
          g.beginPath(); g.moveTo(px,py); g.lineTo(px+len, py-len*0.42); g.stroke();
        }
      }
    });
    const GRASS_TEX = texFromDraw(128,128,(g,w,h)=>{
      g.clearRect(0,0,w,h);
      for (let i=0;i<22;i++){
        const bx=8+Math.random()*(w-16), bh=h*(0.45+Math.random()*0.5);
        g.strokeStyle=`hsl(${88+Math.random()*24},${38+Math.random()*22}%,${24+Math.random()*20}%)`;
        g.lineWidth=1.6+Math.random()*1.6;
        g.beginPath(); g.moveTo(bx,h);
        g.quadraticCurveTo(bx+(Math.random()-0.5)*26, h-bh*0.6, bx+(Math.random()-0.5)*44, h-bh);
        g.stroke();
      }
    });

    // ---- scatter -----------------------------------------------------------
    const trees = {spruce:[], birch:[], oak:[]};
    const shrubs=[], boulders=[], logs=[], ferns=[], grass=[];
    const HALF = SIZE/2 - 4;

    for (let i=0;i<3000;i++){
      const x = R(-HALF,HALF), z = R(-HALF,HALF);
      const y = terrainHeight(x,z);
      const d = distToRiver(x,z), hw = riverHalfWidth(x);
      const e=1.0;
      const slope = Math.hypot(terrainHeight(x+e,z)-terrainHeight(x-e,z),
                               terrainHeight(x,z+e)-terrainHeight(x,z-e))/(2*e);
      if (y < RIVER_Y+1.6) continue;
      const stand = smoothstep(0.02, 0.42, fbm(x*0.011+5, z*0.011-3, 3, 2.0, 0.5));
      const nearBank = 1 - smoothstep(hw+4, hw+16, d);

      if (slope < 0.75 && rnd() < 0.18 + stand*0.62){
        const r = rnd();
        const h = R(6.0, 19.5);
        const s = new THREE.Vector3(R(0.78,1.22), R(0.85,1.25), R(0.78,1.22));
        const rot = R(0,Math.PI*2);
        if (r < 0.42 + nearBank*0.25)      trees.spruce.push({x,y,z,h,rot,s});
        else if (r < 0.78)                 trees.oak.push({x,y,z,h:h*0.78,rot,s});
        else                               trees.birch.push({x,y,z,h:h*0.86,rot,s});
        continue;
      }
      if (slope < 0.8 && rnd() < 0.30){ shrubs.push({x,y,z, s:R(0.6,1.5), rot:R(0,6.28)}); continue; }
      if (d < hw+11 && rnd() < 0.30){ boulders.push({x, y:Math.max(y, RIVER_Y-0.4), z, s:R(0.28,1.25), rot:R(0,6.28)}); continue; }
      if (slope < 0.35 && rnd() < 0.06){ logs.push({x,y,z, s:R(0.7,1.5), rot:R(0,6.28)}); continue; }
      if (slope < 0.7 && rnd() < 0.55) ferns.push({x,y,z, s:R(0.55,1.25), rot:R(0,6.28)});
      if (slope < 0.55 && rnd() < 0.85) grass.push({x,y,z, s:R(0.5,1.15), rot:R(0,6.28)});
    }

    function addInstanced(geo, material, list, opt){
      if (!list.length) return null;
      const im = new THREE.InstancedMesh(geo, material, list.length);
      im.castShadow = !!(opt&&opt.shadow);
      im.receiveShadow = true;
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      const col = new THREE.Color();
      for (let i=0;i<list.length;i++){
        const o = list[i];
        let sv;
        if (o.s && o.s.isVector3){
          const H = (o.h !== undefined) ? o.h : 1;
          sv = new THREE.Vector3(o.s.x*H, H, o.s.z*H);
        } else {
          const s = (typeof o.s === 'number') ? o.s : 1;
          const sy = (o.h !== undefined) ? o.h : s;
          sv = new THREE.Vector3(s, sy, s);
        }
        e.set(0, o.rot||0, 0); q.setFromEuler(e);
        m.compose(new THREE.Vector3(o.x,o.y,o.z), q, sv);
        im.setMatrixAt(i, m);
        const t = 0.86 + 0.28*rnd();
        col.setRGB(t*R(0.94,1.06), t, t*R(0.9,1.0));
        im.setColorAt(i, col);
      }
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      scene.add(im);
      return im;
    }

    const treeMat = mat({roughness:0.9});
    addInstanced(G_SPRUCE, treeMat, trees.spruce, {shadow:true});
    addInstanced(G_BIRCH,  treeMat, trees.birch,  {shadow:true});
    addInstanced(G_OAK,    treeMat, trees.oak,    {shadow:true});
    addInstanced(G_SHRUB,  mat({roughness:0.95}), shrubs, {shadow:true});
    addInstanced(G_BOULDER, mat({roughness:0.98, flatShading:true}), boulders, {shadow:true});

    {
      const logGeo = new THREE.CylinderGeometry(0.34,0.42,5.2,7,1);
      logGeo.rotateZ(Math.PI/2);
      const g = mergeGeos([{g:logGeo, c:new THREE.Color(0x5a4632)}]);
      addInstanced(g, mat({roughness:0.98}), logs, {shadow:true});
    }
    addInstanced(crossedCards(2.6,1.5), cardMaterial(FERN_TEX), ferns, {shadow:false});
    addInstanced(crossedCards(1.5,1.15), cardMaterial(GRASS_TEX), grass, {shadow:false});
  }
};
