// How long before every pointer returns to its starting place at the same moment?      node research/repeat.mjs
// Each pointer turns p/q times a year exactly, because it is a ratio of tooth counts, so the answer is the lowest common multiple of the q's.
const gcd = (a, b) => b ? gcd(b, a % b) : a, lcm = a => a.reduce((x, y) => x / gcd(x, y) * y, 1n);
const Q = { Sun: 1n, 'Moon, mean': 19n, 'Moon, apse line': 4237n, 'Lunar nodes': 93n, Mercury: 480n, Venus: 462n, Mars: 284n, Jupiter: 344n, Saturn: 442n, Metonic: 19n, Callippic: 76n, Games: 4n, Saros: 4237n, Exeligmos: 12711n };
const all = lcm(Object.values(Q)), bronze = lcm(['Sun', 'Moon, mean', 'Moon, apse line', 'Metonic', 'Callippic', 'Games', 'Saros', 'Exeligmos'].map(k => Q[k]));
console.log(`whole reconstruction: ${all.toLocaleString('en')} years, ${(Number(all) / 13.8e9).toFixed(0)} times the age of the universe`); console.log(`functions whose gears survive: ${bronze.toLocaleString('en')} years`);
