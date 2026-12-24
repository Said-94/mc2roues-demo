/* Fond animé MC2 Roues Paris (motion design, de jour) : le camion noir roule dans Paris.
   Chaque élément bouge pour de vrai : roues, rue, route, nuages, oiseaux, feuilles, gyrophares. Sans fin, donc sans coupure de boucle. */
function mc2FondAnime(canvas, dossier, v) {
  const g = canvas.getContext('2d');
  // image fixe si le visiteur réduit les animations ou économise ses données ; bouton Pause (choix gardé pendant la visite)
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator.connection && navigator.connection.saveData);
  let pause = false; try { pause = sessionStorage.getItem('m2fond') === 'pause'; } catch (e) {}
  const img = {}, noms = ['camion-noir', 'roue-ar', 'roue-av', 'rue', 'nuages', 'paris'];
  let W = 0, H = 0, lent = 0, prets = 0, t = 0, dist = 0, last = performance.now(), actif = true;
  const taille = () => {
    // appareil lent : dessin moins fin (téléphone d'abord, ordinateur en dernier)
    const d = Math.min(devicePixelRatio || 1, 1.5) * (lent > (canvas.clientWidth < 700 ? 0 : 1) ? .67 : 1);
    W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * d; canvas.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
  };
  let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { taille(); if ((REDUCE || pause) && prets === noms.length) dessine(0); }, 150); }); taille();
  // Téléphone : images deux fois plus petites (fond/tel, quatre fois moins à télécharger et à garder en mémoire) ; préparées hors de la page (decode), qui reste fluide
  if (Math.min(screen.width, screen.height) < 700) dossier += 'tel/';
  noms.forEach(n => { const i = new Image(), pret = () => { if (++prets === noms.length) { dessine(0); relance(); } }; i.onload = () => { i.decode ? i.decode().then(pret, pret) : pret(); }; i.src = dossier + n + '.webp' + v; img[n] = i; });
  let tourne = false, defile = 0;
  addEventListener('scroll', () => { if (!(REDUCE || pause) || defile || prets < noms.length) return; defile = requestAnimationFrame(() => { defile = 0; dessine(0); }); }, { passive: true });
  function relance() { if (tourne || pause || REDUCE || !actif || prets < noms.length) return; tourne = true; last = performance.now(); requestAnimationFrame(boucle); }
  document.addEventListener('visibilitychange', () => { actif = !document.hidden; relance(); });
  // Bouton Pause : arrête aussi les vidéos des étapes, les avis qui défilent et les points lumineux (index.html, « m2-pause »)
  const dire = () => { document.documentElement.classList.toggle('m2-pause', pause); document.dispatchEvent(new CustomEvent('m2:pause')); };
  if (!REDUCE) {
    const b = document.createElement('button'), ic = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">'; b.type = 'button'; b.className = 'bg-pause';
    const etat = () => { b.setAttribute('aria-label', pause ? 'Relancer les animations' : 'Mettre les animations en pause'); b.innerHTML = ic + (pause ? '<path d="M8 5v14l11-7z"/>' : '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>') + '</svg>'; };
    b.addEventListener('click', () => { pause = !pause; try { if (pause) sessionStorage.setItem('m2fond', 'pause'); else sessionStorage.removeItem('m2fond'); } catch (e) {} etat(); dire(); relance(); });
    etat(); dire(); document.body.appendChild(b);
  }

  const mod = (a, n) => ((a % n) + n) % n;
  // texture de bitume, qui se répète horizontalement
  const bitume = document.createElement('canvas'); bitume.width = 1024; bitume.height = 128;
  { const px = new ImageData(1024, 128), d = px.data; for (let i = 0; i < d.length; i += 4) { d[i] = 90; d[i + 1] = 85; d[i + 2] = 88; d[i + 3] = 255; }
    for (let i = 0; i < 5200; i++) { const c = Math.random() > .5 ? 255 : 0, a = Math.random() * .1, q = (Math.floor(Math.random() * 128) * 1024 + Math.floor(Math.random() * 1010)) * 4, f = q + (2 + Math.floor(Math.random() * 12)) * 4; for (let j = q; j < f; j++) if (j % 4 !== 3) d[j] += (c - d[j]) * a; }
    bitume.getContext('2d').putImageData(px, 0, 0); }
  const feuilles = Array.from({ length: 16 }, () => ({ x: Math.random(), y: .55 + Math.random() * .4, v: .7 + Math.random() * .7, p: Math.random() * 6, r: 3 + Math.random() * 4, c: ['#d9a441', '#b8c04a', '#c9772f'][Math.random() * 3 | 0] }));
  const oiseaux = Array.from({ length: 6 }, (_, i) => ({ x: i * .035 + (i % 2) * .015, y: .13 + (i % 3) * .022, p: i * 1.3 }));

  function tuiles(im, x, y, h) { const w = im.width * h / im.height; const p = Math.floor(w); for (let a = -mod(x, p); a < W; a += p) g.drawImage(im, a, y, p + 1.5, h); }

  // Vrai coût d'une image, affichage compris (sans carte graphique, c'est l'affichage qui prend tout le temps) : le message arrive quand l'image est à l'écran.
  // Si 5 images sur 9 dépassent 13 ms : dessin moins fin, puis deux fois moins d'images (ordinateur : l'inverse)
  const couts = [], canal = new MessageChannel(); let debut = 0;
  canal.port1.onmessage = () => {
    if (lent > 1 || couts.push(performance.now() - debut) < 9) return;
    const c = couts.sort((a, b) => a - b)[4]; couts.length = 0;
    if (c > 13) { lent++; taille(); dessine(0); }
  };
  // entre deux images, le téléphone dort vraiment (minuterie), au lieu d'être réveillé à chaque rafraîchissement de l'écran
  function suite(ms) { if (ms > 12) setTimeout(() => requestAnimationFrame(boucle), ms - 8); else requestAnimationFrame(boucle); }
  function boucle(now) {
    if (!actif || pause) { tourne = false; return; }
    // Batterie : 30 images par seconde sur téléphone, 60 sur ordinateur (même sur un écran 120 ou 240 Hz) ;
    // deux fois moins sur un appareil lent, derrière l'intro ou plus bas dans la page, où le fond est presque caché
    const tel = W < 700, pas = (tel ? 1000 / 30 : 1000 / 60) * (lent > (tel ? 1 : 0) || scrollY > H || document.documentElement.classList.contains('m2-intro') ? 2 : 1);
    if (now - last < pas - 2) { suite(pas - (now - last)); return; }
    const dt = Math.min(.1, (now - last) / 1000), a = performance.now(); last = now; debut = a; dessine(dt); canal.port2.postMessage(0); suite(pas - (performance.now() - a));
  }
  function dessine(dt) {
    const couche = W > H && W <= 900 && H < 500, mobile = W < 700 && !couche, sol = H * .8, cw = mobile ? Math.min(W * 1.06, H * .62) : Math.min(W * .45, H * .82), e = cw / 1672;
    // vitesse vivante : il accélère et ralentit doucement
    const v = cw * (.52 + .1 * Math.sin(t * .45)), acc = Math.cos(t * .45);
    t += dt; dist += v * dt;

    // ciel et nuages, deux vitesses
    const hc = H * .8; tuiles(img.nuages, t * W * .012, 0, hc);
    g.globalAlpha = .35; tuiles(img.nuages, t * W * .03 + 400, -hc * .12, hc); g.globalAlpha = 1;
    // Paris au loin et tour Eiffel
    const hp = H * .74, wp = img.paris.width * hp / img.paris.height, xp = W * (mobile ? .5 : couche ? .62 : .3) - wp * .403 - Math.sin(t * .05) * W * .015;
    for (const x of [xp - wp + 1, xp, xp + wp - 1]) if (x < W && x + wp > 0) {
      if (x === xp) g.drawImage(img.paris, x, 0, wp, hp);
      else { const k = img.paris.width / 1672; g.drawImage(img.paris, 0, 780 * k, 1672 * k, 161 * k, x, hp * .829, wp, hp * .171); } // toits seuls sur les côtés
    }
    // oiseaux
    g.strokeStyle = 'rgba(40,30,40,.7)'; g.lineWidth = Math.max(1.2, H * .002); g.lineCap = 'round';
    oiseaux.forEach(o => { const x = mod(o.x + t * .022, 1.2) * W - W * .1, y = (o.y + Math.sin(t * .6 + o.p) * .008) * H, s = H * .011, a = Math.sin(t * 9 + o.p) * s * .7;
      g.beginPath(); g.moveTo(x - s, y - a); g.quadraticCurveTo(x - s * .4, y - s * .3, x, y); g.quadraticCurveTo(x + s * .4, y - s * .3, x + s, y - a); g.stroke(); });
    // immeubles qui défilent (léger flou de vitesse)
    const hr = H * (mobile ? .42 : .5), yr = sol - hr + 1;
    tuiles(img.rue, dist * .5, yr, hr); g.globalAlpha = .4; tuiles(img.rue, dist * .5 + v * .006, yr, hr); g.globalAlpha = 1;

    // route : chaque bande a sa vitesse, plus rapide près de nous
    const hs = H - sol, n = 26;
    for (let i = 0; i < n; i++) { const f = i / n, y = sol + hs * f, h = hs / n + 1, w = W * (.8 + f * 1.4), o = mod(dist * (.55 + f * 1.1), w);
      for (let x = -o; x < W; x += w - .5) g.drawImage(bitume, 0, i * 4.9, 1024, 4.9, x, y, w, h); }
    let gr = g.createLinearGradient(0, sol, 0, H); gr.addColorStop(0, 'rgba(20,12,18,.45)'); gr.addColorStop(.2, 'rgba(255,205,140,.16)'); gr.addColorStop(1, 'rgba(20,10,16,.42)'); g.fillStyle = gr; g.fillRect(0, sol, W, hs);
    // ligne blanche au premier plan
    const yl = sol + hs * .82, pas = cw * .5, lg = cw * .24; g.fillStyle = 'rgba(245,238,225,.85)';
    for (let x = -mod(dist * 1.45, pas); x < W; x += pas) { g.beginPath(); g.moveTo(x, yl); g.lineTo(x + lg, yl); g.lineTo(x + lg - hs * .04, yl + hs * .07); g.lineTo(x - hs * .04, yl + hs * .07); g.fill(); }

    // voile bordeaux sur le décor : les textes du site restent lisibles
    gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(26,6,18,.42)'); gr.addColorStop(.35, 'rgba(26,6,18,.38)'); gr.addColorStop(.75, 'rgba(26,6,18,.36)'); gr.addColorStop(1, 'rgba(26,6,18,.5)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);

    // camion
    const cx = W * (mobile ? .5 : couche ? .77 : .315) + Math.sin(t * .45) * W * (mobile ? .012 : .035), x0 = cx - cw / 2, bas = sol + hs * (mobile ? .5 : .6), y0 = bas - 834 * e;
    g.save(); g.translate(cx, bas - 5 * e); g.scale(1, .03); // ombre
    gr = g.createRadialGradient(0, 0, cw * .1, 0, 0, cw * .55); gr.addColorStop(0, 'rgba(10,5,10,.75)'); gr.addColorStop(.75, 'rgba(10,5,10,.5)'); gr.addColorStop(1, 'rgba(10,5,10,0)'); g.fillStyle = gr; g.fillRect(-cw * .6, -cw * .6, cw * 1.2, cw * 1.2); g.restore();
    const saut = (Math.sin(t * 13) * 1.1 + Math.sin(t * 7.3) * 1.6) * e, pique = -acc * .0035;
    g.save(); g.translate(x0 + 940 * e, y0 + 744 * e + saut); g.rotate(pique); g.scale(e, e); g.translate(-940, -744);
    g.drawImage(img['camion-noir'], 0, 0, 1672, 941); // noir, logo de MC2 Roues Paris sur toute la caisse
    // reflet qui glisse sur la caisse
    const rf = mod(t * 260, 2600) - 500; g.save(); g.beginPath(); g.rect(110, 184, 1034, 430); g.clip();
    gr = g.createLinearGradient(rf, 0, rf + 380, 120); gr.addColorStop(0, 'rgba(255,240,205,0)'); gr.addColorStop(.5, 'rgba(255,240,205,.16)'); gr.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = gr; g.fillRect(110, 184, 1034, 430); g.restore();
    // gyrophares qui tournent + phare
    g.globalCompositeOperation = 'lighter';
    [[1220, 278, 0], [1261, 290, 2.4]].forEach(([x, y, p]) => { const f = Math.pow(Math.max(0, Math.sin(t * 6.5 + p)), 3), r = 60 + f * 190; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,190,70,${.25 + f * .75})`); q.addColorStop(.3, `rgba(255,140,20,${f * .45})`); q.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); });
    gr = g.createRadialGradient(1580, 560, 0, 1580, 560, 120); gr.addColorStop(0, 'rgba(255,245,215,.8)'); gr.addColorStop(1, 'rgba(255,230,170,0)'); g.fillStyle = gr; g.fillRect(1440, 420, 280, 280);
    g.restore();
    // roues : elles tournent à la vraie vitesse de la route et restent collées au sol
    const rot = dist / (89 * e);
    for (const [k, x, y] of [['roue-ar', 434, 744], ['roue-av', 1447, 740]]) { g.save(); g.translate(x0 + x * e, y0 + y * e); g.scale(e, e);
      [1, .5, .33].forEach((a, i) => { g.save(); g.globalAlpha = a; g.rotate(rot - i * .07); g.drawImage(img[k], -90, -90, 180, 180); g.restore(); });
      g.restore(); }

    // feuilles emportées par le vent
    feuilles.forEach(f => { const x = W * 1.1 - mod(f.x * W * 1.2 + dist * f.v * .9, W * 1.2), y = (f.y + Math.sin(t * 2.2 + f.p) * .025) * H;
      g.save(); g.translate(x, y); g.rotate(t * 4 * f.v + f.p); g.scale(1, .35 + .65 * Math.abs(Math.sin(t * 3 + f.p))); g.fillStyle = f.c; g.beginPath(); g.ellipse(0, 0, f.r * 1.7, f.r * .8, 0, 0, 7); g.fill(); g.restore(); });
    // lampadaires flous qui passent tout près de nous
    const pl = Math.max(W * 1.7, 1500), xl = W * 1.15 - mod(dist * 2.1, pl), ll = H * .018;
    if (xl > -W * .2) { gr = g.createLinearGradient(xl - ll * 2, 0, xl + ll * 2, 0); gr.addColorStop(0, 'rgba(25,14,22,0)'); gr.addColorStop(.35, 'rgba(25,14,22,.42)'); gr.addColorStop(.65, 'rgba(25,14,22,.42)'); gr.addColorStop(1, 'rgba(25,14,22,0)'); g.fillStyle = gr; g.fillRect(xl - ll * 2, 0, ll * 4, H); }

    // voile léger sur l'ensemble
    g.fillStyle = 'rgba(26,6,18,.08)'; g.fillRect(0, 0, W, H);
    // plus bas dans la page, beaucoup de textes : le fond s'assombrit quand on descend
    const bas2 = Math.min(1, scrollY / (H * .45)); if (bas2 > 0) { g.fillStyle = 'rgba(26,6,18,' + (.66 * bas2).toFixed(3) + ')'; g.fillRect(0, 0, W, H); }
  }
}

{ const c = document.getElementById('storm'), s = document.currentScript; if (c) { const base = new URL('.', s.src).pathname, v = new URL(s.src).search; mc2FondAnime(c, base + 'fond/', v); } }
