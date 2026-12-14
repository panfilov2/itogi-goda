const main = document.querySelector('#recap');
const about = document.querySelector('#about');
document.querySelector('#about-open').addEventListener('click', () => about.showModal());
document.querySelector('#about-close').addEventListener('click', () => about.close());
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
try {
  const response = await fetch('/cards.json');
  if (!response.ok) throw new Error('cards');
  const data = await response.json();
  document.querySelector('#coverage').textContent = data.coverage;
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
    if (card.type === 'cover') content.append(el('p', 'period', `${data.period} · UTC+5`));
    content.append(el('p', 'accent', card.accent));
    if (card.metricLabel) content.append(el('p', 'metric-label', card.metricLabel));
    if (card.secondary) content.append(el('p', 'secondary', card.secondary));
    if (card.months) {
      const chart = el('div', 'chart');
      chart.setAttribute('role', 'img');
      const labels = ['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя'];
      chart.setAttribute('aria-label', card.months.map((n, i) => `${labels[i]}: ${n}`).join(', '));
      card.months.forEach((value, i) => {
        const column = el('div', `column${i === 1 ? ' peak' : ''}`);
        column.setAttribute('aria-hidden', 'true');
        const bar = el('div', 'bar');
        bar.style.height = `${value / 389 * 100}%`;
        bar.title = `${labels[i]}: ${value}`;
        column.append(bar, el('span', '', labels[i]));
        chart.append(column);
      });
      content.append(chart);
    }
    content.append(el('p', 'body', card.body));
    if (card.quote) {
      const figure = el('figure', 'quote');
      figure.append(el('blockquote', '', card.quote), el('figcaption', '', `${card.quoteAuthor} · ${card.quoteDate}`));
      content.append(figure);
    }
    const footer = el('div', 'card-footer');
    footer.append(el('p', 'note', card.note));
    if (card.sources.length) {
      const details = el('details');
      details.append(el('summary', '', 'Контекст и источники'));
      const list = el('ul');
      for (const source of card.sourceLabels) list.append(el('li', '', source));
      details.append(list);
      footer.append(details);
    }
    if (card.type === 'cover') footer.append(el('p', 'coverage', data.coverage), el('a', 'read-on', 'Листаем ↓'));
    if (card.type === 'cover') footer.querySelector('a').href = `#${data.cards[1].id}`;
    if (card.type === 'end') {
      const restart = el('a', 'read-on', 'Ещё раз с начала ↗');
      restart.href = '#hello';
      footer.append(restart);
    }
    section.append(top, content, footer);
    main.append(section);
    return section;
  });
  let current = 0;
  const previous = document.querySelector('#previous');
  const next = document.querySelector('#next');
  const update = () => {
    current = cards.reduce((best, card, i) => Math.abs(card.getBoundingClientRect().top - 70) < Math.abs(cards[best].getBoundingClientRect().top - 70) ? i : best, 0);
    document.querySelector('#position').textContent = `${String(current + 1).padStart(2, '0')} / ${cards.length}`;
    previous.disabled = current === 0;
    next.disabled = current === cards.length - 1;
  };
  const move = offset => {
    const card = cards[Math.max(0, Math.min(cards.length - 1, current + offset))];
    card.focus({ preventScroll: true });
    card.scrollIntoView({ block: 'start' });
    update();
  };
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  document.addEventListener('keydown', event => {
    if (about.open || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || /INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|A/.test(event.target.tagName)) return;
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
} catch {
  main.replaceChildren(el('p', 'loading', 'Не удалось загрузить истории. Запустите npm start и откройте http://127.0.0.1:4173. Затем обновите страницу.'));
}
