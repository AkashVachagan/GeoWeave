function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderDataTable({
  container,
  columns,
  rows,
  sortState,
  pagination,
  onSort,
  onPageChange,
  onRowClick
}) {
  const totalPages = Math.max(1, Math.ceil(rows.length / pagination.pageSize));
  const currentPage = Math.min(pagination.page, totalPages);
  const startIndex = (currentPage - 1) * pagination.pageSize;
  const endIndex = startIndex + pagination.pageSize;
  const paginatedRows = rows.slice(startIndex, endIndex);

  container.innerHTML = `
    <div class="table-toolbar">
      <div>
        <p class="eyebrow">Smart Table</p>
        <h3>${rows.length} filtered record${rows.length === 1 ? '' : 's'}</h3>
      </div>
      <p class="table-summary">
        Showing ${rows.length ? startIndex + 1 : 0}-${Math.min(endIndex, rows.length)} of ${rows.length}
      </p>
    </div>

    <div class="table-scroll">
      <table class="data-table">
        <thead>
          <tr>
            ${columns
              .map((column) => {
                const isActive = sortState.key === column.key;
                const direction = isActive ? sortState.direction : 'none';
                const indicator = direction === 'asc' ? 'ASC' : direction === 'desc' ? 'DESC' : 'SORT';
                return `
                  <th scope="col">
                    <button class="sort-button" data-sort-key="${column.key}">
                      ${escapeHtml(column.label)} <span>${indicator}</span>
                    </button>
                  </th>
                `;
              })
              .join('')}
          </tr>
        </thead>
        <tbody>
          ${
            paginatedRows.length
              ? paginatedRows
                  .map(
                    (row) => `
                      <tr data-row-id="${row._id}" tabindex="0">
                        ${columns
                          .map((column) => `<td>${escapeHtml(column.render(row))}</td>`)
                          .join('')}
                      </tr>
                    `
                  )
                  .join('')
              : `
                <tr>
                  <td colspan="${columns.length}">
                    <div class="empty-state compact">
                      <h3>No rows to display.</h3>
                      <p>Try resetting the page filters or clearing the page search.</p>
                    </div>
                  </td>
                </tr>
              `
          }
        </tbody>
      </table>
    </div>

    <div class="pagination">
      <button class="secondary-button" data-page="prev" ${currentPage === 1 ? 'disabled' : ''}>Previous</button>
      <span>Page ${currentPage} of ${totalPages}</span>
      <button class="secondary-button" data-page="next" ${currentPage === totalPages ? 'disabled' : ''}>Next</button>
    </div>
  `;

  container.querySelectorAll('[data-sort-key]').forEach((button) => {
    button.addEventListener('click', () => onSort(button.getAttribute('data-sort-key')));
  });

  container.querySelectorAll('[data-row-id]').forEach((rowElement) => {
    const rowId = Number(rowElement.getAttribute('data-row-id'));
    const row = rows.find((entry) => entry._id === rowId);
    const activate = () => onRowClick(row);
    rowElement.addEventListener('click', activate);
    rowElement.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        activate();
      }
    });
  });

  container.querySelector('[data-page="prev"]')?.addEventListener('click', () => {
    onPageChange(Math.max(1, currentPage - 1));
  });
  container.querySelector('[data-page="next"]')?.addEventListener('click', () => {
    onPageChange(Math.min(totalPages, currentPage + 1));
  });

  return {
    totalPages,
    currentPage
  };
}
