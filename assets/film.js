/* Petite fenêtre « film » de MC2 Roues Paris : s'ouvre après l'intro, sans son, sans bloquer la page.
   Croix au-dessus pour la fermer (elle ne revient pas pendant la visite), boutons Pause et Son.
   Animations réduites ou économie de données : l'image s'affiche, la vidéo ne part qu'au clic. */
(() => {
  const CLE = 'm2film', base = new URL('.', document.currentScript.src).pathname;
  let ferme = false; try { ferme = sessionStorage.getItem(CLE) === 'ferme'; } catch (e) {}
  if (ferme || window.M2_PREVIEW) return;
  const CALME = matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator.connection && navigator.connection.saveData);
  const ic = d => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="' + d + '"/></svg>';
  const I = { croix: 'M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7l1.4-1.4 6.3 6.3 6.3-6.3z', play: 'M8 5v14l11-7z', pause: 'M7 5h4v14H7zM13 5h4v14h-4z',
    muet: 'M4 9v6h4l5 5V4L8 9zM16.5 9.1l-1.4 1.4L16.6 12l-1.5 1.5 1.4 1.4 1.5-1.5 1.5 1.5 1.4-1.4-1.5-1.5 1.5-1.5-1.4-1.4-1.5 1.5z', son: 'M4 9v6h4l5 5V4L8 9zM15 8.5v7a4 4 0 0 0 0-7zM15 4v2.1a6.1 6.1 0 0 1 0 11.8V20a8.1 8.1 0 0 0 0-16z' };
  function ouvre() {
    const f = document.createElement('div'); f.className = 'film'; f.setAttribute('role', 'region'); f.setAttribute('aria-label', 'Vidéo de présentation de MC2 Roues Paris');
    f.innerHTML = '<div class="film-haut"><span>MC2 Roues Paris en vidéo</span><button type="button" class="film-x" aria-label="Fermer la vidéo">' + ic(I.croix) + '</button></div>'
      + '<div class="film-ecran"><video playsinline preload="none"></video><button type="button" class="film-b film-p"></button><button type="button" class="film-b film-s"></button></div>';
    const v = f.querySelector('video'), p = f.querySelector('.film-p'), s = f.querySelector('.film-s');
    v.muted = v.defaultMuted = true; v.setAttribute('muted', ''); v.poster = base + 'videos/mc2-film.jpg'; v.src = base + 'videos/mc2-film.mp4';
    const etat = () => {
      p.innerHTML = ic(v.paused ? I.play : I.pause); p.setAttribute('aria-label', v.paused ? 'Lire la vidéo' : 'Mettre la vidéo en pause');
      s.innerHTML = ic(v.muted ? I.muet : I.son) + (v.muted ? '<span>Son</span>' : ''); s.setAttribute('aria-label', v.muted ? 'Activer le son' : 'Couper le son');
    };
    const lit = () => { const r = v.play(); if (r && r.catch) r.catch(() => {}); };
    ['play', 'pause', 'ended', 'volumechange'].forEach(e => v.addEventListener(e, etat));
    p.addEventListener('click', () => { if (v.paused) lit(); else v.pause(); });
    s.addEventListener('click', () => { v.muted = !v.muted; if (!v.muted && v.paused) lit(); });
    f.querySelector('.film-x').addEventListener('click', () => { v.pause(); try { sessionStorage.setItem(CLE, 'ferme'); } catch (e) {} f.classList.remove('la'); setTimeout(() => f.remove(), 300); });
    v.addEventListener('error', () => f.remove()); // fichier absent : pas de fenêtre vide
    document.addEventListener('visibilitychange', () => { if (document.hidden) v.pause(); });
    etat(); document.body.appendChild(f); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.add('la')));
    if (!CALME) lit();
  }
  // après l'intro (elle se retire d'elle-même) ; tout de suite s'il n'y en a pas.
  // Téléphone : attend aussi la réponse au bandeau cookies (vrai site), jamais deux fenêtres en même temps sur un petit écran
  const petit = matchMedia('(max-width: 900px)'), occupe = () => document.getElementById('intro') || (petit.matches && document.getElementById('mc-ck'));
  const attend = () => { if (occupe()) setTimeout(attend, 250); else setTimeout(() => { if (occupe()) attend(); else ouvre(); }, 700); };
  if (document.readyState === 'complete') attend(); else addEventListener('load', attend, { once: true });
})();
