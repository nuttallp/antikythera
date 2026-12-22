# Building the printed model

A working copy at twice the size of the original: 232 mm wide, 440 mm tall at the back plate, 69 gears, 111 different parts.

> **Read this first.** Nobody has printed this yet. Fit, build order and strength were checked by calculation: no collisions in 160 positions through the machine's motion, a clear path in for every part at every step, room for a screwdriver at every screw, and finite-element stress on the joints ([stress.md](stress.md)). Print the fit test below before you commit two kilograms of plastic.

| | |
|---|---|
| ![Exploded, front](img/exploded_front.jpg) | ![Exploded, back](img/exploded_back.jpg) |
| ![Front](img/assembled_front.jpg) | ![Back](img/assembled_back.jpg) |

## What you need

- A printer with a bed of at least 235 × 235 mm, and about 2.2 kg of PETG. Three colours look good: frame, bronze, steel.
- Steel rod: 0.5 m of 5 mm and 0.1 m of 3 mm, plus saw cuts.
- M3 countersunk screws: 37 × 12 mm, 10 × 8 mm, 4 × 6 mm. Two 1.5 mm brass nails.
- CA glue, dry lubricant (PTFE or silicone), a fine marker, a 5 mm and a 3 mm drill bit for cleaning holes.

The [parts list](parts.md) has every part, rod length and build plate.

## Printing

| Setting | Value |
|---|---|
| Material | PETG. PLA works but creeps under the friction-fit rings. |
| Nozzle, layer | 0.4 mm, 0.2 mm. Use 0.12 mm for the crown gears A01 and D11. |
| Walls, infill | As listed for each part: 4 to 6 walls, 40% or 100% |
| Supports | None. The largest unsupported areas are short bridges over engraved grooves. |
| Brim | 5 mm on B01, C05 and Q01, which are 225 mm across |
| Elephant's foot | Turn compensation on (about 0.2 mm). The gears also have a 0.2 mm relief on the bed side. |

### Clearances built into the parts

| Joint | Clearance |
|---|---|
| Gear on a 5 mm rod, tube in tube, arbor in a bearing | 0.20 mm on the radius |
| Gear teeth | 0.25 mm of backlash per mesh |
| Square arbor (6 mm) in its socket | 0.12 mm per side, then glue |
| Hexagon joints | 0.10 mm per side, then glue |
| Pin in slot | 3.0 mm pin in a 3.3 mm slot |
| Rods in plates | push fit, then glue |
| Dial rings on their tubes | light friction, so they can be turned by hand |

### Fit test

Print C10, C11, C04, C07, R02 and one collar E07. Then check three things:

1. C10 slides on R02 by hand without rocking.
2. A 5 mm rod spins freely in C01's bore, and E07 presses onto the rod.
3. C04 and C07 laid flat 50 mm apart, centre to centre, turn together without binding.

If they bind, set your slicer's horizontal expansion to −0.05 mm and try again. Do not scale the parts.

## Timing dots

Each gear has small dots near its teeth, on both faces. Where two gears meet, **the single dot on one goes between the pair of dots on the other**. With every dot matched, the machine stands at the New Moon of 27 April 205 BC.

- Before you start, fill the dots with paint and carry each one up to the tooth tips with a fine marker. Some meshes are easier to see from the edge.
- A gear between two others has one set of dots for each neighbour. Use the ones that face each other.
- Keep B01 still from step 3 to step 24. A strip of tape to the Main Plate is enough. Take the tape off only for the turning tests, then return to the dots.

**Turning test.** After every gear you add, move it by hand through its backlash. It should click freely. If it does not, stop and find out why. This matters most in the back: those trains gear down by up to 76 times, and the slipping crank cannot protect them.

**Collars.** Thirteen gears are held on their rods by a flush collar E07, pressed into the recess in the gear with one drop of glue on the *rod end only*. The Mars slot gear Q23 takes the narrower E09.

## Steps

"Front" is the zodiac side, "rear" is the spiral side. New parts are orange.

### 1. Prepare the Main Plate
![](img/step_01.jpg)
![](img/step_01b.jpg)

Glue the four pads F09 into the shallow pockets on the front of F01. Screw on the four front columns F03 (from the rear) and the four rear columns F04 (from the front), all M3 × 12. The front columns double as legs: with the plate on blocks at least 50 mm high, the machine can stand on them while you work on the back. Glue in four rods from the rear: 65.5 mm in the top boss, 24.8 mm in the other boss, and 14.8 mm in the two plain holes. They end flush with the front face.

### 2. Build up the main drive wheel
![](img/step_02.jpg)

On the bench, glue three rods into B01: the 22.4 mm rod at lower right in the picture, the 40 mm rods in the other two holes. Screw on four long pillars B03 and four short pillars B04 from the rear (M3 × 12). The screw heads must sit below the surface, because this face runs on the pads.

### 3. Mount the main drive wheel
![](img/step_03.jpg)

Lay B01 on the front of the Main Plate. Push the tube of B02 through from the rear and glue its hexagon into B01. Keep glue off the round part. The wheel should turn freely on its pads.

### 4. Fit the bridge
![](img/step_04.jpg)

Pass the spindle of F02 through B02 from the rear and screw its three feet on from the front (M3 × 12), turning the main wheel to bring a window over each screw. The spindle never turns. B02 must still spin around it.

### 5. Assemble the crank
![](img/step_05.jpg)

Glue the crown gear A01 to the arbor A02, pass the arbor through the bracket A03, and push on the handle A04. Put an M3 × 12 screw through the clamp but leave it loose.

### 6. Fit the crank
![](img/step_06.jpg)

Slide the unit in from the side until the crown gear meets the rim of B01, and screw the bracket on from the rear (M3 × 8, two). Tighten the clamp until the handle just turns the big wheel. This clamp is the safety clutch: at about 80 N·mm, or 180 g pulling at the handle, it should slip. One turn of the crank moves the machine 78.6 days.

### 7. First back gears
![](img/step_07.jpg)

From the rear, in this order: C01, C12, then C11 glued to the long Moon arbor R01, then C10 glued to R02. R01 runs right through the spindle to the front. Match the dots of C01 and C12 with B02, and of C10 with C11. Add collars to C01 and C12.

### 8. Moon train and calendar wheel
![](img/step_08.jpg)

C13 on the long rod (dots to C12), then C02 (dots to C01) with its collar, then C03 (dots to C02). C03 turns freely on R02.

### 9. The great lunar table
![](img/step_09.jpg)

On the bench, glue the eccentric stud C06 into C05, then the 18.6 mm rod into C06. The gears of C18 reach over both sides of C05's rim, so **lower C05 and C18 together**. C05 runs on the tube of C03 and meets the 27-tooth wheel of C13. C18 has no rod yet: hold it with a scrap of rod until the back plate goes on.

### 10. The lunar pin and slot
![](img/step_10.jpg)

This is the part that makes the Moon speed up and slow down.

1. Glue C04 to the hexagon of C03.
2. Glue the 8.6 mm pin into C07, then put C07 on the round journal of C06.
3. Glue C09 to the square of R02.
4. Put C08 on the 18.6 mm rod with the pin in its slot, and add a collar.

C07 and C08 turn about centres 2.2 mm apart. Rock C04 and watch C08 follow unevenly.

### 11. Calendar and eclipse trains
![](img/step_11.jpg)

First glue the square arbors into their wheels: R03 in C14, R04 in C17, R05 in C16, R06 in C19, R07 in C21. Then place them from the rear in this order: C15, C14, C17, C16, C19, C20, C21. Match the dots at every mesh. Some of these gears stand loose until the back plate holds them, so work with the machine lying on its front.

### 12. Join the back plate
![](img/step_12.jpg)

Screw F06 and F07 to the splice bar F08 (M3 × 8, eight). Glue rods into the blind bosses: 34.3 mm in the upper plate, 39.3 mm and 14.3 mm in the lower one.

### 13. Close the back
![](img/step_13.jpg)

Lower the back plate over the arbors. The three rods enter C15, C18 and C20, and the 65.5 mm rod enters its boss. Do not press: if the plate stops, one arbor is out of line. Fix it with four M3 × 12 screws. Turn the crank a quarter turn each way. All five arbors should move without any tight spot. Then go back to the dots.

### 14. Back pointers
![](img/step_14.jpg)

Push a follower E06 through the slot of each long pointer from the plate side, glue a cap E08 behind it, and glue a cut-down nail through it so that the tip rides in the spiral. Press the pointers onto the square ends. Seen from the back, they should read:

| Pointer | Points to | Meaning |
|---|---|---|
| E01 Metonic | 11 o'clock, follower in the outermost turn | month 231 of 235 |
| E02 Saros | 12 o'clock, follower at the inner end | the start of the eclipse cycle |
| E03 Games | 1 o'clock | the last year of the four-year cycle |
| E04 Callippic | 12 o'clock | the end of a 76-year cycle |
| E05 Exeligmos | 12 o'clock | the start of a 54-year cycle |

If one is off, lift the pointer and turn it on its square. If it is still off, that train is a tooth out: go back to the dots. When a follower reaches the outer end of its spiral, lift it back to the start by hand, as the original user did.

### 15. Fixed gears and first front gears
![](img/step_15.jpg)

Turn the machine over. Put P06 and P07 on their rods, then glue B05 to the hexagon of the spindle, then P03 and P01. B05 is a pair of gears that never turns; everything on the front works by rolling around it or around gear 56. Screw P01 to the lug on B01 (M3 × 12).

### 16. Node train and the two inner planets
![](img/step_16.jpg)

P02, glued to P03. Then over the central tube, in this order: P04, P13, P14. Then P05 glued to P06, and P08 glued to P07. Each tube must turn inside the next.

### 17. Load the Strap
![](img/step_17.jpg)

On the bench, glue four rods into P16 from the rear: 10.2 mm for the idlers P09 and P10, 14.6 mm for P11 and P12. Glue the 12.1 mm pin into P11 and the 7.7 mm pin into P12. Put the four gears on with their dots matched and add collars.

### 18. Fit the Strap
![](img/step_18.jpg)

Guide the pin of P11 into the slot of P13 and the pin of P12 into the slot of P14, and the idlers into P05 and P08 by their dots. Screw the Strap to the four short pillars (M3 × 12).

### 19. Circular Plate: towers and through arbors
![](img/step_19b.jpg)
![](img/step_19.jpg)

Glue the eccentric towers Q02, Q03 and Q04 into Q01 from the rear. Their keys fit one way only. Glue in the six rods, with spacers Q14 and Q15 on two of them. From the front, drop in Q05, Q07 and Q10. Glue the 14 mm pin into Q10.

| Rod | Goes in |
|---|---|
| 13.6 / 22.4 / 31.2 mm | through Q02 / Q03 / Q04 |
| 9.2 / 18.0 / 26.8 mm | idler rods for Saturn / Jupiter (Q14) / Mars (Q15) |

### 20. Circular Plate: Saturn and Jupiter
![](img/step_20.jpg)

Lay the plate on its front and work from the rear.

- Saturn: Q06 glued to Q05, Q11 with a collar, Q16 with its pin on Q02, Q18 in the middle, Q17 over the pin with a collar.
- Jupiter: Q08 glued to Q07, Q12 with a collar, Q19 with its pin on Q03, Q21, Q20 with a collar.

### 21. Circular Plate: Mars and the Sun
![](img/step_21.jpg)

Q09 glued to Q07, Q13 with a collar, Q22 with its pin on Q04, Q24, Q23 over the pin with the narrow collar E09. Last, P15, with the pin of Q10 in its slot. Turn Q05, then Q07, by hand. Every planet tube should move.

### 22. Fit the Circular Plate
![](img/step_22.jpg)

Slide the nest of tubes over the tube of P14, with P14 inside P15. Screw the plate to the four long pillars (M3 × 12).

### 23. Fixed gear 56
![](img/step_23.jpg)

Lower F05 onto the front columns so that its fixed gear meets Q05 and Q07 by the dots, then screw it down (M3 × 12). From now on the crank turns the whole front.

### 24. Front dial
![](img/step_24.jpg)

Screw on the Zodiac plate D14 (M3 × 6), lay the calendar ring D15 in its groove, then add the rings from the largest to the smallest: date, Saturn, Jupiter, Mars, Sun, Venus, Mercury. Turn each ring on its tube until its marker reads:

| Ring | Zodiac position on 27 April 205 BC |
|---|---|
| Date pointer | Taurus 2° |
| Sun | Taurus 3° |
| Mercury | Aries 28° |
| Venus | Gemini 15° |
| Mars | Gemini 15° |
| Jupiter | Gemini 17° |
| Saturn | Gemini 24° |

Turn the calendar ring until the date pointer stands at Phamenoth 17.

### 25. Dragon Hand and phase gear
![](img/step_25.jpg)

Press on D08 with its head at Sagittarius 27°. Glue D09 to the end of the mean-Sun tube.

### 26. Moon cap on the bench
![](img/step_26.jpg)

Glue the two half balls D12 and D13 together, keeping glue out of the bore. Lay the cap D10 on its face and work from behind:

1. Set the ball in its round window.
2. Glue the flange of the hub D16 under the cap, with its side hole in line with the hole in the rim.
3. Hold the crown gear D11 inside the hub, teeth toward the open side.
4. Push the 29.2 mm pin in from outside, through the rim, the ball and the wall of the hub, into the crown gear. Put a small drop of glue on the pin at the ball and at the crown gear only.

The ball and the crown gear must turn together, freely, in the rim and the hub.

### 27. Fit the Moon cap
![](img/step_27.jpg)

Press the hub onto the square end of R01 so that the crown gear meets D09. The pointer should stand at Aries 30° (29.7°), and the ball should show its dark side: it is New Moon.

## First run

Face the handle and turn it slowly clockwise: that runs time forward. Compare with the simulator, `dist/antikythera.html`, using "go to date".

| Turn the crank | You should see |
|---|---|
| 0.19 turns, to 12 May 205 BC | the first Full Moon: the ball is white |
| 0.38 turns, to 27 May 205 BC | New Moon again: the ball is dark, and the Moon has caught up with the date pointer |
| 4.65 turns | one year: the date pointer is back at Taurus 2° |

If something jams, the crank slips. Do not tighten it. Turn back a little and look for the gear that has lost its play.
