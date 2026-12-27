/* MC2 Roues Paris — carte de la zone d'intervention (92, 78 et dix arrondissements de Paris), page d'accueil.
 * La ville choisie (liste sous la carte, recherche ou clic sur la carte) s'allume en doré, la carte zoome dessus
 * et le panneau répond ; « Voir toute la zone » revient à la vue d'ensemble.
 * Contours : IGN (france-geojson) ; noms et codes postaux : geo.api.gouv.fr (Licence Ouverte). Aucun service extérieur. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const svg = $('mapsvg'), boite = $('map'), form = $('zone-form'), q = $('zone-q'), res = $('zone-res'), ok = $('zone-ok'), tout = $('zone-tout');
  if (!svg || !boite) return;
  if (q && q.clientWidth > 262) q.placeholder = 'Votre ville (ex. Rueil-Malmaison)'; // l'exemple seulement s'il tient en entier (pas sur un téléphone)
  const ui = boite.querySelector('.mapui'), legende = boite.querySelector('.legend'), demande = $('zone-demande');
  const puces = [...document.querySelectorAll('.cities a')];
  const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('m2-pause');

  // ---------- Contours : 1 unité de dessin = 11 m ----------
  const K = 10000, COS = Math.cos(48.83 * Math.PI / 180), KM = K / 111.2;
  const P = ([lon, lat]) => [(lon - 1.4) * COS * K, (49.3 - lat) * K];
  const anneaux = g => (g.type === 'Polygon' ? [g.coordinates[0]] : g.coordinates.map(p => p[0])).map(r => r.map(P));
  const trace = rs => rs.map(r => 'M' + r.map(p => p.map(Math.round).join(' ')).join('L') + 'Z').join('');
  const englobe = l => l.flat(2).reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [1e9, 1e9, -1e9, -1e9]);
  const forme = c => c.r || (c.r = anneaux(c.g), c.b = englobe([c.r]), c.r); // calculée au premier besoin
  const dans = (p, x, y) => { let d = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) d = !d; return d; };
  const contient = (c, x, y) => forme(c) && x >= c.b[0] && x <= c.b[2] && y >= c.b[1] && y <= c.b[3] && c.r.some(r => dans(r, x, y));
  const auBord = (p, x, y) => { let d = 1e9; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], vx = b[0] - a[0], vy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy || 1))); d = Math.min(d, Math.hypot(x - a[0] - t * vx, y - a[1] - t * vy)); } return d; };
  const el = (n, a, parent) => { const e = document.createElementNS('http://www.w3.org/2000/svg', n); for (const k in a) e.setAttribute(k, a[k]); if (n === 'path') e.setAttribute('vector-effect', 'non-scaling-stroke'); if (parent) parent.appendChild(e); return e; };
  const nrm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[-'’]/g, ' ').replace(/\bst\b/g, 'saint').replace(/\bste\b/g, 'sainte').replace(/\s+/g, ' ').trim().replace(/^(les|le|la|l) /, '');

  // Zone : tout le 92, tout le 78 et ces arrondissements de Paris (codes officiels 751xx)
  const PARIS = [1, 2, 6, 7, 8, 9, 14, 15, 16, 17], AUTOUR = /^(92|78)/, CP = /^(92\d{3}|78\d{3}|750(0[126-9]|1[4-7])|75116)$/;
  const chezNous = code => AUTOUR.test(code) || PARIS.includes(+(code.match(/^751(\d\d)$/) || [])[1]);

  const SEVRES = P([2.205963, 48.825741]);
  let COMS = [], charge = null, zone = null, hit, lueur, noms, hors, repere;
  const dessiner = () => charge || (charge = Promise.all([svg.dataset.dep || 'assets/departements-idf.json', svg.dataset.com || 'assets/communes-idf.json'].map(u => fetch(u).then(r => (r.ok ? r.json() : Promise.reject(r.status))))).then(([dep, com]) => {
    const notre = f => ['92', '78'].includes(f.properties.code);
    dep.features.forEach(f => el('path', { d: trace(anneaux(f.geometry)), class: notre(f) ? 'dep' : 'other' }, svg));
    const liste = $('zone-list'), g = el('g', {}, svg);
    COMS = com.features.map(f => { const c = f.properties; return { nom: c.nom, code: c.code, ici: chezNous(c.code), cp: (c.cp || '').split(' ').filter(Boolean), n: [c.nom].concat(c.aussi || []).map(nrm), g: f.geometry }; });
    const paris = COMS.filter(c => c.ici && !AUTOUR.test(c.code));
    zone = englobe([...dep.features.filter(notre).map(f => anneaux(f.geometry)), ...paris.map(forme)]); zone[2] += 900; // place à droite pour écrire « Paris »
    svg.insertBefore(el('path', { d: paris.map(c => trace(forme(c))).join(''), class: 'dep paris' }), g);
    COMS.forEach(c => { if (!c.ici) return; el('path', { d: trace(forme(c)), class: 'com' }, g); if (liste) { const o = document.createElement('option'); o.value = c.nom; liste.appendChild(o); } });
    hors = el('path', { class: 'hors', d: '' }, svg);
    [['92', 2.235, 48.888], ['78', 1.86, 48.8], ['Paris', 2.475, 48.848]].forEach(([t, lon, lat]) => { const [x, y] = P([lon, lat]); el('text', { x, y, class: 'lbl', 'font-size': 330, 'text-anchor': 'middle' }, svg).textContent = t; });
    lueur = el('path', { class: 'lueur', d: '' }, svg); hit = el('path', { class: 'hit', d: '' }, svg);
    repere = el('g', {}, svg); el('circle', { r: 6, class: 'pulse' }, repere); el('circle', { r: 5, class: 'pin' }, repere); // toujours la même taille à l'écran
    noms = el('g', { class: 'noms', 'text-anchor': 'middle' }, svg);
    mesurer(); poser(ensemble());
    if ('ResizeObserver' in window) new ResizeObserver(recadrer).observe(svg); else addEventListener('resize', recadrer);
  }).catch(() => { charge = null; COMS = []; }));

  // ---------- Vues : [gauche, haut, largeur] en unités de dessin ----------
  let vue = null, dim = [1, 1], anim = 0, choix = null, pres = false;
  const mesurer = () => { const b = svg.getBoundingClientRect(); dim = [b.width || 1, b.height || 1]; };
  const poser = v => {
    vue = v; const e = v[2] / dim[0];
    svg.setAttribute('viewBox', [v[0], v[1], v[2], e * dim[1]].map(n => n.toFixed(1)).join(' '));
    repere.setAttribute('transform', `translate(${SEVRES[0].toFixed(1)} ${SEVRES[1].toFixed(1)}) scale(${e.toFixed(3)})`);
  };
  // Place libre : toute la carte, sauf le panneau, la légende et le bouton posés dessus (ordinateur)
  const libres = () => {
    const b = svg.getBoundingClientRect(), u = ui ? ui.getBoundingClientRect() : { bottom: b.top, right: b.left }, M = 18, bas = 44;
    if (u.bottom <= b.top + 1 || u.top >= b.bottom - 1) return [[M, M, b.width - 2 * M, b.height - 2 * M]]; // téléphone : rien n'est posé sur la carte
    return [[u.right - b.left + M, M, b.right - u.right - 2 * M, b.height - M - bas], [M, u.bottom - b.top + M, b.width - 2 * M, b.bottom - u.bottom - M - bas]];
  };
  const cadrer = (b, part, max) => { // b occupe « part » de la meilleure place libre, sans dépasser max pixels par unité
    let m = null;
    for (const [x, y, w, h] of libres()) { const s = Math.min(Math.max(w, 40) * part / (b[2] - b[0]), Math.max(h, 40) * part / (b[3] - b[1]), max); if (!m || s > m[0] * 1.1) m = [s, x + w / 2, y + h / 2]; }
    return [(b[0] + b[2]) / 2 - m[1] / m[0], (b[1] + b[3]) / 2 - m[2] / m[0], dim[0] / m[0]];
  };
  const ensemble = () => cadrer(zone, 1, 9);
  const dePres = l => (l[0].ici ? cadrer(englobe(l.map(forme)), l.length > 1 ? .72 : .58, 100 / KM) : cadrer(englobe([...l.map(forme), [[SEVRES]]]), .74, 60 / KM)); // hors zone : la ville et Sèvres ensemble
  // Déplacement « en vol » (van Wijk) : on recule un peu entre deux villes éloignées
  const aller = b => {
    cancelAnimationFrame(anim);
    if (calme() || !vue) { poser(b); return; }
    const k = dim[1] / dim[0] / 2, [x0, y0, w0] = [vue[0] + vue[2] / 2, vue[1] + vue[2] * k, vue[2]], [x1, y1, w1] = [b[0] + b[2] / 2, b[1] + b[2] * k, b[2]], dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy), R = 1.42, R2 = R * R;
    let S, u;
    if (d < 1) { S = Math.log(w1 / w0) / R; u = t => [t, w0 * Math.exp(R * t * S)]; }
    else {
      const f = (w, s) => { const n = (w1 * w1 - w0 * w0 + s * R2 * R2 * d * d) / (2 * w * R2 * d); return Math.log(Math.sqrt(n * n + 1) - n); }, r0 = f(w0, 1), r1 = f(w1, -1), c = Math.cosh(r0), h = Math.sinh(r0);
      S = (r1 - r0) / R; u = t => { const s = R * t * S + r0; return [w0 / (R2 * d) * (c * Math.tanh(s) - h), w0 * c / Math.cosh(s)]; };
    }
    const duree = Math.min(1500, Math.max(500, Math.abs(S) * 620)); let debut = 0;
    const pas = n => {
      debut = debut || n; const t = Math.min(1, (n - debut) / duree); if (t >= 1) { poser(b); return; }
      const [f, w] = u(t < .5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2); poser([x0 + f * dx - w / 2, y0 + f * dy - w * k, w]); anim = requestAnimationFrame(pas);
    };
    anim = requestAnimationFrame(pas);
  };

  // ---------- Noms des communes de la vue rapprochée, posés là où ils tiennent sans se toucher ----------
  const encre = document.createElement('canvas').getContext('2d');
  const large = (l, police) => { if (!encre) return Math.max(...l.map(s => s.length)) * 8; encre.font = police; return Math.max(...l.map(s => encre.measureText(s).width)); };
  const couper = n => { const m = [...n.matchAll(/[- ]/g)].map(x => x.index).sort((a, b) => Math.abs(a - n.length / 2) - Math.abs(b - n.length / 2)); return m.length ? [n.slice(0, n[m[0]] === ' ' ? m[0] : m[0] + 1), n.slice(m[0] + 1)] : [n]; };
  const nommer = (v, l) => {
    noms.replaceChildren(); hors.setAttribute('d', '');
    const [W, H] = dim, s = W / v[2], b = svg.getBoundingClientRect(), pris = [];
    [ui, legende, tout].forEach(e => { if (!e || e.hidden) return; const r = e.getBoundingClientRect(); if (r.bottom > b.top && r.top < b.bottom) pris.push([r.left - b.left - 6, r.top - b.top - 6, r.right - b.left + 6, r.bottom - b.top + 6]); });
    const sx = (SEVRES[0] - v[0]) * s, sy = (SEVRES[1] - v[1]) * s; pris.push([sx - 11, sy - 11, sx + 11, sy + 11]);
    const vues = COMS.filter(c => { forme(c); return c.b[2] > v[0] && c.b[0] < v[0] + v[2] && c.b[3] > v[1] && c.b[1] < v[1] + v[2] * H / W; });
    if (v[2] < 40 * KM) hors.setAttribute('d', vues.filter(c => !c.ici).map(c => trace(c.r)).join(''));
    // meilleure place d'un nom : assez dans la commune, loin des bords, sans rien recouvrir
    const place = (c, lignes, fs, police, tient) => {
      const lw = large(lignes, police) + 6, lh = lignes.length * fs * 1.12 + 2, x0 = Math.max(c.b[0], v[0]), x1 = Math.min(c.b[2], v[0] + v[2]), y0 = Math.max(c.b[1], v[1]), y1 = Math.min(c.b[3], v[1] + v[2] * H / W);
      if (tient && ((x1 - x0) * s < lw * .8 || (y1 - y0) * s < lh * .8)) return null;
      let m = null;
      for (let i = 1; i < 14; i++) for (let j = 1; j < 14; j++) {
        const x = x0 + (x1 - x0) * i / 14, y = y0 + (y1 - y0) * j / 14, r = c.r.find(p => dans(p, x, y)); if (!r) continue;
        const X = (x - v[0]) * s, Y = (y - v[1]) * s, bx = [X - lw / 2, Y - lh / 2, X + lw / 2, Y + lh / 2];
        if (bx[0] < 5 || bx[1] < 5 || bx[2] > W - 5 || bx[3] > H - 5 || pris.some(o => bx[2] > o[0] && bx[0] < o[2] && bx[3] > o[1] && bx[1] < o[3])) continue;
        let n = 0; for (let a = 0; a < 7; a++) for (let e = 0; e < 3; e++) if (dans(r, v[0] + (bx[0] + lw * a / 6) / s, v[1] + (bx[1] + lh * e / 2) / s)) n++;
        if (n < tient * 21) continue;
        const note = n * 30 + Math.min(auBord(r, x, y) * s, lh * 2.5); if (!m || note > m.note) m = { note, x, y, bx, plein: n === 21 };
      }
      return m;
    };
    const ecrire = (m, lignes, fs, cl) => { pris.push(m.bx); const t = el('text', { class: cl, 'paint-order': 'stroke', 'font-size': (fs / s).toFixed(1), x: m.x.toFixed(0), y: (m.y + (.35 - (lignes.length - 1) * .56) * fs / s).toFixed(0) }, noms); if (lignes.length === 1) t.textContent = lignes[0]; else lignes.forEach((x, i) => { el('tspan', { x: m.x.toFixed(0), dy: i ? (fs * 1.12 / s).toFixed(1) : 0 }, t).textContent = x; }); };
    const tel = W < 520, essais = c => { const u = [[c.nom]], d = couper(c.nom); return d.length > 1 ? (c.nom.length > 15 ? [d, ...u] : [...u, d]) : u; };
    // la ville choisie d'abord : en grand si possible, un peu plus petit sinon
    l.forEach(c => {
      const seule = l.length === 1; let m = null;
      for (const fs of seule ? (tel ? [22, 19, 17] : [26, 23, 20, 18]) : [15, 13]) for (const t of essais(c)) { if (m && m[0].plein) continue; const n = place(c, t, fs, `900 ${fs}px "Playfair Display"`, seule ? 0 : .85); if (n && (n.plein || !m || n.note > m[0].note + 60)) m = [n, t, fs]; }
      if (m) ecrire(m[0], m[1], m[2], c.ici ? 'moi' : 'moi out');
    });
    vues.filter(c => !l.includes(c)).map(c => [c, (c.b[2] - c.b[0]) * (c.b[3] - c.b[1]) * s * s]).filter(a => a[1] > 900).sort((a, z) => z[1] - a[1]).slice(0, 40).forEach(([c]) => {
      const fs = tel ? 12 : 13; for (const t of essais(c)) { const m = place(c, t, fs, `600 ${fs}px Outfit`, .9); if (m) { ecrire(m, t, fs, c.ici ? '' : 'loin'); break; } }
    });
  };

  // ---------- Choix d'une ville ----------
  // Le panneau qui s'ouvre pousse la suite de la page : sans cela, le navigateur « rattrape » le défilement et l'écran s'arrête à côté de la carte
  const racine = document.documentElement; let ancre = 0;
  const figer = () => { racine.style.overflowAnchor = 'none'; clearTimeout(ancre); ancre = setTimeout(() => { racine.style.overflowAnchor = ''; }, 1200); };
  const repondre = (hz, titre, texte) => { figer(); res.classList.add('show'); res.classList.toggle('out', hz); const b = document.createElement('b'); b.textContent = titre; ok.replaceChildren(b, texte); };
  const marquer = c => puces.forEach(a => { if (c && c.n.includes(nrm(a.textContent))) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  const eloigner = () => { pres = false; boite.classList.remove('pres'); if (tout) tout.hidden = true; aller(ensemble()); };
  let minuterie = 0;
  const effacer = () => { clearTimeout(minuterie); choix = null; marquer(null); if (!hit) return; hit.setAttribute('d', ''); lueur.setAttribute('d', ''); svg.setAttribute('aria-label', "Carte de la zone d'intervention : ouest de Paris, Hauts-de-Seine et Yvelines"); if (pres) eloigner(); };
  // Carte hors de l'écran (choix dans la liste, petit téléphone) : on y revient
  const montrer = () => {
    const b = boite.getBoundingClientRect(), s = svg.getBoundingClientRect(), barre = document.querySelector('.sos-bar'), bas = innerHeight - (barre && barre.offsetHeight ? 84 : 0);
    if (b.top >= 60 && s.top + s.height * .8 <= bas) return 0;
    scrollTo({ top: Math.max(0, scrollY + b.top - 84), behavior: calme() ? 'auto' : 'smooth' }); return calme() ? 0 : 260;
  };
  const zoomer = () => { mesurer(); pres = true; if (tout) tout.hidden = false; const v = dePres(choix); nommer(v, choix); boite.classList.add('pres'); aller(v); };
  const choisir = (l, cp) => {
    const c = l[0], une = l.length === 1; cp = cp || (une && c.cp.length === 1 ? c.cp[0] : ''); choix = l;
    const nom = une ? c.nom + (cp ? ` (${cp})` : '') : `Code postal ${cp}`;
    repondre(!c.ici, c.ici ? "✓ Vous êtes en zone d'intervention" : 'Hors de notre zone habituelle', c.ici ? `${nom} : on vient chercher votre moto.` : `${nom} : appelez-nous pour vérifier.`);
    const page = une && puces.find(a => c.n.includes(nrm(a.textContent)));
    if (page) { const a = document.createElement('a'); a.className = 'zone-page'; a.href = page.getAttribute('href'); a.textContent = `En savoir plus : ${c.nom}`; ok.append(a); }
    if (demande) demande.hidden = !c.ici;
    if (une && q) q.value = c.nom;
    const d = l.map(x => trace(forme(x))).join(''); hit.setAttribute('d', d); lueur.setAttribute('d', c.ici ? d : ''); hit.classList.toggle('out', !c.ici);
    if (hit.animate && !calme()) { hit.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease-out' }); lueur.animate([{ strokeOpacity: 0 }, { strokeOpacity: .8, offset: .45 }, { strokeOpacity: .28 }], { duration: 1700, easing: 'ease-out' }); }
    svg.setAttribute('aria-label', une ? `Carte : ${c.nom} et les communes voisines` : `Carte : communes du ${nom.toLowerCase()}`);
    marquer(une ? c : null);
    const attente = montrer(); clearTimeout(minuterie); if (attente) minuterie = setTimeout(zoomer, attente); else zoomer();
    if (window.m2Track) window.m2Track('zone', c.ici ? 'in' : 'out');
    if (c.ici) document.dispatchEvent(new CustomEvent('m2:zone', { detail: { ville: ((une ? c.nom : '') + ' ' + cp).trim() } }));
  };
  const valider = async () => {
    const brut = (q && q.value || '').trim(); if (!brut) return;
    await dessiner();
    if (demande) demande.hidden = true;
    if (!COMS.length) { repondre(true, 'Carte indisponible', 'Appelez-nous, on vous répond tout de suite.'); return; }
    if (matchMedia('(pointer: coarse)').matches) q.blur(); // téléphone : le clavier se range, la carte se voit
    // « Paris 15 », « Paris 15e », « 15e arrondissement » : l'arrondissement ; « Paris » seul : à choisir plus bas
    const na = +(nrm(brut).match(/^(?:paris )?0?(\d{1,2}) ?(?:er|ere|e|eme)?(?: arr[a-z.]*| paris)?$/) || [])[1], pa = na >= 1 && na <= 20 && COMS.find(x => x.code === String(75100 + na));
    if (pa) { choisir([pa]); return; }
    // « 92310 », « Sèvres », « Sèvres 92310 » ou « Paris 15 » : le nom d'abord (sans les chiffres), sinon le code postal
    const cp = (brut.replace(/\s/g, '').match(/\d{5}/) || [''])[0], s = nrm(brut.replace(/\d+(er|e|eme|ème)?(?![a-z])/gi, ' ')), notreCp = CP.test(cp);
    const debut = x => x.n.some(n => n.startsWith(s)), proches = s.length < 3 ? [] : COMS.filter(debut).concat(COMS.filter(x => !debut(x) && x.n.some(n => n.includes(s))));
    const possibles = proches.some(x => x.ici) ? proches.filter(x => x.ici) : proches, memes = COMS.filter(x => x.n.includes(s));
    const c = memes.find(x => cp && x.cp.includes(cp)) || memes.find(x => !cp || x.ici === notreCp) || (possibles.length === 1 ? possibles[0] : null);
    if (c) { choisir([c], c.cp.includes(cp) ? cp : ''); return; }
    const duCode = cp ? COMS.filter(x => x.cp.includes(cp)) : [], ici = duCode.filter(x => x.ici);
    if (duCode.length) { choisir(ici.length ? ici : duCode, cp); return; }
    effacer();
    if (cp) { repondre(!notreCp, notreCp ? "✓ Vous êtes en zone d'intervention" : 'Hors de notre zone habituelle', notreCp ? `Code postal ${cp} : on vient chercher votre moto.` : `Code postal ${cp} : appelez-nous pour vérifier.`); if (notreCp) { if (demande) demande.hidden = false; document.dispatchEvent(new CustomEvent('m2:zone', { detail: { ville: cp } })); } return; }
    if (possibles.length > 1) { // plusieurs villes possibles : celles qui ont leur page (les plus proches) d'abord, à choisir d'un clic
      const nos = new Set(puces.map(a => nrm(a.textContent))); possibles.sort((a, b) => nos.has(b.n[0]) - nos.has(a.n[0]));
      const capitale = s === 'paris'; if (capitale) repondre(true, 'Quel arrondissement ?', 'Choisissez le vôtre. Un autre ? Appelez-nous.'); else repondre(true, 'Quelle ville ?', 'Choisissez la vôtre, ou tapez le nom complet :');
      const p = document.createElement('span'); p.className = 'zone-choix'; const dix = possibles.filter(x => !capitale || /^751/.test(x.code));
      if (capitale) { choix = dix; const d = dix.map(x => trace(forme(x))).join(''); hit.setAttribute('d', d); hit.classList.remove('out'); lueur.setAttribute('d', d); svg.setAttribute('aria-label', 'Carte : les arrondissements de Paris où nous intervenons'); }
      dix.slice(0, capitale ? 10 : 5).forEach(x => { const a = document.createElement('button'); a.type = 'button'; a.textContent = capitale ? x.nom.slice(6) : x.nom; if (capitale) a.setAttribute('aria-label', x.nom); a.addEventListener('click', () => choisir([x])); p.append(a); }); ok.append(p); if (capitale) { figer(); zoomer(); } return;
    }
    if (s.length < 3) { repondre(true, 'Quelle ville ?', 'Tapez le nom de la ville ou son code postal.'); return; }
    repondre(true, 'Ville introuvable', 'Vérifiez l\'orthographe, ou appelez-nous : on vous répond tout de suite.');
  };

  // ---------- Branchements ----------
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { dessiner(); io.disconnect(); } }, { rootMargin: '700px 0px' }); io.observe(svg); } else dessiner();
  if (form) form.addEventListener('submit', e => { e.preventDefault(); valider(); });
  if (q) {
    q.addEventListener('focus', dessiner, { once: true });
    q.addEventListener('input', e => { if ((!e.inputType || e.inputType === 'insertReplacementText') && COMS.some(c => c.ici && c.nom === q.value)) valider(); }); // ville choisie dans les suggestions : réponse immédiate
  }
  // Liste des villes : un clic allume la ville sur la carte (lien normal vers sa page sans JavaScript, ou avec Ctrl / clic du milieu)
  puces.forEach(a => a.addEventListener('click', async e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || document.documentElement.classList.contains('elementor-html')) return;
    e.preventDefault(); await dessiner();
    const c = COMS.find(x => x.ici && x.n.includes(nrm(a.textContent))); if (c) choisir([c]); else location.href = a.href;
  }));
  // Clic sur la carte : la commune à cet endroit
  svg.addEventListener('click', e => {
    const m = COMS.length && svg.getScreenCTM(); if (!m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()), c = COMS.find(x => contient(x, p.x, p.y)); if (c) choisir([c]);
  });
  if (tout) { boite.tabIndex = -1; tout.addEventListener('click', () => { eloigner(); boite.focus({ preventScroll: true }); }); } // le bouton disparaît : le clavier reste sur la carte
  // Écran tourné ou fenêtre redimensionnée : même ville, nouveau cadrage
  let taille = '';
  const recadrer = () => { mesurer(); const t = dim.map(Math.round).join('x'); if (t === taille) return; const premiere = !taille; taille = t; if (premiere) return; cancelAnimationFrame(anim); if (pres && choix) { const v = dePres(choix); nommer(v, choix); poser(v); } else poser(ensemble()); };
})();
