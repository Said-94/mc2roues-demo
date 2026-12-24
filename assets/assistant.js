/*
 * Assistant MC2 Roues Paris — chargé seulement au premier clic sur « Une question ? ».
 *
 * Deux modes :
 *  1. Assistant intégré (par défaut) : répond à partir des informations du site, sans IA
 *     et sans rien envoyer à un serveur. Il n'invente ni prix, ni délai, ni promotion.
 *  2. Mode IA : si SITE.aiEndpoint est renseigné (voir ai-proxy/README.md), les messages
 *     sont envoyés au proxy. En cas d'erreur, l'assistant intégré prend le relais.
 *
 * Objectif : amener le client à appeler (ou à envoyer un SMS / WhatsApp), pas l'aider à
 * réparer lui-même. Chaque réponse se termine par des actions concrètes.
 */
(function () {
  'use strict';
  if (window.MCAssistant) return;
  const MC = window.MC || {};
  const SITE = MC.SITE || { phone: '07 67 33 88 97', tel: '+33767338897', aiEndpoint: '' };
  const ZONE = MC.ZONE || {};
  const HOURS = MC.HOURS || [];
  const BRANDS = MC.BRANDS || [];
  const PHONE = SITE.phone, TEL = SITE.tel;
  const ADDRESS = "51 rue de Ville d'Avray, 92310 Sèvres";
  const MAPS = 'https://www.google.com/maps/dir/?api=1&destination=51+rue+de+Ville+d%27Avray+92310+S%C3%A8vres';
  const AI = /^https:\/\//.test(SITE.aiEndpoint || '');

  // ---------- Styles (injectés ici pour ne rien charger avant l'ouverture) ----------
  const css = `
  .mc-chat { position: fixed; right: 18px; bottom: 18px; z-index: 80; width: min(390px, calc(100vw - 36px)); height: min(600px, calc(100vh - 110px));
    display: flex; flex-direction: column; background: #2a0b16; border: 1px solid #74405a; border-radius: 20px; box-shadow: 0 24px 70px -20px rgba(0,0,0,.9);
    overflow: hidden; font-family: 'Outfit', system-ui, sans-serif; color: #f7ece5; }
  .mc-chat[hidden] { display: none; }
  .mc-head { display: flex; align-items: center; gap: 12px; padding: 14px 14px 12px 18px; border-bottom: 1px solid #74405a; background: #3a101e; }
  .mc-head h2 { font-size: 1rem; line-height: 1.2; font-weight: 800; }
  .mc-head h2 b { font-family: 'Playfair Display', sans-serif; color: #e2bd6c; font-weight: 900; }
  .mc-head p { font-size: .76rem; color: #d9c3c9; margin-top: 2px; }
  .mc-head > div { flex: 1; min-width: 0; }
  .mc-x { width: 38px; height: 38px; border-radius: 50%; border: 1px solid #74405a; background: transparent; color: #f7ece5; font-size: 1.3rem; line-height: 1; cursor: pointer; flex-shrink: 0; }
  .mc-x:hover { border-color: #cc9c40; }
  .mc-log { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; overscroll-behavior: contain; }
  .mc-msg { max-width: 88%; padding: 11px 14px; border-radius: 16px; font-size: .94rem; line-height: 1.5; white-space: pre-line; overflow-wrap: anywhere; }
  .mc-bot { align-self: flex-start; background: #4a1628; border-bottom-left-radius: 6px; }
  .mc-user { align-self: flex-end; background: #cc9c40; color: #2a0a17; border-bottom-right-radius: 6px; }
  .mc-acts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
  .mc-act { display: inline-flex; align-items: center; padding: 7px 13px; border-radius: 999px; font: inherit; font-size: .84rem; font-weight: 800; cursor: pointer;
    border: 1px solid #5a1d33; background: transparent; color: #f7ece5; text-decoration: none; }
  .mc-act:hover { border-color: #cc9c40; }
  .mc-act.primary { background: #cc9c40; border-color: #cc9c40; color: #2a0a17; }
  .mc-act.primary:hover { background: #b0852f; }
  .mc-chips { display: flex; gap: 8px; padding: 0 16px 10px; overflow-x: auto; scrollbar-width: none; }
  .mc-chips button { flex-shrink: 0; padding: 7px 12px; border-radius: 999px; border: 1px solid #74405a; background: #3a101e; color: #ead9dd; font: inherit; font-size: .82rem; font-weight: 700; cursor: pointer; }
  .mc-chips button:hover { border-color: #cc9c40; color: #fff; }
  .mc-form { display: flex; gap: 8px; padding: 12px; border-top: 1px solid #74405a; background: #3a101e; }
  .mc-form input { flex: 1; min-width: 0; font: inherit; color: #f7ece5; background: #2a0b16; border: 1px solid #74405a; border-radius: 999px; padding: 11px 16px; }
  .mc-form input:focus { outline: none; border-color: #cc9c40; }
  .mc-form button { border: 0; border-radius: 999px; background: #cc9c40; color: #2a0a17; font: inherit; font-weight: 800; padding: 0 18px; cursor: pointer; }
  .mc-form button:disabled { opacity: .6; cursor: wait; }
  .mc-note { font-size: .72rem; color: #c9adb5; padding: 0 16px 10px; }
  .mc-typing { align-self: flex-start; color: #d9c3c9; font-size: .85rem; padding: 4px 6px; }
  .mc-chat :focus-visible { outline: 2px solid #ffd98a; outline-offset: 2px; }
  @media (max-width: 768px) {
    .mc-chat { left: 8px; right: 8px; width: auto; bottom: calc(80px + env(safe-area-inset-bottom)); height: min(560px, calc(100vh - 100px - env(safe-area-inset-bottom)));
      height: min(560px, calc(100dvh - 100px - env(safe-area-inset-bottom))); border-radius: 18px; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .mc-chat { animation: mc-in .22s ease-out; }
    @keyframes mc-in { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
  }`;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);

  // ---------- Interface ----------
  const box = document.createElement('div');
  box.className = 'mc-chat';
  box.id = 'mc-chat';
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('data-lenis-prevent', ''); // le défilement doux (Lenis) laisse la molette au panneau
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-labelledby', 'mc-title');
  box.setAttribute('aria-describedby', 'mc-sub');
  box.innerHTML = `
    <div class="mc-head">
      <div>
        <h2 id="mc-title"><b>MC2</b> Roues Paris · Assistant</h2>
        <p id="mc-sub">Assistant automatique · ${AI ? "messages traités par un fournisseur d'IA" : 'réponses tirées des informations du site'}</p>
      </div>
      <button type="button" class="mc-x" aria-label="Fermer l'assistant">×</button>
    </div>
    <div class="mc-log" data-lenis-prevent role="log" aria-live="polite" aria-relevant="additions"></div>
    <div class="mc-chips" role="group" aria-label="Questions fréquentes"></div>
    <p class="mc-note">${AI
      ? "Vos messages sont transmis à un fournisseur d'IA pour générer la réponse. N'y indiquez aucune donnée sensible. <a href=\"confidentialite.html#assistant\" style=\"color:inherit\">En savoir plus</a>"
      : "Pour un diagnostic fiable, rien ne remplace l'avis d'un technicien."}</p>
    <form class="mc-form" autocomplete="off">
      <label for="mc-in" class="sr-only">Votre question</label>
      <input id="mc-in" maxlength="500" placeholder="Posez votre question…" enterkeyhint="send">
      <button type="submit">Envoyer</button>
    </form>`;
  document.body.append(box);
  const log = box.querySelector('.mc-log'), chips = box.querySelector('.mc-chips');
  const formEl = box.querySelector('.mc-form'), input = box.querySelector('#mc-in'), sendBtn = formEl.querySelector('button');
  const opener = document.getElementById('chat-btn');

  // ---------- Normalisation et correspondance approximative ----------
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const lev = (a, b) => {
    if (Math.abs(a.length - b.length) > 1) return 2;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  };
  // Un mot-clé correspond s'il est contenu dans le texte (expressions) ou proche d'un mot (fautes de frappe)
  // Mots courants trop proches d'un mot-clé (claque/chèque, bougie, remise, remorquer, vendre) : pas de correspondance approximative
  const NOFUZZ = new Set(['chaque', 'bouge', 'remis', 'revise', 'remarquer', 'vendredi', 'clique', 'choque', 'manque', 'masque', 'vivement']);
  const has = (text, words, kw) => {
    if (kw.includes(' ')) return (' ' + text + ' ').includes(' ' + kw + ' ');
    return words.some(w => w === kw || w === kw + 's' || w === kw + 'x' ||
      (kw.length >= 6 && !NOFUZZ.has(w) && w[0] === kw[0] && ((w.startsWith(kw) && w.length - kw.length <= 2) || lev(w, kw) <= 1)));
  };

  // ---------- Faits du site ----------
  const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  function openNow() {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
      const get = t => parts.find(p => p.type === t).value;
      const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
      const mins = (+get('hour') % 24) * 60 + +get('minute');
      const h = HOURS[day] || [];
      return { open: h.some(([o, c]) => mins >= o && mins < c), day };
    } catch (e) { return null; }
  }
  const REASONS = "Chez MC2 Roues Paris, nous venons chercher votre moto, toutes marques, elle est prise en charge en atelier puis nous vous la ramenons. Le prix est fixé après un diagnostic, avec un devis que vous validez.";
  const HOURS_TXT = 'du lundi au samedi de 9h00 à 13h00 et de 14h00 à 23h00';
  const ZONE_TXT = MC.ZONE_TXT || 'les Hauts-de-Seine (92) et les Yvelines (78)';
  // Symptômes critiques pour la sécurité : ne pas rouler, appeler pour une récupération
  const SAFETY = /\bfrein(e|ent) (mal|plus|pas|moins)\b|\bne frein(e|ent)\b|\bplus de frein|\bperdu (mes |les |le |son |ses )?frein|\b(liquide de frein (qui )?fui|fuite (du |de )?liquide de frein)|\bfrein\w*( avant| arriere)? (lache|ont lache|a lache|mou|molle|spongieux|bloque|ne marche|ne fonctionne|ne repond)|\bfrein\w*( avant| arriere)? (est|sont|devient|deviennent|reste|restent) (tout |trop |un peu )?(mou|mous|molle|molles|spongieux|lache)|\blevier( de frein)?( avant| arriere)?( (est|devient|reste))? (tout |trop |un peu )?(mou|spongieux|qui s enfonce|s enfonce)|\bdirection (dure|bloquee|bloque|qui tire|qui tremble|floue)\b|\bguidon (dur|bloque|(qui )?tremble|(qui )?vibre)\b|\btire (a gauche|a droite)\b|\bodeur d essence\b|\bsen[st] (de )?l essence\b|\bodeur de carburant\b|\bfuite d essence\b|\bessence qui coule\b|\bfumee\b|\b(ca|qui|moto|moteur|scooter|elle|il) fume\b|\bflammes?\b|\bpris (le )?feu\b|\ben feu\b|\bpren(d|nent) feu\b|\bil y a le feu\b(?! (avant|arriere|stop|de|clignotant))|\bincendie\b|\bsent le brule\b|\baccident\b|\bchute\b|\b(suis|est) tombee?\b(?! en (panne|rade)| a plat)/;
  // Personne en danger (accident, chute, blessure, feu) : le 112 d'abord. « Tomber en panne » ou « ça tombe bien » ne sont pas une chute.
  const DANGER = /\b(accident|chute|blessee?s?|blessure|flammes?|incendie|pris (le )?feu|en feu|pren(d|nent) feu|percutee?s?|percuter|collision)\b|\bil y a le feu\b(?! (avant|arriere|stop|de|clignotant))|\b(fait|ete|suis|est|m a) renverse(e|r)?\b|\b(suis|est|sommes|sont) tombee?s?\b(?! en (panne|rade)| a plat)|\btombee?s? de (la |ma |mon |sa |son )?(moto|scooter)\b|\b(viens|vient|venons|venez) de (tomber|chuter)\b(?! en (panne|rade)| sur)|\btomber de (la |ma |mon |sa |son )?(moto|scooter)\b/;

  // Actions proposées sous les réponses
  const A = {
    call: (label) => ({ type: 'link', label: label || `Appeler le ${PHONE}`, href: `tel:${TEL}`, primary: true }),
    // « Demander une récupération » : le formulaire de prise en charge de la page d'accueil s'il est là, sinon SMS prérempli
    book: (message) => document.getElementById('prise-en-charge') ? { type: 'anchor', label: 'Demander une prise en charge', href: '#prise-en-charge' } : (MC.smsNumber ? { type: 'link', label: 'Envoyer un SMS', href: 'sms:' + String(MC.smsNumber).replace(/^0/, '+33') + '?body=' + encodeURIComponent(((message || '').trim() ? message.trim().slice(0, 300) + ' — ' : '') + "Bonjour MC2 Roues Paris, j'ai besoin d'une récupération pour ma moto. Mon adresse : ") } : null),
    visit: () => ({ type: 'anchor', label: 'Adresse et horaires', href: '#contact' }),
    wa: () => (MC.waLink ? { type: 'link', label: 'WhatsApp', href: MC.waLink, external: true } : null),
    zone: () => ({ type: 'anchor', label: 'Vérifier ma commune', href: '#depannage' })
  };

  // ---------- Base de connaissances ----------
  // Chaque entrée : mots-clés (pondérés par leur nombre), réponse (texte + actions).
  const SYMPTOMS = [
    { kw: ['frein', 'freine', 'freinent', 'freinage', 'plaquette', 'disque', 'levier mou', 'levier qui s enfonce', 'levier s enfonce', 'freine mal', 'ne freine'], causes: 'plaquettes usées, liquide de frein à remplacer, disque ou étrier à contrôler', inter: 'Freinage' },
    { kw: ['direction dure', 'direction bloquee', 'direction qui tire', 'direction floue', 'tire a gauche', 'tire a droite', 'guidon dur', 'guidon tremble', 'guidon qui tremble', 'guidon vibre', 'guidon qui vibre', 'shimmy', 'louvoie'], causes: 'pneus, pression, roulements de direction ou suspension', inter: 'Diagnostic' },
    { kw: ['odeur d essence', 'odeur de carburant', 'fuite d essence', 'essence qui coule', 'sent l essence', 'sens l essence'], causes: 'fuite sur le circuit d\'alimentation (durite, raccord, réservoir)', inter: 'Diagnostic' },
    { kw: ['fumee', 'ca fume', 'qui fume', 'moteur fume', 'moto fume', 'sent le brule', 'surchauffe', 'chauffe trop', 'chauffe beaucoup'], causes: 'fuite d\'huile ou de liquide de refroidissement, surchauffe moteur', inter: 'Diagnostic' },
    { kw: ['demarre pas', 'demarre plus', 'demarrer', 'demarrage', 'batterie', 'cale', 'starter', 'tousse'], causes: 'batterie, démarreur, alimentation, allumage ou un simple faux contact', inter: 'Diagnostic' },
    { kw: ['bruit', 'claque', 'cliquetis', 'grince', 'siffle', 'cogne', 'vibre', 'vibration'], causes: 'transmission, freins, moteur ou une pièce desserrée', inter: 'Diagnostic' },
    { kw: ['fuite', 'fuit', 'goutte', 'flaque', 'perd de l huile', 'perte d huile', 'huile qui coule', 'huile sous', 'huile sur', 'huile par terre', 'trace d huile', 'traces d huile', 'tache d huile', 'consomme de l huile', 'perds de l huile', 'perd son huile', 'huile partout', 'crache de l huile', 'huile au sol', 'probleme d huile', 'niveau d huile'], causes: 'joint, durite ou bouchon de vidange', inter: 'Diagnostic' },
    { kw: ['voyant', 'temoin', 'allume', 'tableau de bord', 'code erreur'], causes: 'un capteur, l\'injection, la charge de la batterie ou un entretien à faire', inter: 'Diagnostic' },
    { kw: ['embrayage', 'patine', 'broute', 'vitesse', 'boite', 'passe mal', 'point mort'], causes: 'embrayage, câble ou commande, ou boîte de vitesses', inter: 'Réparation' },
    { kw: ['chaine', 'kit chaine', 'couronne', 'pignon', 'saute'], causes: 'chaîne détendue ou usée, pignon ou couronne', inter: 'Entretien' },
    { kw: ['pneu', 'crevaison', 'creve', 'creve', 'degonfle', 'a plat', 'roue'], causes: 'crevaison, valve, pneu usé ou abîmé', inter: 'Pneus' },
    { kw: ['puissance', 'baisse de regime', 'accelere mal', 'trou a l acceleration', 'n avance', 'perd de la', 'courroie', 'variateur'], causes: 'alimentation, filtre à air, bougies ou, sur un scooter, la transmission (courroie, variateur)', inter: 'Diagnostic' },
    { kw: ['electrique', 'phare', 'feu avant', 'feu arriere', 'feu stop', 'feu de', 'feux', 'mon feu', 'feu ne', 'feu grille', 'feu casse', 'feu est grille', 'feu est casse', 'clignotant', 'klaxon', 'ampoule', 'fusible'], causes: 'ampoule, fusible, faisceau ou régulateur', inter: 'Réparation' }
  ];

  const INTENTS = [
    { id: 'diy', kw: ['tuto', 'tutoriel', 'moi meme', 'soi meme', 'tout seul', 'toute seule', 'couple de serrage', 'reference', 'ref piece', 'comment reparer', 'comment changer', 'comment remplacer', 'comment demonter', 'comment regler', 'comment purger', 'comment faire pour reparer', 'je peux reparer', 'etapes'] },
    { id: 'panne', kw: ['panne', 'en panne', 'en rade', 'depanner', 'depannage', 'remorquer', 'remorquage', 'bloque', 'immobilise', 'accident', 'chute', 'suis tombe', 'suis tombee', 'est tombe', 'est tombee', 'tombe de', 'tombee de', 'au bord de la route', 'urgence', 'urgent', 'chez moi', 'a domicile', 'venir chercher'] },
    { id: 'zone', kw: ['zone', 'departement', 'secteur', 'intervenez', 'vous venez', 'jusqu a', 'paris', 'essonne', 'seine et marne', 'val de marne', 'hauts de seine', 'seine saint denis', 'yvelines', 'val d oise'] },
    { id: 'prix', kw: ['prix', 'tarif', 'cout', 'coute', 'combien', 'cher', 'devis', 'estimation', 'promo', 'promotion', 'reduction', 'remise'] },
    { id: 'paiement', kw: ['paiement', 'payer', 'carte bancaire', 'carte bleue', 'cb', 'en liquide', 'en especes', 'especes', 'cheque', 'paypal', 'plusieurs fois', 'revolut', 'virement', 'sans contact', 'credit'] },
    { id: 'garantie', kw: ['garantie', 'garanti', 'garanties', 'sav'] },
    { id: 'horaires', kw: ['horaire', 'horaires', 'heure', 'ouvert', 'ouverture', 'ferme', 'fermeture', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche', 'aujourd hui', 'demain', 'quand'] },
    { id: 'adresse', kw: ['adresse', 'ou etes', 'vous etes ou', 'ou vous etes', 'etes vous ou', 'c est ou', 'c ou', 'ou se trouve', 'ou est l atelier', 'ou est le garage', 'ou est votre', 'ou vous trouver', 'localisation', 'situe', 'itineraire', 'venir a l atelier', 'venir au garage', 'acces', 'metro', 'rer', 'bus', 'garer', 'plan', 'sevres'] },
    { id: 'sansrdv', kw: ['sans rendez', 'sans rdv', 'passer directement', 'venir directement', 'improviste'] },
    { id: 'rdv', kw: ['rendez vous', 'rdv', 'reserver', 'reservation', 'prendre un creneau', 'creneau', 'disponibilite', 'dispo'] },
    { id: 'marques', kw: ['marque', 'marques', 'toutes marques', 'yamaha', 'honda', 'suzuki', 'kawasaki', 'piaggio', 'vespa', 'ducati', 'guzzi', 'triumph', 'bmw', 'ktm', 'harley', 'kymco', 'sym', 'peugeot', 'aprilia', 'royal enfield', 'husqvarna', 'mv agusta', 'benelli', 'cfmoto'] },
    { id: 'entretien', kw: ['entretien', 'changer l huile', 'changement d huile', 'revision', 'vidange', 'filtre', 'bougie', 'carnet', 'controle', 'kilometres'] },
    { id: 'elec', kw: ['scooter electrique', 'scooters electriques', 'moto electrique', 'motos electriques', 'trottinette', 'e scooter', 'velo electrique'] },
    { id: 'scooter', kw: ['scooter', 'scoot', '50cc', '125', 'maxi scooter', 'tmax'] },
    { id: 'quad', kw: ['quad'] },
    { id: 'vente', kw: ['vendre', 'vente', 'occasion', 'acheter', 'achat', 'equipement', 'casque', 'blouson', 'pieces detachees'] },
    { id: 'contact', kw: ['telephone', 'numero', 'appeler', 'joindre', 'contacter', 'whatsapp', 'email', 'mail', 'courriel'] },
    { id: 'merci', kw: ['merci', 'super', 'parfait', 'top', 'genial', 'au revoir', 'bonne journee', 'a bientot'] },
    { id: 'bonjour', kw: ['bonjour', 'salut', 'hello', 'bonsoir', 'coucou', 'hey'] }
  ];

  function answer(raw) {
    const text = norm(raw).replace(/\bchutes? de (regime|puissance|tension|pression|compression)\b/g, 'baisse de $1');
    const words = text.split(' ');
    // Véhicules électriques : non pris en charge (avant toute autre réponse, sinon « électrique » serait compris comme une panne électrique)
    if (/\b(scooters?|motos?|trottinettes?|velos?|deux roues) electriques?\b|\btrottinettes?\b/.test(text)) return { text: `Les scooters, motos et trottinettes électriques ne sont pas pris en charge. Nous intervenons sur les motos et scooters thermiques, de toutes marques.`, actions: [A.call()] };
    // Code postal : 5 chiffres plausibles (01 à 95, 97, 98) et pas un kilométrage (« 12000 km », « 25000 bornes »)
    const cpm = text.match(/\b(\d{5})\b(?!\s*(km|kms|kilometre|borne))/);
    const cp = cpm && /^(0[1-9]|[1-8]\d|9[0-5]|97|98)/.test(cpm[1]) ? cpm[1] : null;
    const score = {};
    INTENTS.forEach(it => { score[it.id] = it.kw.filter(k => has(text, words, k)).length; });
    const sym = SYMPTOMS.filter(s => s.kw.some(k => has(text, words, k)));
    const prefill = `Message envoyé depuis l'assistant : ${raw.trim()}`;
    const ctas = (inter, extra) => [A.call(), A.book(prefill, inter), ...(extra || []), A.wa()].filter(Boolean);

    const danger = DANGER.test(text), safety = danger || SAFETY.test(text);
    const urgent = danger ? 'Blessé ou en danger ? Appelez d\'abord le 112.\n\n' : '';
    const stop = safety ? 'Par sécurité, ne roulez pas avec la moto dans cet état : mettez-vous à l\'abri de la circulation.\n\n' : '';
    // 1. Demande de réparation « à faire soi-même » : réorientation polie
    // Quads : jamais pris en charge, même décrits avec un symptôme, une panne ou un code postal
    if (score.quad) return { text: `${urgent}Pour un quad, appelez-nous au ${PHONE} : nous vous dirons si nous pouvons le prendre en charge. Pour une moto ou un scooter, toutes marques, nous sommes là !`, actions: [A.call(), A.book(prefill)].filter(Boolean) };
    if (score.diy) {
      return { text: `${urgent}${stop}Je comprends l'envie de vous en occuper vous-même, mais je ne donne pas de procédure de réparation, de références de pièces ni de couples de serrage : une erreur sur une moto peut coûter cher, ou être dangereuse.\n\n${REASONS} Le plus simple est de nous la confier : nous vous dirons précisément ce qu'il faut faire, et combien cela coûte, avant toute intervention.`, actions: ctas(sym[0] && sym[0].inter) };
    }
    // 2. Code postal : vérification de la zone d'intervention, sauf si le message pose une autre question (horaires, prix…)
    const asks = Object.keys(score).filter(k => score[k] > 0 && !['panne', 'zone', 'adresse', 'bonjour', 'merci'].includes(k) && !(sym.length && (k === 'scooter' || k === 'marques')));
    if (cp && (score.panne || score.zone || safety || !asks.length)) {
      const code = cp.slice(0, 2);
      if ((MC.ZONE_FULL || []).includes(code)) return { text: `${urgent}${stop}Oui, ${cp} est dans notre zone d'intervention : nous venons chercher la moto à l'adresse convenue, elle est réparée en atelier, puis nous vous la ramenons.`, actions: [A.call('Appeler'), A.book(prefill, 'Dépannage'), A.wa()].filter(Boolean) };
      return { text: `${urgent}${stop}${cp} n'est pas dans notre zone habituelle, qui couvre ${ZONE_TXT}. Appelez-nous quand même au ${PHONE} : nous vous dirons si la récupération est possible.`, actions: [A.call(), A.zone()] };
    }
    // 3. Symptôme décrit : écoute, causes générales, sécurité, puis récupération
    // Question sur un service (« vous faites les pneus ? ») : ce n'est pas un symptôme décrit
    const service = /\b(vous faites|faites vous|vous reparez|reparez vous|vous changez|changez vous|vous montez|montez vous|vous remplacez|remplacez vous|vous proposez|proposez vous|faire monter|faire changer|monter des)\b/.test(text);
    if (sym.length && !(service && !safety) && !(score.prix && !safety) && !(score.panne && !safety)) {
      const s = sym[0];
      const intro = safety
        ? `${urgent}Merci de nous avoir décrit le problème. Par sécurité, ne roulez pas avec la moto dans cet état : mettez-vous à l'abri de la circulation. Appelez-nous : nous venons chercher la moto avec notre camion à hayon, dans ${ZONE_TXT}.`
        : `Merci de nous avoir décrit le problème, c'est bien de ne pas le laisser traîner.`;
      return { text: `${intro}\n\nEn général, ce type de symptôme peut venir de plusieurs choses : ${s.causes}. Mais seul un contrôle par un technicien permet de poser un diagnostic fiable.\n\n${REASONS}`, actions: safety ? [A.call('Appeler pour une récupération'), A.book(prefill, 'Dépannage'), A.wa()].filter(Boolean) : ctas(s.inter, [A.visit()]) };
    }
    // Danger sans symptôme reconnu (feu, blessé…) : consignes de sécurité, jamais « je ne comprends pas »
    if (safety && !score.panne) return { text: `${urgent}${stop}Appelez-nous au ${PHONE} : nous venons chercher la moto avec notre camion à hayon, dans ${ZONE_TXT}.`, actions: [A.call('Appeler pour une récupération'), A.wa()].filter(Boolean) };
    // Question sur un service (« vous faites les pneus ? ») : réponse générale, sans prix
    if (service && !score.prix && !score.panne && !['adresse', 'horaires', 'sansrdv', 'rdv', 'paiement', 'garantie', 'contact', 'zone'].some(k => score[k]) && (sym.length || !Object.values(score).some(v => v > 0))) return { text: `Nous entretenons et réparons les motos et scooters toutes marques : entretien, freinage, pneus, réparation mécanique et diagnostic. Nous venons chercher la moto, elle est prise en charge en atelier, puis nous vous la ramenons. Pour votre cas précis, appelez-nous ou faites une demande : le prix est fixé après diagnostic, sur un devis que vous validez.`, actions: ctas(sym[0] && sym[0].inter, [A.visit()]) };
    // « sans rendez-vous » est plus précis que « rendez-vous » ou « venir » : il passe en premier
    const best = score.sansrdv && !score.panne ? ['sansrdv', score.sansrdv] : Object.entries(score).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])[0];
    const id = best ? best[0] : null;
    const o = openNow();
    switch (id) {
      case 'panne':
        return { text: `${urgent}Vous êtes en panne ? Mettez-vous d'abord en sécurité, à l'écart de la circulation. Appelez-nous au ${PHONE} : nous évaluons la situation au téléphone, puis nous venons chercher la moto avec notre camion à hayon. Elle est diagnostiquée en atelier et vous validez le devis.\n\nZone d'intervention : ${ZONE_TXT}. Donnez-moi votre code postal si vous voulez vérifier.`, actions: [A.call('Appeler'), A.zone(), A.wa()].filter(Boolean) };
      case 'zone':
        return { text: `Nous intervenons essentiellement dans ${ZONE_TXT}, côté ouest parisien. Indiquez-moi votre code postal ou vérifiez votre commune sur la carte.`, actions: [A.call(), A.zone()] };
      case 'prix':
        // Règle : aucun prix, fourchette, estimation ou « à partir de », pour quoi que ce soit.
        return { text: `Pour le prix, on voit ça ensemble : chaque moto est différente, donc nous ne donnons aucun tarif à l'avance, même approximatif. Le prix est fixé après un diagnostic en atelier, sur un devis que vous validez. Aucun travail n'est engagé sans votre accord.\n\nPour la récupération et la restitution, appelez-nous : nous vous donnerons les conditions selon la distance.`, actions: ctas() };
      case 'paiement':
        return { text: `Nous acceptons la carte bancaire (avec ou sans contact), Apple Pay, Google Pay, les espèces et le virement bancaire.`, actions: [A.call(), A.book(prefill)].filter(Boolean) };
      case 'garantie':
        return { text: `Pour toute question sur la garantie d'une intervention, appelez-nous au ${PHONE} : nous vous répondrons directement.`, actions: [A.call(), A.book(prefill)].filter(Boolean) };
      case 'horaires':
        return { text: `Nous sommes joignables ${HOURS_TXT}. Fermé le dimanche. Les horaires peuvent être modifiés, notamment les jours fériés.${o ? (o.open ? `\n\nNous sommes ouverts en ce moment : vous pouvez appeler.` : `\n\nNous sommes fermés en ce moment : envoyez-nous un SMS, nous vous rappelons à la réouverture.`) : ''}`, actions: [A.call(), A.book(prefill)].filter(Boolean) };
      case 'adresse':
        return { text: `Notre point de réception est au ${ADDRESS}. C'est un lieu de réception, pas un atelier ouvert au public : merci de nous appeler avant de vous déplacer. Le plus simple : nous venons chercher votre moto.`, actions: [A.call(), A.book(prefill), A.visit()].filter(Boolean) };
      case 'sansrdv':
        return { text: `Notre adresse de Sèvres n'est pas un atelier ouvert au public : appelez-nous avant de vous déplacer. Le plus simple est de demander une récupération : nous venons chercher la moto.`, actions: [A.call(), A.book(prefill)].filter(Boolean) };
      case 'rdv':
        return { text: `Pour une récupération, appelez-nous au ${PHONE} : en une minute on convient ensemble de l'adresse, du jour et de l'heure. Vous pouvez aussi remplir la « Demande de prise en charge » (moins d'une minute) ou nous envoyer un SMS avec votre adresse, la marque et le modèle : on vous rappelle.`, actions: [A.call(), A.book(prefill), A.wa()].filter(Boolean) };
      case 'marques': {
        const named = BRANDS.find(b => text.includes(norm(b)));
        return { text: `${named ? `Oui, nous intervenons sur les ${named}. ` : ''}Nous entretenons et réparons les motos et scooters ${BRANDS.join(', ')} et bien d'autres marques. Pour un modèle particulier, appelez-nous.\n\n${REASONS}`, actions: ctas() };
      }
      case 'entretien':
        return { text: `Nous faisons l'entretien et la révision selon les préconisations du constructeur : vidange, filtres, kit chaîne, liquides et contrôle de sécurité. Nous venons chercher la moto et nous vous la ramenons. Le prix est fixé après contrôle, sur devis que vous validez.\n\n${REASONS}`, actions: [A.book(prefill, 'Entretien'), A.call()].filter(Boolean) };
      case 'elec':
        return { text: `Les scooters, motos et trottinettes électriques ne sont pas pris en charge. Nous intervenons sur les motos et scooters thermiques, de toutes marques.`, actions: [A.call()] };
      case 'scooter':
        if (/electrique/.test(text)) return { text: `Les scooters électriques ne sont pas pris en charge. Nous intervenons sur les scooters et motos thermiques, du 50 cm³ au maxi-scooter.`, actions: [A.call()] };
        return { text: `Oui, nous entretenons et réparons les scooters de toutes cylindrées, du 50 cm³ au maxi-scooter, avec le même soin que les motos.\n\n${REASONS}`, actions: [A.book(prefill, 'Entretien'), A.call()].filter(Boolean) };
      case 'quad':
        return { text: `Pour un quad, appelez-nous au ${PHONE} : nous vous dirons si nous pouvons le prendre en charge.`, actions: [A.call(), A.book(prefill)].filter(Boolean) };
      case 'vente':
        return { text: `Le site présente nos services de récupération, d'entretien et de réparation. Pour toute question sur une pièce ou une vente, appelez-nous directement.`, actions: [A.call()] };
      case 'contact':
        return { text: `Vous pouvez nous appeler au ${PHONE}, ${HOURS_TXT}, ou nous envoyer un SMS.${MC.waLink ? ' Vous pouvez aussi nous écrire sur WhatsApp.' : ''}`, actions: [A.call(), A.wa(), A.book(prefill)].filter(Boolean) };
      case 'merci':
        return { text: `Avec plaisir ! À bientôt chez MC2 Roues Paris. Si vous avez besoin de nous, nous sommes joignables au ${PHONE}.`, actions: [A.call(), A.book(prefill)].filter(Boolean) };
      case 'bonjour':
        return { text: `Bonjour ! Dites-moi ce qui arrive à votre moto, ou posez-moi une question : horaires, zone d'intervention, récupération, devis…`, actions: [A.call(), A.book(prefill)].filter(Boolean) };
      default:
        return { text: `Je ne suis pas sûr de bien comprendre, et je préfère ne pas vous répondre au hasard. Le plus sûr est de nous appeler au ${PHONE} : nous vous répondrons directement. Vous pouvez aussi nous décrire votre besoin par SMS.`, actions: ctas() };
    }
  }

  // ---------- Affichage ----------
  function addMsg(who, text, actions) {
    const m = document.createElement('div');
    m.className = 'mc-msg ' + (who === 'user' ? 'mc-user' : 'mc-bot');
    const t = document.createElement('div');
    t.textContent = text;
    m.append(t);
    if (actions && actions.length) {
      const wrap = document.createElement('div');
      wrap.className = 'mc-acts';
      actions.forEach(a => {
        let el;
        if (a.type === 'book') {
          el = document.createElement('button');
          el.type = 'button';
          el.addEventListener('click', () => { close(false); if (MC.book) MC.book(a.message, a.intervention); else location.hash = 'devis'; });
        } else {
          el = document.createElement('a');
          el.href = a.href;
          if (a.external) { el.target = '_blank'; el.rel = 'noopener'; }
          if (a.type === 'anchor') el.addEventListener('click', () => close(false));
        }
        el.className = 'mc-act' + (a.primary ? ' primary' : '');
        el.textContent = a.label;
        wrap.append(el);
      });
      m.append(wrap);
    }
    log.append(m);
    log.scrollTop = log.scrollHeight;
  }

  const history = []; // pour le mode IA : [{ role, content }]
  async function askAI(q) {
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const r = await fetch(SITE.aiEndpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal,
        body: JSON.stringify({ messages: history.slice(-10).concat({ role: 'user', content: q }) })
      });
      if (!r.ok) throw new Error('http ' + r.status);
      const data = await r.json();
      if (!data || typeof data.reply !== 'string' || !data.reply.trim()) throw new Error('empty');
      return data.reply.trim();
    } finally { clearTimeout(timer); }
  }

  let busy = false;
  async function handle(q) {
    q = String(q || '').trim().slice(0, 500);
    if (!q || busy) return;
    busy = true; sendBtn.disabled = true;
    addMsg('user', q);
    const local = answer(q);
    if (AI) {
      const typing = document.createElement('div');
      typing.className = 'mc-typing'; typing.textContent = 'L\'assistant écrit…';
      log.append(typing); log.scrollTop = log.scrollHeight;
      try {
        const reply = await askAI(q);
        history.push({ role: 'user', content: q }, { role: 'assistant', content: reply });
        typing.remove();
        // Les actions (appel, rendez-vous…) restent celles du site : la réponse IA n'est que du texte
        addMsg('bot', reply, local.actions);
      } catch (e) {
        typing.remove();
        addMsg('bot', local.text, local.actions); // repli sur l'assistant intégré
      }
    } else {
      addMsg('bot', local.text, local.actions);
    }
    busy = false; sendBtn.disabled = false;
  }

  [['Je suis en panne', 'Je suis en panne, ma moto ne démarre plus'], ['Horaires', 'Quels sont vos horaires ?'], ['Zone', 'Dans quelle zone intervenez-vous ?'],
   ['Tarifs', 'Combien coûte une réparation ?'], ['Adresse', 'Où êtes-vous situés ?'], ['Récupération', 'Pouvez-vous venir chercher ma moto ?']]
    .forEach(([label, q]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = label;
      b.addEventListener('click', () => handle(q));
      chips.append(b);
    });

  formEl.addEventListener('submit', e => { e.preventDefault(); const q = input.value; input.value = ''; handle(q); input.focus(); });

  // ---------- Ouverture, fermeture, piège du focus ----------
  const focusables = () => [...box.querySelectorAll('button:not([disabled]), a[href], input')].filter(el => el.offsetParent !== null);
  box.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const f = focusables(); if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  box.querySelector('.mc-x').addEventListener('click', () => close(true));

  let greeted = false, inerted = [];
  const onDocKey = e => { if (e.key === 'Escape' && !box.hidden) { e.preventDefault(); close(true); } };
  function open() {
    if (!box.hidden) { input.focus(); return; } // déjà ouvert : ne pas recalculer la liste des éléments inertes
    box.hidden = false;
    // Fenêtre modale : le reste de la page devient inerte tant que l'assistant est ouvert
    inerted = [...document.body.children].filter(el => el !== box && !el.inert && el.tagName !== 'SCRIPT' && el.tagName !== 'STYLE');
    inerted.forEach(el => { el.inert = true; });
    document.addEventListener('keydown', onDocKey);
    if (opener) opener.setAttribute('aria-controls', 'mc-chat');
    document.documentElement.classList.add('chat-open');
    if (opener) opener.setAttribute('aria-expanded', 'true');
    if (!greeted) {
      greeted = true;
      const o = openNow();
      addMsg('bot', `Bonjour, je suis l'assistant automatique de MC2 Roues Paris. Décrivez-moi le problème de votre moto ou posez votre question : je vous oriente vers la meilleure solution.${o ? (o.open ? `\n\nNous sommes joignables en ce moment.` : `\n\nNous sommes fermés en ce moment : envoyez-nous un SMS, nous vous rappelons à la réouverture. Blessé ou en danger ? Appelez le 112.`) : ''}`, [A.call(), A.book('')].filter(Boolean));
    }
    input.focus();
  }
  function close(restoreFocus) {
    box.hidden = true;
    inerted.forEach(el => { el.inert = false; });
    inerted = [];
    document.removeEventListener('keydown', onDocKey);
    document.documentElement.classList.remove('chat-open');
    if (opener) { opener.setAttribute('aria-expanded', 'false'); if (restoreFocus) opener.focus(); }
  }
  // ask : ouvre l'assistant et pose directement la question (barre de recherche de la FAQ)
  window.MCAssistant = { open, close: () => close(true), toggle: () => (box.hidden ? open() : close(true)), answer, ask: q => { open(); handle(q); } };
})();
