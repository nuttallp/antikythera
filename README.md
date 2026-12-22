# The Antikythera mechanism, working

A 2,000-year-old Greek computer, rebuilt in code: a simulator, a film, a printable kit, and a piece of evidence that **Earth has lost about 3.5 hours since it was made**.

[![Earth has lost 3.5 hours: watch the 25-second film](cinematic/antikythera_social_thumb.png)](https://nuttallp.github.io/antikythera/)

**[Watch the film and read the finding](https://nuttallp.github.io/antikythera/)** · **[Turn the crank yourself](https://nuttallp.github.io/antikythera/simulator.html)**

Made by Claude Opus 5.6 from a short brief and a lot of iteration. Nothing here has been peer reviewed, and the printed kit has not been built yet. If you find a mistake, please open an issue.

## The finding

The machine's eclipse dial gives an hour for each eclipse. Compare those hours with when the eclipses really happened, assume Earth has always spun as it does today, and the clock they were set to sits in the middle of the Atlantic. Allow for the 3.5 hours Earth has lost since 205 BC, and it lands in the Greek world.

Turned round, a Greek clock needs a slowdown of 3.6 ± 0.6 hours (21 readings, Freeth 2014) or 3.1 ± 0.7 hours (26 readings, Jones 2020). The modern value is about 3.5. A random starting hour would land this close about one time in ten.

[Full method, tests and what could be wrong](docs/discovery.md)

## What is here

Everything is built from one list of 69 gears, [`spec/mechanism.json`](spec/mechanism.json). Nothing is animated by hand: the only input is the crank angle, and every pointer follows through the tooth counts.

| | |
|---|---|
| **Simulator** | [Live](https://nuttallp.github.io/antikythera/simulator.html), or [`dist/antikythera.html`](dist/antikythera.html): one file, works offline. |
| **Film** | [`cinematic/antikythera.mp4`](cinematic/antikythera.mp4). 2 min 58 s, 1080p, picture and sound made entirely by code. [`cinematic/antikythera_social.mp4`](cinematic/antikythera_social.mp4) is a 25-second cut for phones ([`src/social.js`](src/social.js), sky and eclipse in [`src/scenery.js`](src/scenery.js)). |
| **Finding** | [`docs/discovery.md`](docs/discovery.md), with the code in [`research/`](research). |
| **Print kit** | [`docs/assembly.md`](docs/assembly.md) for the build in 27 steps, [`docs/parts.md`](docs/parts.md) for parts and hardware, `cad/out/` for STL, 3MF, STEP and 20 packed build plates. |
| **Checks** | [`docs/verification.md`](docs/verification.md) for astronomy, [`docs/stress.md`](docs/stress.md) for strength. |

![The printed model, exploded](docs/img/exploded_front.jpg)

## The gear ratios

The big wheel **b1** (223 teeth) turns once a year. A 48-tooth crown gear on the crank drives it, so one turn of the crank is 48/223 of a year, or 78.6 days. In each train below, `a/b` means a gear with *a* teeth driving one with *b*, and `+` joins gears on one arbor.

| Pointer | Train from b1 | Result | What it encodes |
|---|---|---|---|
| Moon, mean | 64/38 × 48/24 × 127/32 | 254/19 turns a year | 19 years = 254 trips round the zodiac |
| Moon, true | then 50/50 through a pin and slot, 1.1 mm off centre, riding on e3 (one turn in 8.88 years) | same average, uneven speed | the Moon is fast at perigee, and perigee moves |
| Moon phase | Moon minus Sun, 20/20 crown gear | 235/19 a year | 235 new Moons in 19 years |
| Metonic calendar | 64/38 × 53/96 × 15/53 | 5/19 a year | 235 months on a five-turn spiral |
| Callippic | Metonic × 15/60 × 12/60 | 1/76 a year | four Metonic cycles, less a day |
| Games | Metonic × 57/60 | 1/4 a year, reversed | the Olympiad |
| Saros eclipses | 64/38 × 53/96 × 27/223 × 188/53 × 30/54 | 940/4237 a year | 223 months on a four-turn spiral |
| Exeligmos | Saros × 20/60 × 15/60 | 1/12 of Saros | three Saros: eclipses return to the same hour |
| Lunar nodes | fixed 49 ~ 62 + 64 ~ 48 | −5/93 a year | the eclipse season drifts round in 18.6 years |
| Mercury | fixed 51 ~ 72 + 89 ~ 40 ~ 20 | 1513/480 | 1,513 cycles in 480 years |
| Venus | fixed 51 ~ 44 + 34 ~ 26 ~ 63 | 289/462 | 289 cycles in 462 years: survives in the inscription |
| Sun, true | fixed 56 ~ 52 ~ 56, off-centre pin | 1 a year, uneven | the unequal seasons |
| Mars | fixed 56 ~ 64 + 38 ~ 40 ~ 71, pin and slot, 80 ~ 80 | 133/284 | 133 cycles in 284 years |
| Jupiter | fixed 56 ~ 64 + 45 ~ 40 ~ 43, pin and slot, 65 ~ 65 | 315/344 | 315 cycles in 344 years |
| Saturn | fixed 56 ~ 52 + 61 ~ 40 ~ 68, pin and slot, 86 ~ 86 | 427/442 | 427 cycles in 442 years: survives in the inscription |

Two factors do most of the work. **127** is half of 254, the Moon's trips in 19 years. **223** is the months in a Saros. Both are prime, so neither can be built from smaller gears. The big odd wheels in the bronze give the machine's purpose away.

Planet ratios are turns of the epicycle gear per year, measured against the wheel that carries it. The fixed gears never turn: the carrying wheel rolls the others around them.

## How well it works

Measured against a modern ephemeris that the machine never sees ([full report](docs/verification.md)):

- Every ratio above is exact, and every tooth stays in mesh over 100 simulated years.
- Eclipses, 205 to 187 BC: all 29 umbral lunar eclipses fall in a marked month, and 37 of the 38 marked lunar months had an eclipse of some kind. The model reproduces all 18 glyphs that survive on the bronze.
- Pointer error over 19 years, rms: Sun 0.3°, Moon 1.2°, Venus 1.6°, Jupiter 3.7°, Mercury 4.3°, Saturn 5.0°, **Mars 9.9°, at worst 33°**. The Mars error is real history. One circle on another cannot follow Mars, and neither could the original.

## What is evidence and what is not

- **From the bronze:** about 30 surviving gears, most of the back half, the spirals, the eclipse glyphs, the pin and slot, and 462 and 442 years for Venus and Saturn.
- **Reconstruction by others:** the whole front planetary display follows Freeth et al. (2021). It fits the inscriptions and the surviving pillars, but almost none of its gears survive. Tooth counts for damaged gears follow Freeth et al. (2006, 2008).
- **My choices:** layer spacing and the layout of arbors on the Circular Plate, the start month and leap-month pattern of the calendar, the slim date ring with a pointer, and the starting positions of the planets. The date the dials start from, 27 April 205 BC, follows Carman & Evans and Freeth (2014).
- **Changed for printing:** twice the original size, 20° involute teeth instead of triangular ones, steel rods, screws, tubes and collars. The wooden case is not included.

**The printed kit has not been built yet.** Collisions, order of assembly, screwdriver access and strength were all checked by calculation. The weakest teeth (Mars, 38 and 40) have a safety factor of 1.7 to 1.8, from two separate solvers, when the slip clutch is set as described.

## Run, rebuild, check

```sh
npm install
npm test               # tooth ratios, meshing, sky, eclipses, calendars
npm run build          # dist/antikythera.html
npm run film           # frames and score to cinematic/antikythera.mp4 (needs Chrome and ffmpeg)
npm run social         # the 25-second cut for phones
npm run research       # the discovery, every number and check

python3 -m venv .venv && .venv/bin/pip install -r cad/requirements.txt
npm run cad            # poses, STL, 3MF, plates, STEP, parts list
npm run cad:check      # collisions through the motion, build order, screwdriver access, stress
```

`spec/build_spec.py` writes the gear list, `src/kinematics.js` solves it, `src/film.js` directs the film and `cad/parts.py` cuts the parts.

## Licence

Code: [MIT](LICENSE). Film, CAD files, pictures and text: [CC BY 4.0](LICENSE-MEDIA). Built with three.js and astronomy-engine; the globe's coastlines are numbers simplified from Natural Earth, in the public domain ([notices](NOTICE.md)).

## Sources

- T. Freeth et al., "A Model of the Cosmos in the ancient Greek Antikythera Mechanism", *Scientific Reports* 11, 5821 (2021)
- A. Jones, "The Epoch Dates of the Antikythera Mechanism", *ISAW Papers* 17 (2020)
- T. Freeth, "Eclipse Prediction on the Ancient Greek Astronomical Calculating Machine Known as the Antikythera Mechanism", *PLoS ONE* 9, e103275 (2014)
- C. Carman & J. Evans, "On the epoch of the Antikythera mechanism and its eclipse predictor", *Archive for History of Exact Sciences* 68 (2014)
- F. R. Stephenson, L. V. Morrison & C. Y. Hohenkerk, "Measurement of the Earth's rotation: 720 BC to AD 2015", *Proceedings of the Royal Society A* 472 (2016)
- T. Freeth & A. Jones, "The Cosmos in the Antikythera Mechanism", *ISAW Papers* 4 (2012)
- T. Freeth et al., "Calendars with Olympiad display and eclipse prediction on the Antikythera Mechanism", *Nature* 454 (2008)
- T. Freeth et al., "Decoding the ancient Greek astronomical calculator known as the Antikythera Mechanism", *Nature* 444 (2006)
- D. de Solla Price, *Gears from the Greeks* (1974)
