# Parts list

Made by `cad/bom.py` from the exported solids. **111 different parts, 140 pieces, 20 build plates**, 2280 cm³ if every part were solid (2.9 kg of PETG at most; about 2 kg at the infill listed).

Files are named by part: `cad/out/stl/<part>.stl`, `cad/out/3mf/<part>.3mf`, and `<part>.step` in `cad/out/step_parts.zip`. Everything is already lying the right way up for printing.

## Hardware

| Piece | Length (mm) | Goes with |
|---|---|---|
| rod 5 mm steel | 40.0 | b1, Mercury pair (P05/P06) |
| rod 5 mm steel | 22.4 | b1, node pair (P02/P03) |
| rod 5 mm steel | 40.0 | b1, Venus pair (P07/P08) |
| rod 5 mm steel | 14.8 | Main Plate, C01 |
| rod 5 mm steel | 24.8 | Main Plate, C02 |
| rod 5 mm steel | 18.6 | eccentric stud C06, for C07 and C08 |
| pin 3 mm steel | 8.6 | pin in C07 (k1) |
| rod 5 mm steel | 14.8 | Main Plate, C12 |
| rod 5 mm steel | 65.5 | Main Plate, C13 |
| rod 5 mm steel | 34.3 | back plate F06, C15 |
| rod 5 mm steel | 39.3 | back plate F07, C18 |
| rod 5 mm steel | 14.3 | back plate F07, C20 |
| rod 5 mm steel | 10.2 | Strap, P09 |
| rod 5 mm steel | 14.6 | Strap, P11 |
| rod 5 mm steel | 10.2 | Strap, P10 |
| rod 5 mm steel | 14.6 | Strap, P12 |
| pin 3 mm steel | 12.1 | pin in P11 |
| pin 3 mm steel | 7.7 | pin in P12 |
| rod 5 mm steel | 13.6 | Circular Plate, Q02/Q17 |
| rod 5 mm steel | 22.4 | Circular Plate, Q03/Q20 |
| rod 5 mm steel | 31.2 | Circular Plate, Q04/Q23 |
| pin 3 mm steel | 14.0 | pin in Q10 |
| rod 5 mm steel | 9.2 | Circular Plate, Q11 |
| rod 5 mm steel | 18.0 | Circular Plate, Q14/Q12 |
| rod 5 mm steel | 26.8 | Circular Plate, Q15/Q13 |
| pin 3 mm steel | 7.7 | pin in Q16 |
| pin 3 mm steel | 7.7 | pin in Q19 |
| pin 3 mm steel | 7.7 | pin in Q22 |
| pin 3 mm steel | 29.2 | arbor of the Moon ball |

In total: 0.5 m of 5 mm rod and 0.1 m of 3 mm rod, plus saw cuts. Also:

| Piece | Quantity | Where |
|---|---|---|
| M3 × 12 countersunk screw | 37 | all plates to columns and pillars, bridge, mean-Sun bar, crank clamp |
| M3 × 8 countersunk screw | 10 | splice bar (8), crank bracket (2) |
| M3 × 6 countersunk screw | 4 | front dial |
| 1.5 mm brass nail | 2 | spiral followers |
| CA glue, dry PTFE or silicone lubricant | | |

The screws cut their own thread in 2.7 mm printed holes. Six more holes along the outer edges of the back plates are for a wooden case, which is not included.

## Printed parts

| Part | Qty | Size (mm) | Walls | Infill | What it is |
|---|---|---|---|---|---|
| `F01_main_plate` | 1 | 232 × 228 × 9.4 | 4 | 40% | Main Plate. Everything hangs from this plate. |
| `F02_bridge_spindle` | 1 | 60 × 108 × 29.6 | 6 | 100% | Bridge and fixed spindle. Carries fixed gears 51 and 49; also the front bearing of axis e. |
| `F03_front_column` | 4 | 11.6 × 11.6 × 89.8 | 5 | 40% | Front column |
| `F04_rear_column` | 4 | 11.6 × 11.6 × 56 | 5 | 40% | Rear column |
| `F09_glide_pad` | 4 | 8 × 8 × 1.1 | 4 | 100% | Glide pad under the rim of b1. Glue into the four shallow pockets of the Main Plate. The original has brackets here. |
| `F05_front_subplate_gear56` | 1 | 232 × 228 × 8.4 | 4 | 40% | Front sub-plate with fixed gear 56. Fixed gear 56 drives the Sun, Mars, Jupiter and Saturn. |
| `F06_back_plate_upper` | 1 | 232 × 219.9 × 25.5 | 4 | 40% | Back plate, Metonic half. Print with the engraved face on the bed. |
| `F07_back_plate_lower` | 1 | 232 × 219.9 × 20.5 | 4 | 40% | Back plate, Saros half. Print with the engraved face on the bed. |
| `F08_back_splice` | 1 | 200 × 30 × 3.6 | 4 | 100% | Back plate splice bar |
| `A01_crown_gear_a1` | 1 | 53.4 × 53.4 × 6.6 | 4 | 100% | Input crown gear a1 (48). Meshes at right angles with the rim of b1. |
| `A02_crank_shaft` | 1 | 33.2 × 6 × 6 | 4 | 100% | Crank arbor |
| `A03_crank_bracket` | 1 | 47.5 × 40 × 29 | 4 | 100% | Crank bearing bracket |
| `A04_crank_handle` | 1 | 69 × 19 × 32 | 4 | 60% | Crank handle. The hub is a slip clamp: tighten its M3 screw only until the crank turns the machine. If anything jams, the crank slips. |
| `B01_b1_main_drive_wheel` | 1 | 225 × 225 × 14.6 | 5 | 40% | b1: main drive wheel (223). One turn is one year. Prints at 225 mm across: use a brim. |
| `B02_b2_wheel` | 1 | 66 × 66 × 16 | 4 | 100% | b2 (64) with drive tube. Tube passes through the Main Plate and keys into b1. |
| `B03_long_pillar` | 4 | 8.8 × 8.8 × 73.6 | 5 | 40% | Long pillar (b1 to Circular Plate) |
| `B04_short_pillar` | 4 | 8 × 8 × 36 | 5 | 40% | Short pillar (b1 to Strap) |
| `B05_fixed_51_49` | 1 | 52.9 × 53 × 8 | 4 | 100% | Fixed gears 51 and 49. Glue on the spindle hexagon. These never turn. |
| `C01_c1_c2` | 1 | 50 × 50 × 9 | 4 | 40% | c1 (38) + c2 (48) |
| `C02_d1_d2` | 1 | 128.9 × 129 × 14 | 4 | 40% | d1 (24) + d2 (127) |
| `C03_e2_tube` | 1 | 33.9 × 33.9 × 19 | 4 | 100% | e2 (32) with tube to e5 |
| `C04_e5` | 1 | 52 × 51.9 × 4 | 4 | 40% | e5 (50) |
| `C05_e3_e4_table` | 1 | 225 × 225 × 9 | 5 | 40% | e3 (223) + e4 (188): lunar apsides table. Turns once in 8.88 years carrying k1 and k2. |
| `C06_k_eccentric` | 1 | 11 × 11.6 × 8.2 | 4 | 100% | Eccentric stud for k1/k2. 2.2 mm between the two axes makes the lunar anomaly. |
| `C07_k1` | 1 | 51.9 × 52 × 4 | 4 | 40% | k1 (50) with pin |
| `C08_k2` | 1 | 54.2 × 54.2 × 4 | 4 | 40% | k2 (50) with slot |
| `C09_e6` | 1 | 54.2 × 54.2 × 4 | 4 | 40% | e6 (50) |
| `C10_e1` | 1 | 34 × 34 × 4 | 4 | 40% | e1 (32) |
| `C11_b3` | 1 | 33.9 × 33.9 × 4 | 4 | 40% | b3 (32) |
| `C12_l1_l2` | 1 | 54.9 × 55 × 9 | 4 | 40% | l1 (38) + l2 (53) |
| `C13_m1_m2_m3` | 1 | 98 × 98 × 29 | 4 | 100% | m1 (96) + m3 (27) + m2 (15) |
| `C14_n1_n2_n3` | 1 | 58.9 × 59 × 14 | 4 | 40% | n3 (57) + n1 (53) + n2 (15) |
| `C15_p1_p2` | 1 | 61.6 × 61.6 × 19 | 4 | 100% | p1 (60) + p2 (12) |
| `C16_q1` | 1 | 61.3 × 61.3 × 4 | 4 | 40% | q1 (60) |
| `C17_o1` | 1 | 61.9 × 61.9 × 4 | 4 | 40% | o1 (60) |
| `C18_f1_f2` | 1 | 54.9 × 55 × 24 | 4 | 100% | f1 (53) + f2 (30) |
| `C19_g1_g2` | 1 | 56 × 55.9 × 9 | 4 | 40% | g1 (54) + g2 (20) |
| `C20_h1_h2` | 1 | 62 × 62 × 9 | 4 | 40% | h1 (60) + h2 (15) |
| `C21_i1` | 1 | 61.6 × 61.6 × 4 | 4 | 40% | i1 (60) |
| `R01_moon_arbor` | 1 | 160.5 × 6 × 6 | 6 | 100% | Moon arbor (axis b). Print flat, or cut from 6 mm square brass and turn the corners to 7.4 mm. |
| `R02_e_arbor` | 1 | 54.3 × 6 × 6 | 6 | 100% | Inner arbor of axis e. Print flat, or cut from 6 mm square brass and turn the corners to 7.4 mm. |
| `R03_metonic_arbor` | 1 | 43.5 × 6 × 6 | 6 | 100% | Metonic arbor. Print flat, or cut from 6 mm square brass and turn the corners to 7.4 mm. |
| `R04_games_arbor` | 1 | 28.6 × 6 × 6 | 6 | 100% | Games arbor. Print flat, or cut from 6 mm square brass and turn the corners to 7.4 mm. |
| `R05_callippic_arbor` | 1 | 23.6 × 6 × 6 | 6 | 100% | Callippic arbor. Print flat, or cut from 6 mm square brass and turn the corners to 7.4 mm. |
| `R06_saros_arbor` | 1 | 28.5 × 6 × 6 | 6 | 100% | Saros arbor. Print flat, or cut from 6 mm square brass and turn the corners to 7.4 mm. |
| `R07_exeligmos_arbor` | 1 | 13.6 × 6 × 6 | 6 | 100% | Exeligmos arbor. Print flat, or cut from 6 mm square brass and turn the corners to 7.4 mm. |
| `P01_mean_sun_bar` | 1 | 54.8 × 38.3 × 103.4 | 4 | 100% | Mean-Sun bar and tube |
| `P02_nod64` | 1 | 65.4 × 65.4 × 12.4 | 4 | 40% | Node train 64 with tube |
| `P03_nod62` | 1 | 64 × 64 × 3.6 | 4 | 40% | Node train 62 |
| `P04_nod48_dragon` | 1 | 49.5 × 49.5 × 95.5 | 4 | 100% | Node output 48 with tube |
| `P05_mer89` | 1 | 90.9 × 91 × 34.4 | 4 | 40% | Mercury 89 with tube |
| `P06_mer72` | 1 | 74 × 74 × 3.6 | 4 | 40% | Mercury 72 |
| `P07_ven44` | 1 | 46 × 46 × 34.4 | 4 | 40% | Venus 44 with tube |
| `P08_ven34` | 1 | 36 × 35.9 × 3.6 | 4 | 40% | Venus 34 |
| `P09_mer40` | 1 | 41.9 × 41.9 × 3.6 | 4 | 40% | Mercury idler 40 |
| `P10_ven26` | 1 | 28 × 27.9 × 3.6 | 4 | 40% | Venus idler 26 |
| `P11_mer20_crank` | 1 | 59.5 × 59.5 × 8 | 4 | 40% | Mercury epicycle 20 with crank disc |
| `P12_ven63_disc` | 1 | 84.3 × 84.3 × 8 | 4 | 40% | Venus epicycle 63 with disc (Fragment D) |
| `P13_mercury_follower` | 1 | 107.7 × 23.3 × 87.8 | 4 | 100% | Mercury slotted follower and tube |
| `P14_venus_follower` | 1 | 108.6 × 26.3 × 80.8 | 4 | 100% | Venus slotted follower and tube |
| `P15_sun_follower` | 1 | 93.1 × 29.3 × 58.2 | 4 | 100% | True Sun slotted follower and tube |
| `P16_strap` | 1 | 211.6 × 121.2 × 6 | 5 | 40% | The Strap. Rectangular plate on the four short pillars; carries the final Mercury and Venus gears. |
| `Q01_circular_plate` | 1 | 224 × 224 × 17 | 5 | 40% | Circular Plate with date tube. Hung on the four long pillars; turns once a year. |
| `Q02_saturn_eccentric` | 1 | 12.5 × 12.9 × 7.8 | 4 | 100% | Saturn eccentric journal. The key fits one way into the Circular Plate and sets the eccentricity. |
| `Q03_jupiter_eccentric` | 1 | 17.2 × 17.2 × 16.5 | 4 | 100% | Jupiter eccentric tower. The key fits one way into the Circular Plate and sets the eccentricity. |
| `Q04_mars_eccentric` | 1 | 35.8 × 35.8 × 25.4 | 4 | 100% | Mars eccentric tower. The key fits one way into the Circular Plate and sets the eccentricity. |
| `Q05_x52` | 1 | 53.9 × 53.9 × 13.8 | 4 | 100% | Shared 52 (Sun, Saturn) |
| `Q06_sat61` | 1 | 57.6 × 57.6 × 3.6 | 4 | 40% | Saturn 61 |
| `Q07_y64` | 1 | 65.9 × 65.9 × 31.4 | 4 | 100% | Shared 64 (Mars, Jupiter) |
| `Q08_jup45` | 1 | 44.7 × 44.7 × 12.5 | 4 | 40% | Jupiter 45 |
| `Q09_mar38` | 1 | 37.7 × 37.6 × 8.6 | 4 | 40% | Mars 38 |
| `Q10_sun56` | 1 | 57.9 × 57.9 × 35.8 | 4 | 100% | True Sun 56 with long arbor. The offset pin gives the Sun its unequal seasons. |
| `Q11_sat40` | 1 | 38.4 × 38.4 × 3.6 | 4 | 40% | Saturn idler 40 |
| `Q12_jup40` | 1 | 39.9 × 39.9 × 3.6 | 4 | 40% | Jupiter idler 40 |
| `Q13_mar40` | 1 | 39.6 × 39.6 × 3.6 | 4 | 40% | Mars idler 40 |
| `Q14_jup40_spacer` | 1 | 9.2 × 9.2 × 9.1 | 4 | 40% | Spacer for Jupiter idler |
| `Q15_mar40_spacer` | 1 | 9.2 × 9.2 × 17.9 | 4 | 40% | Spacer for Mars idler |
| `Q16_sat68_pin` | 1 | 64 × 64 × 3.6 | 4 | 100% | Saturn pin gear 68 |
| `Q17_sat86a_slot` | 1 | 75.6 × 75.6 × 3.6 | 4 | 40% | Saturn slot gear 86 |
| `Q18_sat86b_output` | 1 | 75.6 × 75.6 × 28.4 | 4 | 100% | Saturn output gear 86 with tube |
| `Q19_jup43_pin` | 1 | 42.8 × 42.8 × 3.6 | 4 | 100% | Jupiter pin gear 43 |
| `Q20_jup65a_slot` | 1 | 66.9 × 67 × 3.6 | 4 | 40% | Jupiter slot gear 65 |
| `Q21_jup65b_output` | 1 | 66.9 × 66.9 × 39.8 | 4 | 100% | Jupiter output gear 65 with tube |
| `Q22_mar71_pin` | 1 | 68.9 × 68.8 × 3.6 | 4 | 100% | Mars pin gear 71 |
| `Q23_mar80a_slot` | 1 | 73.8 × 73.8 × 3.6 | 4 | 40% | Mars slot gear 80 |
| `Q24_mar80b_output` | 1 | 73.7 × 73.7 × 51.2 | 4 | 100% | Mars output gear 80 with tube |
| `D01_ring_date` | 1 | 168 × 176.1 × 3.4 | 4 | 40% | Date ring. Friction fit on its tube: rotate by hand to set the epoch. |
| `D02_ring_saturn` | 1 | 158 × 158 × 3 | 4 | 40% | Saturn ring. Friction fit on its tube: rotate by hand to set the epoch. |
| `D03_ring_jupiter` | 1 | 139 × 139 × 3 | 4 | 40% | Jupiter ring. Friction fit on its tube: rotate by hand to set the epoch. |
| `D04_ring_mars` | 1 | 120 × 120 × 3 | 4 | 40% | Mars ring. Friction fit on its tube: rotate by hand to set the epoch. |
| `D05_ring_sun` | 1 | 101 × 101 × 3 | 4 | 40% | Sun ring. Friction fit on its tube: rotate by hand to set the epoch. |
| `D06_ring_venus` | 1 | 82 × 82 × 3 | 4 | 40% | Venus ring. Friction fit on its tube: rotate by hand to set the epoch. |
| `D07_ring_mercury` | 1 | 63 × 63 × 3 | 4 | 40% | Mercury ring. Friction fit on its tube: rotate by hand to set the epoch. |
| `D08_dragon_hand` | 1 | 166 × 21 × 2 | 4 | 40% | Dragon Hand (lunar nodes) |
| `D09_b0` | 1 | 17.6 × 17.6 × 3 | 4 | 100% | b0 (20): mean Sun input to the phase ball |
| `D10_moon_cap` | 1 | 98.2 × 114.6 × 12.2 | 4 | 40% | Moon cap and pointer. Print face down. The ball shows through the round window. |
| `D16_moon_hub` | 1 | 41 × 41 × 16.6 | 4 | 100% | Moon hub. Glue its flange under the cap; the square socket grips the Moon arbor. |
| `D11_phase_crown` | 1 | 18.8 × 18.8 × 5.4 | 4 | 100% | Phase crown (20) |
| `D12_ball_white` | 1 | 13.7 × 14 × 7 | 4 | 40% | Moon ball, light half |
| `D13_ball_black` | 1 | 13.7 × 14 × 7 | 4 | 40% | Moon ball, dark half |
| `D14_front_dial` | 1 | 232 × 228 × 2.6 | 4 | 40% | Front dial: Zodiac plate. 360 divisions, twelve signs. Print face up. |
| `D15_calendar_ring` | 1 | 220 × 220 × 1.5 | 4 | 40% | Egyptian calendar ring. Sits loose in its groove. Move back one day every four years. |
| `E01_metonic_pointer` | 1 | 64.1 × 99.6 × 2.4 | 4 | 40% | Metonic pointer |
| `E02_saros_pointer` | 1 | 12.8 × 113.4 × 2.4 | 4 | 40% | Saros pointer |
| `E03_games_pointer` | 1 | 12.8 × 15.1 × 2.4 | 4 | 40% | Games pointer |
| `E04_callippic_pointer` | 1 | 12.8 × 17.4 × 2.4 | 4 | 40% | Callippic pointer |
| `E05_exeligmos_pointer` | 1 | 12.8 × 24.9 × 2.4 | 4 | 40% | Exeligmos pointer |
| `E06_spiral_slider` | 2 | 5.2 × 5.2 × 4.5 | 4 | 100% | Spiral follower (rides the groove). Slides along the slot of a long pointer. Pass the stem through from the plate side. Glue a 1.5 mm brass nail through it to ride in the spiral. |
| `E08_slider_cap` | 2 | 6.8 × 6.8 × 1.4 | 4 | 100% | Cap for the spiral follower. Glue on the stem after passing it through the pointer slot. |
| `E07_flush_collar` | 13 | 9.8 × 9.8 × 1.7 | 4 | 100% | Flush collar for 5 mm rods. Press on the rod end, flush in its recess. A drop of CA glue locks it. |
| `E09_small_collar` | 1 | 8 × 8 × 1.4 | 4 | 100% | Small collar, Mars slot gear only. Same job as E07, but narrow enough to stay clear of the Mars slot. Goes on the rod in the rear of Q23. |

## Build plates

Ready-packed for a 235 × 235 mm bed, grouped by colour: `cad/out/plates/`.

| Plate | Parts |
|---|---|
| `plate_01_frame.3mf` | F01 |
| `plate_02_frame.3mf` | F05 |
| `plate_03_frame.3mf` | D14 |
| `plate_04_frame.3mf` | Q01 |
| `plate_05_frame.3mf` | F06, B03 ×4, B04 ×4 |
| `plate_06_frame.3mf` | F07 |
| `plate_07_frame.3mf` | P16, B05, A03, F08, F03 ×4, F04 ×4 |
| `plate_08_frame.3mf` | F02 |
| `plate_09_bronze.3mf` | B01 |
| `plate_10_bronze.3mf` | C05 |
| `plate_11_bronze.3mf` | D01, P11, C07, C04, C01, P04, E08 |
| `plate_12_bronze.3mf` | D02, Q22, Q20, Q21, B02, D11 |
| `plate_13_bronze.3mf` | D03, P12, D06, Q18, Q07 |
| `plate_14_bronze.3mf` | C02, D10, C13, P05, P08 |
| `plate_15_bronze.3mf` | D04, D05, Q17, P06, Q23, P15, P10, D09, E08, E06 ×2 |
| `plate_16_bronze.3mf` | Q24, P02, Q16, P03, D07, C20, C17, C15, C21, C10 |
| `plate_17_bronze.3mf` | C16, C14, Q10, Q06, C19, C12, C18, C09, C08, Q05, P07, Q08, Q19, P09, D16, Q12, Q13 |
| `plate_18_bronze.3mf` | A01, Q11, P01, Q09, C03, C11, P14, P13 |
| `plate_19_steel.3mf` | D15, F09 ×4, E09, A02, R02, R03, R04 |
| `plate_20_steel.3mf` | E02, E01, Q04, E05, D08, A04, E04, Q03, E03, D12, D13, Q02, C06, E07 ×13, Q14, Q15, R01, R05, R06, R07 |
