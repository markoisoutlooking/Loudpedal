const C=(function engSynthCore(bankCore, sfxCore, simCore){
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
})();const L=(function engineLiveCore(h){
  const { TAU, DEF, rngOf, hash } = h, cl = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b-a)*cl(t, 0, 1);
  /* what each engine is made of. cc: liters. spread: how unequal the header pipes are. cam: how much old gas stays in the cylinder at idle (a big cam: some
     beats burn weakly, the next one hard). inl, inHz: intake. tick: valve gear. drag: how hard it is to turn over. catchy: how cleanly it lights.
     flare: revs above idle when it catches, and seconds until they are gone. raw: how much of the shock front is left. chest: overtones of the low beat */
  const X = {
    v8:    { cc:5.7, spread:0.42, uneven:1.5, cam:0.92, inl:1.45, inHz:118, tick:1.7, drag:1.25, catchy:0.45, flare:[900,1.5], raw:1.6, chest:1.9, sag:0.80, side:0.52, cut:108, edge:0.55, choke:1, old:1, hdr:[4.1,4.9], pipe:11.2, back:0.70, body:0.36, steep:1.25, grit:1.5 },
    bbv8:  { cc:7.4, spread:0.55, uneven:1.6, cam:1.10, inl:1.70, inHz:96, tick:2.1, drag:1.50, catchy:0.30, flare:[1100,1.7], raw:1.75, chest:2.2, sag:0.90, side:0.40, cut:92, edge:0.50, choke:1, old:1, hdr:[5.0,6.0], pipe:13.4, back:0.74, body:0.42, steep:1.35, grit:1.9 },
    scv8:  { cc:6.2, spread:0.36, uneven:1.4, cam:0.55, inl:1.10, inHz:140, tick:1.0, drag:1.20, catchy:0.88, flare:[850,1.1], raw:1.65, chest:1.8, sag:0.70, side:0.60, cut:112, edge:0.60, pipe:11.8, back:0.68, body:0.34, steep:1.25, grit:1.6 },
    ttv8:  { cc:4.0, spread:0.26, uneven:1.4, cam:0.20, inl:0.70, inHz:150, tick:0.7, drag:1.05, catchy:0.98, flare:[950,1.0], raw:1.55, chest:1.9, sag:0.60, side:0.66, cut:112, edge:0.55, inj:1, pipe:10.0, back:0.70, body:0.38, steep:1.15, grit:1.7 },
    fpv8:  { cc:4.5, spread:0.16, uneven:1.4, cam:0.25, inl:1.45, inHz:250, tick:0.8, drag:0.95, catchy:0.98, flare:[2000,1.0], raw:1.55, chest:0.9, sag:0.50, side:0.62, cut:150, edge:0.55, back:0.56, steep:1.2, grit:1.6 },
    i4t:   { cc:2.0, spread:0.18, uneven:1.5, cam:0.10, inl:0.80, inHz:190, tick:0.8, drag:0.85, catchy:0.97, flare:[700,0.9], raw:1.85, chest:1.3, sag:0.55, cut:185, edge:0.95, inj:1, back:0.60, body:0.18, steep:1.25, grit:2.1 },
    na4:   { cc:2.0, spread:0.20, uneven:1.5, cam:0.38, inl:1.90, inHz:255, tick:1.3, drag:0.75, catchy:0.95, flare:[1500,0.8], raw:1.65, chest:0.8, sag:0.55, cut:190, edge:0.85, back:0.54, body:0.18, steep:1.2, grit:1.5 },
    i3t:   { cc:1.2, spread:0.24, uneven:1.8, cam:0.12, inl:0.80, inHz:165, tick:0.9, drag:0.65, catchy:0.96, flare:[650,0.8], raw:1.6, chest:1.5, sag:0.62, cut:140, edge:0.70, inj:1, back:0.62, body:0.26, steep:1.0, grit:1.7 },
    sb4:   { cc:1.0, spread:0.12, uneven:1.4, cam:0.22, inl:1.90, inHz:420, tick:1.0, drag:0.45, catchy:1.00, flare:[2600,0.8], raw:1.45, chest:0.5, sag:0.40, cut:240, edge:0.80, back:0.50, body:0.14, steep:1.15, grit:1.3 },
    mv4:   { cc:1.2, spread:0.16, uneven:1.4, cam:0.30, inl:1.85, inHz:380, tick:1.3, drag:0.50, catchy:0.99, flare:[2300,0.8], raw:1.55, chest:0.8, sag:0.45, side:0.80, cut:205, edge:0.80, back:0.54, body:0.18, steep:1.2, grit:1.5 },
    hf4:   { cc:1.44, spread:0.12, uneven:1.4, cam:0.20, inl:1.75, inHz:340, tick:0.9, drag:0.55, catchy:1.00, flare:[1900,0.8], raw:1.45, chest:0.8, sag:0.42, cut:200, edge:0.72, back:0.54, body:0.18, steep:1.15, grit:1.4 },
    sm1:   { cc:0.7, spread:0.0, uneven:1.6, cam:0.50, inl:1.70, inHz:170, tick:1.9, drag:0.80, catchy:0.72, flare:[1300,0.9], raw:1.75, chest:1.6, sag:0.85, cut:120, edge:0.74, back:0.60, body:0.30, steep:1.35, grit:1.8 },
    mt3:   { cc:2.3, spread:0.18, uneven:1.5, cam:0.70, inl:1.70, inHz:150, tick:1.4, drag:1.00, catchy:0.80, flare:[1000,1.0], raw:1.75, chest:1.7, sag:0.70, cut:125, edge:0.72, back:0.62, body:0.32, steep:1.3, grit:1.9 },
    mv6:   { cc:2.44, spread:0.20, uneven:1.5, cam:0.42, inl:1.80, inHz:255, tick:1.1, drag:0.85, catchy:0.94, flare:[1500,0.9], raw:1.60, chest:1.2, sag:0.52, side:0.72, cut:165, edge:0.76, back:0.58, body:0.24, steep:1.25, grit:1.7 },
    dt2:   { cc:2.62, spread:0.06, uneven:1.4, cam:1.25, inl:1.90, inHz:130, tick:2.0, drag:1.00, catchy:0.50, flare:[1500,1.1], raw:2.00, chest:2.3, sag:0.95, cut:100, edge:0.74, back:0.78, body:0.42, steep:1.5, grit:2.0 },
    vtwin: { cc:1.9, spread:0.05, uneven:1.3, cam:0.80, inl:1.50, inHz:105, tick:2.2, drag:1.10, catchy:0.55, flare:[650,1.2], raw:1.8, chest:2.4, sag:1.05, cut:95, edge:0.60, choke:1, old:1, back:0.62, body:0.44, steep:1.4, grit:1.9 },
    i5t:   { cc:2.5, spread:0.26, uneven:1.7, cam:0.22, inl:1.00, inHz:175, tick:1.0, drag:0.90, catchy:0.94, flare:[850,1.0], raw:1.7, chest:1.4, sag:0.55, cut:135, edge:0.75, back:0.62, body:0.28, steep:1.2, grit:2.0 },
    i6:    { cc:3.0, spread:0.13, uneven:1.4, cam:0.20, inl:1.60, inHz:210, tick:1.0, drag:0.95, catchy:0.98, flare:[1300,1.0], raw:1.35, chest:1.0, sag:0.48, cut:150, edge:0.55, back:0.58, body:0.24, steep:1.05, grit:1.3 },
    i6t:   { cc:3.0, spread:0.20, uneven:1.4, cam:0.18, inl:0.85, inHz:160, tick:0.8, drag:1.00, catchy:0.96, flare:[1000,1.0], raw:1.5, chest:1.4, sag:0.50, cut:125, edge:0.60, back:0.64, body:0.32, steep:1.15, grit:2.0 },
    v6:    { cc:3.5, spread:0.30, uneven:1.6, cam:0.16, inl:1.00, inHz:150, tick:0.8, drag:1.00, catchy:0.94, flare:[750,1.0], raw:1.35, chest:1.5, sag:0.52, side:0.60, cut:128, edge:0.65, back:0.62, body:0.32, steep:0.95, grit:1.5 },
    v6t:   { cc:3.5, spread:0.30, uneven:1.6, cam:0.18, inl:0.80, inHz:145, tick:0.7, drag:1.05, catchy:0.97, flare:[900,0.9], raw:1.65, chest:1.6, sag:0.52, side:0.66, cut:120, edge:0.72, inj:1, back:0.64, body:0.30, steep:1.2, grit:2.0 },
    flat4t:{ cc:2.5, spread:0.30, uneven:1.4, cam:0.24, inl:0.85, inHz:155, tick:1.0, drag:0.90, catchy:0.93, flare:[800,1.0], raw:1.7, chest:1.9, sag:0.60, cut:112, edge:0.60, back:0.64, body:0.36, steep:1.2, grit:1.8 },
    flat6: { cc:3.8, spread:0.20, uneven:1.5, cam:0.26, inl:1.70, inHz:225, tick:1.6, drag:0.90, catchy:0.98, flare:[1600,0.9], raw:1.55, chest:0.9, sag:0.48, side:0.62, cut:150, edge:0.70, back:0.56, body:0.22, steep:1.2, grit:1.8 },
    i8:    { cc:5.0, spread:0.22, uneven:1.3, cam:0.30, inl:1.20, inHz:85, tick:2.4, drag:1.45, catchy:0.35, flare:[300,1.6], raw:0.95, chest:2.0, sag:0.72, cut:105, edge:0.40, choke:1, old:1, back:0.66, body:0.40, steep:0.7, grit:1.2 },
    v10:   { cc:5.2, spread:0.17, uneven:1.9, cam:0.24, inl:1.45, inHz:265, tick:0.7, drag:0.95, catchy:1.00, flare:[2300,1.0], raw:1.5, chest:0.8, sag:0.45, side:0.66, cut:165, edge:0.70, back:0.60, body:0.18, steep:1.35, grit:1.9 },
    v12:   { cc:6.5, spread:0.13, uneven:1.7, cam:0.14, inl:1.45, inHz:290, tick:0.6, drag:0.95, catchy:1.00, flare:[2100,1.1], raw:1.4, chest:0.8, sag:0.45, side:0.70, cut:140, edge:0.45, back:0.56, body:0.24, steep:1.1, grit:1.6 },
    w16:   { cc:8.0, spread:0.30, uneven:1.6, cam:0.12, inl:0.75, inHz:120, tick:0.6, drag:1.35, catchy:0.98, flare:[700,1.2], raw:1.6, chest:1.8, sag:0.40, cut:105, edge:0.60, inj:1, back:0.68, body:0.38, steep:1.2, grit:2.8 },
    rotary:{ cc:2.6, spread:0.10, uneven:1.5, cam:0.90, inl:1.00, inHz:235, tick:0.0, drag:0.55, catchy:0.60, flare:[1500,1.3], raw:1.6, chest:0.8, sag:0.30, cut:135, edge:0.65, back:0.66, body:0.30, steep:1.25, grit:2.2 },
    rot4:  { cc:5.2, spread:0.14, uneven:1.5, cam:0.70, inl:1.30, inHz:300, tick:0.0, drag:0.80, catchy:0.55, flare:[2200,1.2], raw:1.75, chest:0.6, sag:0.22, cut:160, edge:0.75, back:0.60, body:0.24, steep:1.4, grit:2.5 },
    dsl:   { cc:3.0, spread:0.22, uneven:1.3, cam:0.00, inl:0.55, inHz:120, tick:1.2, drag:1.60, catchy:0.75, flare:[120,0.8], raw:1.25, chest:1.8, sag:0.86, cut:135, edge:1.05, clat:1.3, body:0.22, refl:2700, grit:3.2, airHz:3800 },
    dslv8: { cc:6.7, spread:0.36, uneven:1.4, cam:0.00, inl:0.50, inHz:90, tick:1.4, drag:2.00, catchy:0.60, flare:[100,1.0], raw:1.35, chest:2.3, sag:0.95, side:0.60, cut:100, edge:0.90, clat:1.7, body:0.30, refl:2300, grit:3.6 }
  }, X0 = { cc:0, spread:0.12, uneven:1.4, cam:0.15, inl:1.0, inHz:0, tick:1, drag:1, catchy:0.9, flare:[600,0.9], raw:1.3, chest:1, sag:0.45, edge:0.6, grit:1.5 };

  function make(id, sr, seed){
    const D = DEF[id], M = Object.assign({}, X0, X[id]), n = D.fire.length, dt = 1/sr, rnd = rngOf((seed || 1) ^ hash(id)), hi = cl((D.redline-5000)/4000, 0, 1), dsl = !!D.knock, rot = /^rot/.test(id);
    const Vd = M.cc ? M.cc*1e-3/n : cl(0.00078*Math.pow(7500/D.redline, 1.3), 0.00026, 0.0011), r = 0.0385 + 9*Vd, CR = dsl ? 16.5 : M.old ? 9.2 : 9.8 + 2.4*hi, A = Vd/(2*r), Vc = Vd/(CR-1), blow = (1500 + 1300*hi)*(rot ? 1.8 : 1), burn = dsl ? 26 : 52, heat = dsl ? 6.5 : 8;
    const I = Vd*Math.max(n, 5)*mix(50, 26, hi), fric = 20 + 3600*Vd*n, visc = 0.10 + 26*Vd*n, exG = 18*Math.pow(0.0062/(Vd*n), 0.75), two = D.bank[1] > 0, nb = two ? 2 : 1, bk = [1, two ? M.side || D.bank[1] + (0.92-D.bank[1])*0.35 : 0];
    /* cylinder size, lever arm, valve opening, and pressure through squeeze and burn, every half degree */
    const V = new Float64Array(1442), G = new Float64Array(1442), F = new Float64Array(1442), PN = new Float64Array(1442), PB = new Float64Array(1442);
    for (let i=0;i<=1441;i++){ const a = i/2, t = a*Math.PI/180, s = Math.sin(t), c = Math.cos(t); V[i] = Vc + A*(r*(1-c) + r*0.14*s*s); G[i] = A*r*s*(1 + 0.28*c)*1e5; const u = Math.sin(Math.PI*cl((a-130)/245, 0, 1)), q = u*u; F[i] = q*(3-2*q)*blow; }
    { let p = 1, b = 0, s0 = 0; for (let i=1080;i<=1440+261;i++){ const j = i % 1440, v = V[j], v0 = V[(i-1) % 1440]; if (i > 1080){ const e = Math.pow(v0/v, 1.32); p *= e; b *= e; }
        if (i >= 1440){ const u = cl((i-1440)/2/burn, 0, 1), s = u*u*(3-2*u); b += (s-s0)*heat*Vd/v; s0 = s; } PN[j] = p; PB[j] = b; if (j === 0){ PN[1440] = p; PB[1440] = b; } } }
    /* the hardest squeeze this engine puts in the starter's way, to measure every other one against */
    let peak = 1; for (let a=0;a<720;a++){ let q = 0; for (let k=0;k<n;k++){ const c = (a + 720-D.fire[k][0]) % 720; if (c >= 540 || c < 130) q += (PN[c*2]-1)*G[c*2]; } peak = Math.max(peak, -q); }
    const cy = D.cyl.map(c => cl(1 + (c-1)*M.uneven, 0.55, 1.4)), cg = D.cyl.map((c, k) => cl(1 + 0.17*M.uneven*Math.sin(k*2.9 + n*1.3 + 0.7), 0.5, 1.6)), dr = new Float64Array(n), off = new Float64Array(n), ang = new Float64Array(n), bank = new Int32Array(n), m = new Float64Array(n), b = new Float64Array(n), pr = new Float64Array(n), v0 = new Float64Array(n), st = new Int32Array(n), hd = new Int32Array(n), hl = new Float64Array(n), last = new Float64Array(n);
    const hdrMs = M.hdr || D.hdr, pipeMs = M.pipe || D.pipe;
    for (let k=0;k<n;k++){ off[k] = 720-D.fire[k][0]; ang[k] = (300 + off[k]) % 720; bank[k] = D.fire[k][1]; m[k] = 1; hl[k] = 1; hd[k] = Math.round((0.0002 + hdrMs[bank[k]]*0.00031*M.spread*(1 + Math.sin(k*2.4+1)*0.6 + Math.sin(k*5.1)*0.4) + (D.lag && bank[k] ? D.lag*0.001 : 0))*sr); if (st[k] = ang[k] >= 540 || ang[k] < 130 ? 0 : ang[k] < 375 ? 1 : 2, st[k] === 1) pr[k] = 1; v0[k] = V[Math.floor(ang[k]*2)]; }
    const bp = (f, q) => { const w = TAU*Math.min(f, sr*0.45)/sr, al = Math.sin(w)/(2*q), a0 = 1+al; return new Float64Array([al/a0, -2*Math.cos(w)/a0, (1-al)/a0, 0, 0, 0, 0]); };
    /* pipes: header echo, tailpipe, shock front; one set for each side */
    const B = [0, 1].slice(0, nb).map(i => ({ cb:new Float32Array(1024), hb:new Float32Array(1024), hd:Math.max(3, Math.round(hdrMs[i]*0.00031*sr)), pb:new Float32Array(4096), pd:Math.min(4000, Math.round(pipeMs*0.00095*(1 + i*0.10)*sr)), s:new Float32Array(1024), j1:bp(520,0.6), j2:bp(1500,0.5), jl:0, q:0, h1:0, l:0, dc:0, prev:0 }));
    const A1 = f => 1 - Math.exp(-TAU*f/sr), aH = A1(4200), aR = A1(M.refl ? M.refl : dsl ? 1500 : 2500 + 1900*hi), aD = A1(25), aJ = A1(900), k75 = 1 - Math.exp(-1.386*44100/sr), z0 = Math.round(70*sr/44100), steep0 = (0.6 + D.steep*1.6)*(M.steep || 1)*sr/44100, back = M.back || 0.66 - 0.10*hi, turb = (0.020 + 0.034*D.noise)*(0.7 + 0.5*M.grit), jet = 0.060*M.grit, body = M.body || 0.40;
    const BP = (c, x) => { const y = c[0]*(x-c[4]) - c[1]*c[5] - c[2]*c[6]; c[4] = c[3]; c[3] = x; c[6] = c[5]; c[5] = y; return y; };
    const rg = (f, q, g) => { const w = TAU*f/sr, R = Math.exp(-w/(2*q)); return new Float64Array([1-R, 2*R*Math.cos(w), -R*R, 0, 0, g]); }, RG = (c, x) => { const y = x*c[0] + c[1]*c[3] + c[2]*c[4]; c[4] = c[3]; c[3] = y; return y*c[5]; };
    const blk = mix(M.old ? 0.86 : 0.92, 1.25, hi), modes = [[205,2.5,0.5],[350,3.5,0.8],[610,5,1.1],[980,7,1.3],[1650,8.5,1.3],[2650,10,1.1],[4100,11,0.8]].map(q => rg(q[0]*blk, q[1], q[2]));
    const nA = [bp(900,0.6), bp(900,0.6)], nB = [bp(2300,0.7), bp(2300,0.7)], ovf = bp(330,0.7), prf = bp(2600,0.6), mdf = bp(950,0.6), inHz = M.inHz || mix(140, 250, hi), in1 = bp(inHz, 2.4), in2 = bp(inHz*2.7, 2.0), in3 = bp(inHz*5.3, 1.4), sc1 = bp(1700,3), sc2 = bp(3100,5), kn1 = rg(1480, 14, 1), kn2 = rg(2350, 16, 0.8), kn3 = rg(3300, 14, 0.5), kA = bp(880*(n > 6 ? 0.8 : 1), 0.55), kB = bp(2100, 0.6);
    const a95 = A1(M.cut || 118), a5 = A1(520), a190 = A1(190), aMu0 = 0; let far = 0, h5 = 0, h1 = 0, h2 = 0, lo = 0, mu = [0, 0], mu2 = [0, 0];
    /* the room it stands in, and one steady loudness from the crank to the roar */
    const taps = [[0.0061,0.5],[0.0113,-0.42],[0.0187,0.36],[0.0263,0.3],[0.0371,-0.24],[0.0532,0.2],[0.0717,-0.16],[0.0943,0.12]].map(t => [Math.round(t[0]*sr), t[1]]), rb = new Float32Array(8192), la = Math.round(0.004*sr), lb = new Float32Array(512), aRoom = A1(2600), aFar = A1(M.airHz || (dsl ? 3300 : mix(4300, 6000, hi))); let rl = 0, env = 0, gs = 0;
    const p = { rpm:0, thr:0, map:0.3, cut:0, open:1, mode:0, room:0.35, cold:0 };
    let loud = 1, pushy = 0, w = 0, fl = 0, Tm = 0, map = 1, thr = 0, gp = 0, ev = 0, hit = 0, kn = 0, i = 0, arm = 0, spin = 0, S = null, catching = 0, t = 0, lit = 0, on = 0, miss = 0, cough = 0, inj = 0, wrun = 0, mode0 = 0; let boom = 0, bph = 0, pe = 0, pc = 0, pT = 0.004, pf1 = null, pf2 = null, ke = 0; const bT = [0.0028, 0.0028], gT = [0.035, 0.035], bang = [0, 0], gas = [0, 0], teeth = Math.round(mix(M.old ? 118 : 150, 128, hi));
    const api = { p, M, D,
      crank(o){ S = o || {}; t = 0; arm = 0; hit += 5; for (let k=0;k<n;k++) hl[k] = S.health ? S.health[k % S.health.length] : 1; },
      /* what is wrong with it: hl = how well each cylinder still seals and burns, slap = a loose piston or bearing */
      set(o){ S = Object.assign(S || {}, o); for (let k=0;k<n;k++) hl[k] = o.health ? o.health[k % o.health.length] : 1; },
      miss(k){ miss = Math.max(miss, k); },
      cough(k){ cough = Math.max(1, Math.round(k*3)); if (k > 0.5 && !dsl) api.pop(0.12 + 0.22*k, 0); },
      pop(g, b, ms, deep){ b = b && two ? 1 : 0; ms = ms || 4.5; deep = deep === undefined ? 0.4 : deep; bang[b] = Math.max(bang[b], g); gas[b] = Math.max(gas[b], g*(0.5 + 0.7*deep)); bT[b] = ms*0.00062; gT[b] = 0.010 + 0.0045*ms*(0.4 + deep); boom = Math.max(boom, g*deep); pe = Math.max(pe, g); pc = Math.max(pc, g); pT = ms*0.00085; const f = 1500*Math.pow(0.26, deep)*(0.8 + 0.4*rnd()); pf1 = bp(f, 0.8); pf2 = bp(f*2.7, 0.7); },
      rpm:() => w*60/TAU, run };
    function run(out, from, to){
      const crank = p.mode === 1, live = p.mode === 2; if (p.mode !== mode0){ if (live && mode0 === 1){ catching = 1; t = 0; lit = 0; hit += 2.2; } else if (live && !mode0){ w = p.rpm*TAU/60; } mode0 = p.mode; }
      const Dd = D.idle, open = p.open, muA = A1(cl(900 + 2600*open*open + 4200*p.thr*open, 500, 16000)), muW = cl(1.25-open, 0, 0.92), stp = steep0*M.raw*(0.55 + 0.5*open), crk = 14*M.raw*(0.6 + 0.45*open), wet = p.room, jo = 0.35 + 0.85*open, fr0 = fric*M.drag*(1 + 1.0*p.cold);
      for (let s=from;s<to;s++){
        i++; t += dt; thr += (p.thr-thr)*dt/0.012; const rpm = w*60/TAU, wn = rnd()*2-1; let T = 0, sum = 0, x0 = 0, x1 = 0, inn = 0;
        map += ((crank ? 1 : p.map)-map)*dt/(p.map > map ? 0.016 : 0.045);
        const idleF = live ? cl(1.55 - rpm/(Dd*1.6), 0, 1)*(1-thr) : 0, u = rpm/D.redline, dA = w*dt*180/Math.PI;
        for (let k=0;k<n;k++){
          let a = ang[k] + dA; if (a < 0) a += 720; if (a >= 720){ a -= 720;                               /* over the top */
            if (b[k] > 0.02 || dsl && live){ const e = b[k]*m[k]; hit += (0.5 + 0.8*rnd())*e*(dsl ? 0 : 0.35 + 0.9*u); if (dsl) kn += (e + 0.34*m[k])*(M.clat || 1)*(0.55 + 0.9*rnd())*(1.35 - 0.5*thr); }
            if (S && S.slap && k === 2 % n) hit += S.slap*(1 + rnd()*0.5)*Math.min(2, rpm/300); }
          ang[k] = a; const j = a*2, q = j | 0, f = j-q;
          if (a >= 540 || a < 130){
            if (st[k]){                                                                 /* the intake valve shuts: what is in there decides the burn */
              st[k] = 0; const cv = D.cv*(1 + 1.6*idleF + (live && thr < 0.1 && rpm > Dd*1.6 ? 1.2 : 0)); let v = cy[k]*(1 + (rnd()-0.5)*2*cv);
              if (M.cam && idleF > 0){ const R = M.cam*idleF; v *= cl(1 + R*(0.62 - 1.35*last[k]) + (rnd()-0.5)*0.35*R, 0.10, 1.45); }
              let fire = live && !(p.cut > 0 && rnd() < p.cut*0.94) ? 1 : 0;
              if (catching){ const c = cl(t/(0.10 + 0.55*(1-M.catchy)*(1 + p.cold)), 0, 1); if (rnd() > M.catchy*0.55 + 0.45*c + (lit > 2 ? 0.25 : 0)) fire = 0; else { lit++; v *= 1.15; } }
              if (p.cold && live && rnd() < p.cold*0.10*(1-M.catchy)*(rpm < Dd*2 ? 1 : 0.2)) fire = 0;
              /* shut throttle, high revs: too little in the cylinder to burn evenly */
              if (live && !catching && thr < 0.08 && rpm > Dd*1.9 && rnd() < (dsl ? 0.9 : 0.34)) fire = 0;
              if (live && miss > 0 && rnd() < 0.8){ fire = 0; miss--; }
              if (crank && cough > 0){ fire = 1; cough--; pushy = 1.2; }
              m[k] = map*(dsl ? (1.05 + 0.1*map) : 1)*hl[k]*(crank ? 0.95 : 0.80 + 0.34*Math.sin(Math.PI*cl(u*0.95 + 0.08, 0, 1)));
              b[k] = fire && hl[k] > 0.12 ? v*(0.4 + 0.6*hl[k])*(dsl ? cl(0.13 + (live ? 0.95*thr : 0.6) + (catching ? 0.4 : 0), 0, 1.05) : 1) : 0; last[k] = b[k]; dr[k] = cl(dr[k]*0.93 + (rnd()-0.5)*0.10*M.uneven, -0.3, 0.3);   /* each cylinder has its good and its weak moments */
            }
            const P = m[k]*(PN[q] + (PN[q+1]-PN[q])*f + b[k]*(PB[q] + (PB[q+1]-PB[q])*f)); T += (P-1)*(G[q] + (G[q+1]-G[q])*f); sum += P;
          } else if (a < 375){
            const v = V[q] + (V[q+1]-V[q])*f; if (st[k] !== 1){ st[k] = 1; pr[k] = m[k]*(PN[260] + b[k]*PB[260]); } else pr[k] *= 1 - 1.3*(v-v0[k])/v;
            const d = (pr[k]-1)*Math.min(1, F[q]*dt); pr[k] -= d; v0[k] = v; T += (pr[k]-1)*G[q]; const y = B[bank[k]]; y.cb[(i + hd[k]) & 1023] += d*v*sr*(cg[k] + dr[k]);
          } else {
            if (st[k] !== 2){ st[k] = 2; ev += (0.25 + 0.5*rnd())*M.tick*cl(rpm/900, 0.12, 1.6); if (M.inj && live) inj = 1; }
            inn += Math.max(0, G[q])*1e-5*w*map;
          }
        }
        /* the crank: the starter pushes against every squeeze; a running engine follows the game's revs, but every burn still kicks it */
        let Ts = 0;
        if (crank){ wrun += (p.rpm*TAU/60-wrun)*dt/0.06; const q = cl(T/peak, -1, 1), g0 = cl((t-0.03)/0.05, 0, 1); Ts = g0*cl(0.45 - q*0.55, 0.08, 1); if (cough > 0 || lit) fl += 0; w += (wrun*g0*cl(1 + q*M.sag*(1 + 0.25*p.cold), 0.16, 2.0)*(1 + pushy) - w)*dt/0.018; pushy *= 1 - dt/0.10; }
        else if (catching || !live){
          if (catching){ const goal = p.rpm; if (rpm < goal) T += (goal-rpm)/Dd*fric*1.6; const up = Dd*0.62*cl(t/(0.12 + 0.65*(1-M.catchy)), 0.25, 1); if (rpm < up) { w += (up-rpm)*dt*2.5; w = Math.max(w, up*0.42*TAU/60); } if (rpm > goal*0.93 || t > 0.75){ catching = 0; wrun = w; fl = 0; } }
          const f = fr0 + w*visc*(live || crank ? 1 : 2.2); if (w > 0) T -= f; else if (T > 0) T = Math.max(0, T-fric); w = Math.max(w + T/I*dt, 0); if (!live && !crank && w < 3) w = 0;
        } else {
          const goal = p.rpm*TAU/60; wrun += (goal-wrun)*dt/0.022; Tm += (T-Tm)*dt/0.09; fl += (T-Tm)/(I*2.2*Math.max(40, w))*dt - fl*dt/0.10; fl = cl(fl, -0.10, 0.10); w = wrun*(1 + fl);
        }
        spin = crank ? Math.max(w, 0) : spin*(1 - dt/0.11);
        let g = 0; if (crank || spin > 0.5){ arm += spin/TAU*teeth*dt; const q = arm*TAU; g = (Math.sin(q) + 0.7*Math.sin(2*q+0.6) + 0.45*Math.sin(3*q+1.9) + 0.3*Math.sin(5*q) + 0.35*Math.sin(q*0.5+0.3))*(0.12 + 0.88*Math.pow(Ts, 1.5))*(1 + 0.28*Math.sin(q/teeth*8.2) + 0.3*(rnd()-0.5))*cl(spin*60/TAU/110, 0, 1)*0.6; g = Math.tanh(g*1.6)*(M.old ? 0.85 : 0.6); }
        /* fuel that lights in the pipe */
        for (let q=0;q<nb;q++) if (gas[q] > 0.002){ const v = (bang[q]*(1 + 0.9*(rnd()*2-1))*6 + gas[q]*(rnd()*2-1)*2.2)/exG; bang[q] *= 1 - dt/bT[q]; gas[q] *= 1 - dt/gT[q]; B[q].cb[(i+4) & 1023] += v; }
        /* down the pipes */
        let ex = 0; for (let q=0;q<nb;q++){ const y = B[q], c = i & 1023; let x = y.cb[c]; y.cb[c] = 0; y.q += (x-y.q)*k75; x = y.q*exG; y.h1 += (y.hb[(i-y.hd) & 1023]-y.h1)*aH; x -= 0.68*y.h1; y.hb[c] = x;
          let ax = Math.abs(x); ax /= 1 + ax*0.16; const nz = (rnd()*2-1)*Math.sqrt(ax)*turb*(1 + ax*0.5)*(0.6 + 0.5*open); x += BP(nA[q], nz)*1.6 + BP(nB[q], nz)*0.9;
          y.l += (y.pb[(i-y.pd) & 4095]-y.l)*aR; let z = x - back*y.l; y.pb[i & 4095] = z; mu[q] += (z-mu[q])*muA; mu2[q] += (mu[q]-mu2[q])*muA; z += (mu2[q]-z)*muW;
          y.s[c] = z; const dl = cl(z0 - stp*z/(1 + Math.abs(z)*0.11), 1, 900), d0 = dl | 0, s0 = y.s[(i-d0) & 1023], zz = s0 + (y.s[(i-d0-1) & 1023]-s0)*(dl-d0); y.dc += (zz-y.dc)*aD; 
          /* gas rushing out of the tip: hoarse, and it swells with every single beat */
          let az = Math.abs(zz-y.dc); az = az/(1 + az*0.10); y.jl += (az-y.jl)*aJ; const jn = (rnd()*2-1)*y.jl*jet*jo; ex += ((zz-y.prev)*crk*sr/44100 + (zz-y.dc)*body + BP(y.j1, jn)*2.6 + BP(y.j2, jn)*1.9)*bk[q]; y.prev = zz; }
        const exc = ev*3 + g*0.35 + hit*(1 + 0.5*wn) + (sum-gp)*(dsl ? 7 : 4.5)*cl(1.6-u, 0.5, 1.6); gp = sum; ev *= 0.55; hit = hit > 0.01 ? hit*0.72 : 0; let me = 0; for (let q=0;q<7;q++) me += RG(modes[q], exc);
        let ck = 0; if (dsl){ const e = kn*(1 + wn*0.5); kn *= 0.80; if (kn < 1e-4) kn = 0; ke += e*0.5; ke *= 1 - dt/0.0016; ck = BP(kA, wn*ke)*30 + BP(kB, wn*ke)*24 + (RG(kn1, e)*0.7 + RG(kn2, e) + RG(kn3, e))*26; }
        const ns = inn*30*(0.25 + 1.1*thr*thr + (M.choke && live ? 0.10 : 0))*(wn*0.45 + 0.55)*M.inl, air = BP(in1, ns)*1.6 + BP(in2, ns)*1.25 + BP(in3, ns)*0.9;
        if (boom > 0.003){ bph += dt*TAU*(62 + 90*boom); boom *= 1 - dt/0.055; } let v = Math.sin(bph)*boom*7 + ex*(two ? 0.75 : 0.95)*1.7 + me*1.3 + g*0.42 + ck + air; if (inj){ v += wn*0.02; inj *= 0.9; if (inj < 0.01) inj = 0; }
        /* what a phone can play: no wasted bass, and the low beat as overtones */
        h1 += (v-h1)*a95; let o = v-h1; h2 += (o-h2)*a95; o -= h2; lo += (v-lo)*a190; const lq = lo*gs*2.2, alo = Math.abs(lq); o += BP(ovf, alo*1.3 + lq*alo)*0.8*M.chest/(gs*2.2 + 0.02) + BP(prf, o)*2.2 + BP(mdf, o)*1.5;
        h5 += (o-h5)*a5; o += (o-h5)*M.edge; loud += ((crank ? 2.4 : catching ? 2.0 : 1)-loud)*dt/0.05; o *= loud; const c = i & 8191; let rm = 0; for (let q=0;q<8;q++) rm += rb[(i-taps[q][0]) & 8191]*taps[q][1]; rm *= wet; rb[c] = o + rm*0.55; rl += (rm-rl)*aRoom; o += rl; far += (o-far)*aFar; o = far*0.94 + o*0.06;   /* a few meters of air */
        const dv = dsl ? 0.62 : 0.52, pk = Math.abs(o)*dv; env = pk > env ? pk : env + (pk-env)*dt/0.11; const gt = dv/Math.pow(1 + env*env/0.09, 0.445); gs += (gt-gs)*(gt < gs ? 0.02 : 0.004); const o1 = lb[(i-la) & 511]; lb[i & 511] = o; 
        /* a pop leaves the tip on its own: a crack, then what burns on behind it */
        let pv = 0; if (pe > 0.004){ const nn = rnd()*2-1; pv = (BP(pf1, nn*(pe + 0.35*pc))*3.1 + BP(pf2, nn*pe)*2.0)*0.92*(0.55 + 0.45*open); pe *= 1 - dt/pT; pc *= 1 - dt/(pT*4.5); if (boom > 0.003) pv += Math.sin(bph)*boom*0.42; }
        out[s] = 0.93*Math.tanh((o1*gs*2.3*(1 - 0.35*Math.min(1, pe)) + pv)/0.93);
      }
      if (!(w === w)) w = 0;
    }
    return api;
  }
  return { make, X };
})({TAU:C.TAU,DEF:C.DEF,rngOf:C.rngOf,hash:C.hash});const N=["rpm","thr","map","cut","open","mode","room","cold"];registerProcessor('lp-engine',class extends AudioWorkletProcessor{static get parameterDescriptors(){return N.map(n=>({name:n,defaultValue:n==='open'?1:0,minValue:0,maxValue:20000,automationRate:'k-rate'}))}constructor(){super();this.v=null;this.old=null;this.f=0;this.b=new Float32Array(128);this.c=new Float32Array(64);this.h=0;this.z=0;this.q=0;this.ms=0;this.n=0;this.bad=0;this.port.onmessage=e=>{const d=e.data;if(d.half)this.h=1;if(d.id){this.old=this.v;this.f=1;this.v=L.make(d.id,this.h?sampleRate/2:sampleRate,d.seed);this.vh=this.h;this.q=0;return;}const v=this.v;if(d.end)this.dead=true;if(!v)return;if(d.crank)v.crank(d.crank);if(d.set)v.set(d.set);if(d.cough)v.cough(d.cough);if(d.miss)v.miss(d.miss);if(d.pop)v.pop(d.pop,d.bank,d.ms,d.deep);}}process(i,o,p){if(this.dead)return false;const x=o[0][0],v=this.v;if(!v||!x)return true;for(const n of N)v.p[n]=p[n][0];if(!v.p.mode&&v.rpm()<2){if(++this.q>900){this.old=null;return true;}}else this.q=0;const t=Date.now();if(this.vh){const c=this.c;v.run(c,0,64);let z=this.z;for(let k=0;k<64;k++){const a=c[k];x[2*k]=(z+a)/2;x[2*k+1]=a;z=a;}this.z=z;}else v.run(x,0,x.length);if(this.old){const w=this.old,b=this.b;for(const n of N)w.p[n]=p[n][0];w.p.rpm=Math.min(w.p.rpm,w.D.redline);if(this.vh)b.fill(0);else w.run(b,0,x.length);for(let k=0;k<x.length;k++){this.f-=1/(sampleRate*0.06);const f=this.f>0?this.f:0;x[k]=x[k]*(1-f)+b[k]*f;}if(this.f<=0)this.old=null;}this.ms+=Date.now()-t;if(++this.n>=700){const u=this.ms/(this.n*128000/sampleRate);this.n=this.ms=0;if(u>0.6){if(++this.bad>=2){this.bad=0;this.port.postMessage({slow:u});}}else{this.bad=0;this.port.postMessage({use:u});}}for(let c=1;c<o[0].length;c++)o[0][c].set(x);return true;}});