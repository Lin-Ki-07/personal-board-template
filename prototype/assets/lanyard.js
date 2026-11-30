/* ============ 首页工牌挂绳：three.js 三维版 ============
   物理部分参考 React Bits 的 Lanyard（MIT 许可），改写成原生 JavaScript，不引入 React。
   绳子是 4 段，每段用拉力曲线计算（拉得越远拉力越大、但会饱和，所以有弹性）；
   工牌是有重量、会转动的刚体。参数含义见下面的 LANY_PARAMS。 */
const LANY_PARAMS = { gravity: 1, damping: 0.75, elasticity: 0.3, breeze: 0.85, strapWidth: 0.85 };

const LANY = {
  U: 127,                 // 1 个世界单位 = 127 像素，让物理数值和源代码一致
  JOINTS: 4,
  REST: 124 / 127 / 4,    // 绳长约 124 像素（挂点到卡片顶边）
  CARD_W: 270 / 127, CARD_H: 387 / 127,   // 卡片 270x387，是原来工牌的 90%
  BAND: 27 / 127,       // 绳子宽 27 像素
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

const LANY_COLORS = { paper: '#F6F0E4', mustard: '#D9A441', red: '#B5462F', blue: '#2E5A88', ink: '#2a2420', strap: '#2f4a3c', strapDark: '#24392e', strapInk: '#e8dcc4', mute: '#4b3f33' };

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
    grab: null, twist: 0, twistRaw: 0, turn: 0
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
  sim.twist = 0; sim.twistRaw = 0; sim.turn = 0;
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
      body.angular.addScaledVector(up, (30 * (sim.turn - sim.twist) - 3 * spin) * h);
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
    /* 卡片中心留在舞台内，旋转时也给四周留出余量 */
    const edgeX = 800 / LANY.U - Math.hypot(LANY.CARD_W, LANY.CARD_H) / 2;
    const edgeY = 500 / LANY.U - Math.hypot(LANY.CARD_W, LANY.CARD_H) / 2;
    body.position.x = lanyClamp(body.position.x, -edgeX, edgeX);
    body.position.y = lanyClamp(body.position.y, -edgeY, edgeY);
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
/* 工牌正面：按原来 HTML 工牌的排版画（300x430 的原始坐标，画布放大后贴到卡片上） */
const lanyPaintCard = (canvas, lang) => {
  const S = canvas.width / 300, ctx = canvas.getContext('2d'), T = LANY_TEXT[lang] || LANY_TEXT.zh, C = LANY_COLORS;
  ctx.setTransform(S, 0, 0, S, 0, 0);
  ctx.clearRect(0, 0, 300, 430);
  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
  /* 纸色底 + 白色内边 */
  rr(0, 0, 300, 430, 16); ctx.fillStyle = C.paper; ctx.fill();
  ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,255,255,.45)'; rr(4, 4, 292, 422, 13); ctx.stroke();
  /* 芥末黄抬头 + 挂夹的小孔 */
  ctx.save(); rr(0, 0, 300, 430, 16); ctx.clip(); ctx.fillStyle = C.mustard; ctx.fillRect(0, 0, 300, 78); ctx.restore();
  ctx.fillStyle = '#5a4630'; rr(118, 14, 64, 12, 6); ctx.fill();
  ctx.fillStyle = C.ink; ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 14px "Courier New", monospace';
  ctx.textAlign = 'left'; ctx.fillText('No.001', 20, 58);
  ctx.textAlign = 'right'; ctx.fillText('VISITOR PASS', 280, 58);
  /* 照片框：白边 + 人物剪影 */
  ctx.fillStyle = '#fff'; rr(60, 96, 180, 196, 8); ctx.fill();
  const g = ctx.createLinearGradient(0, 100, 0, 288);
  g.addColorStop(0, '#d8cdbb'); g.addColorStop(1, '#a8977f');
  ctx.fillStyle = g; rr(64, 100, 172, 188, 6); ctx.fill();
  ctx.save(); rr(64, 100, 172, 188, 6); ctx.clip();
  ctx.translate(60, 112); ctx.scale(1.5, 1.5);
  ctx.fillStyle = '#6d5c48';
  ctx.beginPath(); ctx.arc(60, 48, 24, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(14, 120); ctx.bezierCurveTo(18, 86, 40, 76, 60, 76); ctx.bezierCurveTo(80, 76, 102, 86, 106, 120); ctx.closePath(); ctx.fill();
  ctx.restore();
  /* 红色圆贴纸 */
  ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(244, 258, 32, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f6e9d3'; ctx.font = 'bold 11px "Courier New", monospace'; ctx.textAlign = 'center';
  ['STAY', 'CURI', 'OUS'].forEach((w, i) => ctx.fillText(w, 244, 250 + i * 12));
  /* 姓名、英文名、职位 */
  ctx.fillStyle = C.ink; ctx.textAlign = 'center';
  ctx.font = 'bold 30px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.letterSpacing = '6px'; ctx.fillText(T.name, 153, 332); ctx.letterSpacing = '0px';
  ctx.font = '14px "Courier New", monospace'; ctx.globalAlpha = 0.7;
  ctx.letterSpacing = '4px'; ctx.fillText(T.ename, 152, 358); ctx.letterSpacing = '0px'; ctx.globalAlpha = 1;
  ctx.font = 'italic 18px "Ink Free", "Segoe Script", cursive'; ctx.fillStyle = C.red;
  ctx.fillText(T.role, 150, 382);
  /* 条形码 */
  ctx.fillStyle = C.ink;
  for (let x = 75; x < 225; x += 3) ctx.fillRect(x, 400, x % 6 ? 1 : 2, 16);
};

/* 工牌背面：蓝色抬头 + 拾到请联系 + 血型 / 充电 / 紧急联系，内容取 ABOUT.back */
const lanyPaintBack = (canvas, lang) => {
  const S = canvas.width / 300, ctx = canvas.getContext('2d'), C = LANY_COLORS;
  const L = (o) => (typeof o === 'string' ? o : (o[lang] ?? o.zh));
  ctx.setTransform(S, 0, 0, S, 0, 0);
  ctx.clearRect(0, 0, 300, 430);
  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
  rr(0, 0, 300, 430, 16); ctx.fillStyle = C.paper; ctx.fill();
  ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,255,255,.45)'; rr(4, 4, 292, 422, 13); ctx.stroke();
  ctx.save(); rr(0, 0, 300, 430, 16); ctx.clip(); ctx.fillStyle = C.blue; ctx.fillRect(0, 0, 300, 78); ctx.restore();
  ctx.fillStyle = '#5a4630'; rr(118, 14, 64, 12, 6); ctx.fill();
  ctx.fillStyle = C.red; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 12px "Courier New", monospace'; ctx.letterSpacing = '2px';
  ctx.fillText(lang === 'en' ? 'IF FOUND · PLEASE RETURN' : '拾到请联系', 26, 118);
  ctx.letterSpacing = '0px';
  ctx.fillStyle = 'rgba(181,70,47,.5)'; ctx.fillRect(26, 126, 248, 2);
  let y = 128;
  ABOUT.back.forEach(([k, v]) => {
    ctx.fillStyle = C.mute; ctx.globalAlpha = 0.6; ctx.font = '10px "Courier New", monospace'; ctx.letterSpacing = '2px';
    ctx.fillText(L(k), 26, y + 14); ctx.letterSpacing = '0px'; ctx.globalAlpha = 1;
    ctx.fillStyle = C.ink; ctx.font = '15px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillText(L(v), 26, y + 32);
    ctx.fillStyle = 'rgba(70,100,140,.22)'; ctx.fillRect(26, y + 46, 248, 1);
    y += 46;
  });
  ctx.save(); ctx.translate(150, 372); ctx.rotate(-4 * Math.PI / 180);
  ctx.fillStyle = C.blue; ctx.textAlign = 'center'; ctx.font = 'italic 30px "Ink Free", "Segoe Script", cursive';
  ctx.fillText('Your Name', 0, 0); ctx.restore();
  ctx.fillStyle = C.ink;
  for (let x = 75; x < 225; x += 3) ctx.fillRect(x, 400, x % 6 ? 1 : 2, 16);
};

/* 绳子带子：深绿色，两边一圈深色边，中间印着 CURIOUS · ABOUT（和原来的 strap 一样） */
const lanyPaintStrap = (canvas, lang) => {
  const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  ctx.fillStyle = LANY_COLORS.strap; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = LANY_COLORS.strapDark; ctx.fillRect(0, 0, W * 0.06, H); ctx.fillRect(W * 0.94, 0, W * 0.06, H);
  ctx.fillStyle = LANY_COLORS.strapInk; ctx.font = 'bold 18px "Courier New", monospace';
  ctx.letterSpacing = '3px'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  for (let y = 60; y < H; y += 250) {
    ctx.save(); ctx.translate(W / 2, y); ctx.rotate(Math.PI / 2);
    ctx.fillText('CURIOUS · ABOUT', 0, 0);
    ctx.restore();
  }
  ctx.letterSpacing = '0px';
};

const lanyCardShape = () => {
  const { CARD_W: w, CARD_H: h } = LANY;
  const r = 0.12;
  const shape = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  shape.moveTo(x + r, y); shape.lineTo(x + w - r, y); shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r); shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h); shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
};

const lanyMakeCardGeometry = () => {
  const geo = new THREE.ExtrudeGeometry(lanyCardShape(), { depth: LANY.THICK, bevelEnabled: false, curveSegments: 12 });
  /* 侧边只用边色，不需要贴图坐标 */
  geo.translate(0, 0, -LANY.THICK / 2);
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
/* 把绳子画成一条带子：沿着 4 段绳子的节点直接取点（不用曲线，避免算出 NaN） */
const lanyUpdateBand = (state) => {
  const { sim, band, points, sides, camera, clamp } = state;
  const poly = sim.nodes;
  const n = LANY.JOINTS;
  const cum = [0];
  for (let i = 1; i <= n; i++) cum.push(cum[i - 1] + poly[i].distanceTo(poly[i - 1]));
  const total = Math.max(cum[n], 1e-6);
  const width = LANY.BAND;
  const pos = band.geometry.getAttribute('position'), nor = band.geometry.getAttribute('normal'), uv = band.geometry.getAttribute('uv');
  const tangent = lanyScratch.c, toCam = lanyScratch.d, side = lanyScratch.e, facing = lanyScratch.f;
  for (let i = 0; i < LANY.SAMPLES; i++) {
    const t = (i / (LANY.SAMPLES - 1)) * total;
    let k = 0;
    while (k < n - 1 && cum[k + 1] < t) k++;
    const f = lanyClamp((t - cum[k]) / Math.max(1e-9, cum[k + 1] - cum[k]), 0, 1);
    points[i].lerpVectors(poly[k], poly[k + 1], f);
  }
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
      uv.setXY(k, c, i / (LANY.SAMPLES - 1));
    }
  }
  pos.needsUpdate = true; nor.needsUpdate = true; uv.needsUpdate = true;
  /* 夹子不再单独画，绳子直接连到卡片顶边 */
  if (clamp) clamp.visible = false;
};

const Lanyard = {
  state: null,

  /* 挂到画布上：hookPx 是挂点在画布里的像素坐标 */
  mount(stage, hookPx) {
    const s = this.state || this.create(stage);
    if (!s) return null;
    this.state = s;   // 浏览器不支持 WebGL 时不显示工牌，页面其它部分照常
    s.stage = stage;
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
    faceCanvas.width = 1000; faceCanvas.height = 1433;
    const faceTex = new THREE.CanvasTexture(faceCanvas);
    faceTex.encoding = THREE.sRGBEncoding;
    const backCanvas = document.createElement('canvas');
    backCanvas.width = 1000; backCanvas.height = 1433;
    const backTex = new THREE.CanvasTexture(backCanvas);
    backTex.encoding = THREE.sRGBEncoding;
    const strapCanvas = document.createElement('canvas');
    strapCanvas.width = 128; strapCanvas.height = 512;
    const strapTex = new THREE.CanvasTexture(strapCanvas);
    strapTex.encoding = THREE.sRGBEncoding;
    strapTex.wrapS = strapTex.wrapT = THREE.RepeatWrapping;

    const cardMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.42, metalness: 0 });
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0xf3ede2, roughness: 0.55 });
    const metal = new THREE.MeshStandardMaterial({ color: 0xc9a255, metalness: 0.3, roughness: 0.45 });
    const bandMat = new THREE.MeshStandardMaterial({ map: strapTex, roughness: 0.6, side: THREE.DoubleSide });

    const cardGroup = new THREE.Group();
    const cardGeo = lanyMakeCardGeometry();
    const body = new THREE.Mesh(cardGeo, edgeMat);
    cardGroup.add(body);
    const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.42, metalness: 0 });
    const faceGeo = new THREE.ShapeGeometry(lanyCardShape(), 12);
    const fuv = faceGeo.getAttribute('uv'), fpos = faceGeo.getAttribute('position');
    for (let i = 0; i < fpos.count; i++) fuv.setXY(i, (fpos.getX(i) + LANY.CARD_W / 2) / LANY.CARD_W, (fpos.getY(i) + LANY.CARD_H / 2) / LANY.CARD_H);
    fuv.needsUpdate = true;
    const front = new THREE.Mesh(faceGeo, cardMat);
    front.position.z = LANY.THICK / 2 + 0.002;
    const back = new THREE.Mesh(faceGeo, backMat);
    back.rotation.y = Math.PI;
    back.position.z = -(LANY.THICK / 2 + 0.002);
    cardGroup.add(front, back);
    const ring = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.05), metal);
    ring.position.set(0, LANY.CARD_H / 2 + 0.1, 0.02);
    cardGroup.add(ring);
    scene.add(cardGroup);

    const band = new THREE.Mesh(lanyMakeBandGeometry(LANY.SAMPLES), bandMat);
    band.frustumCulled = false;
    scene.add(band);
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.05), metal);
    clamp.visible = false;
    scene.add(clamp);

    const anchor = new THREE.Vector3(0, 0, 0);
    const sim = lanyCreateSim(anchor);
    const state = {
      canvas, renderer, scene, camera, cardGroup, body, ring, band, clamp, faceCanvas, faceTex, backCanvas, backTex,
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

  /* 点一下：绳子带着工牌转半圈，正面和背面切换 */
  flip() {
    const s = this.state;
    if (!s) return;
    s.flipped = !s.flipped;
    s.sim.turn = s.flipped ? Math.PI : 0;
  },

  /* 把卡片和绳子的 3D 位置对齐到挂点 */
  placeAnchor(s) {
    const k = LANY.U;   // 画布 1600 像素宽对应 1 个单位 × U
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
      lanyPaintBack(s.backCanvas, lang);
      s.faceTex.needsUpdate = true;
      s.backTex.needsUpdate = true;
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
      lanyStepSim(s.sim, dt, lanyPhysics(), s.time);
      const b = s.sim.body;
      if (!Number.isFinite(b.position.x + b.position.y + b.position.z + b.quaternion.w)) {
        s.sim.grab = null;
        lanyPlaceHanging(s.sim);
      }
      s.cardGroup.position.copy(b.position);
      s.cardGroup.quaternion.copy(b.quaternion);
      lanyUpdateBand(s);
      if (s.canvas.isConnected) s.renderer.render(s.scene, s.camera);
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
      /* 轻点：在关于我页面就翻面，在首页就进入关于我 */
      if (p && !p.moved && performance.now() - p.time < 450 && e.type === 'pointerup') {
        if (document.body.classList.contains('about')) Lanyard.flip(); else go('about.html');
      }
    };
    stage.addEventListener('pointerup', release, true);
    stage.addEventListener('pointercancel', release, true);
    window.addEventListener('resize', () => this.resize());
  }
};
