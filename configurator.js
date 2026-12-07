// 3D-комната «Соберите интерьер»: стены с обоями, пол, ковёр, диван, столик, торшер, картина и растение.
// Все текстуры рисуются прямо здесь, поэтому лишних файлов не нужно, и сцена работает даже при открытии файла двойным кликом.
(function () {
  const stage = document.getElementById('cfg-stage');
  if (!stage) return;
  const note = stage.querySelector('.cfg-note');
  const fail = (text) => { note.textContent = text; note.hidden = false; };

  if (typeof THREE === 'undefined') { fail('Не загрузилась библиотека 3D. Проверьте папку vendor.'); return; }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) { fail('Этот браузер не поддерживает 3D.'); return; }

  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
  const TARGET = new THREE.Vector3(0, 1.25, 0.3);

  // ---------- Рисованные текстуры ----------
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function tex(w, h, draw, repeat) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (repeat) t.repeat.set(repeat[0], repeat[1]);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }
  const rgb = (c, l) => `rgb(${c[0] + l},${c[1] + l * 0.6},${c[2] + l * 0.4})`;

  const woodTex = (repeat, base) => tex(512, 512, (g, w, h) => {
    const rows = 8;
    for (let i = 0; i < rows; i++) {
      const y = i * h / rows, l = (rnd() - 0.5) * 20;
      g.fillStyle = rgb(base, l);
      g.fillRect(0, y, w, h / rows);
      for (let k = 0; k < 28; k++) {
        g.strokeStyle = `rgba(20,10,4,${0.05 + rnd() * 0.12})`;
        g.lineWidth = 0.6 + rnd() * 1.4;
        const yy = y + rnd() * h / rows;
        g.beginPath(); g.moveTo(0, yy);
        g.bezierCurveTo(w * 0.3, yy + (rnd() - 0.5) * 6, w * 0.6, yy + (rnd() - 0.5) * 6, w, yy + (rnd() - 0.5) * 4);
        g.stroke();
      }
      g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, y, w, 1.5);
    }
  }, repeat);
  const stoneTex = (repeat) => tex(512, 512, (g, w, h) => {
    g.fillStyle = '#d9c9ad'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const y = rnd() * h;
      g.strokeStyle = `rgba(${120 + rnd() * 40},${95 + rnd() * 30},${65 + rnd() * 30},${0.1 + rnd() * 0.25})`;
      g.lineWidth = 1 + rnd() * 5;
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (rnd() - 0.5) * 14); g.stroke();
    }
    for (let i = 0; i < 260; i++) {
      g.fillStyle = 'rgba(110,85,58,.25)';
      g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 1 + rnd() * 3, 0.6 + rnd() * 1.2, 0, 0, 6.3); g.fill();
    }
  }, repeat);
  const marbleTex = (base, vein, repeat) => tex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      g.strokeStyle = vein; g.globalAlpha = 0.15 + rnd() * 0.5; g.lineWidth = 0.6 + rnd() * 2.4;
      g.beginPath(); let x = rnd() * w, y = 0; g.moveTo(x, y);
      while (y < h) { x += (rnd() - 0.5) * 70; y += 30 + rnd() * 40; g.lineTo(x, y); }
      g.stroke();
    }
    g.globalAlpha = 1;
  }, repeat);
  const chevronTex = (repeat) => tex(512, 512, (g, w, h) => {
    g.fillStyle = '#2a170c'; g.fillRect(0, 0, w, h);
    const S = 32;
    for (let cx = 0; cx < w; cx += S * 2) {
      for (let cy = 0; cy < h; cy += S) {
        [[0, 1], [1, -1]].forEach(([half, dir]) => {
          const x0 = cx + half * S, l = (rnd() - 0.5) * 24;
          g.fillStyle = rgb([128, 82, 50], l);
          g.beginPath();
          g.moveTo(x0, cy + (dir > 0 ? 8 : 0)); g.lineTo(x0 + S, cy + (dir > 0 ? 0 : 8));
          g.lineTo(x0 + S, cy + (dir > 0 ? 24 : 32)); g.lineTo(x0, cy + (dir > 0 ? 32 : 24));
          g.closePath(); g.fill();
          g.strokeStyle = 'rgba(15,6,2,.55)'; g.lineWidth = 1.2; g.stroke();
        });
      }
    }
  }, repeat);
  const concreteTex = (repeat) => tex(512, 512, (g, w, h) => {
    g.fillStyle = '#9a948b'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(40,36,30,.07)';
      g.beginPath(); g.arc(rnd() * w, rnd() * h, 6 + rnd() * 34, 0, 6.3); g.fill();
    }
  }, repeat);
  const fabricTex = (base, light, dark, repeat) => tex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) {
      g.fillStyle = rnd() > 0.5 ? light : dark;
      g.beginPath(); g.arc(rnd() * w, rnd() * h, 1.2 + rnd() * 2, 0, 6.3); g.fill();
    }
  }, repeat);
  const leatherTex = (base) => tex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 7000; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(255,200,150,.13)' : 'rgba(0,0,0,.16)';
      g.beginPath(); g.arc(rnd() * w, rnd() * h, 0.8 + rnd() * 1.2, 0, 6.3); g.fill();
    }
  }, [3, 3]);
  const rugTex = (base) => tex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(40,25,15,.16)'; g.lineWidth = 1;
    for (let i = 0; i < w; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
  }, [6, 6]);

  // Стены и обои: плитка 512 px = 2 м
  const plaster = (base, hi, lo) => (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = rnd() > 0.5 ? hi : lo;
      g.beginPath(); g.arc(rnd() * w, rnd() * h, 14 + rnd() * 50, 0, 6.3); g.fill();
    }
  };
  const WALLS = {
    lime: plaster('#e4d6c1', 'rgba(255,255,255,.035)', 'rgba(140,110,80,.03)'),
    cocoa: plaster('#4a3022', 'rgba(255,220,180,.025)', 'rgba(0,0,0,.04)'),
    sage: plaster('#8c9376', 'rgba(255,255,230,.03)', 'rgba(30,40,20,.035)'),
    terra: plaster('#a8603f', 'rgba(255,200,160,.035)', 'rgba(60,20,5,.04)'),
    stripe: (g, w, h) => {
      g.fillStyle = '#eadfcc'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 64) {
        g.fillStyle = '#d6c5a6'; g.fillRect(x + 8, 0, 36, h);
        g.fillStyle = 'rgba(185,143,96,.85)'; g.fillRect(x + 6, 0, 2, h); g.fillRect(x + 44, 0, 2, h);
      }
    },
    damask: (g, w, h) => {
      g.fillStyle = '#43202b'; g.fillRect(0, 0, w, h);
      const T = 256;
      for (let ox = 0; ox < w; ox += T) for (let oy = 0; oy < h; oy += T) {
        g.save(); g.translate(ox, oy);
        g.strokeStyle = 'rgba(214,170,110,.38)'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(0, 128); g.lineTo(128, 0); g.lineTo(256, 128); g.lineTo(128, 256); g.closePath(); g.stroke();
        [[128, 128], [0, 0], [256, 0], [0, 256], [256, 256]].forEach(([cx, cy]) => {
          g.fillStyle = 'rgba(214,170,110,.62)';
          g.beginPath(); g.arc(cx, cy, 9, 0, 6.3); g.fill();
          for (let k = 0; k < 4; k++) {
            g.save(); g.translate(cx, cy); g.rotate(k * Math.PI / 2);
            g.beginPath(); g.ellipse(0, -26, 9, 20, 0, 0, 6.3); g.fillStyle = 'rgba(214,170,110,.38)'; g.fill();
            g.restore();
          }
        });
        g.restore();
      }
    },
    slats: (g, w, h) => {
      g.fillStyle = '#150b05'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) {
        const l = (rnd() - 0.5) * 22;
        g.fillStyle = rgb([112, 72, 44], l); g.fillRect(x + 2, 0, 28, h);
        for (let k = 0; k < 9; k++) {
          g.strokeStyle = `rgba(20,10,4,${0.08 + rnd() * 0.12})`; g.lineWidth = 0.6 + rnd();
          const xx = x + 3 + rnd() * 26; g.beginPath(); g.moveTo(xx, 0); g.lineTo(xx + (rnd() - 0.5) * 3, h); g.stroke();
        }
      }
    }
  };
  const wallBase = {};
  function wallMat(kind, wMeters, hMeters) {
    wallBase[kind] = wallBase[kind] || tex(512, 512, WALLS[kind], null);
    const t = wallBase[kind].clone();
    t.needsUpdate = true;
    t.repeat.set(wMeters / 2, hMeters / 2);
    return std({ map: t, roughness: kind === 'slats' ? 0.55 : 0.95 });
  }

  // Отражения: небольшая «комната» из градиента, чтобы латунь выглядела как металл
  const envCanvas = document.createElement('canvas');
  envCanvas.width = 512; envCanvas.height = 256;
  (function () {
    const g = envCanvas.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#f6e3c0'); gr.addColorStop(0.5, '#5a4030'); gr.addColorStop(1, '#1a110c');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#fff2d6';
    g.fillRect(70, 60, 80, 70); g.fillRect(300, 70, 120, 60);
  })();
  const envTex = new THREE.CanvasTexture(envCanvas);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.encoding = THREE.sRGBEncoding;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(envTex).texture;

  // ---------- Материалы на выбор (создаются при первом выборе) ----------
  function std(o) { return new THREE.MeshStandardMaterial(o); }
  const cache = {};
  const memo = (key, make) => cache[key] || (cache[key] = make());

  const BOUCLE = {
    milk: ['#e6dac6', 'rgba(255,252,244,.4)', 'rgba(140,112,84,.13)'],
    choc: ['#5b3b2b', 'rgba(255,225,190,.16)', 'rgba(20,8,2,.18)'],
    sage: ['#8a917a', 'rgba(255,255,235,.25)', 'rgba(30,40,20,.14)'],
    terra: ['#b0643f', 'rgba(255,210,170,.22)', 'rgba(60,20,5,.16)'],
    graphite: ['#4a4a4c', 'rgba(255,255,255,.16)', 'rgba(0,0,0,.2)']
  };
  const MAT = {
    sofa: (k) => memo('sofa' + k, () => k === 'cognac'
      ? std({ map: leatherTex('#8a4a24'), roughness: 0.42, metalness: 0.05 })
      : std({ map: fabricTex(BOUCLE[k][0], BOUCLE[k][1], BOUCLE[k][2], [3, 3]), roughness: 1 })),
    table: (k) => memo('table' + k, () => ({
      travertine: () => std({ map: stoneTex([1, 1]), roughness: 0.55 }),
      walnut: () => std({ map: woodTex([1, 1], [90, 53, 32]), roughness: 0.45 }),
      brass: () => std({ color: 0xc9a06a, metalness: 1, roughness: 0.28 }),
      black: () => std({ map: marbleTex('#1f1d1c', 'rgba(230,225,215,.8)', [1, 1]), roughness: 0.25 }),
      white: () => std({ map: marbleTex('#ece8e1', 'rgba(110,100,92,.7)', [1, 1]), roughness: 0.3 })
    }[k]())),
    floor: (k) => memo('floor' + k, () => ({
      walnut: () => std({ map: woodTex([3.2, 2.4], [90, 53, 32]), roughness: 0.55 }),
      travertine: () => std({ map: stoneTex([3, 2.3]), roughness: 0.7 }),
      herring: () => std({ map: chevronTex([4, 3]), roughness: 0.5 }),
      oak: () => std({ map: woodTex([3.2, 2.4], [52, 34, 22]), roughness: 0.5 }),
      concrete: () => std({ map: concreteTex([2.4, 1.8]), roughness: 0.85 })
    }[k]())),
    rug: (k) => memo('rug' + k, () => std({ map: rugTex({ sand: '#cdbda4', choc: '#5a3d2e', sage: '#8f977c', terra: '#b3694a', graphite: '#55565a' }[k]), roughness: 1 }))
  };
  const fixed = {
    dark: std({ color: 0x1d130e, roughness: 0.7 }),
    ceramic: std({ color: 0xe9dcc6, roughness: 0.6 }),
    brass: std({ color: 0xc9a06a, metalness: 1, roughness: 0.3 }),
    glow: std({ color: 0xffe2b0, emissive: 0xffc77a, emissiveIntensity: 2.2 }),
    book1: std({ color: 0x3a2519, roughness: 0.8 }),
    book2: std({ color: 0xb8a58a, roughness: 0.8 }),
    skirting: std({ color: 0xf2eadc, roughness: 0.6 }),
    leafA: std({ color: 0x5d6b45, roughness: 0.8 }),
    leafB: std({ color: 0x46563a, roughness: 0.8 })
  };

  const mesh = (geo, mat, x, y, z, noCast) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = !noCast; m.receiveShadow = true;
    return m;
  };

  // ---------- Комната ----------
  const RW = 8, FL_Z0 = -2.75, FL_Z1 = 3.25, RH = 4.2, TH = 0.16;
  const DEPTH = FL_Z1 - FL_Z0, CZ = (FL_Z0 + FL_Z1) / 2;
  const room = new THREE.Group();
  scene.add(room);

  const floor = mesh(new THREE.BoxGeometry(RW, TH, DEPTH), MAT.floor('travertine'), 0, -TH / 2, CZ, true);
  const backWall = mesh(new THREE.BoxGeometry(RW + TH, RH, TH), wallMat('cocoa', RW, RH), 0, RH / 2, FL_Z0 - TH / 2, true);
  const sideWall = mesh(new THREE.BoxGeometry(TH, RH, DEPTH), wallMat('cocoa', DEPTH, RH), -RW / 2 - TH / 2, RH / 2, CZ, true);
  room.add(floor, backWall, sideWall);
  room.add(mesh(new THREE.BoxGeometry(RW, 0.2, 0.05), fixed.skirting, 0, 0.1, FL_Z0 + 0.025, true));
  room.add(mesh(new THREE.BoxGeometry(0.05, 0.2, DEPTH), fixed.skirting, -RW / 2 + 0.025, 0.1, CZ, true));

  // Картина на задней стене
  const artTex = tex(512, 384, (g, w, h) => {
    g.fillStyle = '#d9c5a4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b07a50'; g.beginPath(); g.arc(150, 210, 110, 0, 6.3); g.fill();
    g.fillStyle = '#4a2c1e'; g.beginPath(); g.moveTo(250, h); g.lineTo(250, 190); g.arc(350, 190, 100, Math.PI, 0); g.lineTo(450, h); g.fill();
    g.fillStyle = '#efe3cf'; g.beginPath(); g.arc(350, 110, 38, 0, 6.3); g.fill();
  });
  const ART_Y = 2.65;
  room.add(mesh(new THREE.BoxGeometry(2.5, 1.9, 0.07), fixed.brass, -0.2, ART_Y, FL_Z0 + 0.04, true));
  room.add(mesh(new THREE.PlaneGeometry(2.3, 1.7), new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.9 }), -0.2, ART_Y, FL_Z0 + 0.081, true));

  // ---------- Мебель: стоит на ковре и сдвинута чуть вперёд от стены ----------
  const set = new THREE.Group();
  set.position.z = 0.3;
  scene.add(set);

  const rug = mesh(new THREE.CylinderGeometry(2.35, 2.35, 0.03, 80), MAT.rug('sand'), 0, 0.015, 0.15, true);
  set.add(rug);

  // Диван: изогнутая дуга из тора (сиденье, спинка, подлокотники)
  const sofa = new THREE.Group();
  const R = 1.9, ARC = 2.3;
  const sofaMat = MAT.sofa('milk');
  const seat = mesh(new THREE.TorusGeometry(R, 0.34, 28, 72, ARC), sofaMat);
  seat.rotation.x = -Math.PI / 2; seat.scale.z = 0.78; seat.position.y = 0.34;
  const back = mesh(new THREE.TorusGeometry(R + 0.2, 0.2, 24, 72, ARC), sofaMat);
  back.rotation.x = -Math.PI / 2; back.scale.z = 2.3; back.position.y = 0.78;
  const plinth = mesh(new THREE.TorusGeometry(R, 0.3, 12, 72, ARC), fixed.dark);
  plinth.rotation.x = -Math.PI / 2; plinth.scale.z = 0.22; plinth.position.y = 0.08;
  sofa.add(plinth, seat, back);
  [0, ARC].forEach((u) => {
    const arm = mesh(new THREE.SphereGeometry(0.4, 32, 24), sofaMat);
    arm.scale.set(1, 1.05, 1);
    arm.position.set(R * Math.cos(u), 0.5, -R * Math.sin(u));
    sofa.add(arm);
    const cap = mesh(new THREE.SphereGeometry(0.24, 24, 18), sofaMat);
    cap.scale.set(1, 2.4, 1);
    cap.position.set((R + 0.2) * Math.cos(u), 0.78, -(R + 0.2) * Math.sin(u));
    sofa.add(cap);
  });
  sofa.rotation.y = Math.PI / 2 - ARC / 2;
  const sofaMeshes = [];
  sofa.traverse((m) => { if (m.isMesh && m.material === sofaMat) sofaMeshes.push(m); });
  set.add(sofa);

  // Журнальный столик
  const topMeshes = [];
  const tm = MAT.table('walnut');
  const tableTop = mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.13, 72), tm, 0, 0.5, 0.25);
  tableTop.scale.x = 1.4;
  const tableBase = mesh(new THREE.CylinderGeometry(0.34, 0.46, 0.44, 40), tm, 0, 0.22, 0.25);
  topMeshes.push(tableTop, tableBase);
  set.add(tableTop, tableBase);
  set.add(mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.26, 28), fixed.ceramic, -0.35, 0.69, 0.25));
  set.add(mesh(new THREE.BoxGeometry(0.46, 0.04, 0.34), fixed.book1, 0.38, 0.59, 0.28));
  set.add(mesh(new THREE.BoxGeometry(0.4, 0.04, 0.3), fixed.book2, 0.38, 0.63, 0.28));
  set.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.35, 0.82, 0.25), new THREE.Vector3(-0.3, 1.1, 0.22), new THREE.Vector3(-0.15, 1.3, 0.28)
  ]), 20, 0.008, 6), fixed.dark));

  // Торшер-дуга с тёплым кольцом
  const lampBase = mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.07, 40), fixed.brass, 2.75, 0.035, -0.9);
  const pole = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.75, 0.06, -0.9), new THREE.Vector3(2.75, 1.5, -0.9),
    new THREE.Vector3(2.62, 2.5, -0.8), new THREE.Vector3(2.0, 3.0, -0.55), new THREE.Vector3(1.2, 3.02, -0.3)
  ]), 80, 0.028, 10), fixed.brass);
  const ring = mesh(new THREE.TorusGeometry(0.42, 0.04, 14, 64), fixed.glow, 1.0, 2.96, -0.25, true);
  ring.rotation.x = Math.PI / 2;
  const lampLight = new THREE.PointLight(0xffc77a, 1.6, 9, 2);
  lampLight.position.set(1.0, 2.7, -0.2);
  set.add(lampBase, pole, ring, lampLight);

  // Растение в углу
  const plant = new THREE.Group();
  plant.position.set(-3.3, 0, -1.75);
  plant.add(mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.62, 36), fixed.ceramic, 0, 0.31, 0));
  [[0.0, 0.0, 1.9], [-0.18, 0.1, 1.55], [0.2, -0.1, 1.7]].forEach(([dx, dz, hh], i) => {
    const stem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.6, 0), new THREE.Vector3(dx * 0.6, hh * 0.55, dz * 0.6), new THREE.Vector3(dx * 1.6, hh + 0.55, dz * 1.6)
    ]), 16, 0.025, 6), fixed.dark);
    stem.castShadow = true; plant.add(stem);
    for (let k = 0; k < 9; k++) {
      const leaf = mesh(new THREE.SphereGeometry(0.2, 14, 10), (k + i) % 2 ? fixed.leafA : fixed.leafB);
      leaf.scale.set(1, 0.22, 0.55);
      const t = 0.35 + k / 9 * 0.65;
      leaf.position.set(dx * 1.6 * t + Math.cos(k * 2.4) * 0.28, 0.6 + (hh + 0.55 - 0.6) * t, dz * 1.6 * t + Math.sin(k * 2.4) * 0.28);
      leaf.rotation.set(0.3 * Math.sin(k), k * 1.3, 0.5);
      plant.add(leaf);
    }
  });
  scene.add(plant);

  // ---------- Свет ----------
  const ambient = new THREE.HemisphereLight(0xffe9cf, 0x3a2a20, 0.5);
  const key = new THREE.DirectionalLight(0xffe0b8, 0.9);
  key.position.set(-1, 8, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 24 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(ambient, key);

  const LIGHT = {
    evening: { amb: 0.3, key: 0.5, lamp: 1.7, glow: 2.4, exp: 0.95 },
    day: { amb: 0.6, key: 0.85, lamp: 0.2, glow: 0.35, exp: 0.9 }
  };
  function setLight(name) {
    const l = LIGHT[name];
    ambient.intensity = l.amb; key.intensity = l.key; lampLight.intensity = l.lamp;
    fixed.glow.emissiveIntensity = l.glow; renderer.toneMappingExposure = l.exp;
  }
  setLight('evening');

  // ---------- Выбор материалов ----------
  const apply = {
    wall: (k) => {
      backWall.material = wallMat(k, RW, RH);
      sideWall.material = wallMat(k, DEPTH, RH);
    },
    sofa: (k) => sofaMeshes.forEach((m) => { m.material = MAT.sofa(k); }),
    table: (k) => topMeshes.forEach((m) => { m.material = MAT.table(k); }),
    floor: (k) => { floor.material = MAT.floor(k); },
    rug: (k) => { rug.material = MAT.rug(k); },
    light: setLight
  };
  document.querySelectorAll('.cfg-group').forEach((group) => {
    const buttons = [...group.querySelectorAll('button')];
    buttons.forEach((b) => b.addEventListener('click', () => {
      buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      apply[group.dataset.group](b.dataset.mat);
      invalidate();
    }));
    // Выбранный по умолчанию вариант применяем сразу
    const on = buttons.find((x) => x.getAttribute('aria-pressed') === 'true');
    if (on) apply[group.dataset.group](on.dataset.mat);
  });

  // ---------- Камера: плавный облёт комнаты мышью ----------
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const AZ_MIN = -0.32, AZ_MAX = 0.8, H_MIN = 2.2, H_MAX = 5.4, DIST = 11.4;
  let az = 0.22, camH = 3.5, auto = !reduceMotion, autoT = 0;
  let dragging = false, lastX = 0, lastY = 0, visible = false, raf = 0, dirty = true;

  function placeCamera() {
    camera.position.set(TARGET.x + Math.sin(az) * DIST, camH, TARGET.z + Math.cos(az) * DIST);
    camera.lookAt(TARGET);
  }
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    invalidate();
  }
  new ResizeObserver(resize).observe(stage);

  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => { dragging = true; auto = false; lastX = e.clientX; lastY = e.clientY; el.setPointerCapture(e.pointerId); stage.classList.add('is-dragging'); });
  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    az = Math.min(AZ_MAX, Math.max(AZ_MIN, az - (e.clientX - lastX) * 0.005));
    camH = Math.min(H_MAX, Math.max(H_MIN, camH + (e.clientY - lastY) * 0.012));
    lastX = e.clientX; lastY = e.clientY; invalidate();
  });
  const stop = () => { dragging = false; stage.classList.remove('is-dragging'); };
  el.addEventListener('pointerup', stop);
  el.addEventListener('pointercancel', stop);
  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { az = Math.min(AZ_MAX, az + 0.06); auto = false; invalidate(); }
    if (e.key === 'ArrowRight') { az = Math.max(AZ_MIN, az - 0.06); auto = false; invalidate(); }
    if (e.key === 'ArrowUp') { camH = Math.min(H_MAX, camH + 0.15); auto = false; invalidate(); }
    if (e.key === 'ArrowDown') { camH = Math.max(H_MIN, camH - 0.15); auto = false; invalidate(); }
  });
  el.tabIndex = 0;
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', '3D-комната: диван, столик, торшер, ковёр, обои и пол. Стрелки поворачивают камеру.');

  function invalidate() { dirty = true; if (visible && !raf) raf = requestAnimationFrame(frame); }
  function frame() {
    raf = 0;
    if (auto) { autoT += 0.006; az = 0.24 + Math.sin(autoT) * 0.3; dirty = true; }
    if (dirty) { placeCamera(); renderer.render(scene, camera); dirty = false; }
    if (visible && (auto || dirty)) raf = requestAnimationFrame(frame);
  }
  // Рисуем, только пока сцена на экране
  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (visible) { dirty = true; if (!raf) raf = requestAnimationFrame(frame); }
  }, { threshold: 0.05 }).observe(stage);

  resize();
  note.hidden = true;
  stage.classList.add('is-ready');
})();
