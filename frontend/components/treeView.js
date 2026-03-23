function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderNodes(nodes, options) {
  return `
    <ul class="tree-list">
      ${nodes
        .map((node) => {
          const isExpanded = options.expandedNodes.has(node.nodeKey);
          const isSelected = options.selectedNodes.has(node.nodeKey);
          const childMarkup =
            isExpanded && node.hasChildren
              ? renderNodes(options.getChildren(node), options)
              : '';

          return `
            <li class="tree-item ${isSelected ? 'is-selected' : ''}">
              <div class="tree-row">
                ${
                  node.hasChildren
                    ? `<button class="tree-toggle" data-toggle-node="${node.nodeKey}" aria-label="${
                        isExpanded ? 'Collapse' : 'Expand'
                      }">${isExpanded ? '-' : '+'}</button>`
                    : `<span class="tree-spacer"></span>`
                }
                <button class="tree-link" data-node-link="${node.nodeKey}">
                  <span>${escapeHtml(node.label)}</span>
                  <small>${escapeHtml(node.levelLabel)}</small>
                </button>
              </div>
              ${childMarkup}
            </li>
          `;
        })
        .join('')}
    </ul>
  `;
}

export function renderTreeView(container, options) {
  container.innerHTML = renderNodes(options.rootNodes, options);

  container.querySelectorAll('[data-toggle-node]').forEach((button) => {
    button.addEventListener('click', () => {
      options.onToggle(button.getAttribute('data-toggle-node'));
    });
  });

  container.querySelectorAll('[data-node-link]').forEach((button) => {
    button.addEventListener('click', () => {
      const nodeKey = button.getAttribute('data-node-link');
      options.onNavigate(options.findNode(nodeKey));
    });
  });
}
