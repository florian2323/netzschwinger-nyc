// Die vier Inselenden (Tasks 75-78): Zielpunkte wie in scripts/island-ends.mjs, als Ziele fuer die Bots.
import { toLocal } from '../../scripts/osm-geo.mjs';

export const RADIUS = 150; // m waagerecht, wie scripts/island-ends.mjs
// y nur fuer die Bewertung (Hoehe halten)
export const ENDS = [{ id: 'ost', lat: 40.7487, lon: -73.9680 }, { id: 'west', lat: 40.7625, lon: -74.0020 },
  { id: 'sued', lat: 40.7033, lon: -74.0170 },
  // Nord: Zwischenziele (x, z) westlich um den Central Park, entlang eines Wegs mit Masten (einzige Luecke 200 m bei z = -14300)
  // Die letzten Meter tragen die freien Masten (parkPoles, Task 79); seit Task 156 am Ende ueber die Masten oestlich (-1430, -14700)
  { id: 'nord', lat: 40.8770, lon: -73.9262, via: [[-450, -550], [-700, -1150], [-700, -1750], [-750, -2350], [-750, -2950],
    [-750, -3550], [-750, -4150], [-750, -4750], [-800, -5350], [-800, -5950], [-800, -6550], [-800, -7150], [-700, -7750],
    [-300, -8250], [-150, -8850], [-600, -9200], [-1100, -9700], [-1600, -10200], [-1700, -10800], [-1800, -11400],
    [-1350, -12000], [-1400, -12700], [-1630, -12950], [-1630, -13250], [-1500, -13800], [-1500, -14400], [-1430, -14700], [-1750, -14750], [-2100, -14800]] }];

export const targetOf = (end) => ({ ...toLocal(end.lat, end.lon), y: 60, name: end.id, radius: RADIUS });
export const stopsOf = (end) => [...(end.via ?? []).map(([x, z]) => ({ x, z, y: 60, name: `${end.id} (${x}, ${z})`, radius: RADIUS })), targetOf(end)];
