// المدار: خريطة ثلاثية الأبعاد للأعمال.
// النواة = إياد · كل حلقة = مساحة · كل مجسّم على الحلقة = مشروع (حجمه بعدد مهامه المفتوحة)
// · النقاط المضيئة السريعة = الوكلاء (الضغط على وكيل يفتح سجله، ويومض حين يعمل أو بعد تشغيل جديد).
import {
  Scene, PerspectiveCamera, WebGLRenderer, Group, Mesh, LineLoop, Points, BufferGeometry, Float32BufferAttribute,
  IcosahedronGeometry, OctahedronGeometry, SphereGeometry, MeshBasicMaterial, LineBasicMaterial, PointsMaterial,
  Color, Raycaster, Vector2, Vector3, AdditiveBlending, EdgesGeometry, LineSegments,
} from 'three';

const TAU = Math.PI * 2;

function ring(radius, color, opacity) {
  const pts = [];
  for (let i = 0; i < 128; i++) pts.push(Math.cos((i / 128) * TAU) * radius, 0, Math.sin((i / 128) * TAU) * radius);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pts, 3));
  return new LineLoop(g, new LineBasicMaterial({ color, transparent: true, opacity }));
}

export function mountScene(canvas, data, { onHover, onPick, onPickAgent, shift = 0 } = {}) {
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 0.1, 100);
  const world = new Group();
  world.rotation.x = 0.5;
  scene.add(world);

  // النواة
  const coreGeo = new IcosahedronGeometry(0.62, 1);
  const core = new Group();
  core.add(new Mesh(coreGeo, new MeshBasicMaterial({ color: 0x1b0a05 })));
  core.add(new LineSegments(new EdgesGeometry(coreGeo), new LineBasicMaterial({ color: 0xff5a36 })));
  const halo = new Mesh(new SphereGeometry(0.95, 24, 16),
    new MeshBasicMaterial({ color: 0xff5a36, transparent: true, opacity: 0.07, blending: AdditiveBlending, depthWrite: false }));
  core.add(halo);
  world.add(core);

  // غبار خلفي
  const dust = [];
  for (let i = 0; i < 420; i++) {
    const r = 6 + Math.random() * 12; const a = Math.random() * TAU; const b = (Math.random() - 0.5) * Math.PI;
    dust.push(Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r);
  }
  const dustGeo = new BufferGeometry();
  dustGeo.setAttribute('position', new Float32BufferAttribute(dust, 3));
  scene.add(new Points(dustGeo, new PointsMaterial({ color: 0x8d968f, size: 0.035, transparent: true, opacity: 0.55 })));

  const dynamic = new Group();
  world.add(dynamic);
  let nodes = []; let sats = []; let outer = 3;

  function build(d) {
    for (const child of [...dynamic.children]) {
      dynamic.remove(child);
      child.traverse?.((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    }
    nodes = []; sats = [];
    const spaces = d.spaces || [];
    const known = new Set(spaces.map((s) => s.id));
    const stray = (d.projects || []).some((p) => !known.has(p.space_id || 0) && p.status !== 'cancelled');
    // مشاريع بلا مساحة ظاهرة تدور في حلقة محايدة
    const list = stray || !spaces.length ? [...spaces, { id: 0, color: '#8D968F' }] : spaces;
    list.forEach((space, si) => {
      const radius = 1.55 + si * 0.82;
      const tilt = new Group();
      tilt.rotation.z = (si % 2 ? -1 : 1) * 0.1 * (si + 1) * 0.5;
      tilt.rotation.x = (si % 3 - 1) * 0.08;
      const color = new Color(space.color || '#8D968F');
      tilt.add(ring(radius, color, 0.34));
      const projects = (d.projects || []).filter((p) => (known.has(p.space_id || 0) ? p.space_id : 0) === space.id
        && p.status !== 'cancelled');
      projects.forEach((p, pi) => {
        const size = 0.11 + Math.min(p.open ?? 0, 12) * 0.014;
        const geo = new OctahedronGeometry(size, 0);
        const mesh = new Mesh(geo, new MeshBasicMaterial({ color, transparent: true, opacity: p.status === 'done' ? 0.35 : 0.95 }));
        mesh.add(new LineSegments(new EdgesGeometry(geo), new LineBasicMaterial({ color: 0xece8df, transparent: true, opacity: 0.5 })));
        mesh.userData = { project: p, radius, phase: (pi / Math.max(projects.length, 1)) * TAU + si, speed: 0.05 / (1 + si * 0.35), base: size };
        tilt.add(mesh);
        nodes.push(mesh);
      });
      dynamic.add(tilt);
      outer = radius;
    });
    (d.agents || []).forEach((a, ai) => {
      const sat = new Mesh(new SphereGeometry(0.05, 10, 8),
        new MeshBasicMaterial({ color: new Color(a.color || '#3DDC97'), transparent: true, opacity: a.enabled ? 1 : 0.25 }));
      const glow = new Mesh(new SphereGeometry(0.13, 10, 8),
        new MeshBasicMaterial({ color: new Color(a.color || '#3DDC97'), transparent: true, opacity: a.enabled ? 0.22 : 0.04,
          blending: AdditiveBlending, depthWrite: false }));
      sat.add(glow);
      sat.userData = { agent: a, glow, glowBase: a.enabled ? 0.22 : 0.04, flash: a.flash ? 1 : 0, running: Boolean(a.running),
        radius: 1.05 + ai * 0.32, phase: ai * 2.1, speed: a.enabled ? 0.55 - ai * 0.06 : 0.05, lift: 0.5 + ai * 0.25 };
      glow.userData.owner = sat;
      dynamic.add(sat);
      sats.push(sat);
    });
    fit();
  }

  function fit() {
    const w = canvas.clientWidth || 1; const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const wide = (outer + 0.35) * (1 + Math.abs(shift)) / (half * camera.aspect);
    const tall = (outer * 0.62 + 0.6) / half;
    camera.position.set(0, 0, Math.max(wide, tall, 4));
    // إزاحة المشهد أفقياً ليترك مكاناً للنص (في الصفحة العامة)
    world.position.x = shift * (outer + 0.35) * (camera.aspect > 1.2 ? 1 : 0);
    world.position.y = camera.aspect > 1.2 ? 0 : 0;
    camera.updateProjectionMatrix();
  }

  const pointer = new Vector2(9, 9);
  const ray = new Raycaster();
  let hovered = null; let dragging = false; let lastX = 0; let spin = 0; let moved = 0;
  const target = { x: 0, y: 0 };

  function setPointer(e) {
    const r = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    target.x = pointer.x * 0.25; target.y = pointer.y * 0.12;
  }
  const down = (e) => { dragging = true; lastX = e.clientX; moved = 0; setPointer(e); };
  const move = (e) => {
    setPointer(e);
    if (dragging) { const dx = e.clientX - lastX; spin += dx * 0.006; moved += Math.abs(dx); lastX = e.clientX; }
  };
  const up = () => {
    if (dragging && moved < 6 && hovered) {
      if (hovered.userData.agent) onPickAgent?.(hovered.userData.agent); else onPick?.(hovered.userData.project);
    }
    dragging = false;
  };
  const leave = () => { pointer.set(9, 9); target.x = 0; target.y = 0; dragging = false; };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointerleave', leave);
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);

  const v = new Vector3();
  let raf = 0; let t0 = performance.now(); let clock = 0; let visible = true;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
  io.observe(canvas);

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!visible || document.hidden) { t0 = now; return; }
    const dt = Math.min((now - t0) / 1000, 0.05); t0 = now;
    if (!still) clock += dt;
    world.rotation.y += ((spin + target.x + (still ? 0 : clock * 0.04)) - world.rotation.y) * 0.08;
    world.rotation.x += ((0.5 - target.y) - world.rotation.x) * 0.06;
    core.rotation.y = clock * 0.3; core.rotation.x = clock * 0.17;
    halo.scale.setScalar(1 + Math.sin(clock * 1.6) * 0.06);
    for (const n of nodes) {
      const u = n.userData; const a = u.phase + clock * u.speed;
      n.position.set(Math.cos(a) * u.radius, 0, Math.sin(a) * u.radius);
      n.rotation.y = clock * 0.6 + u.phase;
      const s = n === hovered ? 1.6 : 1;
      n.scale.x += (s - n.scale.x) * 0.2; n.scale.y = n.scale.z = n.scale.x;
    }
    for (const s of sats) {
      const u = s.userData; const a = u.phase + clock * u.speed;
      s.position.set(Math.cos(a) * u.radius, Math.sin(a * 1.3) * u.lift * 0.5, Math.sin(a) * u.radius);
      // وميض: نبضة تتلاشى بعد تشغيل جديد، ونبض مستمر ما دام الوكيل يعمل الآن
      if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 0.35);
      const pulse = u.running ? 0.5 + 0.5 * Math.sin(now / 160) : 0;
      const boost = Math.max(u.flash * (0.6 + 0.4 * Math.sin(now / 90)), pulse);
      u.glow.material.opacity = u.glowBase + boost * 0.7;
      const k = (s === hovered ? 1.9 : 1) + boost * 1.4;
      s.scale.x += (k - s.scale.x) * 0.2; s.scale.y = s.scale.z = s.scale.x;
    }
    ray.setFromCamera(pointer, camera);
    // الوكيل يُلتقط من هالته (أكبر من نقطته) ليسهل الضغط عليه، خصوصاً على الجوال
    const h = ray.intersectObjects([...nodes, ...sats.map((x) => x.userData.glow)], false)[0]?.object;
    const hit = h ? (h.userData.owner || h) : null;
    if (hit !== hovered) {
      hovered = hit;
      canvas.style.cursor = hit ? 'pointer' : 'grab';
      if (!hit) onHover?.(null);
    }
    if (hovered) {
      hovered.getWorldPosition(v).project(camera);
      const u = hovered.userData;
      onHover?.(u.project || null, (v.x * 0.5 + 0.5) * canvas.clientWidth, (-v.y * 0.5 + 0.5) * canvas.clientHeight, u.agent || null);
    }
    renderer.render(scene, camera);
  }

  build(data || {});
  raf = requestAnimationFrame(frame);

  return {
    update: build,
    // موضع وكيل على الشاشة (للاختبار وللتنبيهات المستقبلية)
    agentAt(id) {
      const sat = sats.find((x) => x.userData.agent?.id === id);
      if (!sat) return null;
      sat.getWorldPosition(v).project(camera);
      return { x: (v.x * 0.5 + 0.5) * canvas.clientWidth, y: (-v.y * 0.5 + 0.5) * canvas.clientHeight, flash: sat.userData.flash, running: sat.userData.running };
    },
    dispose() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointerleave', leave);
      renderer.dispose();
    },
  };
}
