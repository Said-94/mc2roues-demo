/* MC2 Roues Paris — demande de récupération.
 * 3 étapes : véhicule (type, plaque, marque, modèle, besoin) → récupération (adresse ou dépôt à Sèvres, jour, heure)
 * → coordonnées (nom, téléphone, e-mail, message) + récapitulatif.
 * Envoi : SITE.demandeEndpoint (WordPress : /m2-demande → e-mail à l'entreprise + récapitulatif au client ;
 * les créneaux déjà pris sont barrés, lus sur /m2-demande/creneaux). Sans adresse d'envoi (démo) : WhatsApp ou SMS pré-remplis.
 * Aucune donnée n'est gardée dans le navigateur. */
(function () {
  'use strict';
  const S = (typeof SITE !== 'undefined' && SITE) || {};
  const root = document.getElementById('demande-form');
  if (!root) return;
  const $ = (s, el) => (el || root).querySelector(s), $$ = (s, el) => Array.from((el || root).querySelectorAll(s));
  const steps = $$('.dm-step'), dots = $$('.dm-steps li'), N = steps.length;
  const ep = String(S.demandeEndpoint || '').replace(/\/+$/, '');
  const PHONE = S.phone || '07 67 33 88 97';
  const pad = n => String(n).padStart(2, '0');
  let cur = 0, t0 = 0;
  ['focusin', 'pointerdown', 'keydown', 'input'].forEach(t => root.addEventListener(t, () => { if (!t0) t0 = Date.now(); }, true));
  const note = (el, txt, cls) => { el.textContent = txt; el.className = 'dm-note' + (cls ? ' ' + cls : ''); };

  // ---------- Marques et modèles ----------
  const MODELS = {
    Honda: ['Africa Twin', 'CB125F', 'CB125R', 'CB500F', 'CB500X', 'CB500 Hornet', 'CB600F Hornet', 'CB650F', 'CB650R', 'CB750 Hornet', 'CB1000R', 'CB1300', 'CBF 500', 'CBF 600', 'CBF 1000', 'CBR125R', 'CBR500R', 'CBR600F', 'CBR600RR', 'CBR650R', 'CBR1000RR Fireblade', 'Crosstourer', 'Deauville', 'Forza 125', 'Forza 250', 'Forza 300', 'Forza 350', 'Forza 750', 'Gold Wing', 'Integra', 'MSX125 Grom', 'Monkey', 'NC700X', 'NC750X', 'NT1100', 'Pan European', 'PCX 125', 'Rebel 500', 'Rebel 1100', 'SH125i', 'SH150i', 'SH300i', 'SH350i', 'Shadow', 'Transalp', 'Varadero 125', 'Varadero 1000', 'VFR 800', 'Vision 110', 'X-ADV'],
    Yamaha: ['Aerox', 'BW\'S', 'Fazer 600', 'Fazer 1000', 'FJR 1300', 'FZ1', 'FZ6', 'FZ8', 'Majesty', 'MT-03', 'MT-07', 'MT-09', 'MT-10', 'MT-125', 'NMAX 125', 'R1', 'R3', 'R6', 'R7', 'R125', 'Super Ténéré', 'TDM 850 / 900', 'Ténéré 700', 'TMAX', 'Tracer 7', 'Tracer 700', 'Tracer 9', 'Tracer 900', 'Tricity 125', 'Tricity 300', 'X-City', 'XJ6', 'XMAX 125', 'XMAX 250', 'XMAX 300', 'XMAX 400', 'XSR 125', 'XSR 700', 'XSR 900', 'XT 660', 'YBR 125'],
    Kawasaki: ['ER-6f', 'ER-6n', 'J300', 'KLX', 'Ninja 125', 'Ninja 300', 'Ninja 400', 'Ninja 500', 'Ninja 650', 'Ninja ZX-6R', 'Ninja ZX-10R', 'Ninja 1000SX', 'Versys 650', 'Versys 1000', 'Vulcan S', 'W800', 'Z125', 'Z300', 'Z400', 'Z500', 'Z650', 'Z650RS', 'Z750', 'Z800', 'Z900', 'Z900RS', 'Z1000', 'Z1000SX'],
    Suzuki: ['Address', 'Bandit 600', 'Bandit 650', 'Bandit 1200', 'Bandit 1250', 'Burgman 125', 'Burgman 200', 'Burgman 400', 'Burgman 650', 'Gladius', 'GS 500', 'GSR 600', 'GSR 750', 'GSX-8R', 'GSX-8S', 'GSX-R125', 'GSX-R600', 'GSX-R750', 'GSX-R1000', 'GSX-S125', 'GSX-S750', 'GSX-S1000', 'Hayabusa', 'SV650', 'V-Strom 650', 'V-Strom 800', 'V-Strom 1000', 'V-Strom 1050'],
    BMW: ['C 400 GT', 'C 400 X', 'C 600 Sport', 'C 650 GT', 'C 650 Sport', 'C1', 'F 650 GS', 'F 700 GS', 'F 750 GS', 'F 800 GS', 'F 800 R', 'F 850 GS', 'F 900 GS', 'F 900 R', 'F 900 XR', 'G 310 GS', 'G 310 R', 'G 650 GS', 'K 1300', 'K 1600', 'R 12', 'R 18', 'R 1150', 'R 1200 GS', 'R 1200 R', 'R 1200 RT', 'R 1250 GS', 'R 1250 R', 'R 1250 RT', 'R 1300 GS', 'R nineT', 'S 1000 R', 'S 1000 RR', 'S 1000 XR'],
    Aprilia: ['RS 125', 'RS 660', 'RSV4', 'Scarabeo', 'Shiver', 'SR 50', 'SR GT 125', 'SX 125', 'Tuareg 660', 'Tuono 125', 'Tuono 660', 'Tuono V4'],
    Benelli: ['BN 125', 'Imperiale 400', 'Leoncino 125', 'Leoncino 500', 'TRK 502', 'TRK 702'],
    Ducati: ['848 / 1098 / 1198', '899 / 959 Panigale', '1199 / 1299 Panigale', 'DesertX', 'Diavel', 'Hypermotard', 'Monster', 'Monster 696', 'Monster 796', 'Monster 797', 'Monster 821', 'Monster 1200', 'Multistrada 950', 'Multistrada 1200', 'Multistrada V2', 'Multistrada V4', 'Panigale V2', 'Panigale V4', 'Scrambler 800', 'Streetfighter V2', 'Streetfighter V4', 'SuperSport', 'XDiavel'],
    Gilera: ['Fuoco 500', 'Nexus', 'Runner', 'Stalker'],
    'Harley-Davidson': ['Breakout', 'Dyna', 'Electra Glide', 'Fat Bob', 'Fat Boy', 'Forty-Eight', 'Heritage Classic', 'Iron 883', 'Nightster', 'Pan America', 'Road Glide', 'Road King', 'Sportster 883', 'Sportster 1200', 'Sportster S', 'Street 750', 'Street Bob', 'Street Glide'],
    Husqvarna: ['701', 'Norden 901', 'Svartpilen 125', 'Svartpilen 401', 'Svartpilen 801', 'Vitpilen 401', 'Vitpilen 701'],
    KTM: ['125 Duke', '390 Duke', '390 Adventure', '690 Duke', '690 SMC R', '790 Adventure', '790 Duke', '890 Adventure', '890 Duke', '990 Duke', '1190 Adventure', '1290 Super Adventure', '1290 Super Duke R', 'RC 125', 'RC 390'],
    Kymco: ['Agility 50', 'Agility 125', 'AK 550', 'DTX 360', 'Downtown 125', 'Downtown 350', 'Like 125', 'People S 125', 'Super Dink 125', 'X-Town 125', 'X-Town 300', 'Xciting 400'],
    MBK: ['Booster', 'Nitro', 'Ovetto', 'Skycruiser', 'Skyliner', 'Stunt'],
    'Moto Guzzi': ['Breva', 'California', 'Griso', 'Stelvio', 'V7', 'V9', 'V85 TT', 'V100 Mandello'],
    Peugeot: ['Belville 125', 'Citystar 125', 'Django 125', 'Kisbee 50', 'Ludix', 'Metropolis 400', 'Pulsion 125', 'Satelis 125', 'Speedfight', 'Tweet 125', 'Vivacity'],
    Piaggio: ['Beverly 125', 'Beverly 300', 'Beverly 350', 'Beverly 400', 'Fly', 'Liberty 50', 'Liberty 125', 'Medley 125', 'MP3 125', 'MP3 250', 'MP3 300', 'MP3 350', 'MP3 400', 'MP3 500', 'MP3 530', 'NRG', 'Typhoon', 'X8', 'X9', 'X10', 'X-Evo', 'Zip 50'],
    'Royal Enfield': ['Bullet', 'Classic 350', 'Classic 500', 'Continental GT', 'Himalayan', 'Hunter 350', 'Interceptor 650', 'Meteor 350', 'Super Meteor 650'],
    Sym: ['Citycom 300', 'Cruisym 125', 'Fiddle 125', 'GTS 125', 'Jet 14', 'Joymax Z 125', 'Joymax Z 300', 'Maxsym 400', 'Maxsym TL 500', 'Orbit 50', 'Symphony 50', 'Symphony 125'],
    Triumph: ['Bonneville', 'Bonneville T100', 'Bonneville T120', 'Daytona 660', 'Daytona 675', 'Rocket 3', 'Scrambler 400 X', 'Scrambler 900', 'Scrambler 1200', 'Speed 400', 'Speed Triple', 'Speed Twin 900', 'Speed Twin 1200', 'Sprint', 'Street Triple', 'Street Twin', 'Thruxton', 'Tiger 660 Sport', 'Tiger 800', 'Tiger 900', 'Tiger 1050', 'Tiger 1200', 'Trident 660'],
    Vespa: ['125 S', '946', 'ET4', 'GTS 125', 'GTS 250', 'GTS 300', 'GTV 300', 'LX 50', 'LX 125', 'PX 125', 'Primavera 50', 'Primavera 125', 'Sprint 50', 'Sprint 125'],
    Voge: ['300 AC', '500 AC', '500 DS', '525 DSX', 'SR1 ADV', 'SR4 Max'],
    Zontes: ['125 G1', '125 U1', '310', '350 D', '350 E', '350 T', '368 G ADV']
  };
  const OTHER_BRAND = 'Autre marque', OTHER_MODEL = 'Autre modèle';
  const marque = $('#dm-marque'), modele = $('#dm-modele'), autreBox = $('#dm-modele-autre-box'), autre = $('#dm-modele-autre');
  Object.keys(MODELS).forEach(b => marque.insertAdjacentHTML('beforeend', `<option>${b}</option>`));
  marque.insertAdjacentHTML('beforeend', `<option>${OTHER_BRAND}</option>`);
  const syncAutre = () => { const free = modele.value === OTHER_MODEL; autreBox.hidden = !free; if (!free) autre.value = ''; };
  const fillModels = () => {
    const b = marque.value, list = MODELS[b] || [];
    modele.innerHTML = b === '' ? '<option value="">D\'abord la marque</option>'
      : b === OTHER_BRAND ? `<option>${OTHER_MODEL}</option>`
      : '<option value="">Choisir…</option>' + list.map(m => `<option>${m}</option>`).join('') + `<option>${OTHER_MODEL}</option>`;
    modele.disabled = b === '';
    syncAutre();
  };
  marque.addEventListener('change', () => { fillModels(); if (!autreBox.hidden) autre.focus(); });
  modele.addEventListener('change', () => { syncAutre(); if (!autreBox.hidden) autre.focus(); });
  fillModels();
  $('#dm-annee').max = new Date().getFullYear() + 1;
  const elec = $('#dm-elec'), syncType = () => { if (elec) elec.hidden = ($('input[name="type"]:checked') || {}).value !== 'Scooter'; };
  $$('input[name="type"]').forEach(r => r.addEventListener('change', syncType));

  // ---------- Plaque : AA-123-AA (ou ancien format 123-ABC-75), tirets ajoutés pendant la saisie ----------
  const plaque = $('#dm-plaque'), plaqueNote = $('#dm-plaque-note');
  const normPlate = v => {
    const s = v.toUpperCase().replace(/[\s._-]+/g, '');
    let m = s.match(/^([A-Z]{2})(\d{3})([A-Z]{2})$/); if (m) return m.slice(1).join('-');
    m = s.match(/^(\d{1,4})([A-Z]{1,3})(\d{2,3}|2A|2B)$/); if (m) return m.slice(1).join('-');
    return null;
  };
  const livePlate = (v, adding) => {
    const g = v.toUpperCase().replace(/[^A-Z0-9]/g, '').match(/[A-Z]+|\d+/g) || [];
    if (g.length > 3) return v.toUpperCase();
    let out = g.join('-');
    if (adding && /^[A-Z]{2}(-\d{3})?$/.test(out)) out += '-';
    return out.slice(0, 12);
  };
  plaque.addEventListener('input', e => {
    if (plaque.selectionStart === plaque.value.length) plaque.value = livePlate(plaque.value, !/^delete/.test(e.inputType || ''));
    note(plaqueNote, '');
  });
  const checkPlate = () => {
    const v = plaque.value.trim();
    if (!v) return 'Indiquez la plaque d\'immatriculation.';
    const n = normPlate(v);
    if (n) { plaque.value = n; note(plaqueNote, ''); return ''; }
    if (/^[A-Z0-9][A-Z0-9 .-]{2,11}$/i.test(v)) { plaque.value = v.toUpperCase(); note(plaqueNote, 'Format inhabituel : nous vérifierons.'); return ''; }
    return 'Plaque : format attendu AA-123-AA (ou 123-ABC-75).';
  };
  plaque.addEventListener('blur', () => { if (plaque.value.trim()) { const e = checkPlate(); if (e) note(plaqueNote, e, 'out'); } });

  // ---------- Lieu : adresse (zone : 92, 78 et dix arrondissements de Paris) ou dépôt au point de réception ----------
  const addr = $('#dm-addr'), cp = $('#dm-cp'), cpNote = $('#dm-cp-note'), villeIn = $('#dm-ville');
  const isDom = () => ($('input[name="lieu"]:checked') || {}).value !== 'reception';
  const syncLieu = () => { addr.hidden = !isDom(); $('#dm-reception').hidden = isDom(); };
  $$('input[name="lieu"]').forEach(r => r.addEventListener('change', syncLieu));
  const checkCp = () => {
    const v = cp.value.trim();
    if (!/^\d{5}$/.test(v)) { note(cpNote, ''); return null; }
    const ok = /^(92\d{3}|78\d{3}|750(0[126-9]|1[4-7])|75116)$/.test(v);
    note(cpNote, ok ? '✓ Dans notre zone : on vient chercher votre moto.' : 'Hors de notre zone habituelle (ouest de Paris, 92 et 78) : envoyez quand même, on vous dira si c\'est possible.', ok ? 'ok' : 'out');
    return ok;
  };
  cp.addEventListener('input', () => { cp.value = cp.value.replace(/\D/g, '').slice(0, 5); checkCp(); });
  // La carte « Zone » vient de confirmer une ville : on la reprend
  let repris = ['', '']; // ville et code postal posés par la carte : remplacés si on change de ville, jamais ce que le client a tapé
  document.addEventListener('m2:zone', e => {
    const v = String((e.detail && e.detail.ville) || ''), c = (v.match(/\b\d{5}\b/) || [''])[0], n = v.replace(/\b\d{5}\b/, '').trim();
    if (!v || (villeIn.value && villeIn.value !== repris[0]) || (cp.value && cp.value !== repris[1])) return;
    villeIn.value = n; cp.value = c; repris = [n, c]; checkCp();
  });
  // « Me localiser » : la position GPS part avec la demande (lien carte dans l'e-mail), rien d'autre n'est envoyé
  // Position précise (200 m au plus) : l'adresse devient facultative, utile pour une panne au bord de la route
  let geo = null; const geoOk = () => !!geo && geo.accuracy <= 200;
  const geoBtn = $('#dm-geo'), geoNote = $('#dm-geo-note');
  if (!('geolocation' in navigator)) geoBtn.hidden = true;
  geoBtn.addEventListener('click', () => {
    note(geoNote, 'Localisation…');
    navigator.geolocation.getCurrentPosition(p => {
      geo = { lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), accuracy: Math.round(p.coords.accuracy) };
      err.hidden = true;
      if (geoOk()) note(geoNote, '✓ Position ajoutée (à ' + geo.accuracy + ' m près) : l\'adresse devient facultative.', 'ok');
      else note(geoNote, 'Position ajoutée, mais peu précise (à ' + geo.accuracy.toLocaleString('fr-FR') + ' m près) : indiquez aussi l\'adresse.');
    }, () => { geo = null; note(geoNote, 'Position indisponible : indiquez l\'adresse.', 'out'); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  });

  // ---------- Jour et heure : lundi au samedi, 9h–13h et 14h–23h, créneaux de 30 minutes ----------
  const OPEN = [[540, 780], [840, 1380]];
  const HOURS = [null, OPEN, OPEN, OPEN, OPEN, OPEN, OPEN];
  const hm = m => `${Math.floor(m / 60)}h${pad(m % 60)}`;
  const daysBox = $('#dm-days'), hoursBox = $('#dm-hours'), rdvNote = $('#dm-rdv-note');
  const ferie = d => typeof window.m2Ferie === 'function' && window.m2Ferie(d.getFullYear(), d.getMonth() + 1, d.getDate());
  const NOTE_FERIE = 'Jour férié : votre demande est à confirmer par téléphone.';
  const rdv = { date: '', heure: '', label: '', ferie: false };
  const FULL = new Set();
  let activeDay = null, daysOf = '';
  const pick = (box, b) => box.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
  const slotsOf = d => {
    const out = [], now = new Date(), today = d.toDateString() === now.toDateString(), min = now.getHours() * 60 + now.getMinutes() + 60;
    (HOURS[d.getDay()] || []).forEach(([a, b]) => { for (let m = a; m + 30 <= b; m += 30) if (!today || m >= min) out.push(m); });
    return out;
  };
  const showHours = d => {
    hoursBox.innerHTML = '';
    slotsOf(d).forEach(m => {
      const h = `${pad(Math.floor(m / 60))}:${pad(m % 60)}`, s = document.createElement('button');
      s.type = 'button'; s.className = 'dm-hour'; s.textContent = hm(m); s.setAttribute('aria-pressed', 'false');
      if (FULL.has(`${rdv.date} ${h}`)) { s.disabled = true; s.classList.add('full'); s.setAttribute('aria-label', hm(m) + ', déjà pris'); s.title = 'Déjà pris'; }
      s.addEventListener('click', () => { pick(hoursBox, s); rdv.heure = h; note(rdvNote, rdv.ferie ? NOTE_FERIE : ''); });
      hoursBox.appendChild(s);
    });
  };
  const buildDays = () => {
    const now = new Date(); daysOf = now.toDateString();
    daysBox.innerHTML = ''; hoursBox.innerHTML = ''; activeDay = null; rdv.date = rdv.heure = rdv.label = ''; rdv.ferie = false;
    for (let i = 0, added = 0; added < 12 && i < 30; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      if (!HOURS[d.getDay()] || !slotsOf(d).length) continue;
      added++;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'dm-day'; b.setAttribute('aria-pressed', 'false');
      const full = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
      const fe = ferie(d);
      b.setAttribute('aria-label', (i === 0 ? 'Aujourd\'hui, ' : i === 1 ? 'Demain, ' : '') + full + (fe ? ', jour férié' : ''));
      b.innerHTML = `<small>${i === 0 ? 'auj.' : i === 1 ? 'demain' : d.toLocaleDateString('fr-FR', { weekday: 'short' })}</small><b>${d.getDate()}</b><small>${fe ? 'férié' : d.toLocaleDateString('fr-FR', { month: 'short' })}</small>`;
      b.addEventListener('click', () => {
        activeDay = b; pick(daysBox, b);
        rdv.date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; rdv.label = full; rdv.heure = ''; rdv.ferie = fe;
        note(rdvNote, fe ? NOTE_FERIE : ''); showHours(d);
      });
      daysBox.appendChild(b);
    }
  };
  const refreshFull = () => (ep ? fetch(ep + '/creneaux', { credentials: 'omit', cache: 'no-store' }).then(r => (r.ok ? r.json() : {})).catch(() => ({})) : Promise.resolve({}))
    .then(j => {
      FULL.clear(); (Array.isArray(j.complets) ? j.complets : []).forEach(k => FULL.add(k));
      if (!activeDay) return;
      const keep = rdv.heure; activeDay.click();
      const again = keep && $$('.dm-hour:not(.full)', hoursBox).find(s => s.textContent === hm(+keep.slice(0, 2) * 60 + +keep.slice(3)));
      if (again) again.click(); else if (keep) note(rdvNote, 'Ce créneau vient d\'être pris. Choisissez une autre heure.', 'out');
    });
  buildDays(); refreshFull();
  // Page restée ouverte jusqu'au lendemain : les jours proposés sont recalculés
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || daysOf === new Date().toDateString()) return;
    buildDays(); refreshFull();
    if (cur > 0 && !root.hidden) { go(1); note(rdvNote, 'Les jours proposés ont changé : choisissez à nouveau un jour et une heure.', 'out'); }
  });

  // ---------- Vérification de chaque étape ----------
  const normTel = s => String(s || '').replace(/[\s.\-()/]/g, '').replace(/^00/, '+').replace(/^\+330/, '+33');
  const telOk = s => /^(?:0[1-9]\d{8}|\+33[1-9]\d{8}|\+(?!33)[1-9]\d{6,14})$/.test(normTel(s));
  const telJoli = s => { const n = normTel(s); return /^0[1-9]\d{8}$/.test(n) ? n.match(/\d\d/g).join(' ') : /^\+33[1-9]\d{8}$/.test(n) ? '+33 ' + n[3] + ' ' + n.slice(4).match(/\d\d/g).join(' ') : s; }; // 06 12 34 56 78
  $('#dm-tel').addEventListener('change', e => { e.target.value = telJoli(e.target.value); });
  const err = $('#dm-err');
  const fail = (msg, el) => { err.textContent = msg; err.hidden = false; if (el && !el.hidden) { if (el.matches('input, select, textarea')) el.setAttribute('aria-invalid', 'true'); el.focus(); } return false; };
  const efface = () => { err.hidden = true; $$('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid')); };
  const valid = i => {
    efface();
    if (i === 0) {
      const p = checkPlate(); if (p) return fail(p, plaque);
      if (!marque.value) return fail('Choisissez la marque.', marque);
      if (!modele.value) return fail('Choisissez le modèle.', modele);
      if (modele.value === OTHER_MODEL && autre.value.trim().length < 1) return fail('Précisez le modèle.', autre);
      if (/electri|électri/i.test(autre.value)) return fail(`Les scooters électriques ne sont pas pris en charge. Pour une moto électrique, appelez le ${PHONE}.`, autre);
      if (!$('#dm-besoin').value) return fail('Choisissez votre besoin.', $('#dm-besoin'));
      for (const [id, msg] of [['#dm-annee', 'Indiquez l\'année du véhicule (ex. 2019).'], ['#dm-km', 'Indiquez le kilométrage, même approximatif (ex. 24500).']]) { const el = $(id); if (el.value === '' && !el.validity.badInput) return fail(msg, el); }
      for (const id of ['#dm-cyl', '#dm-annee', '#dm-km']) { const el = $(id); if (!el.checkValidity()) return fail('Vérifiez ce champ : ' + el.labels[0].textContent.trim() + '.', el); }
    }
    if (i === 1) {
      const videe = !$('#dm-adresse').value.trim() && !cp.value.trim() && !villeIn.value.trim();
      if (isDom() && !(geoOk() && videe)) {
        if ($('#dm-adresse').value.trim().length < 3) return fail('Indiquez l\'adresse où se trouve la moto.', $('#dm-adresse'));
        if (!/^\d{5}$/.test(cp.value.trim())) return fail('Code postal : 5 chiffres (ex. 92310).', cp);
        if (villeIn.value.trim().length < 2) return fail('Indiquez la ville.', villeIn);
      }
      if (!rdv.date) return fail('Choisissez un jour.', daysBox.querySelector('button'));
      if (!rdv.heure) return fail('Choisissez une heure.', hoursBox.querySelector('button:not(:disabled)'));
    }
    if (i === 2) {
      if ($('#dm-nom').value.trim().length < 2) return fail('Indiquez votre nom.', $('#dm-nom'));
      const tel = $('#dm-tel'); tel.value = tel.value.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, '').trim();
      if (!telOk(tel.value)) return fail('Numéro de téléphone invalide (ex. 06 12 34 56 78).', tel);
      tel.value = telJoli(tel.value);
      if (!/^[^\s@<>()",;:\\]+@[^\s@<>()",;:\\]+\.[a-z]{2,}$/i.test($('#dm-email').value.trim())) return fail('Indiquez une adresse e-mail complète (ex. vous@exemple.fr) : vous y recevez le récapitulatif.', $('#dm-email'));
      if (!$('#dm-ok').checked) return fail('Cochez la case pour accepter le traitement de votre demande.', $('#dm-ok'));
    }
    return true;
  };

  // ---------- Récapitulatif ----------
  const data = () => {
    const dom = isDom(), v = n => String((root.elements[n] && root.elements[n].value) || '').trim(), num = n => (v(n) === '' ? null : Number(v(n)));
    const besoin = $('#dm-besoin');
    return {
      vehicule: {
        type: ($('input[name="type"]:checked') || {}).value || 'Moto', immatriculation: v('immatriculation'), marque: v('marque'),
        modele: v('modele') === OTHER_MODEL ? v('modele_autre') : v('modele'),
        cylindree: num('cylindree'), annee: num('annee'), kilometrage: num('kilometrage'),
        intervention: besoin.value, interventionLabel: besoin.value ? besoin.selectedOptions[0].textContent : ''
      },
      rdv: {
        lieu: dom ? 'Récupération à domicile' : 'Dépôt au point de réception',
        adresse: dom ? (v('adresse') || v('cp') || v('ville') ? `${v('adresse')}, ${v('cp')} ${v('ville')}` : 'Position GPS (voir la carte)') : '',
        date: rdv.date, heure: rdv.heure, position: dom ? geo : null
      },
      contact: { nom: v('nom'), telephone: v('telephone'), email: v('email') },
      message: v('message')
    };
  };
  const quand = () => `${rdv.label} à ${rdv.heure.replace(/^0/, '').replace(':', 'h')}`;
  const rows = d => [
    ['Véhicule', `${d.vehicule.type} · ${d.vehicule.marque} ${d.vehicule.modele}`], ['Immatriculation', d.vehicule.immatriculation],
    ['Année', d.vehicule.annee === null ? '' : String(d.vehicule.annee)], ['Kilométrage', d.vehicule.kilometrage === null ? '' : d.vehicule.kilometrage.toLocaleString('fr-FR') + ' km'],
    ['Besoin', d.vehicule.interventionLabel],
    ['Prise en charge', d.rdv.adresse || 'Dépôt au point de réception (Sèvres)'], ['Souhaité le', quand()]
  ];
  const fillDl = (box, list) => { box.replaceChildren(); list.filter(r => r[1]).forEach(([k, val]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = val; box.append(dt, dd); }); };

  // ---------- Navigation entre les étapes ----------
  function go(i) {
    cur = Math.max(0, Math.min(N - 1, i));
    steps.forEach((s, k) => { s.hidden = k !== cur; });
    dots.forEach((li, k) => { li.classList.toggle('done', k < cur); li.classList.toggle('now', k === cur); });
    root.style.setProperty('--dm-p', (cur / (N - 1)).toFixed(3));
    $('#dm-prev').hidden = cur === 0; $('#dm-next').hidden = cur === N - 1; $('#dm-send').hidden = cur !== N - 1;
    if (cur === N - 1) fillDl($('#dm-recap'), rows(data()));
    const h = steps[cur].querySelector('legend'); if (h && root.dataset.started) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    if (root.dataset.started && root.getBoundingClientRect().top < 60) root.scrollIntoView({ block: 'start' });
    root.dataset.started = '1';
  }
  root.addEventListener('input', efface); root.addEventListener('change', efface);
  $('#dm-next').addEventListener('click', () => { if (valid(cur)) go(cur + 1); });
  $('#dm-prev').addEventListener('click', () => go(cur - 1));
  root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && cur < N - 1) { e.preventDefault(); $('#dm-next').click(); } });

  // ---------- Envoi ----------
  const send = $('#dm-send');
  const wa = String(S.whatsapp || '').replace(/\D/g, ''), sms = String(S.sms || '').replace(/[^\d+]/g, '');
  if (!ep) send.textContent = wa ? 'Envoyer par WhatsApp' : 'Envoyer par SMS';
  const texte = d => `Bonjour MC2 Roues Paris, je souhaite ${d.rdv.adresse ? 'une récupération de' : 'déposer'} ${d.vehicule.type === 'Scooter' ? 'mon scooter' : d.vehicule.type === 'Autre' ? 'mon véhicule' : 'ma moto'}.\n• Véhicule : ${d.vehicule.type} ${d.vehicule.marque} ${d.vehicule.modele} (${d.vehicule.immatriculation})\n• Besoin : ${d.vehicule.interventionLabel}\n• Prise en charge : ${d.rdv.adresse || 'dépôt au point de réception de Sèvres'}${d.rdv.position ? '\n• Position : https://maps.google.com/?q=' + d.rdv.position.lat + ',' + d.rdv.position.lng : ''}\n• Souhaité le : ${quand()}\n• Nom : ${d.contact.nom}\n• Téléphone : ${d.contact.telephone}\n• E-mail : ${d.contact.email}${d.message ? '\n• Message : ' + d.message : ''}`;
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, ch => { const r = crypto.getRandomValues(new Uint8Array(1))[0] & 15; return (ch === 'x' ? r : (r & 3) | 8).toString(16); }));
  let reqId = newId(), lastSig = '';
  const done = how => {
    const d = data(), ok = document.getElementById('demande-ok');
    root.hidden = true; ok.hidden = false;
    $('#dm-ok-nom', ok).textContent = d.contact.nom.split(' ')[0];
    $('#dm-ok-txt', ok).textContent = how === 'mail'
      ? `Votre demande est bien reçue. Un récapitulatif part à ${d.contact.email}. Rachid vous rappelle au ${d.contact.telephone} pour confirmer la récupération.`
      : `Votre message est prêt dans ${how === 'wa' ? 'WhatsApp' : 'vos SMS'} : il ne reste qu'à l'envoyer. Rachid vous rappelle pour confirmer.`;
    fillDl($('#dm-ok-recap', ok), rows(d));
    ok.focus({ preventScroll: true });
    if (ok.getBoundingClientRect().top < 0) ok.scrollIntoView({ block: 'start' });
  };
  const viaApp = () => {
    const t = encodeURIComponent(texte(data()));
    if (wa) { window.open('https://wa.me/' + wa + '?text=' + t, '_blank', 'noopener'); done('wa'); }
    else if (sms) { location.href = 'sms:' + sms + '?&body=' + t; done('sms'); }
  };
  $('#dm-wa-alt').addEventListener('click', e => { e.preventDefault(); if (valid(2)) viaApp(); });
  $('#dm-wa-alt').hidden = !ep || !wa;
  root.addEventListener('submit', async e => {
    e.preventDefault();
    if (cur < N - 1) return $('#dm-next').click();
    if (!valid(cur)) return;
    if (daysOf !== new Date().toDateString()) { buildDays(); refreshFull(); go(1); return fail('Les jours proposés ont changé : choisissez à nouveau un jour et une heure.'); }
    if (!ep) return viaApp();
    send.disabled = $('#dm-prev').disabled = true; send.textContent = 'Envoi en cours…';
    // Formulaire rempli très vite (saisie automatique) : on attend la durée minimale au lieu d'écarter la demande
    if (!t0) t0 = Date.now();
    const wait = 4300 - (Date.now() - t0);
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    const payload = { id: reqId, ...data(), site_web: $('#dm-site').value, duree: Math.round((Date.now() - t0) / 1000) };
    // Demande modifiée après un échec : nouvel identifiant ; même demande renvoyée : même identifiant (pas de doublon)
    const sig = JSON.stringify({ ...payload, id: '', duree: 0 });
    if (lastSig && sig !== lastSig) payload.id = reqId = newId();
    lastSig = sig;
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const r = await fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctrl.signal, credentials: 'omit' });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) { reqId = newId(); lastSig = ''; return done('mail'); }
      if (r.status === 409) {
        FULL.add(`${rdv.date} ${rdv.heure}`); rdv.heure = ''; go(1); if (activeDay) activeDay.click(); refreshFull();
        note(rdvNote, 'Ce créneau vient d\'être pris. Choisissez une autre heure.', 'out');
      } else fail(j.msg || (r.status === 429 ? `Trop de demandes en ce moment : appelez le ${PHONE}.` : `L'envoi n'a pas abouti. Réessayez ou appelez le ${PHONE}.`));
    } catch (x) { fail(x.name === 'AbortError' ? `La réponse tarde : votre demande est peut-être déjà arrivée. Renvoyez-la sans rien changer, ou appelez le ${PHONE}.` : `Pas de connexion. Réessayez ou appelez le ${PHONE}.`); }
    finally { clearTimeout(timer); send.disabled = $('#dm-prev').disabled = false; send.textContent = 'Envoyer ma demande'; }
  });
  document.getElementById('dm-again').addEventListener('click', () => {
    document.getElementById('demande-ok').hidden = true; root.hidden = false; root.reset();
    geo = null; note(geoNote, ''); note(cpNote, ''); note(plaqueNote, ''); fillModels(); syncType(); syncLieu(); buildDays(); refreshFull(); t0 = 0; go(0);
  });
  // Lien depuis une page de service (?intervention=Freinage) ou de ville (?ville=Meudon&cp=92190) : besoin ou ville déjà remplis
  const lien = new URLSearchParams(location.search), wanted = lien.get('intervention'), ville = lien.get('ville') || '', cpLien = lien.get('cp') || '';
  if (/^[\p{L}' -]{2,40}$/u.test(ville)) villeIn.value = ville;
  if (/^\d{5}$/.test(cpLien)) { cp.value = cpLien; checkCp(); }
  if (lien.get('type') === 'Scooter') $('input[name="type"][value="Scooter"]').checked = true;
  if (wanted && $$('#dm-besoin option').some(o => o.value === wanted)) $('#dm-besoin').value = wanted;
  syncType(); syncLieu(); go(0);
})();
