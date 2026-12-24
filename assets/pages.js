/* MC2 Roues Paris — pages services, villes et légales : menu du téléphone, année du pied de page, adresse e-mail, camion de la carte. */
(function () {
  'use strict';
  var b = document.getElementById('burger'), m = document.getElementById('menu');
  if (b && m) {
    var ouvre = function (o) { m.classList.toggle('ouvert', o); b.setAttribute('aria-expanded', String(o)); };
    b.addEventListener('click', function () { ouvre(!m.classList.contains('ouvert')); });
    m.addEventListener('click', function (e) { if (e.target.closest('a')) ouvre(false); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.site-head')) ouvre(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m.classList.contains('ouvert')) { ouvre(false); b.focus(); } });
  }
  document.querySelectorAll('[data-year]').forEach(function (e) { e.textContent = new Date().getFullYear(); });

  // adresse e-mail reconstituée à l'affichage (protection contre les robots qui collectent les adresses)
  document.querySelectorAll('.mail').forEach(function (s) { var a = document.createElement('a'), e = s.getAttribute('data-u') + '@' + s.getAttribute('data-d'); a.href = 'mailto:' + e; a.textContent = e; s.replaceChildren(a); });

  // Carte de la ville : le camion fait une fois le trajet depuis Sèvres (moins de 4 s), puis s'arrête sur la ville.
  // Sans JavaScript, ou si le visiteur réduit les animations, il est déjà arrivé.
  var t = document.getElementById('trajet'), c = document.getElementById('camion');
  if (!t || !c || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var fin = c.getAttribute('transform'), miroir = / scale\(-1/.test(fin) ? ' scale(-1 1)' : '', L = t.getTotalLength(), D = 3600;
  var pose = function (k) { var p = t.getPointAtLength(L * k); c.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')' + miroir); };
  pose(0);
  new IntersectionObserver(function (l, o) {
    if (!l.some(function (x) { return x.isIntersecting; })) return;
    o.disconnect(); var d = 0;
    requestAnimationFrame(function va(n) { d = d || n; var k = Math.min(1, (n - d - 500) / D); if (k > 0) pose(k < .5 ? 2 * k * k : 1 - Math.pow(2 - 2 * k, 2) / 2); if (k < 1) requestAnimationFrame(va); else c.setAttribute('transform', fin); });
  }, { threshold: .4 }).observe(t.ownerSVGElement);
})();
