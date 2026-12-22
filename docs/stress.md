# Strength check

Finite-element and tooth-bending calculations for the printed parts, run by `cad/stress.py`. **These are calculations. No physical print has been tested.**

Material model: PETG, E = 2000 MPa, yield 45 MPa in the layer plane, 25 MPa between layers.

- Estimated torque to turn the machine at the crank: **10 N·mm** (friction coefficient 0.25, every bearing loaded by its own weight; an ideal lower bound).
- Slip-clamp setting assumed on the crank: **80 N·mm**, well above the estimate because real prints run rougher than the model. That is 1.7 N at the handle.

## Printed joints (3-D voxel finite elements)

| Joint | Load | Elements | Peak von Mises (MPa) | Peak layer-peeling (MPa) | Movement (mm) | Safety factor |
|---|---|---|---|---|---|---|
| b2 drive tube and hexagon key | 372 N.mm torsion from b1 into b2 | 27,639 | 0.7 | 0.1 | 0.02 | **65.8** |
| Bridge spindle, side load at gear 49 | 12 N sideways at the tip of the spindle | 27,231 | 3.5 | 1.5 | 0.67 | **12.9** |
| k1 pin wheel, pin load on the hole | 1.4 N tangential on the 3 mm pin | 58,175 | 0.1 | 0.0 | 0.00 | **757.1** |
| k2 slot wheel, pin load on the slot wall | 1.4 N on the slot wall | 64,483 | 0.3 | 0.0 | 0.00 | **162.8** |
| Mars eccentric tower | 41.3 N sideways at the journal | 30,932 | 1.7 | 1.5 | 0.03 | **16.7** |
| Venus follower arm | 7.0 N at full reach | 13,133 | 10.2 | 0.9 | 3.16 | **4.4** |
| Long pillar (one of four carries 40%) | 1.4 N shear at the Circular Plate | 34,606 | 1.4 | 1.4 | 0.32 | **18.0** |
| Longest output tube (mean Sun), torsion | 60 N.mm twist | 53,286 | 1.0 | 0.1 | 0.10 | **44.7** |

Peaks are 99.9th-percentile element stresses, leaving out the clamped and loaded element layers, where a voxel model is singular.

## Weakest teeth (full load at the tip of one tooth)

| Gear | Mesh | Teeth | Load case | Force (N) | Stress (MPa) | Safety factor |
|---|---|---|---|---|---|---|
| mar38 | mar38~mar40 | 38 | fast output jammed, crank slipping | 23.7 | 25.4 | **1.8** |
| mar40 | mar38~mar40 | 40 | fast output jammed, crank slipping | 23.7 | 25.1 | **1.8** |
| mar40 | mar40~mar71 | 40 | fast output jammed, crank slipping | 23.7 | 25.1 | **1.8** |
| ven26 | ven26~ven63 | 26 | fast output jammed, crank slipping | 18.9 | 24.2 | **1.9** |
| ven26 | ven34~ven26 | 26 | fast output jammed, crank slipping | 18.9 | 24.2 | **1.9** |
| jup40 | jup40~jup43 | 40 | fast output jammed, crank slipping | 19.8 | 20.9 | **2.2** |
| jup40 | jup45~jup40 | 40 | fast output jammed, crank slipping | 19.8 | 20.9 | **2.2** |
| mar71 | mar40~mar71 | 71 | fast output jammed, crank slipping | 23.7 | 20.7 | **2.2** |
| ven34 | ven34~ven26 | 34 | fast output jammed, crank slipping | 18.9 | 20.3 | **2.2** |
| jup43 | jup40~jup43 | 43 | fast output jammed, crank slipping | 19.8 | 20.2 | **2.2** |
| mar80a | mar80a~mar80b | 80 | fast output jammed, crank slipping | 22.0 | 19.8 | **2.3** |
| mar80b | mar80a~mar80b | 80 | fast output jammed, crank slipping | 22.0 | 19.8 | **2.3** |

## Second opinion on the weakest tooth

The 38-tooth Mars gear was also solved with the print solver of the 3D Builds model, which reads the walls, infill and print direction: 23.7 N on the tip of one tooth, hexagon held. It gives a safety factor of **1.73** in a typical PETG print, against 1.8 above.

## What this does not cover

- A jam inside the slow back trains (debris in e3, or a Callippic gear glued to its plate). Those trains gear down by up to 76 times, so the crank clamp cannot protect them. Turn every shaft by hand before closing the case.
- Creep, heat and layer defects.

