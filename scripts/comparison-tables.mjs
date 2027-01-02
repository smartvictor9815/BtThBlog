// Add the column title at build time so narrow screens can use the same MDX table.
export default function comparisonTables() {
  const text = node => node.value ?? node.children?.map(text).join('') ?? '';
  const children = (node, name) => node?.children?.filter(child => child.tagName === name) ?? [];
  function visit(node) {
    if (node.tagName === 'table') {
      const head = children(node, 'thead')[0];
      const labels = children(children(head, 'tr')[0], 'th').map(text);
      if (labels.length < 3) return;
      node.properties.className = ['comparison'];
      for (const row of children(children(node, 'tbody')[0], 'tr')) {
        children(row, 'td').forEach((cell, i) => { cell.properties['data-column'] = labels[i]; });
      }
    }
    node.children?.forEach(visit);
  }
  return visit;
}
