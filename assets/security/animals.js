const SPECIES_EMOJI = { Dog: '🐕', Cat: '🐈' };

  function statusClass(status) {
    return 'status-' + status.toLowerCase();
  }

  function ctaLabel(status) {
    if (status === 'Available') return 'Enquire about adopting →';
    if (status === 'Fostered')  return 'Currently fostered';
    return 'Already adopted';
  }

  function element(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = String(text ?? '');
    return node;
  }
  function safeText(value) { return typeof value === 'string' ? value : ''; }
  function renderCards(animals) {
    const grid = document.getElementById('animalGrid');
    grid.replaceChildren();
    if (!animals.length) {
      grid.append(element('p', 'no-results', 'No animals match that filter right now — check back soon.'));
      return;
    }
    for (const a of animals) {
      const species = safeText(a.species);
      const status = ['Available', 'Fostered', 'Adopted'].includes(a.status) ? a.status : 'Unknown';
      const name = safeText(a.name);
      const placeholderClass = species === 'Cat' ? 'cat-placeholder' : 'dog-placeholder';
      const imageUrl = safePhotoURL(a.photo);
      const card = element('div', 'animal-card');
      const photo = element('div', 'animal-photo' + (imageUrl ? '' : ' ' + placeholderClass));
      if (imageUrl) {
        const image = element('img');
        image.src = imageUrl; image.alt = name;
        photo.append(image);
      } else { photo.append(element('span', 'animal-photo-emoji', SPECIES_EMOJI[species] || '🐾')); }
      photo.append(element('span', 'animal-status ' + statusClass(status), status));
      const body = element('div', 'animal-body');
      body.append(element('div', 'animal-meta', [species, a.breed, a.age, a.sex].map(safeText).join(' · ')),
        element('div', 'animal-name', name), element('div', 'animal-desc', safeText(a.desc)));
      const tags = Array.isArray(a.tags) ? a.tags.filter(t => typeof t === 'string') : [];
      if (tags.length) {
        const tagBlock = element('div', 'animal-tags');
        tags.forEach(tag => tagBlock.append(element('span', 'animal-tag', tag)));
        body.append(tagBlock);
      }
      const ctaClass = status === 'Fostered' ? 'fostered' : status === 'Adopted' ? 'adopted' : '';
      const cta = element('a', 'animal-cta ' + ctaClass, status === 'Unknown' ? 'Contact us about this animal' : ctaLabel(status));
      cta.href = 'index.html#contact';
      body.append(cta); card.append(photo, body); grid.append(card);
    }
  }

  let allAnimals = [];
  let activeFilter = 'all';

  function applyFilter(filter) {
    activeFilter = filter;
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.filter === filter);
    });
    const filtered = allAnimals.filter(a => {
      if (filter === 'all')       return true;
      if (filter === 'dog')       return a.species === 'Dog';
      if (filter === 'cat')       return a.species === 'Cat';
      if (filter === 'available') return a.status === 'Available';
      return true;
    });
    renderCards(filtered);
  }

  document.getElementById('filterBar').addEventListener('click', e => {
    if (e.target.classList.contains('filter-btn')) {
      applyFilter(e.target.dataset.filter);
    }
  });

  fetch('animals.json')
    .then(r => { if (!r.ok) throw new Error('Animals unavailable'); return r.json(); })
    .then(data => {
      if (!Array.isArray(data)) throw new Error('Invalid animal list');
      allAnimals = data.filter(a => a && typeof a === 'object' && typeof a.name === 'string');
      applyFilter('all');
    })
    .catch(() => {
      document.getElementById('animalGrid').replaceChildren(element('p', 'no-results', 'Could not load animals. Please try again later.'));
    });
