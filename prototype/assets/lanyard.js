/* ============ 首页工牌挂绳：three.js 三维版 ============
   物理部分参考 React Bits 的 Lanyard（MIT 许可），改写成原生 JavaScript，不引入 React。
   绳子是 4 段，每段用拉力曲线计算（拉得越远拉力越大、但会饱和，所以有弹性）；
   工牌是有重量、会转动的刚体。参数含义见下面的 LANY_PARAMS。 */
const LANY_PARAMS = { gravity: 1, damping: 0.75, elasticity: 0.3, breeze: 0.85, strapWidth: 0.85 };

const LANY = {
  U: 127,                 // 1 个世界单位 = 127 像素，让物理数值和源代码一致
  JOINTS: 4,
  REST: 200 / 127 / 4,    // 绳子总长 200 像素，平均分成 4 段
  CARD_W: 1.6, CARD_H: 2.25,
  BAND: 0.36,             // 绳子宽度基准（再乘 strapWidth）
  NODE_WEIGHT: 1 / 0.05,
  MAX_STEP: 1 / 960,
  ITERATIONS: 2,
  SAMPLES: 56,
  FOV: 24,
  THICK: 0.018,
  GRAB: { grip: 40, gripDamping: 6 }
};

const LANY_TEXT = {
  zh: { name: '你的名字', ename: 'YOUR NAME', role: 'Generalist · Maker', band: 'CURIOUS · ABOUT · THE · WORLD · ' },
  en: { name: 'YOUR NAME', ename: '你的名字', role: 'Generalist · Maker', band: 'CURIOUS · ABOUT · THE · WORLD · ' }
};

const LANY_COLORS = { paper: '#F8F3E8', mustard: '#D9A441', red: '#B5462F', strap: '#2f4a3c', strapInk: '#e8dcc4' };

const lanyClamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lanyMix = (a, b, t) => a + (b - a) * t;

/* ---------- 物理参数：照源代码的算法，由 LANY_PARAMS 算出 ---------- */
const lanyPhysics = () => {
  const { JOINTS } = LANY;
  const e = lanyClamp(LANY_PARAMS.elasticity, 0, 1), settle = lanyClamp(LANY_PARAMS.damping, 0, 1);
  const gravity = 40 * lanyClamp(LANY_PARAMS.gravity, 0, 3);
  const weight = Math.max(gravity, 20);
  return {
    gravity,
    hold: weight * lanyMix(2.2, 5.5, e),
    stiffness: weight * 10 * JOINTS,
    spring: weight * lanyMix(0.1, 0.4, e) * JOINTS,
    bandDamping: weight * lanyMix(0.3, 0.08, e) * JOINTS,
    linearDrag: 0.25 * Math.pow(16, settle),
    angularDrag: 0.5 * Math.pow(12, settle),
    air: 0.15, broadside: 0.5, spinAir: 0.03, nodeDrag: 2, nodeAir: 0.2,
    grip: LANY.GRAB.grip, gripDamping: LANY.GRAB.gripDamping,
    breeze: lanyClamp(LANY_PARAMS.breeze, 0, 1)
  };
};

/* ---------- 物理状态 ---------- */
const lanyScratch = {
  a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), d: new THREE.Vector3(),
  e: new THREE.Vector3(), f: new THREE.Vector3(), g: new THREE.Vector3(), pin: new THREE.Vector3(),
  q: new THREE.Quaternion(), r: new THREE.Quaternion()
};

const lanyCreateSim = (anchor) => {
  const vectors = () => Array.from({ length: LANY.JOINTS + 1 }, () => new THREE.Vector3());
  const t = LANY.THICK + 0.04;
  const w = LANY.CARD_W, h = LANY.CARD_H;
  const sim = {
    nodes: vectors(), previous: vectors(), velocities: vectors(),
    lengths: new Float64Array(LANY.JOINTS), impulses: new Float64Array(LANY.JOINTS),
    rest: LANY.REST, anchor: anchor.clone(),
    body: {
      position: new THREE.Vector3(), previous: new THREE.Vector3(), velocity: new THREE.Vector3(),
      quaternion: new THREE.Quaternion(), previousQuaternion: new THREE.Quaternion(),
      angular: new THREE.Vector3(), mass: 1,
      inverseInertia: new THREE.Vector3(12 / (h * h + t * t), 12 / (w * w + t * t), 12 / (w * w + h * h)),
      hang: new THREE.Vector3(0, h / 2, 0)   // 绳子挂在卡片顶边正中间
    },
    grab: null, twist: 0, twistRaw: 0
  };
  lanyPlaceHanging(sim);
  return sim;
};

const lanyPlaceHanging = (sim) => {
  const { nodes, previous, velocities, body } = sim;
  nodes[0].copy(sim.anchor);
  for (let i = 1; i <= LANY.JOINTS; i++) {
    nodes[i].copy(nodes[i - 1]);
    nodes[i].y -= sim.rest;
  }
  body.quaternion.identity();
  body.position.copy(nodes[LANY.JOINTS]).sub(lanyScratch.a.copy(body.hang).applyQuaternion(body.quaternion));
  body.previous.copy(body.position);
  body.previousQuaternion.copy(body.quaternion);
  body.velocity.set(0, 0, 0);
  body.angular.set(0, 0, 0);
  for (let i = 0; i <= LANY.JOINTS; i++) { previous[i].copy(nodes[i]); velocities[i].set(0, 0, 0); }
  sim.lengths.fill(sim.rest);
  sim.twist = 0; sim.twistRaw = 0;
};

const lanyInvInertia = (body, vector, out) => {
  lanyScratch.r.copy(body.quaternion).invert();
  out.copy(vector).applyQuaternion(lanyScratch.r);
  out.set(out.x * body.inverseInertia.x, out.y * body.inverseInertia.y, out.z * body.inverseInertia.z);
  return out.applyQuaternion(body.quaternion);
};

const lanyRotate = (q, w) => {
  const { x: qx, y: qy, z: qz, w: qw } = q;
  q.x += 0.5 * (w.x * qw + w.y * qz - w.z * qy);
  q.y += 0.5 * (w.y * qw + w.z * qx - w.x * qz);
  q.z += 0.5 * (w.z * qw + w.x * qy - w.y * qx);
  q.w += 0.5 * (-w.x * qx - w.y * qy - w.z * qz);
  q.normalize();
};

const lanyBodyWeight = (body, r, normal) => {
  const rn = lanyScratch.c.crossVectors(r, normal);
  return 1 / body.mass + rn.dot(lanyInvInertia(body, rn, lanyScratch.d));
};

const lanyPushBody = (body, r, impulse) => {
  body.position.addScaledVector(impulse, 1 / body.mass);
  lanyRotate(body.quaternion, lanyInvInertia(body, lanyScratch.e.crossVectors(r, impulse), lanyScratch.f));
};

const lanySolveSegment = (sim, i, h, p) => {
  const { nodes, body } = sim;
  const a = nodes[i];
  const wa = i === 0 ? 0 : LANY.NODE_WEIGHT;
  const last = i === LANY.JOINTS - 1;
  const r = lanyScratch.g;
  let b = nodes[i + 1];
  if (last) {
    r.copy(body.hang).applyQuaternion(body.quaternion);
    b = lanyScratch.b.copy(body.position).add(r);
  }
  const delta = lanyScratch.a.subVectors(b, a);
  const length = delta.length();
  const stretch = length - sim.rest;
  if (stretch <= 0 || length < 1e-9) return;
  const normal = delta.divideScalar(length);
  const wb = last ? lanyBodyWeight(body, r, normal) : LANY.NODE_WEIGHT;
  const rate = (length - sim.lengths[i]) / h;
  const tension = p.hold * Math.tanh((p.stiffness * stretch) / p.hold) + p.spring * stretch + p.bandDamping * Math.max(0, rate);
  const room = tension * h * h - sim.impulses[i];
  if (room <= 0) return;
  const lambda = Math.min(stretch / (wa + wb), room);
  sim.impulses[i] += lambda;
  if (wa) a.addScaledVector(normal, lambda * wa);
  if (last) lanyPushBody(body, r, normal.multiplyScalar(-lambda));
  else b.addScaledVector(normal, -lambda * LANY.NODE_WEIGHT);
};

const lanySolvePin = (body, grab, target) => {
  const r = lanyScratch.g.copy(grab.local).applyQuaternion(body.quaternion);
  const delta = lanyScratch.a.copy(target).sub(body.position).sub(r);
  const distance = delta.length();
  if (distance < 1e-9) return;
  const normal = delta.divideScalar(distance);
  const lambda = distance / lanyBodyWeight(body, r, normal);
  lanyPushBody(body, r, normal.multiplyScalar(lambda));
};

const lanyStepSim = (sim, dt, p, time) => {
  const steps = Math.max(1, Math.ceil(dt / LANY.MAX_STEP - 1e-6));
  const h = dt / steps;
  const { nodes, previous, velocities, body } = sim;
  const windX = p.breeze * (Math.sin(time * 0.53) * 0.7 + Math.sin(time * 1.31 + 1.7) * 0.3) * 3;
  const windZ = p.breeze * Math.sin(time * 0.37 + 0.6) * 2;
  const grab = sim.grab;
  const pin = lanyScratch.pin;
  const nodeDrag = Math.exp(-p.nodeDrag * h);
  const linearDrag = Math.exp(-p.linearDrag * h);
  const angularDrag = Math.exp(-p.angularDrag * h);

  for (let s = 0; s < steps; s++) {
    for (let i = 1; i < LANY.JOINTS; i++) {
      const v = velocities[i];
      v.y -= p.gravity * h;
      v.x += windX * h;
      v.z += windZ * h;
      previous[i].copy(nodes[i]);
      nodes[i].addScaledVector(v, h);
    }

    body.previous.copy(body.position);
    body.previousQuaternion.copy(body.quaternion);
    const q = body.quaternion;
    if (grab) {
      const turn = lanyScratch.q.copy(grab.rotation).multiply(lanyScratch.r.copy(q).invert());
      if (turn.w < 0) turn.set(-turn.x, -turn.y, -turn.z, -turn.w);
      const torque = lanyScratch.a.set(turn.x, turn.y, turn.z).multiplyScalar(2 * p.grip);
      torque.addScaledVector(body.angular, -p.gripDamping);
      body.angular.addScaledVector(lanyInvInertia(body, torque, lanyScratch.b), h);
    }
    /* 让卡片始终正面朝向观众（源代码里的 twist） */
    const up = lanyScratch.a.set(0, 1, 0).applyQuaternion(q);
    const front = lanyScratch.b.set(-up.x * up.z, -up.y * up.z, 1 - up.z * up.z);
    if (front.lengthSq() > 1e-3) {
      const facing = lanyScratch.d.set(0, 0, 1).applyQuaternion(q);
      const raw = Math.atan2(lanyScratch.e.crossVectors(front, facing).dot(up), front.dot(facing));
      let turned = raw - sim.twistRaw;
      if (turned > Math.PI) turned -= Math.PI * 2;
      else if (turned < -Math.PI) turned += Math.PI * 2;
      sim.twist += turned;
      sim.twistRaw = raw;
    }
    if (!grab) {
      const spin = body.angular.dot(up);
      body.angular.addScaledVector(up, (30 * (0 - sim.twist) - 3 * spin) * h);
    }
    body.velocity.y -= p.gravity * h;
    body.velocity.x += windX * 0.35 * h;
    body.velocity.z += windZ * 0.35 * h;
    body.position.addScaledVector(body.velocity, h);
    lanyRotate(body.quaternion, lanyScratch.f.copy(body.angular).multiplyScalar(h));

    sim.impulses.fill(0);
    for (let it = 0; it < LANY.ITERATIONS; it++) {
      for (let i = 0; i < LANY.JOINTS; i++) lanySolveSegment(sim, i, h, p);
      if (grab) lanySolvePin(body, grab, grab.target);
    }

    for (let i = 1; i < LANY.JOINTS; i++) {
      const v = velocities[i].subVectors(nodes[i], previous[i]).divideScalar(h).multiplyScalar(nodeDrag);
      v.multiplyScalar(1 / (1 + p.nodeAir * v.length() * h));
    }
    body.velocity.subVectors(body.position, body.previous).divideScalar(h);
    const dq = lanyScratch.q.copy(body.previousQuaternion).invert().premultiply(body.quaternion);
    body.angular.set(dq.x, dq.y, dq.z).multiplyScalar((2 / h) * (dq.w < 0 ? -1 : 1));

    const normal = lanyScratch.a.set(0, 0, 1).applyQuaternion(body.quaternion);
    const across = body.velocity.dot(normal);
    const along = lanyScratch.b.copy(body.velocity).addScaledVector(normal, -across);
    along.multiplyScalar(1 / (1 + p.air * along.length() * h));
    body.velocity.copy(along).addScaledVector(normal, across / (1 + p.broadside * Math.abs(across) * h)).multiplyScalar(linearDrag);
    body.angular.multiplyScalar(angularDrag / (1 + p.spinAir * body.angular.length() * h));
    if (body.velocity.lengthSq() > 3600) body.velocity.setLength(60);
    if (body.angular.lengthSq() > 1600) body.angular.setLength(40);

    nodes[LANY.JOINTS].copy(body.hang).applyQuaternion(body.quaternion).add(body.position);
    for (let i = 0; i < LANY.JOINTS; i++) sim.lengths[i] = nodes[i].distanceTo(nodes[i + 1]);
  }
  if (grab) pin.copy(grab.target);
};

/* ---------- 画面：卡片贴图、绳子、三维场景 ---------- */
const lanyPaintCard = (canvas, lang) => {
  const S = canvas.width / 200, ctx = canvas.getContext('2d'), T = LANY_TEXT[lang] || LANY_TEXT.zh;
  ctx.setTransform(S, 0, 0, S, 0, 0);
  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); ctx.closePath(); };
  ctx.fillStyle = LANY_COLORS.paper;
  ctx.fillRect(0, 0, 200, 286);
  ctx.fillStyle = LANY_COLORS.mustard;
  ctx.fillRect(0, 0, 200, 52);
  ctx.fillStyle = '#5a4630';
  rr(80, 9, 40, 9, 4.5); ctx.fill();
  ctx.fillStyle = '#4b3f33';
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left'; ctx.fillText('No.001', 14, 40);
  ctx.textAlign = 'right'; ctx.fillText('VISITOR PASS', 186, 40);
  ctx.textAlign = 'left';
  const grad = ctx.createLinearGradient(0, 64, 0, 196);
  grad.addColorStop(0, '#d8cdbb'); grad.addColorStop(1, '#a8977f');
  ctx.fillStyle = grad; rr(40, 64, 120, 132, 6); ctx.fill();
  ctx.save(); rr(40, 64, 120, 132, 6); ctx.clip();
  ctx.fillStyle = '#6d5c48';
  ctx.beginPath(); ctx.arc(100, 110, 24, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(100, 200, 62, 46, 0, Math.PI, 0); ctx.fill();
  ctx.restore();
  ctx.fillStyle = LANY_COLORS.red;
  ctx.beginPath(); ctx.arc(162, 172, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f6e9d3';
  ctx.font = 'bold 8px "Courier New", monospace'; ctx.textAlign = 'center';
  ctx.fillText('STAY', 162, 169); ctx.fillText('CURI', 162, 178); ctx.fillText('OUS', 162, 187);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2a2420';
  ctx.font = 'bold 20px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.fillText(T.name, 100, 222);
  ctx.font = '11px "Courier New", monospace';
  ctx.fillText(T.ename, 100, 241);
  ctx.font = 'italic 13px "Ink Free", "Segoe Script", cursive';
  ctx.fillStyle = LANY_COLORS.red;
  ctx.fillText(T.role, 100, 262);
  ctx.fillStyle = '#2a2420';
  for (let x = 50; x < 150; x += 3) ctx.fillRect(x, 266, x % 6 ? 1 : 2, 12);
};

const lanyPaintStrap = (canvas, lang) => {
  const ctx = canvas.getContext('2d'), T = LANY_TEXT[lang] || LANY_TEXT.zh;
  ctx.fillStyle = LANY_COLORS.strap;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = LANY_COLORS.strapInk;
  ctx.font = 'bold 22px "Courier New", monospace';
  ctx.textBaseline = 'middle';
  const step = 26;
  for (let y = 0; y < canvas.height + step; y += step) {
    ctx.save();
    ctx.translate(canvas.width / 2, y);
    ctx.rotate(Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText(T.band.replace(/ · $/, ''), 0, 0);
    ctx.restore();
  }
};

const lanyMakeCardGeometry = () => {
  const { CARD_W: w, CARD_H: h } = LANY;
  const r = 0.12;
  const shape = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  shape.moveTo(x + r, y); shape.lineTo(x + w - r, y); shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r); shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h); shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: LANY.THICK, bevelEnabled: false, curveSegments: 12 });
  /* 贴图坐标按卡片的 0..1 重新算，正面和背面都用同一张图 */
  const pos = geo.getAttribute('position'), uv = geo.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
  uv.needsUpdate = true;
  return geo;
};

const lanyMakeBandGeometry = (count) => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 2 * 3), 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * 2 * 3), 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2 * 2), 2));
  const index = [];
  for (let i = 0; i < count - 1; i++) { const a = i * 2; index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  geometry.setIndex(index);
  return geometry;
};

/* 把绳子画成一条带子：沿着 4 段绳子的节点走一条平滑曲线 */
const lanyUpdateBand = (state) => {
  const { sim, band, points, sides, camera, curve, controls, mouth, tuck } = state;
  const hang = sim.nodes[LANY.JOINTS];
  const reach = 0.12;
  let guide = LANY.JOINTS - 1;
  while (guide > 0 && sim.nodes[guide].distanceTo(hang) < reach * 1.1) guide--;
  const axis = lanyScratch.a.subVectors(sim.nodes[guide], hang);
  if (axis.lengthSq() < 1e-8) axis.set(0, 1, 0).applyQuaternion(sim.body.quaternion);
  axis.normalize();
  mouth.copy(hang).addScaledVector(axis, reach);
  tuck.copy(hang).addScaledVector(axis, 0.05);
  controls.length = 0;
  for (let i = 0; i <= guide; i++) controls.push(sim.nodes[i]);
  controls.push(mouth, tuck);
  curve.points = controls.slice();
  curve.updateArcLengths();
  for (let i = 0; i < LANY.SAMPLES; i++) curve.getPointAt(i / (LANY.SAMPLES - 1), points[i]);
  const width = LANY.BAND * LANY.strapWidth;
  const pos = band.geometry.getAttribute('position'), nor = band.geometry.getAttribute('normal'), uv = band.geometry.getAttribute('uv');
  const tangent = lanyScratch.c, toCam = lanyScratch.d, side = lanyScratch.e, facing = lanyScratch.f;
  for (let i = 0; i < LANY.SAMPLES; i++) {
    tangent.subVectors(points[Math.min(LANY.SAMPLES - 1, i + 1)], points[Math.max(0, i - 1)]);
    if (tangent.lengthSq() < 1e-12) tangent.set(0, -1, 0);
    tangent.normalize();
    toCam.subVectors(camera.position, points[i]).normalize();
    side.crossVectors(toCam, tangent);
    if (side.lengthSq() < 1e-10) side.set(1, 0, 0);
    side.normalize();
    facing.crossVectors(tangent, side).normalize();
    const p = points[i];
    for (let c = 0; c < 2; c++) {
      const k = i * 2 + c, off = (c - 0.5) * width;
      pos.setXYZ(k, p.x + side.x * off, p.y + side.y * off, p.z + side.z * off);
      nor.setXYZ(k, facing.x, facing.y, facing.z);
      uv.setXY(k, c, i / (LANY.SAMPLES - 1) * 6);
    }
  }
  pos.needsUpdate = true; nor.needsUpdate = true; uv.needsUpdate = true;
  /* 夹子：贴在绳子顶端 */
  state.clamp.position.copy(hang);
  state.clamp.quaternion.setFromUnitVectors(lanyScratch.a.set(0, 1, 0), axis);
};

const Lanyard = {
  state: null,

  /* 挂到画布上：hookPx 是挂点在画布里的像素坐标 */
  mount(stage, hookPx) {
    const s = this.state || this.create(stage);
    if (!s) return null;   // 浏览器不支持 WebGL 时不显示工牌，页面其它部分照常
    stage.appendChild(s.canvas);
    s.hookPx = hookPx;
    this.repaint();
    if (!s.bound) this.bind(stage);
    this.resize();
    return s;
  },

  create(stage) {
    const canvas = document.createElement('canvas');
    canvas.className = 'lany3d';
    canvas.setAttribute('aria-hidden', 'true');
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return null; }
    renderer.setClearColor(0x000000, 0);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(LANY.FOV, 1600 / 1000, 0.1, 200);
    const U = LANY.U;
    camera.position.set(0, 0, (1000 / U / 2) / Math.tan((LANY.FOV * Math.PI) / 360));
    camera.lookAt(0, 0, 0);
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(-2.5, 4, 6); scene.add(key);

    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = 1000; faceCanvas.height = 1430;
    const faceTex = new THREE.CanvasTexture(faceCanvas);
    faceTex.encoding = THREE.sRGBEncoding;
    const strapCanvas = document.createElement('canvas');
    strapCanvas.width = 128; strapCanvas.height = 512;
    const strapTex = new THREE.CanvasTexture(strapCanvas);
    strapTex.encoding = THREE.sRGBEncoding;
    strapTex.wrapS = strapTex.wrapT = THREE.RepeatWrapping;

    const cardMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.42, metalness: 0 });
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0xf1ead8, roughness: 0.5 });
    const metal = new THREE.MeshStandardMaterial({ color: 0xd9dce2, metalness: 1, roughness: 0.2 });
    const bandMat = new THREE.MeshStandardMaterial({ map: strapTex, roughness: 0.7, side: THREE.DoubleSide });

    const cardGroup = new THREE.Group();
    const cardGeo = lanyMakeCardGeometry();
    const body = new THREE.Mesh(cardGeo, [cardMat, edgeMat]);
    cardGroup.add(body);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.014, 12, 40), metal);
    ring.position.set(0, LANY.CARD_H / 2 - 0.1, 0.02);
    cardGroup.add(ring);
    scene.add(cardGroup);

    const band = new THREE.Mesh(lanyMakeBandGeometry(LANY.SAMPLES), bandMat);
    band.frustumCulled = false;
    scene.add(band);
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.05), metal);
    scene.add(clamp);

    const anchor = new THREE.Vector3(0, 0, 0);
    const sim = lanyCreateSim(anchor);
    const state = {
      canvas, renderer, scene, camera, cardGroup, body, ring, band, clamp, faceCanvas, faceTex,
      strapCanvas, strapTex, sim, cardMat, edgeMat, bandMat, cardGeo, bound: false, lang: null, hookPx: null,
      points: Array.from({ length: LANY.SAMPLES }, () => new THREE.Vector3()),
      sides: Array.from({ length: LANY.SAMPLES }, () => new THREE.Vector3()),
      controls: [], mouth: new THREE.Vector3(), tuck: new THREE.Vector3(),
      curve: new THREE.CatmullRomCurve3([], false, 'centripetal'),
      raycaster: new THREE.Raycaster(), pointer: new THREE.Vector2(), last: 0, time: 0, press: null, hover: false
    };
    state.raf = 0;
    this.loop(state);
    return state;
  },

  /* 把卡片和绳子的 3D 位置对齐到挂点 */
  placeAnchor(s) {
    const k = LANY.U;
    const wx = (s.hookPx.x - 800) / k, wy = (500 - s.hookPx.y) / k;
    s.sim.anchor.set(wx, wy, 0);
    s.sim.nodes[0].copy(s.sim.anchor);
    s.sim.previous[0].copy(s.sim.anchor);
  },

  /* 语言或尺寸变了：重新画卡片和带子 */
  repaint() {
    const s = this.state;
    if (!s || !s.hookPx) return;
    if (s.lang !== lang) {
      s.lang = lang;
      lanyPaintCard(s.faceCanvas, lang);
      s.faceTex.needsUpdate = true;
      lanyPaintStrap(s.strapCanvas, lang);
      s.strapTex.needsUpdate = true;
    }
    this.placeAnchor(s);
    lanyPlaceHanging(s.sim);
  },

  resize() {
    const s = this.state;
    if (!s) return;
    const stage = s.canvas.parentNode;
    const scale = parseFloat(stage && stage.style.getPropertyValue('--s')) || 1;
    s.renderer.setPixelRatio(Math.min(2, (window.devicePixelRatio || 1) * scale));
    s.renderer.setSize(1600, 1000, false);
  },

  loop(s) {
    const frame = (now) => {
      s.raf = requestAnimationFrame(frame);
      const dt = Math.min(1 / 30, Math.max(1 / 240, (now - (s.last || now)) / 1000));
      s.last = now;
      s.time += dt;
      if (!s.canvas.isConnected) return;
      lanyStepSim(s.sim, dt, lanyPhysics(), s.time);
      const b = s.sim.body;
      if (!Number.isFinite(b.position.x + b.position.y + b.position.z + b.quaternion.w)) {
        s.sim.grab = null;
        lanyPlaceHanging(s.sim);
      }
      s.cardGroup.position.copy(b.position);
      s.cardGroup.quaternion.copy(b.quaternion);
      lanyUpdateBand(s);
      s.renderer.render(s.scene, s.camera);
    };
    s.raf = requestAnimationFrame(frame);
  },

  /* 指针：按在卡片上就拿住拖动，松手后物理自己摆回去；没拖动就是轻点，进入关于我 */
  bind(stage) {
    const s = this.state;
    s.bound = true;
    const toNdc = (e) => {
      const r = stage.getBoundingClientRect();
      s.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      s.raycaster.setFromCamera(s.pointer, s.camera);
    };
    const pick = () => s.raycaster.intersectObject(s.cardGroup, true)[0] || null;
    stage.addEventListener('pointerdown', (e) => {
      if (!s.canvas.isConnected || (e.pointerType === 'mouse' && e.button > 0)) return;
      toNdc(e);
      const hit = pick();
      if (!hit) return;
      const b = s.sim.body;
      s.sim.grab = {
        local: hit.point.clone().sub(b.position).applyQuaternion(b.quaternion.clone().invert()),
        rotation: b.quaternion.clone(),
        reach: hit.distance,
        target: hit.point.clone()
      };
      s.press = { x: e.clientX, y: e.clientY, time: performance.now(), moved: false };
      e.stopPropagation();
      e.preventDefault();
    }, true);
    stage.addEventListener('pointermove', (e) => {
      toNdc(e);
      if (s.sim.grab) {
        if (s.press && Math.hypot(e.clientX - s.press.x, e.clientY - s.press.y) > 6) s.press.moved = true;
        s.raycaster.ray.at(s.sim.grab.reach, s.sim.grab.target);
      }
    });
    const release = (e) => {
      if (!s.sim.grab) return;
      s.sim.grab = null;
      const p = s.press;
      s.press = null;
      if (p && !p.moved && performance.now() - p.time < 450 && e.type === 'pointerup') go('about.html');
    };
    stage.addEventListener('pointerup', release, true);
    stage.addEventListener('pointercancel', release, true);
    window.addEventListener('resize', () => this.resize());
  }
};
