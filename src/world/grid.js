// Raster ueber die Gebaeude: findet schnell die Quader in der Naehe eines Punkts.
// So prueft die Physik je Schritt nur wenige Quader statt der ganzen Stadt.
const CELL = 50; // m

export function createGrid(buildings, cell = CELL) {
  const cells = new Map();
  const key = (i, k) => `${i},${k}`;
  for (const b of buildings) {
    for (let i = Math.floor((b.x - b.width / 2) / cell); i <= Math.floor((b.x + b.width / 2) / cell); i++) {
      for (let k = Math.floor((b.z - b.depth / 2) / cell); k <= Math.floor((b.z + b.depth / 2) / cell); k++) {
        if (!cells.has(key(i, k))) cells.set(key(i, k), []);
        cells.get(key(i, k)).push(b);
      }
    }
  }
  // Alle Quader, deren Grundflaeche dem Quadrat (x, z) +- radius nahekommt (eher zu viele als zu wenige)
  return function near(x, z, radius) {
    const found = new Set();
    for (let i = Math.floor((x - radius) / cell); i <= Math.floor((x + radius) / cell); i++) {
      for (let k = Math.floor((z - radius) / cell); k <= Math.floor((z + radius) / cell); k++) {
        for (const b of cells.get(key(i, k)) ?? []) found.add(b);
      }
    }
    return [...found];
  };
}
