/* MC2 Roues Paris — demande de prise en charge (on vient chercher la moto chez le client).
 * 4 étapes : où est la moto → quel souci → quand passer → coordonnées + récapitulatif.
 * Envoi : SITE.demandeEndpoint (WordPress : /m2-demande, e-mail à l'atelier). Sans adresse d'envoi (démo) : WhatsApp ou SMS pré-remplis.
 * Aucune donnée n'est gardée dans le navigateur. */
(function () {
  'use strict';
  const S = (typeof SITE !== 'undefined' && SITE) || {};
  const root = document.getElementById('demande-form');
  if (!root) return;
  const $ = (s, el) => (el || root).querySelector(s), $$ = (s, el) => Array.from((el || root).querySelectorAll(s));
  const steps = $$('.dm-step'), rail = Array.from(document.querySelectorAll('#demande .dm-rail li')), N = steps.length;
  const ZONE = ['sevres', 'meudon', 'boulogne billancourt', 'issy les moulineaux', 'saint cloud', 'ville d avray', 'chaville', 'versailles', 'rueil malmaison', 'nanterre', 'suresnes', 'puteaux', 'courbevoie', 'garches', 'clamart', 'velizy villacoublay', 'viroflay', 'saint germain en laye', 'le chesnay rocquencourt'];
  const nrm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const t0 = Date.now();
  let cur = 0;

  // ---------- Jours : les 7 prochains (après 20 h, on commence demain) ----------
  const days = $('#dm-days'), now = new Date(), start = now.getHours() >= 20 ? 1 : 0;
  const JF = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'], MF = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  for (let i = start, n = 0; n < 7; i++) {   // 7 jours ouvrés : du lundi au samedi
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    if (d.getDay() === 0) continue; n++;
    const lab = i === 0 ? "Aujourd'hui" : i === 1 ? 'Demain' : JF[d.getDay()];
    const id = 'dm-d' + i, v = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const full = (i < 2 ? lab + ' ' : '') + ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'][d.getDay()] + ' ' + d.getDate() + ' ' + MF[d.getMonth()];
    days.insertAdjacentHTML('beforeend', `<label class="dm-day" for="${id}"><input type="radio" name="jour" id="${id}" value="${v}" data-full="${full}"><span><small>${lab}</small><b>${d.getDate()}</b><small>${MF[d.getMonth()]}</small></span></label>`);
  }
  // Aujourd'hui : pas de créneau déjà passé
  const slotEnd = { matin: 13, 'apres-midi': 18, soir: 22 };
  const syncSlots = () => {
    const today = $('input[name="jour"]:checked') && $('input[name="jour"]:checked').id === 'dm-d0';
    $$('input[name="creneau"]').forEach(r => { const off = today && now.getHours() >= slotEnd[r.value] - 1; r.disabled = off; if (off && r.checked) r.checked = false; r.closest('label').classList.toggle('off', off); });
  };
  days.addEventListener('change', syncSlots);

  // ---------- Ville : en zone ? ----------
  const ville = $('#dm-ville'), vnote = $('#dm-ville-note');
  const checkVille = () => {
    const raw = ville.value.trim(), cp = (raw.match(/\b\d{5}\b/) || [''])[0], n = nrm(raw.replace(/\b\d{5}\b/, ''));
    vnote.className = 'dm-note';
    if (!raw) { vnote.textContent = ''; return null; }
    if (cp) { const ok = /^(92|78)/.test(cp); vnote.classList.add(ok ? 'ok' : 'out'); vnote.textContent = ok ? '✓ Zone d\'intervention : on vient chercher votre moto.' : 'Hors de notre zone habituelle : envoyez quand même, on vous dira si c\'est possible.'; return ok; }
    if (ZONE.some(z => z === n || (n.length > 3 && z.startsWith(n)))) { vnote.classList.add('ok'); vnote.textContent = '✓ Zone d\'intervention : on vient chercher votre moto.'; return true; }
    vnote.textContent = 'Ajoutez le code postal pour vérifier (ex. 92310).'; return null;
  };
  ville.addEventListener('input', checkVille);
  // La carte « Zone » vient de confirmer une ville : on la reprend
  document.addEventListener('m2:zone', e => { if (e.detail && e.detail.ville && !ville.value) { ville.value = e.detail.ville; checkVille(); } });

  // ---------- Navigation entre les étapes ----------
  const err = $('#dm-err');
  const fail = (msg, el) => { err.textContent = msg; err.hidden = false; if (el) el.focus(); return false; };
  const valid = i => {
    err.hidden = true;
    if (i === 0) { if (ville.value.trim().length < 2) return fail('Indiquez la ville où se trouve la moto.', ville); }
    if (i === 1) {
      if (!$('input[name="souci"]:checked')) return fail('Choisissez ce qui ne va pas.', $('input[name="souci"]'));
      if ($('#dm-moto').value.trim().length < 2) return fail('Indiquez la marque et le modèle (ex. Yamaha TMAX 530).', $('#dm-moto'));
      if (/electri|électri/i.test($('#dm-moto').value)) return fail('Les scooters et motos électriques ne sont pas pris en charge.', $('#dm-moto'));
    }
    if (i === 2) {
      if (!$('input[name="jour"]:checked')) return fail('Choisissez un jour.', $('input[name="jour"]'));
      if (!$('input[name="creneau"]:checked')) return fail('Choisissez un moment de la journée.', $('input[name="creneau"]:not(:disabled)'));
    }
    if (i === 3) {
      if ($('#dm-nom').value.trim().length < 2) return fail('Indiquez votre nom.', $('#dm-nom'));
      const tel = $('#dm-tel').value.replace(/[\s.()-]/g, '');
      if (!/^(\+33|0033|0)[1-9]\d{8}$/.test(tel)) return fail('Indiquez un numéro de téléphone français valide (ex. 06 12 34 56 78).', $('#dm-tel'));
      const em = $('#dm-email').value.trim();
      if (em && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(em)) return fail('L\'adresse e-mail semble incorrecte.', $('#dm-email'));
      if (!$('#dm-ok').checked) return fail('Cochez la case pour accepter d\'être recontacté.', $('#dm-ok'));
    }
    return true;
  };
  const go = i => {
    cur = Math.max(0, Math.min(N - 1, i));
    steps.forEach((s, k) => { s.hidden = k !== cur; });
    rail.forEach((li, k) => { li.classList.toggle('done', k < cur); li.classList.toggle('now', k === cur); if (k === cur) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    root.style.setProperty('--dm-p', (cur / (N - 1)).toFixed(3));
    $('#dm-prev').hidden = cur === 0;
    $('#dm-next').hidden = cur === N - 1;
    $('#dm-send').hidden = cur !== N - 1;
    if (cur === N - 1) recap();
    const h = steps[cur].querySelector('legend'); if (h && root.dataset.started) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    root.dataset.started = '1';
  };
  root.addEventListener('input', () => { err.hidden = true; }); root.addEventListener('change', () => { err.hidden = true; });
  $('#dm-next').addEventListener('click', () => { if (valid(cur)) go(cur + 1); });
  $('#dm-prev').addEventListener('click', () => go(cur - 1));
  // Choisir une case fait avancer tout seul (étape « quel souci » : non, il reste la moto à écrire)
  root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && cur < N - 1) { e.preventDefault(); $('#dm-next').click(); } });

  // ---------- Récapitulatif ----------
  const data = () => {
    const j = $('input[name="jour"]:checked'), c = $('input[name="creneau"]:checked'), so = $('input[name="souci"]:checked');
    return {
      ville: ville.value.trim(), souci: so ? so.value : '', moto: $('#dm-moto').value.trim(), precisions: $('#dm-msg').value.trim(),
      jour: j ? j.value : '', jourTxt: j ? j.dataset.full : '', creneau: c ? c.value : '', creneauTxt: c ? c.dataset.txt : '',
      nom: $('#dm-nom').value.trim(), tel: $('#dm-tel').value.trim(), email: $('#dm-email').value.trim(),
    };
  };
  const recap = () => {
    const d = data(), box = $('#dm-recap'); box.replaceChildren();
    [['Où', d.ville], ['Moto', d.moto], ['Souci', d.souci + (d.precisions ? ' — ' + d.precisions : '')], ['Passage souhaité', d.jourTxt + ', ' + d.creneauTxt]].forEach(([k, v]) => {
      const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; box.append(dt, dd);
    });
  };
  const texte = d => `Bonjour MC2 Roues Paris, je souhaite une prise en charge de ma moto.\n• Moto : ${d.moto}\n• Souci : ${d.souci}${d.precisions ? ' (' + d.precisions + ')' : ''}\n• Où : ${d.ville}\n• Passage souhaité : ${d.jourTxt}, ${d.creneauTxt}\n• Nom : ${d.nom}\n• Téléphone : ${d.tel}${d.email ? '\n• E-mail : ' + d.email : ''}`;

  // ---------- Envoi ----------
  const send = $('#dm-send'), ep = String(S.demandeEndpoint || '');
  const wa = String(S.whatsapp || '').replace(/\D/g, ''), sms = String(S.sms || '').replace(/[^\d+]/g, '');
  if (!ep) send.textContent = wa ? 'Envoyer par WhatsApp' : 'Envoyer par SMS';
  const done = (how) => {
    const d = data(); root.hidden = true; const ok = document.getElementById('demande-ok'); ok.hidden = false;
    $('#dm-ok-txt', ok).textContent = how === 'mail'
      ? `Merci ${d.nom.split(' ')[0]} ! Votre demande est bien partie. On vous rappelle au ${d.tel} pour confirmer le passage (${d.jourTxt}, ${d.creneauTxt}).`
      : `Merci ${d.nom.split(' ')[0]} ! Votre message est prêt dans ${how === 'wa' ? 'WhatsApp' : 'vos SMS'} : il ne reste qu'à l'envoyer. On vous répond vite.`;
    ok.focus();
  };
  const viaApp = () => {
    const t = encodeURIComponent(texte(data()));
    if (wa) { window.open('https://wa.me/' + wa + '?text=' + t, '_blank', 'noopener'); done('wa'); }
    else if (sms) { location.href = 'sms:' + sms + '?&body=' + t; done('sms'); }
  };
  $('#dm-wa-alt').addEventListener('click', e => { e.preventDefault(); if (valid(3)) viaApp(); });
  $('#dm-wa-alt').hidden = !ep || !wa;
  root.addEventListener('submit', async e => {
    e.preventDefault();
    if (!valid(cur)) return;
    if (cur < N - 1) return go(cur + 1);
    if (!ep) return viaApp();
    send.disabled = true; send.textContent = 'Envoi…';
    try {
      const r = await fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data(), site: $('#dm-site').value, ms: Date.now() - t0 }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) return done('mail');
      fail(j.msg || 'L\'envoi n\'a pas marché. Réessayez, ou envoyez la demande par WhatsApp juste en dessous.');
    } catch (x) { fail('Pas de connexion. Réessayez, ou envoyez la demande par WhatsApp juste en dessous.'); }
    send.disabled = false; send.textContent = 'Envoyer ma demande';
  });
  document.getElementById('dm-again').addEventListener('click', () => { document.getElementById('demande-ok').hidden = true; root.hidden = false; root.reset(); syncSlots(); checkVille(); go(0); });
  go(0);
})();
