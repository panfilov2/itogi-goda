(() => {
  'use strict';
  const data = window.RECAP_DATA;
  const main = document.querySelector('#recap');
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  main.replaceChildren();
  const cards = data.cards.map((card, index) => {
    const section = el('section', `card ${card.theme} ${card.type}`);
    section.id = card.id;
    section.tabIndex = -1;
    section.setAttribute('aria-labelledby', `${card.id}-title`);
    const top = el('div', 'card-top');
    top.append(el('span', 'eyebrow', card.eyebrow), el('span', 'card-number', `${String(index + 1).padStart(2, '0')} / ${data.cards.length}`));
    const content = el('div', 'card-content');
    const title = el(index === 0 ? 'h1' : 'h2', '', card.title);
    title.id = `${card.id}-title`;
    content.append(title);
    if (card.type === 'cover') content.append(el('p', 'period', data.period));
    content.append(el('p', 'accent', card.accent));
    if (card.metricLabel) content.append(el('p', 'metric-label', card.metricLabel));
    if (card.secondary) content.append(el('p', 'secondary', card.secondary));
    content.append(el('p', 'body', card.body));
    if (card.quote) {
      const figure = el('figure', 'quote');
      figure.append(el('blockquote', '', card.quote), el('figcaption', '', `${card.quoteAuthor} · ${card.quoteDate}`));
      content.append(figure);
    }
    const footer = el('div', 'card-footer');
    if (card.type === 'cover' || card.type === 'end') {
      const link = el('a', 'read-on', card.type === 'cover' ? 'Листаем ↓' : 'Ещё раз с начала ↗');
      link.href = card.type === 'cover' ? '#together' : '#hello';
      footer.append(link);
    } else footer.append(el('span', 'footer-label', 'РЕЦИФРА / НАШ ГОД В ЧАТЕ'));
    section.append(top, content, footer);
    main.append(section);
    return section;
  });
  let current = 0;
  const previous = document.querySelector('#previous');
  const next = document.querySelector('#next');
  const update = () => {
    current = cards.reduce((best, card, i) => Math.abs(card.getBoundingClientRect().top - 76) < Math.abs(cards[best].getBoundingClientRect().top - 76) ? i : best, 0);
    document.querySelector('#position').textContent = `${String(current + 1).padStart(2, '0')} / ${cards.length}`;
    previous.disabled = current === 0;
    next.disabled = current === cards.length - 1;
  };
  const move = offset => {
    current = Math.max(0, Math.min(cards.length - 1, current + offset));
    cards[current].focus({ preventScroll: true });
    cards[current].scrollIntoView({ block: 'start' });
    document.querySelector('#position').textContent = `${String(current + 1).padStart(2, '0')} / ${cards.length}`;
    previous.disabled = current === 0;
    next.disabled = current === cards.length - 1;
  };
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || /INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|A/.test(event.target.tagName)) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      move(event.key === 'ArrowDown' ? 1 : -1);
    }
  });
  let scheduled = false;
  window.addEventListener('scroll', () => {
    if (!scheduled) requestAnimationFrame(() => { update(); scheduled = false; });
    scheduled = true;
  }, { passive: true });
  if (location.hash) cards.find(card => `#${card.id}` === location.hash)?.scrollIntoView();
  update();
})();
