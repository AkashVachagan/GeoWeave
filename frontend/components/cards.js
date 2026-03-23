function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderEntityCards({
  container,
  items,
  singularLabel,
  onCardClick,
  onCardPreview,
  activeId
}) {
  if (!items.length) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>No ${escapeHtml(singularLabel.toLowerCase())} records match the active filters.</h3>
        <p>Try clearing the page search or widening the population, area, or starting-letter filters.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = items
    .map(
      (item, index) => `
        <button
          class="entity-card ${activeId === item._id ? 'is-active' : ''}"
          data-card-id="${item._id}"
          data-card-index="${index}"
          aria-label="Open ${escapeHtml(item._title)}"
        >
          <div class="card-header">
            <div>
              <p class="eyebrow">${escapeHtml(item._eyebrow)}</p>
              <h3>${escapeHtml(item._title)}</h3>
            </div>
            <span class="card-pill">${escapeHtml(item._pill)}</span>
          </div>
          <p class="card-subtitle">${escapeHtml(item._subtitle)}</p>
          <div class="card-stat-grid">
            ${item._cardStats
              .map(
                (stat) => `
                  <div class="card-stat">
                    <span>${escapeHtml(stat.label)}</span>
                    <strong>${escapeHtml(stat.value)}</strong>
                  </div>
                `
              )
              .join('')}
          </div>
        </button>
      `
    )
    .join('');

  container.querySelectorAll('[data-card-id]').forEach((element) => {
    const cardId = Number(element.getAttribute('data-card-id'));
    const item = items.find((entry) => entry._id === cardId);

    element.addEventListener('click', () => onCardClick(item));
    element.addEventListener('mouseenter', () => onCardPreview(item));
    element.addEventListener('focus', () => onCardPreview(item));
  });
}
