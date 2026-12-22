# The machine that recorded the Earth slowing down

**In one line:** the eclipse hours engraved on the Antikythera mechanism only make sense for a Greek clock if the Earth used to spin faster. Read that way, the bronze says the Earth has fallen about **3 to 3.5 hours** behind since 205 BC: 3.6 ± 0.6 from one published set of readings, 3.1 ± 0.7 from a newer and fuller one. Modern measurements say about **3.5**.

![The engraved hours average 31 degrees west with no slowdown, and 22 degrees east with it](img/earth_spin.png)

This is a new calculation on published readings. The calculation, the code and this page were made by an AI model, Claude Opus 5.6, working for the owner of this repository. No specialist has checked it and it has not been peer reviewed. A literature search found no earlier publication of it, which is not proof that none exists. Corrections are welcome: please open an issue.

## The idea

There are two clocks in the sky.

- **The orbit clock.** Eclipses happen when the Moon, Earth and Sun line up. Orbits run very evenly, so we can calculate the moment of an eclipse in 200 BC to within minutes.
- **The spin clock.** Noon happens when your part of the Earth faces the Sun. Local time is kept by the Earth's rotation.

Tides brake the Earth, so its spin clock is running down. A day in 205 BC was about 1/30 of a second shorter than today. That sounds like nothing, but over 800,000 days it adds up to hours.

The eclipse dial on the back of the mechanism marks the months when an eclipse is due, and beside each one it gives **an hour**. Tony Freeth's 2014 list has 21 hours that can still be read. Alexander Jones's 2020 list has 26, some from later scans. They are spin-clock readings from 2,200 years ago, and we can calculate the orbit-clock time of the same eclipses.

## The calculation

For each eclipse, subtract the calculated time of the full or new Moon from the engraved hour. The average difference depends on two things only: where the clock was, and how far the Earth has slipped since.

    engraved hour − calculated hour = longitude ÷ 15 − slowdown

**Assume no slowdown** and the average, over Freeth's 21, is −2.05 hours. That puts the clock at 31° west, in the Atlantic. Nobody there was building gearwork.

**Assume the clock was Greek**, anywhere from Syracuse (15° E) to Alexandria (30° E), and the slowdown has to be 3.55 hours, with a standard error of 0.64. Jones's 26 give 3.06 ± 0.67, and with no slowdown they point to 23° west, also in the Atlantic.

[Stephenson, Morrison & Hohenkerk (2016)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5247521/) measured the slowdown from Babylonian, Chinese, Greek and Arab eclipse records. Their curve gives about 3.6 hours for this date, and the tables used by eclipse catalogues give about 3.5. Their 11 Greek timings start around 200 BC, and the paper's main text never mentions the mechanism.

Freeth's readings match to within a few minutes. That is luck: the error bar is 38 minutes, or about 10° of longitude. So "Greece" here means the Greek world, not a city.

## Trying to break it

| Test | Slowdown |
|---|---|
| Freeth's 21 readings, middle of the hour | 3.55 ± 0.64 h |
| Jones's 26 readings, middle of the hour | 3.06 ± 0.67 |
| Jones's readings, end of the hour | 2.56 ± 0.67 |
| Jones's readings without the four he suspects are ancient slips | 4.18 ± 0.45 |
| Freeth's, but "sixth hour" means its end, not its middle | 3.05 |
| Hours stretch with the season, as on a sundial | 3.52 |
| Carman & Evans's 18 readings, their own convention | 3.29 ± 0.62 |
| Same readings, middle of the hour | 3.79 |
| Lunar eclipses only | 2.79 ± 0.71 |
| Solar eclipses only | 4.39 ± 1.08 |
| Leave out any one eclipse | 3.26 to 3.81 |
| Resample the eclipses 200,000 times | 2.22 to 4.86 (95%); never zero |

The rows below the first four use Freeth's readings unless they say otherwise. Every choice lands between 2.6 and 4.4 hours.

**Is it circular?** The dial's start date, 205 BC, comes from earlier work that already knew about the slowdown. So I also let the start be any of the 77 months between 250 and 60 BC that fit the surviving eclipse marks, and let the slowdown be anything from −2 to 8 hours. The hours alone choose 205 BC with 99% of the weight, and give 3.55 hours (95% range 1.95 to 5.05). A slowdown under one hour gets 0.7%. Jones's readings also choose 205 BC, with 99%, and give 3.05 hours (1.50 to 4.75).

**Is the Moon formula right?** It agrees with the eclipse catalogue to 2 minutes on average, and 13 at worst. The library I tried first was half an hour out, and this check caught it.

## What could still be wrong

1. **The hours were calculated, not observed.** Most of these eclipses were not visible from Greece. The makers worked the hours out from a theory, so this only works if that theory was set going from at least one eclipse timed on a real clock. Carman & Evans think it was. If the starting hour was arbitrary, it would still land this close about one time in ten by chance.
2. **The place is assumed.** A Babylonian clock (44° E) would give 5.0 hours. The machine's month names are Greek, which is why I use the Greek world.
3. **The hours are rough.** Single values scatter by about 3 hours. Only the average is useful.
4. **Allow a slowdown over 8 hours, or a speed-up**, and start dates 18 years either side fit as well. Neither is physically reasonable.

So this is a crude, independent confirmation. It does not improve on the modern value.

## What was known, and what is new

- [Carman & Evans (2014)](http://hdl.handle.net/11336/98820) compared the engraved hours with real eclipses. They **put in** the known slowdown and solved for the place, which came out in the Aegean, 25° E ± 9°.
- [Freeth (2014)](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0103275) reread the hours, also put in the known slowdown, and found his model's times fit a Greek location.
- [Jones (2020)](http://dlib.nyu.edu/awdl/isaw/isaw-papers/17/) compared a fuller set of hours with modern times, again with the slowdown already included, to test the 205 BC date. He also argues that the hours were poorly computed and never meant to be checked against the sky, which is a fair warning about how much weight they can bear.
- **New here, as far as I can find:** running it backwards. Put in the place, and the machine itself measures the slowdown. I also removed the dependence on the assumed start date.

I read these papers in full text, searched for the mechanism together with the Earth's rotation, ΔT and length of day, and found nothing. I could not get full text for everything, including Evans & Carman's 2014 chapter "Mechanical Astronomy".

## Two smaller findings

**The fix for its worst flaw was already inside it.** The planet pointers drift because planets speed up and slow down along their orbits, and the machine leaves that out. The Moon has the same problem, and the machine solves it with a pin in a slot on an axle 1.1 mm off centre. Copy that exact part into Saturn's gear train and Saturn's typical error falls from 5.1° to 0.8°, over a century of dates it was never tuned on. Jupiter's and Mars's errors halve. It works because the orbits of Saturn and the Moon happen to be almost equally stretched. The error itself was well known; I have not found this fix published. It rests on the reconstructed planet gears, and I have not designed the extra gears to drive it.

**It takes 3,275,451,690,070,560 years to repeat.** Every pointer turns by an exact fraction, so there is an exact moment when all of them return to the start together: about 240,000 times the age of the universe. This also depends on the reconstructed planet gears. Using only functions whose gears survive, it is 50,844 years.

I tested other ideas and dropped them. One was a month-long rhythm in the spacing of the calendar ring's holes. It looked exciting, and it was noise (p = 0.46).

## Run it yourself

```sh
node research/earth_spin.mjs   # every number above; no packages or network needed
node research/figure.mjs       # the figure
node research/spare_part.mjs   # the Saturn fix (needs npm install)
node research/repeat.mjs       # the repeat period
```
