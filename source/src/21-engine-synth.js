/* ================================================================
   Engine synthesiser: renders the engine "recordings" in code.
   Every loop is a whole number of crank cycles. Each cylinder firing
   is a pressure pulse placed at its real crank angle, sent through
   header + tailpipe reflections, saturation and body resonances.
   All loops start at crank angle 0, so layers stay phase-locked and
   can be crossfaded without beating.
   engSynthCore() is self-contained on purpose: the same source runs in
   a Blob worker, or in small slices on the page if workers are blocked.
   ================================================================ */
function engSynthCore(bankCore, sfxCore, simCore){
  const TAU = Math.PI*2;
  /* fire: [crank deg of 720, bank]. hdr: header round trip per bank, ms.
     pipe: tailpipe round trip, ms. form: [Hz, Q, level] resonances.
     lp: brightness ceiling [on, off] Hz. cv: cycle-to-cycle variation. lag: ms the second bank arrives late.
     steep: how far the wave leans into a shock, chest: weight of the firing
     beat at 150-330 Hz, punch: attack of each pulse. */
  const DEF = {
    i4t: { redline:7000, idle:850, air:1.3, fire:[[0,0],[180,0],[360,0],[540,0]], cyl:[1,0.84,1.09,0.91],
      bank:[1,0], hdr:[2.9,2.9], pipe:7.3, blow:46, rise:1.15, r1:0.46, r2:0.40, drive:1.9,
      form:[[255,1.3,1.0],[610,1.5,1.05],[1450,1.3,0.55]], dry:0.55, hp:120, lp:[4000,1700],
      noise:0.34, mech:0.05, cv:0.06, lope:0.03, rasp:0.45, raspHz:1700, steep:0.16, chest:0.55, punch:0.55 },
    v8: { redline:7500, idle:750, air:1.3, /* cross-plane 1-8-4-3-6-5-7-2: each bank fires unevenly */
      fire:[[0,0],[90,1],[180,1],[270,0],[360,1],[450,0],[540,0],[630,1]],
      cyl:[1,0.93,1.06,0.95,1.03,0.92,1.07,0.96],
      bank:[1,0.50], hdr:[3.7,4.5], pipe:9.6, blow:52, rise:1.0, r1:0.55, r2:0.46, drive:2.2,
      form:[[165,1.2,1.0],[370,1.4,1.15],[820,1.3,0.75],[1900,1.1,0.30]], dry:0.55, hp:105, lp:[3900,1600],
      noise:0.22, mech:0.035, cv:0.08, lope:0.16, rasp:0.60, raspHz:1450, steep:0.20, chest:0.60, punch:0.60 },
    scv8: { redline:6500, idle:800, air:1.6,
      fire:[[0,0],[90,1],[180,1],[270,0],[360,1],[450,0],[540,0],[630,1]],
      cyl:[1,0.94,1.08,0.93,1.05,0.90,1.06,0.97],
      bank:[1,0.62], hdr:[4.4,4.9], pipe:11.4, blow:60, rise:0.8, r1:0.58, r2:0.50, drive:2.9,
      form:[[130,1.2,1.05],[290,1.4,1.2],[1040,1.5,0.85],[2500,1.2,0.42]], dry:0.45, hp:95, lp:[4600,1750],
      noise:0.30, mech:0.04, cv:0.10, lope:0.20, rasp:0.70, raspHz:1600, steep:0.24, chest:0.62, punch:0.55 },
    v10: { redline:8500, idle:950, air:1.5, /* 90-degree V10: 82/62 stagger, each bank even at 144 */
      fire:[[0,0],[82,1],[144,0],[226,1],[288,0],[370,1],[432,0],[514,1],[576,0],[658,1]],
      cyl:[1,0.91,1.07,0.95,1.04,0.90,1.08,0.93,1.05,0.96],
      bank:[1,0.74], hdr:[2.1,2.4], pipe:5.1, blow:40, rise:0.62, r1:0.50, r2:0.40, drive:2.4,
      form:[[430,1.3,0.9],[1020,1.6,1.25],[2350,1.5,0.62]], dry:0.50, hp:170, lp:[6000,2400],
      noise:0.20, mech:0.035, cv:0.045, lope:0.04, rasp:0.70, raspHz:2300, steep:0.20, chest:0.80, punch:0.55 },
    flat6: { redline:9000, idle:900, air:1.7, fire:[[0,0],[120,1],[240,0],[360,1],[480,0],[600,1]],
      cyl:[1,0.92,1.08,0.95,1.05,0.90],
      bank:[1,0.52], hdr:[2.5,3.3], pipe:6.2, blow:42, rise:0.72, r1:0.52, r2:0.42, drive:2.1,
      form:[[310,1.4,1.0],[740,2.0,1.35],[1750,1.6,0.62],[3100,1.5,0.22]], dry:0.50, hp:140, lp:[5600,2200],
      noise:0.25, mech:0.06, cv:0.05, lope:0.05, rasp:0.60, raspHz:2100, steep:0.18, chest:0.65, punch:0.55 },
    rotary: { redline:9000, idle:1100, air:1.5, /* two rotors: one firing each 180 deg, ports snap open */
      fire:[[0,0],[180,1],[360,0],[540,1]], cyl:[1,0.88,0.97,0.91],
      bank:[1,0.86], hdr:[1.7,1.9], pipe:5.9, blow:30, rise:0.38, r1:0.58, r2:0.34, drive:3.0,
      form:[[380,1.2,0.85],[1150,1.5,1.2],[2700,1.4,0.70]], dry:0.62, hp:130, lp:[5800,2500],
      noise:0.26, mech:0.0, cv:0.10, lope:0.05, brap:0.75, rasp:0.75, raspHz:2000, steep:0.26, chest:0.55, punch:0.60 },
    dsl: { redline:4500, idle:700, air:0.5, fire:[[0,0],[120,0],[240,0],[360,0],[480,0],[600,0]],
      cyl:[1,0.90,1.07,0.93,1.05,0.91],
      bank:[1,0], hdr:[4.0,4.0], pipe:10.4, blow:58, rise:1.5, r1:0.42, r2:0.42, drive:1.7,
      form:[[120,1.1,1.0],[265,1.3,1.15],[560,1.3,0.7]], dry:0.55, hp:85, lp:[2100,1050],
      noise:0.26, mech:0.02, cv:0.07, lope:0.04, knock:0.62, rasp:0.30, raspHz:1100, steep:0.10, chest:0.70, punch:0.55 },
    i3t: { redline:6500, idle:900, air:1.4, fire:[[0,0],[240,0],[480,0]], cyl:[1,0.80,1.12],
      bank:[1,0], hdr:[3.1,3.1], pipe:8.2, blow:50, rise:1.0, r1:0.50, r2:0.42, drive:1.7,
      form:[[215,1.3,1.0],[540,1.5,1.1],[1350,1.3,0.6]], dry:0.55, hp:110, lp:[4300,1700],
      noise:0.30, mech:0.05, cv:0.08, lope:0.06, rasp:0.40, raspHz:1500, steep:0.12, chest:0.60, punch:0.60 },
    na4: { redline:8800, idle:950, air:1.7, fire:[[0,0],[180,1],[360,1],[540,0]], cyl:[1,0.86,1.10,0.92], /* 4-2-1 header */
      bank:[1,0.90], hdr:[2.2,2.35], pipe:6.0, blow:40, rise:0.62, r1:0.54, r2:0.42, drive:2.0,
      form:[[340,1.3,0.95],[880,1.6,1.25],[2100,1.5,0.75]], dry:0.52, hp:140, lp:[6200,2300],
      noise:0.24, mech:0.05, cv:0.06, lope:0.04, rasp:0.60, raspHz:2100, steep:0.20, chest:0.62, punch:0.50 },
    i5t: { redline:7200, idle:850, air:1.4, fire:[[0,0],[144,0],[288,0],[432,0],[576,0]], cyl:[1,0.80,1.14,0.86,1.08],
      bank:[1,0], hdr:[3.3,3.3], pipe:8.0, blow:48, rise:0.9, r1:0.54, r2:0.46, drive:2.1,
      form:[[200,1.3,1.0],[480,1.6,1.25],[1180,1.5,0.85],[2400,1.3,0.35]], dry:0.50, hp:105, lp:[4900,1900],
      noise:0.28, mech:0.04, cv:0.08, lope:0.08, rasp:0.55, raspHz:1650, steep:0.20, chest:0.65, punch:0.60 },
    i6t: { redline:7500, idle:800, air:1.5, fire:[[0,0],[120,1],[240,0],[360,1],[480,0],[600,1]], cyl:[1,0.90,1.06,0.94,1.04,0.92],
      bank:[1,0.80], hdr:[2.8,2.95], pipe:7.6, blow:46, rise:0.8, r1:0.52, r2:0.44, drive:1.9,
      form:[[235,1.3,1.0],[620,1.7,1.25],[1500,1.5,0.85],[2700,1.3,0.32]], dry:0.50, hp:110, lp:[5400,1900],
      noise:0.24, mech:0.03, cv:0.05, lope:0.04, rasp:0.55, raspHz:1900, steep:0.16, chest:0.60, punch:0.50 },
    v6: { redline:6800, idle:750, air:1.4, fire:[[0,0],[120,1],[240,0],[360,1],[480,0],[600,1]], cyl:[1,0.82,1.12,0.88,1.08,0.84],
      bank:[1,0.55], hdr:[3.2,4.1], pipe:8.6, blow:50, rise:0.85, r1:0.52, r2:0.42, drive:1.9,
      form:[[210,1.3,1.0],[460,1.5,1.2],[1120,1.4,0.85]], dry:0.52, hp:105, lp:[4600,1700],
      noise:0.26, mech:0.04, cv:0.08, lope:0.08, rasp:0.50, raspHz:1550, steep:0.12, chest:0.55, punch:0.45 },
    fpv8: { redline:9000, idle:1000, air:1.8, /* flat-plane: the banks take turns, so each side is an even four */
      fire:[[0,0],[90,1],[180,0],[270,1],[360,0],[450,1],[540,0],[630,1]], cyl:[1,0.90,1.07,0.93,1.05,0.91,1.08,0.94],
      bank:[1,0.70], hdr:[2.0,2.25], pipe:5.0, blow:38, rise:0.50, r1:0.56, r2:0.42, drive:2.4,
      form:[[390,1.3,0.9],[960,1.7,1.3],[2250,1.6,0.80]], dry:0.50, hp:150, lp:[6800,2500],
      noise:0.22, mech:0.04, cv:0.06, lope:0.06, rasp:0.75, raspHz:2200, steep:0.22, chest:0.80, punch:0.55 },
    bbv8: { redline:6200, idle:700, air:1.6, /* cross-plane with a big cam and short open pipes */
      fire:[[0,0],[90,1],[180,1],[270,0],[360,1],[450,0],[540,0],[630,1]], cyl:[1,0.86,1.14,0.90,1.10,0.84,1.12,0.92],
      bank:[1,0.42], hdr:[4.8,5.6], pipe:12.6, blow:64, rise:0.65, r1:0.62, r2:0.54, drive:2.9,
      form:[[115,1.2,1.05],[255,1.4,1.3],[640,1.4,1.0],[1700,1.2,0.45]], dry:0.45, hp:85, lp:[4300,1700],
      noise:0.30, mech:0.05, cv:0.13, lope:0.34, rasp:0.70, raspHz:1300, steep:0.28, chest:0.75, punch:0.70 },
    v12: { redline:8700, idle:900, air:1.7, /* two straight sixes, one firing every 60 degrees */
      fire:[[0,0],[60,1],[120,0],[180,1],[240,0],[300,1],[360,0],[420,1],[480,0],[540,1],[600,0],[660,1]],
      cyl:[1,0.93,1.05,0.95,1.04,0.92,1.06,0.94,1.03,0.93,1.05,0.96],
      bank:[1,0.72], hdr:[1.9,2.15], pipe:4.7, blow:36, rise:0.55, r1:0.52, r2:0.42, drive:2.0,
      form:[[450,1.3,0.8],[1180,1.7,1.45],[2700,1.6,1.00]], dry:0.46, hp:160, lp:[7000,2600],
      noise:0.18, mech:0.03, cv:0.045, lope:0.03, rasp:0.55, raspHz:2400, steep:0.18, chest:0.85, punch:0.50 },
    flat4t: { redline:7000, idle:800, air:1.4, /* 1-3-2-4: one side fires twice, then the other, and its long header pipe arrives late */
      fire:[[0,0],[180,0],[360,1],[540,1]], cyl:[1,0.80,1.10,0.86], lag:2.3,
      bank:[1,0.86], hdr:[2.6,5.3], pipe:9.0, blow:52, rise:0.95, r1:0.54, r2:0.46, drive:2.1,
      form:[[170,1.3,1.0],[410,1.5,1.2],[1050,1.4,0.75],[2200,1.3,0.28]], dry:0.52, hp:100, lp:[4500,1750],
      noise:0.28, mech:0.05, cv:0.09, lope:0.12, rasp:0.50, raspHz:1500, steep:0.18, chest:0.46, punch:0.62 },
    i6: { redline:7000, idle:750, air:1.5, fire:[[0,0],[120,0],[240,0],[360,0],[480,0],[600,0]], cyl:[1,0.92,1.05,0.95,1.03,0.93],
      bank:[1,0], hdr:[2.7,2.7], pipe:7.0, blow:44, rise:0.75, r1:0.54, r2:0.44, drive:1.9,
      form:[[260,1.3,1.0],[690,1.9,1.35],[1650,1.6,0.80],[2900,1.4,0.25]], dry:0.50, hp:120, lp:[5400,1900],
      noise:0.20, mech:0.04, cv:0.045, lope:0.03, rasp:0.55, raspHz:1950, steep:0.18, chest:0.62, punch:0.48 },
    v6t: { redline:7100, idle:750, air:1.4, fire:[[0,0],[120,1],[240,0],[360,1],[480,0],[600,1]], cyl:[1,0.84,1.11,0.90,1.07,0.86],
      bank:[1,0.62], hdr:[3.0,3.7], pipe:7.9, blow:50, rise:0.9, r1:0.52, r2:0.46, drive:2.3,
      form:[[190,1.3,1.05],[430,1.5,1.25],[1150,1.5,0.90],[2300,1.3,0.35]], dry:0.48, hp:100, lp:[4700,1750],
      noise:0.30, mech:0.035, cv:0.075, lope:0.07, rasp:0.62, raspHz:1600, steep:0.20, chest:0.66, punch:0.55 },
    ttv8: { redline:7000, idle:700, air:1.4,
      fire:[[0,0],[90,1],[180,1],[270,0],[360,1],[450,0],[540,0],[630,1]], cyl:[1,0.90,1.09,0.93,1.06,0.89,1.10,0.95],
      bank:[1,0.70], hdr:[4.0,4.4], pipe:10.6, blow:58, rise:1.05, r1:0.54, r2:0.52, drive:2.5,
      form:[[140,1.2,1.05],[310,1.4,1.25],[760,1.4,0.90],[1900,1.2,0.35]], dry:0.46, hp:92, lp:[4200,1600],
      noise:0.30, mech:0.03, cv:0.085, lope:0.14, rasp:0.62, raspHz:1400, steep:0.24, chest:0.70, punch:0.60 },
    i8: { redline:4600, idle:550, air:1.0, /* one firing every 90 degrees into a single long pipe */
      fire:[[0,0],[90,0],[180,0],[270,0],[360,0],[450,0],[540,0],[630,0]], cyl:[1,0.94,1.05,0.92,1.06,0.93,1.03,0.95],
      bank:[1,0], hdr:[4.6,4.6], pipe:13.2, blow:62, rise:1.4, r1:0.50, r2:0.50, drive:1.7,
      form:[[205,1.3,1.0],[390,1.4,1.25],[820,1.4,1.0],[1700,1.2,0.40]], dry:0.36, hp:150, lp:[3400,1500],
      noise:0.20, mech:0.05, cv:0.07, lope:0.05, rasp:0.32, raspHz:1050, steep:0.12, chest:0.70, punch:0.55 },
    w16: { redline:6900, idle:750, air:1.4, /* a cylinder every 45 degrees: more roar than beat */
      fire:[[0,0],[45,1],[90,0],[135,1],[180,1],[225,0],[270,1],[315,0],[360,0],[405,1],[450,1],[495,0],[540,0],[585,1],[630,1],[675,0]],
      cyl:[1,0.86,1.08,0.92,1.10,0.84,1.05,0.95,1.09,0.88,1.04,0.90,1.11,0.86,1.03,0.94],
      bank:[1,0.78], hdr:[3.4,3.9], pipe:8.8, blow:46, rise:0.85, r1:0.54, r2:0.52, drive:2.7,
      form:[[150,1.2,1.0],[330,1.4,1.25],[840,1.5,1.05],[2050,1.3,0.45]], dry:0.44, hp:92, lp:[4700,1800],
      noise:0.44, mech:0.03, cv:0.09, lope:0.05, rasp:0.68, raspHz:1500, steep:0.24, chest:0.85, punch:0.50 },
    vtwin: { redline:5800, idle:850, air:1.4, /* 45-degree twin: two beats close together, then a gap */
      fire:[[0,0],[315,1]], cyl:[1,0.88], bank:[1,0.95], hdr:[3.8,4.3], pipe:8.4, blow:58, rise:0.8, r1:0.56, r2:0.50, drive:2.6,
      form:[[150,1.3,1.05],[340,1.5,1.25],[880,1.4,0.90],[2100,1.2,0.40]], dry:0.50, hp:90, lp:[4300,1700],
      noise:0.32, mech:0.07, cv:0.12, lope:0.16, rasp:0.60, raspHz:1300, steep:0.24, chest:0.75, punch:0.75 },
    sb4: { redline:13500, idle:1300, air:1.8, fire:[[0,0],[180,1],[360,1],[540,0]], cyl:[1,0.88,1.08,0.93],
      bank:[1,0.92], hdr:[1.45,1.55], pipe:3.7, blow:40, rise:0.42, r1:0.56, r2:0.42, drive:2.3,
      form:[[420,1.3,0.9],[1180,1.8,1.35],[2750,1.7,0.80]], dry:0.50, hp:160, lp:[7400,2700],
      noise:0.22, mech:0.06, cv:0.055, lope:0.03, rasp:0.68, raspHz:2600, steep:0.13, chest:0.72, punch:0.50 },
    mv4: { redline:13000, idle:1300, air:1.8, /* 72-degree V4 with plain crank pins, order 1-3-2-4: gaps of 252, 288, 72 and 108 degrees */
      fire:[[0,0],[252,1],[540,0],[612,1]], cyl:[1,0.90,1.07,0.94],
      bank:[1,0.90], hdr:[1.55,2.05], pipe:4.1, blow:42, rise:0.45, r1:0.56, r2:0.44, drive:2.4,
      form:[[330,1.3,1.0],[980,1.7,1.3],[2450,1.7,0.80]], dry:0.50, hp:140, lp:[7000,2500],
      noise:0.24, mech:0.07, cv:0.06, lope:0.05, rasp:0.70, raspHz:2300, steep:0.16, chest:0.80, punch:0.56 },
    hf4: { redline:11000, idle:1100, air:1.7, fire:[[0,0],[180,1],[360,1],[540,0]], cyl:[1,0.90,1.07,0.93],
      bank:[1,0.92], hdr:[1.75,1.85], pipe:4.6, blow:43, rise:0.50, r1:0.56, r2:0.44, drive:2.4,
      form:[[330,1.3,1.0],[930,1.7,1.35],[2250,1.6,0.75]], dry:0.50, hp:135, lp:[6500,2400],
      noise:0.23, mech:0.05, cv:0.055, lope:0.03, rasp:0.66, raspHz:2150, steep:0.15, chest:0.80, punch:0.54 },
    sm1: { redline:8800, idle:1450, air:1.8, /* one pot of 0.7 liter: a beat every second turn, and a hole between them */
      fire:[[0,0]], cyl:[1],
      bank:[1,0], hdr:[2.3,2.3], pipe:4.2, blow:56, rise:0.60, r1:0.60, r2:0.50, drive:2.7,
      form:[[210,1.3,1.1],[610,1.7,1.35],[1700,1.6,0.80]], dry:0.50, hp:95, lp:[5600,2100],
      noise:0.30, mech:0.08, cv:0.085, lope:0.10, rasp:0.64, raspHz:1750, steep:0.20, chest:0.82, punch:0.74 },
    mt3: { redline:8500, idle:900, air:1.7, /* three pots of three quarters of a liter each, one beat every 240 degrees */
      fire:[[0,0],[240,0],[480,0]], cyl:[1,0.88,1.08],
      bank:[1,0], hdr:[2.5,2.5], pipe:5.6, blow:54, rise:0.75, r1:0.58, r2:0.50, drive:2.6,
      form:[[190,1.3,1.1],[520,1.6,1.3],[1450,1.5,0.80]], dry:0.50, hp:100, lp:[5400,2000],
      noise:0.30, mech:0.05, cv:0.075, lope:0.08, rasp:0.66, raspHz:1650, steep:0.20, chest:0.78, punch:0.66 },
    mv6: { redline:10000, idle:1100, air:1.7, /* 90-degree V6 on three crank pins: gaps of 90 and 150 degrees by turns, so it never quite smooths out */
      fire:[[0,0],[90,1],[240,0],[330,1],[480,0],[570,1]], cyl:[1,0.90,1.06,0.93,0.97,0.89],
      bank:[1,0.88], hdr:[1.9,2.3], pipe:4.7, blow:44, rise:0.55, r1:0.57, r2:0.46, drive:2.6,
      form:[[245,1.3,1.05],[730,1.6,1.35],[1950,1.6,0.80]], dry:0.50, hp:118, lp:[6300,2350],
      noise:0.27, mech:0.06, cv:0.065, lope:0.05, rasp:0.70, raspHz:2000, steep:0.18, chest:0.82, punch:0.58 },
    dt2: { redline:10000, idle:1500, air:1.9, /* two pots of 1.3 liters on one pin at 60 degrees: gaps of 300 and 420 degrees, through short open pipes */
      fire:[[0,0],[300,1]], cyl:[1,0.92],
      bank:[1,0.94], hdr:[2.2,2.6], pipe:3.6, blow:64, rise:0.70, r1:0.60, r2:0.50, drive:3.0,
      form:[[155,1.3,1.15],[430,1.6,1.35],[1280,1.5,0.90],[2900,1.3,0.45]], dry:0.56, hp:84, lp:[5900,2200],
      noise:0.40, mech:0.08, cv:0.13, lope:0.18, rasp:0.76, raspHz:1650, steep:0.26, chest:0.86, punch:0.84 },
    rot4: { redline:9500, idle:1250, air:1.6, /* four rotors: a port snaps open every 90 degrees */
      fire:[[0,0],[90,1],[180,0],[270,1],[360,0],[450,1],[540,0],[630,1]], cyl:[1,0.88,1.05,0.92,0.98,0.90,1.07,0.94],
      bank:[1,0.88], hdr:[1.5,1.7], pipe:4.9, blow:30, rise:0.32, r1:0.60, r2:0.40, drive:3.2,
      form:[[360,1.2,0.9],[980,1.6,1.3],[2450,1.6,0.85]], dry:0.52, hp:125, lp:[6800,2700],
      noise:0.26, mech:0, cv:0.09, lope:0.05, brap:0.60, rasp:0.82, raspHz:2300, steep:0.22, chest:0.70, punch:0.55 },
    dslv8: { redline:3900, idle:650, air:0.5, fire:[[0,0],[90,1],[180,1],[270,0],[360,1],[450,0],[540,0],[630,1]],
      cyl:[1,0.88,1.08,0.92,1.06,0.89,1.09,0.94],
      bank:[1,0.62], hdr:[4.6,5.2], pipe:12.2, blow:62, rise:1.5, r1:0.46, r2:0.46, drive:2.0,
      form:[[175,1.2,1.05],[320,1.3,1.2],[640,1.3,0.95]], dry:0.38, hp:130, lp:[2600,1200],
      noise:0.28, mech:0.02, cv:0.09, lope:0.10, knock:0.68, rasp:0.36, raspHz:1000, steep:0.12, chest:0.75, punch:0.60 },
    ev: { redline:11000, idle:0, ev:true }
  };
  function rngOf(seed){ let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(s){ let h = 2166136261; for (let i=0;i<s.length;i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h; }
  const STEP = 4096;           /* samples between yields */

  /* In-place circular filters: run-in over the loop tail first, so the
     state at sample 0 equals the state after the last sample. */
  function* biquad(x, type, f, q, sr, out, gain){
    const L = x.length, w = TAU*Math.min(f, sr*0.45)/sr, c = Math.cos(w), al = Math.sin(w)/(2*q), a0 = 1+al;
    let b0, b1, b2; const a1 = -2*c/a0, a2 = (1-al)/a0;
    if (type === "bp"){ b0 = al/a0; b1 = 0; b2 = -al/a0; }
    else if (type === "lp"){ b0 = (1-c)/2/a0; b1 = 2*b0; b2 = b0; }
    else { b0 = (1+c)/2/a0; b1 = -2*b0; b2 = b0; }
    const g = gain === undefined ? 1 : gain, add = out !== undefined && out !== null;
    let x1=0, x2=0, y1=0, y2=0;
    const pre = Math.min(L, Math.round(sr*0.25));
    for (let i=L-pre;i<L;i++){ const v = x[i], y = b0*v+b1*x1+b2*x2-a1*y1-a2*y2; x2=x1; x1=v; y2=y1; y1=y; }
    for (let i=0;i<L;i++){
      const v = x[i], y = b0*v+b1*x1+b2*x2-a1*y1-a2*y2; x2=x1; x1=v; y2=y1; y1=y;
      if (add) out[i] += y*g; else x[i] = y*g;
      if ((i & (STEP-1)) === STEP-1) yield;
    }
  }
  /* pipe: the pressure wave runs to the open end and comes back inverted
     and duller. Reads x circularly; writes the settled pass to out. */
  function* pipe(x, ms, r, damp, sr, out, gain){
    const L = x.length, D = Math.max(2, ms*0.001*sr), Di = Math.floor(D), fr = D-Di;
    const buf = new Float32Array(Di+2), n = Di+2; let p = 0, lp = 0;
    const pre = Math.min(L, Math.round(sr*0.30));
    for (let i=-pre;i<L;i++){
      const a = buf[(p - Di + n) % n], b = buf[(p - Di - 1 + n + n) % n];
      const d = a + (b-a)*fr; lp += (d-lp)*damp;
      const y = x[i < 0 ? i+L : i] - r*lp;
      buf[p] = y; p = p+1 === n ? 0 : p+1;
      if (i >= 0) out[i] += y*gain;
      if ((i & (STEP-1)) === STEP-1) yield;
    }
  }
  function rms(x){ let s = 0; for (let i=0;i<x.length;i++) s += x[i]*x[i]; return Math.sqrt(s/x.length); }
  /* loudness match on what a small speaker can actually play */
  function* finish(x, sr, target, ceil){
    let m = 0; for (let i=0;i<x.length;i++) m += x[i]; m /= x.length;
    for (let i=0;i<x.length;i++) x[i] -= m;
    yield;
    const w = Float32Array.from(x); yield* biquad(w, "hp", 190, 0.6, sr);
    const g = target / Math.max(1e-6, Math.sqrt(0.8*rms(w)**2 + 0.2*rms(x)**2));
    for (let i=0;i<x.length;i++) x[i] = ceil*Math.tanh(x[i]*g/ceil);
  }

  function* engineLoop(id, rpm, on, sr){
    const D = DEF[id], P = 120/rpm, u = Math.min(1, rpm/D.redline);
    const bk = [1, D.bank && D.bank[1] ? D.bank[1] + (0.90 - D.bank[1])*u*0.8 : 0];   /* banks blend as revs climb */
    const rnd = rngOf(hash(id + rpm));             /* same cycle pattern on and off load */
    const cycles = Math.max(8, Math.ceil((rpm < 1500 ? 2.0 : rpm < 3000 ? 1.5 : 1.15)/P));
    const L = Math.round(cycles*P*sr), spc = L/cycles, exact = cycles*120*sr/L;
    const out = new Float32Array(L);
    if (D.ev){ yield* evLoop(out, cycles, on, sr, exact, rnd); return { data:out, rpm:exact }; }
    const idleF = Math.max(0, 1 - Math.max(0, rpm - D.idle*1.15)/(D.idle*1.6));   /* 1 at idle, 0 by ~2.7x */
    const secDeg = P/720, nb = D.bank[1] > 0 ? 2 : 1;
    const ex = [new Float32Array(L), nb === 2 ? new Float32Array(L) : null];
    const knock = D.knock ? new Float32Array(L) : null;
    const blow = secDeg*D.blow, tr = 0.001*D.rise*(on ? 0.62 - 0.34*u : 1.15 - 0.45*u);
    const td = 0.42*blow + 0.00035, push = secDeg*195;
    const aBlow = on ? 1 : 0.42 + 0.25*u, aPush = on ? 0.26 : 0.42 - 0.12*u;
    /* one firing, tabulated per cylinder: fast blowdown, the suction behind it,
       the slower piston push, and the echo from that cylinder's own header pipe.
       No two pipes are the same length, so no two cylinders sound the same */
    const W = Math.min(L-2, Math.ceil(Math.max(td*7, push)*1.2*sr)+2), tabs = [], late = [];
    for (let k=0;k<D.fire.length;k++){
      const tab = new Float32Array(W+2), v = Math.sin(k*2.4 + 1)*0.5 + Math.sin(k*5.1)*0.5;   /* -1..1, fixed per cylinder */
      const w = 1 + 0.16*v, tk = td*w, rk = tr*(1 + 0.30*Math.sin(k*3.7)), suck = on ? 0.34 : 0.20;
      for (let i=0;i<W;i++){
        const t = i/sr; tab[i+1] = aBlow*((1-Math.exp(-t/rk))*Math.exp(-t/tk) - suck*(t/tk)*Math.exp(-t/(tk*1.15))*0.62)
          + (t < push ? aPush*Math.sin(Math.PI*t/push)**2 : 0);
      }
      const e = Math.round(D.hdr[D.fire[k][1]]*(0.40 + 0.17*v)*0.001*sr);
      for (let i=W;i>e;i--) tab[i] -= 0.30*tab[i-e];
      tabs.push(tab); late.push(v*0.004);
      yield;
    }
    let walk = 0;
    for (let c=0;c<cycles;c++){
      walk = walk*0.55 + (rnd()-0.5)*1.1;
      const lope = 1 + D.lope*idleF*(Math.sin(TAU*c*Math.max(2, Math.round(cycles/4.2))/cycles)*0.9 + walk);
      for (let k=0;k<D.fire.length;k++){
        const f = D.fire[k], cv = D.cv*(on ? 1 : 1.7)*(1 + idleF);
        let a = D.cyl[k]*lope*(1 + (rnd()-0.5)*2*cv);
        const miss = rnd(), jr = rnd();
        if (D.brap && idleF > 0 && (k + c) % 2) a *= 1 - D.brap*idleF*(0.45 + 0.55*miss);   /* rotary: weak alternate fires */
        if (!on && miss > 0.86) a *= 0.35;                                                  /* overrun: some cycles barely light */
        const t0 = (c + f[0]/720 + late[k])*spc + (D.lag && f[1] ? D.lag*0.001*sr : 0) + (jr-0.5)*spc*0.0045*(1+idleF), tab = tabs[k];
        const e = ex[f[1]], i0 = Math.ceil(t0), fr = i0 - t0;
        for (let i=0, j=((i0 % L)+L)%L; i<W; i++){
          e[j] += a*(tab[i+1] + (tab[i+2]-tab[i+1])*fr);
          if (++j === L) j = 0;
        }
        if (knock){                                 /* diesel: block ringing after the sharp burn */
          const ka = D.knock*a*(0.55 + 0.9*rnd())*(on ? 1 : 0.55), kw = Math.min(L, Math.round(sr*0.012));
          const m1 = 1480*(0.97+0.06*rnd()), m2 = 2350*(0.97+0.06*rnd()), m3 = 3300;
          for (let i=0;i<kw;i++){
            const t = (i0+i-t0)/sr, env = (1-Math.exp(-t/0.00018))*Math.exp(-t/0.0022);
            const j = (((i0+i) % L)+L)%L;
            knock[j] += ka*env*(Math.sin(TAU*m1*t)*0.55 + Math.sin(TAU*m2*t)*0.34 + Math.sin(TAU*m3*t)*0.12 + (rnd()-0.5)*0.35);
          }
        }
        yield;
      }
    }
    /* turbulence rides on the flow of each pulse */
    const hiss = new Float32Array(L), nAmt = D.noise*(on ? 1 : 0.85);
    for (let i=0;i<L;i++){
      const fl = ex[0][i] + (ex[1] ? ex[1][i]*bk[1] : 0);
      hiss[i] = (rnd()*2-1)*(0.04*aBlow + fl*(0.35 + 0.65*Math.min(1.5, fl)));   /* gas noise comes in puffs, not as a steady hiss */
      if ((i & (STEP-1)) === STEP-1) yield;
    }
    yield* biquad(hiss, "bp", on ? 1500 + 900*u : 950, 0.55, sr);
    const damp = on ? 0.62 : 0.38, mix = new Float32Array(L), z = new Float32Array(L);
    for (let b=0;b<nb;b++){
      let m = 0; const e = ex[b]; for (let i=0;i<L;i++) m += e[i]; m /= L; for (let i=0;i<L;i++) e[i] -= m;
      yield* pipe(e, b ? D.hdr[1] + (D.hdr[0]*1.04 - D.hdr[1])*u*0.8 : D.hdr[0], D.r1, damp, sr, mix, bk[b]);
    }
    for (let i=0;i<L;i++) mix[i] += hiss[i]*nAmt*1.25;
    yield;
    yield* pipe(mix, D.pipe, D.r2, damp*0.8, sr, z, 1);
    /* a loud wave travels faster at its crest than in its trough, so it leans
       forward into a shock front. That is the tearing edge of a real exhaust */
    if (on){
      const s = D.steep*(0.45 + 0.75*u)*0.001*sr/Math.max(1e-6, rms(z)), src = Float32Array.from(z), cap = 0.0011*sr;
      for (let i=0;i<L;i++){
        let q = i; for (let n=0;n<2;n++){ const j = Math.floor(q); q = i + Math.max(-cap, Math.min(cap, s*src[((j % L)+L)%L])); }
        const j = Math.floor(q), fr = q-j, a = src[((j % L)+L)%L]; z[i] = a + (src[(((j+1) % L)+L)%L] - a)*fr;
        if ((i & (STEP-1)) === STEP-1) yield;
      }
    }
    /* wave steepening + muffler: harder drive with load and revs */
    const g = (on ? D.drive*(0.75 + 0.6*u) : 0.55 + 1.0*u)/Math.max(1e-6, rms(z)), bias = on ? 0.28 : 0.10, tb = Math.tanh(bias);
    for (let i=0;i<L;i++) z[i] = Math.tanh(z[i]*g*0.62 + bias) - tb;
    yield;
    for (let i=0;i<L;i++) out[i] = z[i]*D.dry;
    /* rasp: the steep edges of the pulse tearing at the pipe. Clipped on its
       own band, so it opens and shuts with every firing instead of hissing */
    if (D.rasp && on){
      const ra = new Float32Array(L); yield* biquad(z, "bp", D.raspHz, 0.65, sr, ra, 1);
      const k = 1/Math.max(1e-6, rms(ra)), a = D.rasp*rms(z)*(0.55 + 0.65*u);
      for (let i=0;i<L;i++){ const v = ra[i]*k*1.5 - 0.45; ra[i] = Math.max(-0.85, Math.min(1.25, v)) + 0.25*Math.tanh(4*v); }
      yield* biquad(ra, "hp", 420, 0.6, sr);
      for (let i=0;i<L;i++) out[i] += ra[i]*a;
      yield;
    }
    for (const f of D.form){
      const hi = Math.max(0, Math.min(1, (f[0]-300)/1500));
      yield* biquad(z, "bp", f[0], f[1], sr, out, f[2]*(on ? 1 + hi*0.6*u : 1 - hi*(0.62 - 0.55*u)));
    }
    if (D.mech > 0){                               /* valve gear: quiet ticks, once per firing */
      const tick = new Float32Array(L), n = cycles*D.fire.length*2, w = Math.round(sr*0.004), te = new Float32Array(w);
      for (let i=0;i<w;i++) te[i] = Math.exp(-i/(sr*0.0009));
      for (let k=0;k<n;k++){
        const i0 = Math.floor((k+0.35)*L/n), a = D.mech*(0.6+0.8*rnd())*(k%2 ? 0.7 : 1);
        for (let i=0;i<w;i++) tick[(i0+i)%L] += a*(rnd()*2-1)*te[i];
        if (k % 64 === 63) yield;
      }
      yield* biquad(tick, "bp", 3100, 0.9, sr);
      for (let i=0;i<L;i++) out[i] += tick[i]*(1.2 - 0.6*u);
    }
    yield* biquad(out, "hp", D.hp, 0.62, sr);
    {                                              /* open-end radiation lifts the top, more under load */
      const k = 1-Math.exp(-TAU*650/sr), sh = on ? D.air*(1.6 + 2.0*u) : 0.45 + 1.0*u; let l = 0;
      for (let i=L-4000;i<L;i++) l += (out[i]-l)*k;
      for (let i=0;i<L;i++){ const v = out[i]; l += (v-l)*k; out[i] = v + sh*(v-l); }
      yield;
    }
    /* chest: the firing beat itself, kept in the band a phone can move air in.
       Its own soft clip adds the harmonics that let the ear fill in the bass */
    {
      const ch = new Float32Array(L), fHz = rpm/120*D.fire.length, f0 = Math.max(150, Math.min(330, fHz > 330 ? fHz*0.5 : fHz));
      yield* biquad(z, "lp", 420, 0.7, sr, ch, 1); yield* biquad(ch, "bp", f0, 0.75, sr);
      let c = 0; for (let i=0;i<L;i++) c += ch[i]*out[i];      /* same polarity as what is there, so they add up */
      const k = (c < 0 ? -1 : 1)/Math.max(1e-6, rms(ch)), a = D.chest*rms(out)*(on ? 1 : 0.55);
      for (let i=0;i<L;i++) out[i] += a*0.80*Math.tanh(1.3*k*ch[i] + 0.3);
      yield;
    }
    /* punch: lift the front of every pulse over what rings on after it */
    {
      const kf = 1-Math.exp(-1/(0.0009*sr)), ks = 1-Math.exp(-1/(0.028*sr)), p = D.punch*(on ? 1 : 0.6)*(1 - 0.35*u);
      let f = 0, s = 0; const g = new Float32Array(L);
      for (let i=-Math.min(L, Math.round(0.2*sr));i<L;i++){
        const v = Math.abs(out[i < 0 ? i+L : i]); f += (v-f)*kf; s += (v-s)*ks;
        if (i >= 0) g[i] = Math.pow(Math.max(0.25, Math.min(3, f/(s+1e-9))), p);
        if ((i & (STEP-1)) === STEP-1) yield;
      }
      for (let i=0;i<L;i++) out[i] *= g[i];
      yield;
    }
    const lp = on ? D.lp[0]*(0.74 + 0.68*u) : D.lp[1]*(0.85 + 0.8*u);
    yield* biquad(out, "lp", lp, 0.60, sr);
    if (knock){
      const kg = 0.55*rms(out)/Math.max(1e-6, rms(knock))*(on ? 1.30 - 0.40*u : 0.62 - 0.20*u);
      for (let i=0;i<L;i++) out[i] += knock[i]*kg;
    }
    yield* finish(out, sr, 0.10, 0.62);
    return { data:out, rpm:exact };
  }

  /* EV: motor orders + reduction gear mesh + a little tyre-side air.
     Orders are whole/half multiples of shaft speed, so loops close. */
  function* evLoop(out, cycles, on, sr, rpm, rnd){
    const L = out.length, rev = rpm/60, turns = cycles*2;
    const orders = on ? [[3,0.55],[6,1],[9,0.34],[12,0.85],[18,0.30],[24,0.48],[15.5,0.20]]
                      : [[3,0.42],[6,0.62],[9,0.50],[12,0.16],[15.5,0.16],[24,0.05]];
    for (const o of orders){
      const f = o[0]*rev; if (f > 7000) continue;
      const a = o[1]/(1 + Math.pow(f/2300, 2.2))/(1 + Math.pow(130/f, 2)), w = TAU*o[0]*turns/L;
      const am = Math.max(1, Math.round(L/sr*(3 + o[0]*0.21))), ph = o[0]*1.7;
      for (let i=0;i<L;i++){ out[i] += a*Math.sin(w*i)*(1 + 0.10*Math.sin(TAU*am*i/L + ph));
        if ((i & (STEP-1)) === STEP-1) yield; }
    }
    const n = new Float32Array(L); for (let i=0;i<L;i++) n[i] = rnd()*2-1;
    yield* biquad(n, "bp", 700, 0.5, sr, out, on ? 0.34 : 0.26);
    yield* finish(out, sr, 0.10, 0.62);
  }

  /* ---- one-shots and helper loops ---- */
  function* fx(name, sr){
    const rnd = rngOf(hash(name)), N = s => new Float32Array(Math.round(s*sr));
    const peak = (x, p) => { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i=0;i<x.length;i++) x[i] *= p/m; };
    const edges = (x, a, r) => { const na = Math.round(a*sr), nr = Math.round(r*sr);
      for (let i=0;i<na;i++) x[i] *= i/na; for (let i=0;i<nr;i++) x[x.length-1-i] *= i/nr; };
    if (/^(pop|crk)\d/.test(name)){
      /* exhaust pop: shock front + short burning gas tail, rung by the pipe */
      const k = +name[3], big = name[0] === "p", len = big ? 0.30 : 0.10, e = N(len), o = N(len);
      const tail = (big ? 0.020 + k*0.007 : 0.006 + k*0.002);
      for (let i=0;i<e.length;i++){ const t = i/sr;
        e[i] = (1-Math.exp(-t/0.00022))*(Math.exp(-t/(big ? 0.0042 : 0.0016)) - 0.35*Math.exp(-t/0.011))
             + (rnd()*2-1)*0.85*Math.exp(-t/tail)*(1-Math.exp(-t/0.0008)); }
      yield;
      /* silence at the tail keeps the circular run-in quiet */
      const q = Math.round(e.length*0.25); for (let i=0;i<q;i++) e[e.length-1-i] *= (i/q)**2;
      yield* pipe(e, big ? 5.2 + k*0.9 : 2.6 + k*0.5, 0.55, 0.45, sr, o, 1);
      yield* biquad(o, "lp", big ? 2700 - k*250 : 3000, 0.6, sr);
      yield* biquad(o, "hp", big ? 95 : 260, 0.6, sr);
      peak(o, 1.7); for (let i=0;i<o.length;i++) o[i] = Math.tanh(o[i]);
      edges(o, 0.0006, len*0.35); peak(o, 0.85); return { data:o, rpm:0 };
    }
    if (name === "squeal"){
      /* tyre: stick-slip tone with wandering pitch, two contact patches */
      const L = Math.round(2.2*sr), o = new Float32Array(L), x = new Float32Array(L);
      for (const v of [[830,0.60,3],[985,0.40,7]]){
        const dev = new Float32Array(L); let sum = 0;
        const h = [[2,0.018],[5,0.016],[11,0.012],[23,0.010],[41,0.007]].map(a => [a[0]+v[2]%3, a[1], rnd()*TAU]);
        for (let i=0;i<L;i++){ let d = 1; for (const a of h) d += a[1]*Math.sin(TAU*a[0]*i/L + a[2]); dev[i] = d; sum += d;
          if ((i & (STEP-1)) === STEP-1) yield; }
        const cyc = Math.round(v[0]*L/sr); let p = 0; const a1 = rnd()*TAU, a2 = rnd()*TAU;
        for (let i=0;i<L;i++){ p += dev[i]*cyc/sum; const q = TAU*p;
          const am = 0.72 + 0.18*Math.sin(TAU*7*i/L + a1) + 0.14*Math.sin(TAU*29*i/L + a2);
          x[i] += v[1]*am*(Math.sin(q) + 0.42*Math.sin(2*q+0.6) + 0.20*Math.sin(3*q+1.1) + 0.07*Math.sin(4*q));
          if ((i & (STEP-1)) === STEP-1) yield; }
      }
      const n = new Float32Array(L); for (let i=0;i<L;i++) n[i] = rnd()*2-1;
      yield* biquad(n, "bp", 1050, 1.6, sr, o, 1.1);
      for (let i=0;i<L;i++) o[i] = o[i]*(0.6 + 0.4*Math.abs(x[i])) + x[i]*0.55;
      yield* biquad(o, "lp", 3000, 0.6, sr);
      yield* finish(o, sr, 0.10, 0.6); return { data:o, rpm:0 };
    }
    return { data:new Float32Array(8), rpm:0 };
  }
  const bank = bankCore ? bankCore({ TAU, rngOf, hash, biquad, pipe, rms, engineLoop }) : null;   /* 22-sound-bank.js */
  const sfxs = sfxCore ? sfxCore({ TAU, rngOf, hash, biquad, rms }) : null;                               /* 24-sfx.js */
  const sim = simCore ? simCore({ TAU, DEF, rngOf, hash, finish }) : null;                                /* 21b-engine-sim.js */
  return { TAU, DEF, rngOf, hash, make(name, sr){
    if (sim && /^sim_/.test(name)) return sim.start(name, sr); if (sim && /^(pop|crk)\d$/.test(name)) return sim.bang(name, sr);
    const m = /^([a-z0-9]+)_(\d+)_(on|off)$/.exec(name);
    return m && DEF[m[1]] ? (sim && !DEF[m[1]].ev ? sim.loop : engineLoop)(m[1], +m[2], m[3] === "on", sr) : (sfxs && sfxs(name, sr)) || (bank && bank(name, sr)) || fx(name, sr);
  } };
}

/* ---- job queue: Blob worker first, main-thread slices as fallback ----
   The queue stays on the page (two jobs in flight), so an engine swap
   can drop work that is no longer wanted. */
const ESYN = { queue:[], wait:{}, flight:{}, worker:null, tried:false, alive:false, core:null, gen:null, cur:null, timer:0, ms:0 };
function esynDone(name, res){
  const w = ESYN.wait[name]; delete ESYN.wait[name]; delete ESYN.flight[name];
  if (w) w(res || null);
}
function esynPump(){
  if (!ESYN.worker){ if (!ESYN.timer) ESYN.timer = setTimeout(esynSlice, 0); return; }
  while (ESYN.queue.length && Object.keys(ESYN.flight).length < 2){
    const j = ESYN.queue.shift();
    ESYN.flight[j.name] = j; ESYN.worker.postMessage(j);
  }
}
function esynSlice(){
  ESYN.timer = 0;
  if (!ESYN.core) ESYN.core = engSynthCore(soundBankCore, sfxBankCore, engineSimCore);
  const t0 = performance.now();
  try{
    while (performance.now() - t0 < 4){
      if (!ESYN.gen){
        ESYN.cur = ESYN.queue.shift(); if (!ESYN.cur) return;
        ESYN.gen = ESYN.core.make(ESYN.cur.name, ESYN.cur.sr);
      }
      const r = ESYN.gen.next();
      if (r.done){ const n = ESYN.cur.name; ESYN.gen = ESYN.cur = null; esynDone(n, r.value); }
    }
  }catch(e){ const n = ESYN.cur && ESYN.cur.name; ESYN.gen = ESYN.cur = null; if (n) esynDone(n, null); }
  ESYN.ms += performance.now() - t0;
  ESYN.timer = setTimeout(esynSlice, 14);
}
function esynFallback(){               /* worker blocked, broken or silent: finish its jobs here */
  if (ESYN.worker){ try{ ESYN.worker.terminate(); }catch(e){} ESYN.worker = null; }
  ESYN.queue = Object.values(ESYN.flight).concat(ESYN.queue); ESYN.flight = {};
  esynPump();
}
function esynRender(name, sr){
  return new Promise(res => {
    ESYN.wait[name] = res;
    if (!ESYN.tried){
      ESYN.tried = true;
      try{
        const src = "const C=(" + engSynthCore.toString() + ")(" + soundBankCore.toString() + "," + sfxBankCore.toString() + "," + engineSimCore.toString() + ");onmessage=e=>{const n=e.data.name;let r=null;" +
          "try{const g=C.make(n,e.data.sr);for(;;){const s=g.next();if(s.done){r=s.value;break;}}}catch(x){}" +
          "postMessage({name:n,res:r},r?[r.data.buffer]:[]);};";
        ESYN.worker = new Worker(URL.createObjectURL(new Blob([src], { type:"text/javascript" })));
        ESYN.worker.onmessage = e => { ESYN.alive = true; esynDone(e.data.name, e.data.res); esynPump(); };
        ESYN.worker.onerror = e => { if (e && e.preventDefault) e.preventDefault(); esynFallback(); };
        setTimeout(() => { if (!ESYN.alive && ESYN.worker) esynFallback(); }, 5000);
      }catch(e){ ESYN.worker = null; }
    }
    ESYN.queue.push({ name, sr });
    esynPump();
  });
}
function esynDrop(keep){                /* forget queued jobs that keep(name) rejects */
  ESYN.queue = ESYN.queue.filter(j => { if (keep(j.name)) return true; esynDone(j.name, null); return false; });
}
