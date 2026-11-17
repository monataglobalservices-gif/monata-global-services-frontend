(() => {
  const icons = [
    '<svg viewBox="0 0 24 24"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v6h5M10 13h6M10 17h6"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></svg>',
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
    '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>',
    '<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 11 6-5M9 13l6 5"/></svg>',
    '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="m12 3 8 3v5c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/></svg>',
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  ];
  const arrow = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  let renderCurrent = () => {};
  let switchingToPackages = false;

  const initTopicView = () => {
    const toc = document.querySelector('.topic-nav ol');
    const overview = document.querySelector('.policy-overview');
    const cards = document.querySelector('.overview-topics');
    const sections = [...document.querySelectorAll('.topic-section')];
    if (!toc || !overview || !cards || !sections.length) return;

    cards.replaceChildren();
    const links = [...toc.querySelectorAll('a[href^="#"]')];
    const byId = new Map(sections.map(section => [section.id, section]));
    links.forEach((link, index) => {
      const card = document.createElement('a');
      card.className = 'overview-topic';
      card.href = link.getAttribute('href');
      const title = document.createElement('span');
      title.className = 'topic-card-title';
      title.textContent = link.textContent.trim();
      card.innerHTML = `<span class="topic-icon" aria-hidden="true">${icons[index % icons.length]}</span>`;
      card.append(title, Object.assign(document.createElement('span'), { className: 'topic-arrow', innerHTML: arrow }));
      cards.append(card);
    });

    sections.forEach((section, index) => {
      section.querySelectorAll('.topic-pagination').forEach(nav => nav.remove());
      const pagination = document.createElement('nav');
      pagination.className = 'topic-pagination';
      pagination.setAttribute('aria-label', 'Section navigation');
      const previous = index === 0
        ? '<a href="#overview"><span aria-hidden="true">&lt;-</span> All topics</a>'
        : `<a href="#${sections[index - 1].id}"><span aria-hidden="true">&lt;-</span> Previous topic</a>`;
      const next = index === sections.length - 1
        ? '<a href="#overview">All topics <span aria-hidden="true">-&gt;</span></a>'
        : `<a href="#${sections[index + 1].id}">Next topic <span aria-hidden="true">-&gt;</span></a>`;
      pagination.innerHTML = `${previous}<span class="step-count">${index + 1} of ${sections.length}</span>${next}`;
      section.append(pagination);
    });

    renderCurrent = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const active = byId.get(id);
      document.body.classList.toggle('has-active-topic', Boolean(active));
      sections.forEach(section => section.classList.toggle('is-active', section === active));
      links.forEach(link => {
        if (link.hash === window.location.hash && active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      const page = document.querySelector('h1')?.textContent.trim();
      document.title = active
        ? `${active.querySelector('h3,h4')?.textContent.trim()} | ${page} | Monata Global Services`
        : `${page} | Monata Global Services`;
    };
    renderCurrent();
  };

  const loadPackagesInPlace = async () => {
    if (switchingToPackages || document.querySelector('.legal-hero h1')?.textContent.trim() === 'Our Packages') return;
    switchingToPackages = true;
    try {
      const response = await fetch('/our-packages/index.html');
      if (!response.ok) throw new Error('Could not load the packages guide.');
      const source = await response.text();
      const packageDocument = new DOMParser().parseFromString(source, 'text/html');
      const packageContent = packageDocument.querySelector('.doc');
      const currentContent = document.querySelector('.doc');
      if (!packageContent || !currentContent) throw new Error('The packages guide is incomplete.');
      currentContent.innerHTML = packageContent.innerHTML;
      window.applyLegalLanguage?.();
      document.body.classList.remove('has-active-topic');
      if (window.location.hash !== '#packages') history.replaceState(null, '', `${window.location.pathname}${window.location.search}#packages`);
      initTopicView();
      window.applyLegalLanguage?.();
      renderCurrent();
    } catch (error) {
      console.error(error);
    } finally {
      switchingToPackages = false;
    }
  };

  document.addEventListener('click', event => {
    const link = event.target.closest('.legal-nav a[href="#packages"]');
    if (!link) return;
    event.preventDefault();
    loadPackagesInPlace();
  });

  window.addEventListener('hashchange', () => {
    if (window.location.hash === '#packages') loadPackagesInPlace();
    else renderCurrent();
  });

  if (window.location.hash === '#packages') loadPackagesInPlace();
  else {
    initTopicView();
    window.applyLegalLanguage?.();
  }
})();
