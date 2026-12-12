const n = x => Number(x) || 0;
// Samma enheter och avrundning som i 0.5.13.5. Längd och höjd i meter.
function gross(w) {
  return n(w.length) * n(w.height);
}

function net(w) {
  return gross(w) - n(w.windows) - n(w.doors);
}

function roof(r) {
  return n(r.area) / Math.cos(n(r.angle) * Math.PI / 180);
}

function recipeQuantity(r, w) {
  const f = n(r.factor), l = n(w.length), h = n(w.height);
  if (r.basis === 'Stående c/c (mm)')
    return f > 0 ? (Math.ceil(l * 1000 / f) + 1) * (r.unit === 'st' ? 1 : h) : 0;
  if (r.basis === 'Liggande c/c (mm)')
    return f > 0 ? (Math.ceil(h * 1000 / f) + 1) * (r.unit === 'st' ? 1 : l) : 0;
  if (r.basis === 'Vägglängd') return l * f;
  return (r.basis === 'Netto' ? net(w) : gross(w)) * f;
}

function multiOpeningTotals(rows, grossArea) {
  let windows = 0, doors = 0;
  for (const row of rows) {
    const area = Number(row.area);
    if (!Number.isFinite(area) || area <= 0) return null;
    if (row.kind === 'Fönster') windows += area;
    else doors += area;
  }
  return windows + doors < grossArea ? {windows, doors} : null;
}
