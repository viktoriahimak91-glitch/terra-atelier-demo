// Главный экран: реальное фото с объёмом. По карте глубины ближние предметы сдвигаются сильнее дальних,
// поэтому при движении мыши кадр «оживает» как настоящее 3D. Карта глубины: images/hero-depth.jpg.
// Если её нет, берётся простая запасная глубина (пол ближе, потолок дальше), эффект тогда слабее.
// Без WebGL или без картинок остаётся обычное фото из CSS.
(function () {
  const hero = document.querySelector('.hero');
  const host = document.querySelector('.hero-3d');
  if (!hero || !host || typeof THREE === 'undefined' || !window.HERO_IMG) return;

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false }); } catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.LinearEncoding;

  const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

  // Запасная карта глубины: нижняя часть кадра ближе, центр чуть ближе краёв
  function fallbackDepth() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 72;
    const g = c.getContext('2d');
    const v = g.createLinearGradient(0, 0, 0, 72);
    v.addColorStop(0, '#2a2a2a'); v.addColorStop(0.55, '#707070'); v.addColorStop(1, '#e0e0e0');
    g.fillStyle = v; g.fillRect(0, 0, 128, 72);
    const r = g.createRadialGradient(64, 40, 4, 64, 40, 80);
    r.addColorStop(0, 'rgba(255,255,255,.22)'); r.addColorStop(1, 'rgba(0,0,0,.18)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 72);
    return c;
  }

  Promise.all([loadImg(window.HERO_IMG), window.HERO_DEPTH ? loadImg(window.HERO_DEPTH).catch(() => null) : Promise.resolve(null)]).then(([img, dep]) => {
    const real = !!dep;
    const mk = (src) => { const t = new THREE.Texture(src); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
    const uniforms = {
      tColor: { value: mk(img) },
      tDepth: { value: mk(dep || fallbackDepth()) },
      uMouse: { value: new THREE.Vector2() },
      uRes: { value: new THREE.Vector2(1, 1) },
      uImg: { value: new THREE.Vector2(img.naturalWidth, img.naturalHeight) },
      uStrength: { value: real ? 0.05 : 0.026 }
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      depthTest: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        precision highp float;
        varying vec2 vUv;
        uniform sampler2D tColor, tDepth;
        uniform vec2 uMouse, uRes, uImg;
        uniform float uStrength;
        void main(){
          // «cover»: фото заполняет экран без искажений, с небольшим запасом по краям
          float ca = uRes.x / uRes.y, ia = uImg.x / uImg.y;
          vec2 uv = vUv - 0.5;
          if (ca > ia) uv.y *= ia / ca; else uv.x *= ca / ia;
          uv = uv / 1.1 + 0.5;
          // смещение зависит от глубины: ближе = сильнее; несколько шагов уточняют положение
          vec2 shift = uMouse * uStrength;
          vec2 p = uv;
          for (int i = 0; i < 5; i++) {
            float d = texture2D(tDepth, p).r;
            p = uv - shift * (d - 0.45);
          }
          gl_FragColor = vec4(texture2D(tColor, clamp(p, 0.001, 0.999)).rgb, 1.0);
        }`
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    quad.frustumCulled = false;
    const scene = new THREE.Scene(); scene.add(quad);
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    host.appendChild(renderer.domElement);

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tx = 0, ty = 0, px = 0, py = 0, visible = false, raf = 0, interacted = false;
    const clock = new THREE.Clock();
    function draw() {
      uniforms.uMouse.value.set(px, -py);
      renderer.render(scene, cam);
    }
    function resize() {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      uniforms.uRes.value.set(w, h);
      draw();
    }
    function frame() {
      raf = 0;
      const t = clock.getElapsedTime();
      // Пока мышь не трогали (и на телефоне), кадр медленно покачивается сам
      if (!interacted) { tx = Math.sin(t * 0.35) * 0.55; ty = Math.cos(t * 0.27) * 0.3; }
      px += (tx - px) * 0.06; py += (ty - py) * 0.06;
      draw();
      if (visible && !reduce) raf = requestAnimationFrame(frame);
    }
    if (!reduce) {
      window.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        interacted = true;
        tx = (e.clientX / innerWidth) * 2 - 1;
        ty = (e.clientY / innerHeight) * 2 - 1;
      }, { passive: true });
    }

    new ResizeObserver(resize).observe(host);
    new IntersectionObserver((e) => {
      visible = e[0].isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(frame);
    }, { threshold: 0 }).observe(hero);

    resize();
    hero.classList.add('has-3d');
  }).catch(() => {});
})();
