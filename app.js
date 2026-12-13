/* immo-vide — script principal (auteur : ARCHITECT-01) */
document.addEventListener('DOMContentLoaded', () => {
  const $ = (s, r = document) => r.querySelector(s);
  const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };

  /* 1. Thème clair / sombre */
  const root = document.documentElement, tbtn = $('#theme-toggle');
  const themeLabel = () => tbtn?.setAttribute('aria-label',
    root.dataset.theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre');
  themeLabel();
  tbtn?.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('immo-vide-theme', next); } catch {}
    themeLabel();
  });

  /* 2. Menu hamburger */
  const burger = $('#hamburger'), menu = $('#menu');
  if (burger && menu) {
    const setMenu = open => {
      burger.classList.toggle('active', open);
      menu.classList.toggle('active', open);
      burger.setAttribute('aria-expanded', open);
      burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    };
    burger.addEventListener('click', e => { e.stopPropagation(); setMenu(!menu.classList.contains('active')); });
    document.addEventListener('click', e => { if (!menu.contains(e.target)) setMenu(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
    const page = location.pathname.split('/').pop() || 'index.html';
    menu.querySelectorAll('a').forEach(a => {
      if (a.getAttribute('href') === page) a.setAttribute('aria-current', 'page');
    });
  }

  /* 3. Recherche : filtre en direct sur l'accueil, redirection ailleurs */
  const input = $('#search-input'), form = $('#search-form'), cards = $('#cards'), none = $('#no-result');
  if (form && input) {
    if (cards) {
      const all = [...cards.querySelectorAll('.card')];
      const filter = () => {
        const q = norm(input.value.trim());
        let n = 0;
        all.forEach(c => {
          const txt = norm([c.dataset.ville, $('h3', c).textContent, $('.price', c).textContent, $('.surface', c).textContent].join(' '));
          const ok = !q || txt.includes(q);
          c.hidden = !ok;
          if (ok) n++;
        });
        if (none) none.hidden = n > 0;
      };
      input.addEventListener('input', filter);
      form.addEventListener('submit', e => { e.preventDefault(); filter(); });
      const q = new URLSearchParams(location.search).get('q');
      if (q) { input.value = q; filter(); }
    } else {
      form.addEventListener('submit', e => {
        e.preventDefault();
        const q = input.value.trim();
        location.href = 'index.html' + (q ? '?q=' + encodeURIComponent(q) : '');
      });
    }
  }

  /* 4. Favoris (localStorage) */
  const KEY = 'immo-vide-favoris';
  const getF = () => store.get(KEY, []);
  const setBtn = (b, on) => {
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on);
    b.textContent = on ? '♥ Enregistré' : '♡ Favori';
  };
  document.querySelectorAll('#cards .btn-fav').forEach(btn => {
    const c = btn.closest('.card');
    const contact = $('.btn-contact', c).getAttribute('href');
    const info = {
      id: contact, contact,
      ville: $('h3', c).textContent, prix: $('.price', c).textContent,
      surface: $('.surface', c).textContent,
      image: $('img', c).getAttribute('src'), alt: $('img', c).alt
    };
    setBtn(btn, getF().some(f => f.id === info.id));
    btn.addEventListener('click', () => {
      const list = getF(), i = list.findIndex(f => f.id === info.id);
      if (i > -1) list.splice(i, 1); else list.push(info);
      store.set(KEY, list);
      setBtn(btn, i === -1);
    });
  });

  /* 5. Page favoris : construction sans innerHTML */
  const fc = $('#cards-favoris'), empty = $('#aucun-favori');
  if (fc) {
    const el = (tag, cls, txt) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (txt) n.textContent = txt;
      return n;
    };
    const render = () => {
      const list = getF();
      if (empty) empty.hidden = list.length > 0;
      fc.replaceChildren(...list.map(f => {
        const card = el('article', 'card');
        const img = el('img'); img.src = f.image; img.alt = f.alt; img.loading = 'lazy';
        const act = el('div', 'actions');
        const rm = el('button', 'btn-fav active', 'Retirer'); rm.type = 'button';
        rm.addEventListener('click', () => { store.set(KEY, getF().filter(x => x.id !== f.id)); render(); });
        const ct = el('a', 'btn-contact', 'Contacter');
        ct.href = String(f.contact).startsWith('contact.html') ? f.contact : 'contact.html';
        act.append(rm, ct);
        card.append(img, el('h3', '', f.ville), el('p', 'price', f.prix), el('p', 'surface', f.surface), act);
        return card;
      }));
    };
    render();
  }

  /* 6. Contact : pré-remplissage puis envoi par e-mail ou WhatsApp */
  const bien = $('#bien-selectionne'), msg = $('#message');
  if (bien && msg) {
    const p = new URLSearchParams(location.search);
    const b = p.get('bien'), v = p.get('ville');
    if (b && v) {
      bien.hidden = false;
      bien.textContent = `Vous êtes intéressé(e) par la maison à ${v} (réf : ${b}).`;
      msg.value = `Bonjour, je suis intéressé(e) par la maison à ${v} (réf : ${b}). Merci de me contacter pour plus d'informations.`;
    }
  }
  const cf = $('.contact-form');
  if (cf) cf.addEventListener('submit', e => {
    e.preventDefault();
    const val = id => $('#' + id)?.value.trim() || '';
    const sujet = $('#sujet')?.selectedOptions[0]?.textContent || '';
    const canal = cf.querySelector('input[name="canal"]:checked')?.value || 'email';
    const corps = [`Nom : ${val('nom')}`, `Email : ${val('email')}`, `Téléphone : ${val('telephone')}`,
      `Ville : ${val('ville')}`, `Sujet : ${sujet}`, '', 'Message :', val('message')].join('\n');
    if (canal === 'whatsapp') {
      window.open('https://wa.me/2250564661552?text=' + encodeURIComponent(corps), '_blank', 'noopener');
    } else {
      location.href = `mailto:architect01x@gmail.com?subject=${encodeURIComponent('[immo-vide] ' + (sujet || 'Demande'))}&body=${encodeURIComponent(corps)}`;
    }
  });
});
