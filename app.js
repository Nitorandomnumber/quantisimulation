/* ============================================================================
   WEB-BASED DISCRETE-EVENT SIMULATION OF TRICYCLE QUEUING & DISPATCH
   Four Selected TODA Terminals in Daet, Camarines Norte
   - Obj 1: Explicit AM/PM Passenger Target Rule + Visual FIFO Queue & Dispatch
   - Obj 2: Animated Passengers Walking to TODA + Classifications + Day Factors
   - Alternative Impact: Total Passengers Served, Load Split & Matched t-Tests
   ============================================================================ */

// 1. SEEDED PRNG (Mulberry32) FOR MATCHED REPLICATIONS
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function expDraw(mean, rng) { return -mean * Math.log(Math.max(rng(), 1e-12)); }
function normalDraw(mean, sd, rng) {
  const z = Math.sqrt(-2 * Math.log(Math.max(rng(), 1e-12))) * Math.cos(2 * Math.PI * rng());
  return mean + z * sd;
}
const fmtUnit = id => `T${String(id).padStart(2, '0')}`;

// 2. DAY-OF-WEEK QUEUING & STUDENT POPULATION FACTORS (Objective 2)
const DAY_PROFILES = {
  Monday:    { short: 'MON', demandMult: 1.35, shares: { student: 0.60, worker: 0.25, general: 0.15 }, isWeekday: true,  note: 'Peak Monday school rush (+35% volume, 60% students; +12% student surge during afternoon dismissal).' },
  Tuesday:   { short: 'TUE', demandMult: 1.30, shares: { student: 0.58, worker: 0.26, general: 0.16 }, isWeekday: true,  note: 'High Tuesday student density (+30% volume, 58% students; heavy school dismissal peak).' },
  Wednesday: { short: 'WED', demandMult: 1.00, shares: { student: 0.50, worker: 0.30, general: 0.20 }, isWeekday: true,  note: 'Regular midweek baseline (1.00× volume, 50% students, 30% workers, 20% general).' },
  Thursday:  { short: 'THU', demandMult: 1.00, shares: { student: 0.48, worker: 0.32, general: 0.20 }, isWeekday: true,  note: 'Regular weekday operations (1.00× volume, 48% students, 32% workers, 20% general).' },
  Friday:    { short: 'FRI', demandMult: 1.05, shares: { student: 0.50, worker: 0.28, general: 0.22 }, isWeekday: true,  note: 'Slightly elevated Friday commuting (+5% volume, 50% students, 22% market/errands).' },
  Saturday:  { short: 'SAT', demandMult: 0.75, shares: { student: 0.18, worker: 0.30, general: 0.52 }, isWeekday: false, note: 'Weekend drop in students (0.75× volume, only 18% students; dominated by market/general riders).' },
  Sunday:    { short: 'SUN', demandMult: 0.60, shares: { student: 0.08, worker: 0.15, general: 0.77 }, isWeekday: false, note: 'Lowest student density (0.60× volume, 8% students; slower off-peak fill-up times).' }
};

const PAX_STYLE = {
  student: { code: 'STU', label: 'Student', color: '#38bdf8' },
  worker:  { code: 'WRK', label: 'Worker',  color: '#2dd4bf' },
  general: { code: 'GEN', label: 'General', color: '#e2e8f0' }
};

// 3. FOUR DAET TODA TERMINAL PROFILES (Exact Coordinates + Walking Approach Spawns)
const TERMINALS = {
  mapatoda: {
    id: 'MAPATODA',
    name: 'MAPATODA (Nelson Hardware – Boundary Basud)',
    baseSeed: 100, simTime: 750, startClockMin: 390, noonTime: 330, peakStart: 510, peakEnd: 690,
    capAM: 4, capPM: 4, baseTimeLimit: Infinity, baseTimerOrigin: 'none',
    defaultAltLimit: 10.0, boardTime: 0.35, paxGroupOffPeak: 6.5, paxGroupPeak: 1.2,
    roundTripMean: 40.0, rejoinProb: 1.0, fleetSize: 14, initTrikes: 8, initPax: 1,
    center: [14.11491, 122.95574], zoom: 17,
    frontPos: [14.11491, 122.95574], paxAreaPos: [14.11502, 122.95580], queueDir: [0, 0.00004],
    approachSpawns: [[14.11562, 122.95575], [14.11512, 122.95505], [14.11548, 122.95638]],
    routeAnchors: [[14.11491, 122.95574], [14.11310, 122.95585], [14.10950, 122.95620], [14.10450, 122.95660]],
    snappedRoute: null,
    ruleDesc: '<b>MAPATODA Baseline:</b> 6:30 AM–7:00 PM · Fixed <b>4 pax all day</b> (no time limit) · Round trip ~40 min.'
  },
  comatoda: {
    id: 'COMATODA',
    name: 'COMATODA (Brgy. 6 – Cobangbang)',
    baseSeed: 200, simTime: 750, startClockMin: 420, noonTime: 300, peakStart: 480, peakEnd: 660,
    capAM: 4, capPM: 4, baseTimeLimit: Infinity, baseTimerOrigin: 'none',
    defaultAltLimit: 10.0, boardTime: 0.35, paxGroupOffPeak: 5.8, paxGroupPeak: 1.5,
    roundTripMean: 20.0, rejoinProb: 1.0, fleetSize: 9, initTrikes: 5, initPax: 1,
    center: [14.11493, 122.95565], zoom: 17,
    frontPos: [14.11493, 122.95565], paxAreaPos: [14.11493, 122.95552], queueDir: [-0.00004, 0],
    approachSpawns: [[14.11552, 122.95548], [14.11490, 122.95488], [14.11432, 122.95532]],
    routeAnchors: [[14.11493, 122.95565], [14.11440, 122.95740], [14.11120, 122.95870], [14.10510, 122.96060]],
    snappedRoute: null,
    ruleDesc: '<b>COMATODA Baseline:</b> 7:00 AM–7:30 PM · Fixed <b>4 pax all day</b> (no time limit) · Round trip ~20 min.'
  },
  lagon: {
    id: 'LAG-ON TODA',
    name: 'Lag-on TODA (Lag-on – Centro)',
    baseSeed: 300, simTime: 780, startClockMin: 390, noonTime: 330, peakStart: 510, peakEnd: 690,
    capAM: 3, capPM: 4, baseTimeLimit: 8.0, baseTimerOrigin: 'first_pax',
    defaultAltLimit: 5.0, boardTime: 0.35, paxGroupOffPeak: 6.2, paxGroupPeak: 1.4,
    roundTripMean: 6.0, rejoinProb: 1.0, fleetSize: 6, initTrikes: 4, initPax: 1,
    center: [14.11659, 122.95462], zoom: 17,
    frontPos: [14.11659, 122.95462], paxAreaPos: [14.11659, 122.95448], queueDir: [0.00004, 0],
    approachSpawns: [[14.11658, 122.95382], [14.11595, 122.95442], [14.11715, 122.95410]],
    routeAnchors: [[14.11659, 122.95462], [14.11450, 122.94950], [14.11380, 122.94500], [14.11310, 122.94080]],
    snappedRoute: null,
    ruleDesc: '<b>Lag-on TODA Baseline:</b> 6:30 AM–7:30 PM · <b>AM 3 pax / PM 4 pax</b> + existing <b>8.0-min timer</b> · Short ~6 min hop.'
  },
  alatoda: {
    id: 'ALATODA',
    name: 'ALATODA (Alawihao – Centro)',
    baseSeed: 400, simTime: 660, startClockMin: 420, noonTime: 300, peakStart: 480, peakEnd: 630,
    capAM: 3, capPM: 4, baseTimeLimit: Infinity, baseTimerOrigin: 'none',
    defaultAltLimit: 10.0, boardTime: 0.35, paxGroupOffPeak: 5.6, paxGroupPeak: 1.1,
    roundTripMean: 52.0, rejoinProb: 1.0, fleetSize: 18, initTrikes: 10, initPax: 1,
    center: [14.11741, 122.95414], zoom: 17,
    frontPos: [14.11741, 122.95414], paxAreaPos: [14.11741, 122.95400], queueDir: [0.00004, 0],
    approachSpawns: [[14.11740, 122.95335], [14.11682, 122.95395], [14.11798, 122.95365]],
    routeAnchors: [[14.11741, 122.95414], [14.11520, 122.94800], [14.11250, 122.93800], [14.10930, 122.92910]],
    snappedRoute: null,
    ruleDesc: '<b>ALATODA Baseline:</b> 7:00 AM–6:00 PM · Separate <b>AM 3 pax / PM 4 pax</b> rule (no timer) · Round trip ~52 min.'
  }
};

// 4. MATCHED INPUT GENERATOR (Day-of-Week Demand + Passenger Classification)
function pickPaxType(dayProf, isPeak, rng) {
  let stu = dayProf.shares.student;
  let wrk = dayProf.shares.worker;
  let gen = dayProf.shares.general;
  if (isPeak && dayProf.isWeekday) {
    // School dismissal student surge during afternoon peak
    stu = Math.min(0.80, stu + 0.12);
    const rem = 1 - stu;
    const sumOther = wrk + gen;
    wrk = (wrk / sumOther) * rem;
    gen = (gen / sumOther) * rem;
  }
  const u = rng();
  if (u < stu) return 'student';
  if (u < stu + wrk) return 'worker';
  return 'general';
}

function generateMatchedInputs(cfg, dayName, seed) {
  const dayProf = DAY_PROFILES[dayName];
  const rngArr = mulberry32(seed);
  const rngInit = mulberry32(seed + 5000);

  const paxSchedule = [];
  let t = 0;
  let pid = 1;
  while (true) {
    const isPeak = t >= cfg.peakStart && t <= cfg.peakEnd;
    const baseMean = isPeak ? cfg.paxGroupPeak : cfg.paxGroupOffPeak;
    const effMean = baseMean / dayProf.demandMult; // Higher multiplier -> faster arrivals
    t += expDraw(effMean, rngArr);
    if (t > cfg.simTime) break;

    const u = rngArr();
    const groupSize = u < 0.78 ? 1 : (u < 0.96 ? 2 : 3);
    const groupType = pickPaxType(dayProf, isPeak, rngArr);
    const pathIdx = Math.floor(rngArr() * 3);
    for (let g = 0; g < groupSize; g++) {
      paxSchedule.push({ id: pid++, arrT: t, type: groupType, groupSize, pathIdx });
    }
  }

  const initPaxList = [];
  for (let i = 0; i < cfg.initPax; i++) {
    initPaxList.push({ id: -(i + 1), arrT: 0, type: pickPaxType(dayProf, false, rngInit), groupSize: 1, pathIdx: 0 });
  }

  const initOnRouteCount = Math.max(0, cfg.fleetSize - cfg.initTrikes);
  const initReturns = [];
  for (let i = 0; i < initOnRouteCount; i++) {
    const retT = 2 + rngInit() * Math.max(3, cfg.roundTripMean - 2);
    initReturns.push({ id: cfg.initTrikes + i + 1, returnT: retT });
  }

  const rtDraws = [];
  const rtSd = cfg.roundTripMean * 0.2;
  for (let i = 0; i < 800; i++) {
    rtDraws.push(Math.max(2.0, normalDraw(cfg.roundTripMean, rtSd, rngInit)));
  }

  return { dayName, dayProf, paxSchedule, initPaxList, initReturns, rtDraws };
}

// 5. SINGLE-TERMINAL DISCRETE-EVENT ENGINE (AM/PM Rule + Explicit FIFO + Classes)
class TerminalDES {
  constructor(cfg, scenario, altWaitLimit, matchedInputs, onEvent = null) {
    this.cfg = cfg;
    this.scenario = scenario;
    this.altWaitLimit = altWaitLimit;
    this.inputs = matchedInputs;
    this.onEvent = onEvent;

    if (scenario === 'Baseline') {
      this.timerOrigin = cfg.baseTimerOrigin;
      this.waitLimit = cfg.baseTimerOrigin === 'none' ? Infinity : cfg.baseTimeLimit;
    } else {
      this.timerOrigin = 'first_pax';
      this.waitLimit = altWaitLimit;
    }

    this.t = 0;
    this.done = false;
    this.paxIdx = 0;
    this.rtIdx = 0;
    this.tMonitor = 0;
    this.noonSwitched = false;
    this.fifoTicketSeq = 1;
    this.lastTailUnitId = null;

    this.paxWaitQ = matchedInputs.initPaxList.map(p => ({ ...p }));
    this.trikeQ = [];
    for (let i = 0; i < cfg.initTrikes; i++) {
      this.trikeQ.push({ id: i + 1, enterQueueT: 0, fifoTicket: this.fifoTicketSeq++ });
      this.lastTailUnitId = i + 1;
    }
    this.onRoute = matchedInputs.initReturns.map(r => ({
      id: r.id, departT: Math.max(0, r.returnT - cfg.roundTripMean), returnT: r.returnT, paxCount: cfg.capAM
    }));

    this.front = null;
    this.paxLog = []; // { totalWait, waitNoTrike, waitFillUp, type }
    this.drvLog = []; // { totalWait, waitBeforeFront, waitAtFront, paxCount, cap, byLimit }
    this.monData = [];

    this._assignFrontFIFO(false);
    this._processLoadingAndDispatch();
  }

  _getCurrentTarget() {
    return this.t < this.cfg.noonTime ? this.cfg.capAM : this.cfg.capPM;
  }

  _getTimerRef(fr) {
    if (this.timerOrigin === 'first_pax') return fr.aboard[0].arrT;
    if (this.timerOrigin === 'first_board') return fr.firstBoardT;
    if (this.timerOrigin === 'loading_start') return fr.reachFrontT;
    return Infinity;
  }

  _assignFrontFIFO(announce = true) {
    if (this.front === null && this.trikeQ.length > 0) {
      // STRICT FIFO: shift() removes the unit that entered the queue earliest
      const tr = this.trikeQ.shift();
      this.front = {
        id: tr.id,
        fifoTicket: tr.fifoTicket,
        enterQueueT: tr.enterQueueT,
        reachFrontT: this.t,
        firstBoardT: null,
        cap: this._getCurrentTarget(),
        aboard: [],
        boarding: false,
        boardDone: Infinity
      };
      if (announce && this.onEvent) {
        this.onEvent('fifo', `FIFO: ${fmtUnit(tr.id)} (Ticket #${tr.fifoTicket}) moved from #1 NEXT to Loading Front`, this.t);
      }
    }
  }

  _processLoadingAndDispatch() {
    while (this.front !== null) {
      if (this.front.boarding) break;

      // Board waiting passengers FIFO
      if (this.front.aboard.length < this.front.cap && this.paxWaitQ.length > 0) {
        const p = this.paxWaitQ.shift();
        p.boardStartT = this.t;
        if (this.front.firstBoardT === null) this.front.firstBoardT = this.t;
        this.front.aboard.push(p);
        this.front.boarding = true;
        this.front.boardDone = this.t + this.cfg.boardTime;
        break;
      }

      const nAb = this.front.aboard.length;
      const fullLoad = nAb >= this.front.cap;
      let limitHit = false;

      if (!fullLoad && nAb >= 1 && this.paxWaitQ.length === 0 && Number.isFinite(this.waitLimit)) {
        if (this.t - this._getTimerRef(this.front) >= this.waitLimit - 1e-9) {
          limitHit = true;
        }
      }

      if (fullLoad || limitHit) {
        const fr = this.front;
        const drvTotal = this.t - fr.enterQueueT;
        const drvBefore = fr.reachFrontT - fr.enterQueueT;
        const drvAtFront = this.t - fr.reachFrontT;

        this.drvLog.push({
          totalWait: drvTotal,
          waitBeforeFront: drvBefore,
          waitAtFront: drvAtFront,
          paxCount: nAb,
          cap: fr.cap,
          byLimit: limitHit ? 1 : 0
        });

        for (const p of fr.aboard) {
          this.paxLog.push({
            totalWait: this.t - p.arrT,
            waitNoTrike: p.boardStartT - p.arrT,
            waitFillUp: this.t - p.boardStartT,
            type: p.type
          });
        }

        const rt = this.inputs.rtDraws[this.rtIdx % this.inputs.rtDraws.length];
        this.rtIdx++;
        this.onRoute.push({ id: fr.id, departT: this.t, returnT: this.t + rt, paxCount: nAb });

        if (this.onEvent) {
          const tag = fullLoad ? `TARGET FULL (${nAb}/${fr.cap})` : `WAIT LIMIT (${nAb}/${fr.cap})`;
          this.onEvent(fullLoad ? 'full' : 'limit',
            `DISPATCH ${fmtUnit(fr.id)} — ${tag} | Queue ${drvBefore.toFixed(1)}m + Front ${drvAtFront.toFixed(1)}m`, this.t);
        }

        this.front = null;
        this._assignFrontFIFO(true);
      } else {
        break;
      }
    }
  }

  stepTo(targetTime) {
    const limit = Math.min(targetTime, this.cfg.simTime);
    while (!this.done) {
      const nextPax = this.paxIdx < this.inputs.paxSchedule.length ? this.inputs.paxSchedule[this.paxIdx].arrT : Infinity;

      let nextRet = Infinity, retIdx = -1;
      for (let i = 0; i < this.onRoute.length; i++) {
        if (this.onRoute[i].returnT < nextRet) { nextRet = this.onRoute[i].returnT; retIdx = i; }
      }

      const nextBoard = (this.front && this.front.boarding) ? this.front.boardDone : Infinity;

      let nextLimit = Infinity;
      if (this.front && !this.front.boarding && this.front.aboard.length > 0 &&
          this.paxWaitQ.length === 0 && Number.isFinite(this.waitLimit)) {
        nextLimit = Math.max(this.t, this._getTimerRef(this.front) + this.waitLimit);
      }

      const nextNoon = (!this.noonSwitched && this.cfg.capAM !== this.cfg.capPM) ? this.cfg.noonTime : Infinity;

      const cands = [nextPax, nextRet, nextBoard, nextLimit, this.tMonitor, nextNoon];
      let ev = 0, tNext = cands[0];
      for (let i = 1; i < cands.length; i++) {
        if (cands[i] < tNext) { tNext = cands[i]; ev = i; }
      }

      if (tNext > limit) {
        this.t = limit;
        if (limit >= this.cfg.simTime) this.done = true;
        break;
      }
      this.t = tNext;

      if (ev === 0) {
        const p = this.inputs.paxSchedule[this.paxIdx++];
        this.paxWaitQ.push({ ...p });
        if (this.onEvent && this.front === null && this.paxWaitQ.length === 1) {
          this.onEvent('notrike', `${PAX_STYLE[p.type].label} #${p.id} arrived — waiting for available tricycle`, this.t);
        }
      } else if (ev === 1) {
        const tr = this.onRoute.splice(retIdx, 1)[0];
        const ticket = this.fifoTicketSeq++;
        // STRICT FIFO: push() appends returning unit to the back (TAIL) of the line
        this.trikeQ.push({ id: tr.id, enterQueueT: this.t, fifoTicket: ticket });
        this.lastTailUnitId = tr.id;
        if (this.onEvent) {
          this.onEvent('fifo', `FIFO RETURN: ${fmtUnit(tr.id)} returned & joined TAIL (Pos #${this.trikeQ.length}, Ticket #${ticket})`, this.t);
        }
      } else if (ev === 2) {
        this.front.boarding = false;
        this.front.boardDone = Infinity;
      } else if (ev === 3) {
        // Triggered wait limit
      } else if (ev === 4) {
        const isPeak = (this.t >= this.cfg.peakStart && this.t <= this.cfg.peakEnd) ? 1 : 0;
        const waitingPax = this.paxWaitQ.length + (this.front ? this.front.aboard.length : 0);
        this.monData.push({ time: this.t, isPeak, paxQ: waitingPax, trikeQ: this.trikeQ.length });
        this.tMonitor += 5;
        continue;
      } else if (ev === 5) {
        this.noonSwitched = true;
        if (this.front && this.front.aboard.length === 0) {
          this.front.cap = this.cfg.capPM;
        }
        if (this.onEvent) {
          this.onEvent('rule', `RULE SWITCH (12:00 PM): Target changed from AM (${this.cfg.capAM} pax) to PM (${this.cfg.capPM} pax)`, this.t);
        }
      }

      this._assignFrontFIFO(true);
      this._processLoadingAndDispatch();
    }
  }

  runFullShift() {
    this.stepTo(this.cfg.simTime);
    return this.getMetrics();
  }

  getLiveClassCounts() {
    const wait = { student: 0, worker: 0, general: 0 };
    const served = { student: 0, worker: 0, general: 0 };
    for (const p of this.paxWaitQ) wait[p.type]++;
    if (this.front) for (const p of this.front.aboard) wait[p.type]++;
    for (const p of this.paxLog) served[p.type]++;
    return { wait, served };
  }

  getMetrics() {
    const mean = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
    const offM = this.monData.filter(m => m.isPeak === 0);
    const pkM = this.monData.filter(m => m.isPeak === 1);

    const totalArrived = this.inputs.initPaxList.length + this.inputs.paxSchedule.length;
    const paxServed = this.paxLog.length;
    const stuServed = this.paxLog.filter(x => x.type === 'student').length;
    const wrkServed = this.paxLog.filter(x => x.type === 'worker').length;
    const genServed = this.paxLog.filter(x => x.type === 'general').length;

    const loadBins = [0, 0, 0, 0]; // index 0..3 -> 1..4 pax trips
    let fullTrips = 0, partialTrips = 0;
    for (const d of this.drvLog) {
      if (d.paxCount >= 1 && d.paxCount <= 4) loadBins[d.paxCount - 1]++;
      if (d.byLimit) partialTrips++; else fullTrips++;
    }

    return {
      totalArrived,
      paxServed,
      stuServed,
      wrkServed,
      genServed,
      paxWait: mean(this.paxLog.map(x => x.totalWait)),
      paxNoTrike: mean(this.paxLog.map(x => x.waitNoTrike)),
      paxFillUp: mean(this.paxLog.map(x => x.waitFillUp)),
      drvTotal: mean(this.drvLog.map(x => x.totalWait)),
      drvBefore: mean(this.drvLog.map(x => x.waitBeforeFront)),
      drvFront: mean(this.drvLog.map(x => x.waitAtFront)),
      offPaxQ: mean(offM.map(m => m.paxQ)),
      pkPaxQ: mean(pkM.map(m => m.paxQ)),
      offTrikeQ: mean(offM.map(m => m.trikeQ)),
      pkTrikeQ: mean(pkM.map(m => m.trikeQ)),
      departures: this.drvLog.length,
      paxPerTrip: mean(this.drvLog.map(x => x.paxCount)),
      fullTrips,
      partialTrips,
      loadBins,
      endPax: this.paxWaitQ.length + (this.front ? this.front.aboard.length : 0),
      endTrikes: this.trikeQ.length + (this.front ? 1 : 0)
    };
  }
}

// 6. PAIRED T-TEST & TWO-TAILED P-VALUE
function logGamma(z) {
  const p = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
             -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  z -= 1;
  let x = p[0];
  for (let i = 1; i < p.length; i++) x += p[i] / (z + i);
  const t = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}
function betacf(a, b, x) {
  const EPS = 3e-12, FPMIN = 1e-30;
  const qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1, d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 200; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}
function betai(a, b, x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? (bt * betacf(a, b, x)) / a : 1 - (bt * betacf(b, a, 1 - x)) / b;
}
function statsSummary(arr) {
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  const sd = Math.sqrt(arr.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, arr.length - 1));
  return { mean, sd };
}
function pairedTTest(altArr, baseArr) {
  const n = altArr.length;
  const diffs = altArr.map((v, i) => v - baseArr[i]);
  const { mean: meanDiff, sd } = statsSummary(diffs);
  const se = sd / Math.sqrt(n);
  const tStat = se === 0 ? 0 : meanDiff / se;
  const df = n - 1;
  const pVal = se === 0 ? 1 : betai(df / 2, 0.5, df / (df + tStat * tStat));
  return { meanDiff, tStat, pVal };
}

// 7. MAP, VISUAL AGENTS & UI CONTROLLER
let map, osmTileLayer, staticLayer, agentLayer;
let queueChart, decompChart;
let liveEngine = null;
let matchedBase = null, matchedAlt = null;
let currentSeed = 101;
let isRunning = false, lastFrameTs = null, rafId = null;
let lastBatchCSV = '';
const WALK_WINDOW_MIN = 1.6; // Simulated minutes passengers visibly walk toward the TODA

const $ = id => document.getElementById(id);
const ui = {
  clock: $('badgeClock'), dayBadge: $('badgeDay'), period: $('badgePeriod'), scenarioBadge: $('badgeScenario'),
  mapTitle: $('mapHeaderTitle'), snapStatus: $('routeSnapStatus'), coords: $('mapCoords'),
  lblTargetRule: $('lblTargetRule'), badgeTargetPhase: $('badgeTargetPhase'),
  badgeFifoNext: $('badgeFifoNext'), lblTriggerRule: $('lblTriggerRule'), badgeTimerLive: $('badgeTimerLive'),
  fifoMeta: $('fifoMeta'), fifoTrack: $('fifoTrack'),
  cntStuLive: $('cntStuLive'), cntWrkLive: $('cntWrkLive'), cntGenLive: $('cntGenLive'),
  altPaxCallout: $('altPaxCallout'), lblMatchedSeed: $('lblMatchedSeed'),
  thAltCol: $('thAltCol'), sideBySideBody: $('sideBySideBody'), eventLog: $('eventLog'),
  selTerminal: $('selTerminal'), selViewScenario: $('selViewScenario'), selDay: $('selDay'), dayFactorHint: $('dayFactorHint'),
  slAltLimit: $('slAltLimit'), valAltLimit: $('valAltLimit'), btnApplyAlt: $('btnApplyAlt'),
  slSpeed: $('slSpeed'), valSpeed: $('valSpeed'),
  selCapAM: $('selCapAM'), selCapPM: $('selCapPM'),
  slPaxBase: $('slPaxBase'), valPaxBase: $('valPaxBase'),
  slPaxPeak: $('slPaxPeak'), valPaxPeak: $('valPaxPeak'),
  slRT: $('slRT'), valRT: $('valRT'),
  slFleet: $('slFleet'), valFleet: $('valFleet'),
  selBaseTimer: $('selBaseTimer'), rowBaseLimit: $('rowBaseLimit'),
  slBaseLimit: $('slBaseLimit'), valBaseLimit: $('valBaseLimit'),
  chkFixedSeed: $('chkFixedSeed'), inpSeed: $('inpSeed'),
  chkShowRoute: $('chkShowRoute'), chkSnapOSRM: $('chkSnapOSRM'), chkOffline: $('chkOffline'),
  profileCard: $('terminalProfileCard'),
  btnReset: $('btnReset'), btnPlay: $('btnPlay'), btnStep: $('btnStep'),
  btnVerify: $('btnVerify'), btnBatch: $('btnBatch'),
  batchModal: $('batchModal'), batchTitle: $('batchModalTitle'), batchNote: $('batchNote'),
  batchBody: $('batchTableBody'), btnDownloadCSV: $('btnDownloadCSV'), btnCloseBatch: $('btnCloseBatch'),
  verifyModal: $('verifyModal'), verifyBody: $('verifyBody'), btnCloseVerify: $('btnCloseVerify')
};

function getActiveConfig() {
  const base = TERMINALS[ui.selTerminal.value];
  const fleetSize = parseInt(ui.slFleet.value, 10);
  const initTrikes = Math.max(1, Math.min(fleetSize, Math.round(fleetSize * 0.6)));
  return {
    ...base,
    capAM: parseInt(ui.selCapAM.value, 10),
    capPM: parseInt(ui.selCapPM.value, 10),
    paxGroupOffPeak: parseFloat(ui.slPaxBase.value),
    paxGroupPeak: parseFloat(ui.slPaxPeak.value),
    roundTripMean: parseFloat(ui.slRT.value),
    fleetSize,
    initTrikes,
    baseTimerOrigin: ui.selBaseTimer.value,
    baseTimeLimit: ui.selBaseTimer.value === 'none' ? Infinity : parseFloat(ui.slBaseLimit.value)
  };
}

function formatClock(startMin, simMin) {
  const total = Math.floor(startMin + simMin);
  const hr24 = Math.floor(total / 60) % 24;
  const mn = total % 60;
  const ampm = hr24 >= 12 ? 'PM' : 'AM';
  const hr12 = hr24 % 12 === 0 ? 12 : hr24 % 12;
  return `${String(hr12).padStart(2, '0')}:${String(mn).padStart(2, '0')} ${ampm}`;
}

function interpLine(coords, frac) {
  if (!coords || coords.length === 0) return [14.115, 122.955];
  if (coords.length === 1 || frac <= 0) return coords[0];
  if (frac >= 1) return coords[coords.length - 1];
  const segs = [];
  let total = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    const d = Math.hypot(coords[i + 1][0] - coords[i][0], coords[i + 1][1] - coords[i][1]);
    segs.push(d); total += d;
  }
  let target = frac * total;
  for (let i = 0; i < segs.length; i++) {
    if (target <= segs[i] || i === segs.length - 1) {
      const r = segs[i] > 0 ? target / segs[i] : 0;
      return [coords[i][0] + (coords[i + 1][0] - coords[i][0]) * r, coords[i][1] + (coords[i + 1][1] - coords[i][1]) * r];
    }
    target -= segs[i];
  }
  return coords[coords.length - 1];
}

async function snapRouteOSRM(termRaw) {
  if (!ui.chkSnapOSRM.checked) { ui.snapStatus.textContent = 'Route: Local Waypoints'; return; }
  if (termRaw.snappedRoute) { ui.snapStatus.textContent = 'Route: Live OSM Road ✓'; drawStaticLayers(); return; }
  ui.snapStatus.textContent = 'Snapping Daet Road...';
  try {
    const coordStr = termRaw.routeAnchors.map(p => `${p[1]},${p[0]}`).join(';');
    const resp = await fetch(`https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson`);
    if (!resp.ok) throw new Error();
    const data = await resp.json();
    if (data.routes && data.routes[0]) {
      termRaw.snappedRoute = data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
      ui.snapStatus.textContent = 'Route: Live OSM Road ✓';
      drawStaticLayers();
    }
  } catch {
    ui.snapStatus.textContent = 'Route: Offline Waypoints';
  }
}

function initMap() {
  map = L.map('map', { zoomControl: true }).setView(TERMINALS.mapatoda.center, 17);
  osmTileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);
  staticLayer = L.layerGroup().addTo(map);
  agentLayer = L.layerGroup().addTo(map);
  map.on('click', e => { ui.coords.textContent = `GPS: [${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)}]`; });
}

function drawStaticLayers() {
  staticLayer.clearLayers();
  const cfg = getActiveConfig();
  const raw = TERMINALS[ui.selTerminal.value];

  // Outbound/return road polyline
  if (ui.chkShowRoute.checked) {
    const path = (ui.chkSnapOSRM.checked && raw.snappedRoute) ? raw.snappedRoute : cfg.routeAnchors;
    L.polyline(path, { color: '#a78bfa', weight: 4, opacity: 0.65, dashArray: '8 6' })
      .bindTooltip(`${cfg.name} Route`).addTo(staticLayer);
  }

  // Pedestrian approach footpaths converging to Passenger Waiting Area (Objective 2)
  cfg.approachSpawns.forEach(sp => {
    L.polyline([sp, cfg.paxAreaPos], { color: '#38bdf8', weight: 2, opacity: 0.45, dashArray: '3 5' }).addTo(staticLayer);
  });

  // Passenger Waiting Area & Loading Front circles
  L.circleMarker(cfg.paxAreaPos, { radius: 13, color: '#e2e8f0', fillColor: '#e2e8f0', fillOpacity: 0.14, weight: 2 }).addTo(staticLayer);
  L.circleMarker(cfg.frontPos,   { radius: 15, color: '#10b981', fillColor: '#10b981', fillOpacity: 0.22, weight: 2.5 }).addTo(staticLayer);

  // FIFO Staging Queue Guide Line
  const qEnd = [cfg.frontPos[0] + cfg.queueDir[0] * 14, cfg.frontPos[1] + cfg.queueDir[1] * 14];
  L.polyline([cfg.frontPos, qEnd], { color: '#f59e0b', weight: 5, opacity: 0.45 }).addTo(staticLayer);

  const label = (pos, text, border, ay) => L.marker(pos, {
    interactive: false,
    icon: L.divIcon({ className: '', html: `<div class="zone-label" style="border-color:${border}">${text}</div>`, iconSize: [128, 18], iconAnchor: [64, ay] })
  }).addTo(staticLayer);

  label(cfg.paxAreaPos, 'Passenger Waiting Area', '#e2e8f0', 26);
  label(cfg.frontPos,   `${cfg.id} Loading Front`, '#10b981', -14);
  label(qEnd,           'FIFO Queue Tail (Join Here)', '#f59e0b', -6);
}

function renderAgents() {
  agentLayer.clearLayers();
  if (!liveEngine) return;
  const cfg = liveEngine.cfg;
  const raw = TERMINALS[ui.selTerminal.value];
  const seatColors = ['#475569', '#16a34a', '#2563eb', '#d97706', '#dc2626'];

  // 1) Loading Front Tricycle (shows Unit ID + seat load)
  if (liveEngine.front) {
    const fr = liveEngine.front;
    const n = fr.aboard.length;
    const bg = seatColors[Math.min(n, 4)];
    const icon = L.divIcon({
      className: '',
      html: `<div class="trike-chip" style="padding:3px 6px;background:${bg};color:#fff;">${fmtUnit(fr.id)} ${n}/${fr.cap}</div>`,
      iconSize: [56, 22], iconAnchor: [28, 11]
    });
    L.marker(cfg.frontPos, { icon })
      .bindTooltip(`LOADING FRONT: ${fmtUnit(fr.id)} (Ticket #${fr.fifoTicket}) · ${n}/${fr.cap} pax`)
      .addTo(agentLayer);
  }

  // 2) Queued Tricycles in Explicit FIFO Order (each shows Unit ID; #1 has NEXT highlight)
  const nQDraw = Math.min(liveEngine.trikeQ.length, 24);
  for (let i = 0; i < nQDraw; i++) {
    const tr = liveEngine.trikeQ[i];
    const pos = [cfg.frontPos[0] + cfg.queueDir[0] * (i + 1.6), cfg.frontPos[1] + cfg.queueDir[1] * (i + 1.6)];
    const isNext = i === 0;
    const bg = isNext ? '#f59e0b' : '#334155';
    const fg = isNext ? '#0f172a' : '#f8fafc';
    const icon = L.divIcon({
      className: '',
      html: `<div class="trike-chip ${isNext ? 'trike-next' : ''}" style="padding:1px 4px;background:${bg};color:${fg};">${fmtUnit(tr.id)}</div>`,
      iconSize: [30, 16], iconAnchor: [15, 8]
    });
    L.marker(pos, { icon })
      .bindTooltip(`FIFO Pos #${i + 1}${isNext ? ' (NEXT)' : ''} · ${fmtUnit(tr.id)} (Ticket #${tr.fifoTicket})`)
      .addTo(agentLayer);
  }

  // 3) Dispatched Tricycles on Route (Outbound -> / Returning <- to FIFO Tail)
  const path = (ui.chkSnapOSRM.checked && raw.snappedRoute) ? raw.snappedRoute : cfg.routeAnchors;
  for (const tr of liveEngine.onRoute) {
    const dur = Math.max(0.5, tr.returnT - tr.departT);
    const prog = Math.min(1, Math.max(0, (liveEngine.t - tr.departT) / dur));
    const frac = prog <= 0.5 ? prog * 2 : (1 - prog) * 2;
    const pos = interpLine(path, frac);
    const icon = L.divIcon({
      className: '',
      html: `<div class="trike-chip" style="padding:1px 4px;background:#7c3aed;color:#fff;">${prog <= 0.5 ? fmtUnit(tr.id) + '→' : '←' + fmtUnit(tr.id)}</div>`,
      iconSize: [38, 16], iconAnchor: [19, 8]
    });
    L.marker(pos, { icon })
      .bindTooltip(`${fmtUnit(tr.id)} (${prog <= 0.5 ? 'Outbound with ' + tr.paxCount + ' pax' : 'Returning to FIFO Tail'})`)
      .addTo(agentLayer);
  }

  // 4) OBJECTIVE 2: Animated Passengers Visually Walking to the TODA Terminal
  const sched = liveEngine.inputs.paxSchedule;
  let drawnWalkers = 0;
  for (let i = liveEngine.paxIdx; i < sched.length && drawnWalkers < 24; i++) {
    const p = sched[i];
    const dtUntilArr = p.arrT - liveEngine.t;
    if (dtUntilArr > WALK_WINDOW_MIN) break;
    if (dtUntilArr <= 0) continue;
    const frac = 1 - dtUntilArr / WALK_WINDOW_MIN;
    const spawn = cfg.approachSpawns[p.pathIdx % cfg.approachSpawns.length];
    const pos = interpLine([spawn, cfg.paxAreaPos], frac);
    const col = PAX_STYLE[p.type].color;
    L.circleMarker(pos, {
      radius: 4.5, color: '#0f172a', fillColor: col, fillOpacity: 0.95, weight: 1.5
    }).bindTooltip(`Approaching ${PAX_STYLE[p.type].label} #${p.id}`).addTo(agentLayer);
    drawnWalkers++;
  }

  // 5) Waiting Passengers in Waiting Area (Color-Coded by Classification)
  const nWaitDraw = Math.min(liveEngine.paxWaitQ.length, 24);
  for (let i = 0; i < nWaitDraw; i++) {
    const p = liveEngine.paxWaitQ[i];
    const row = Math.floor(i / 6), col = i % 6;
    const pos = [cfg.paxAreaPos[0] + (row - 1.5) * 0.000028, cfg.paxAreaPos[1] + (col - 2.5) * 0.000028];
    L.circleMarker(pos, {
      radius: 4.2, color: '#0f172a', fillColor: PAX_STYLE[p.type].color, fillOpacity: 1, weight: 1.5
    }).bindTooltip(`Waiting ${PAX_STYLE[p.type].label} #${p.id} (${(liveEngine.t - p.arrT).toFixed(1)}m)`).addTo(agentLayer);
  }
}

function initCharts() {
  const opts = {
    responsive: true, maintainAspectRatio: false, animation: false,
    plugins: { legend: { labels: { color: '#cbd5e1', boxWidth: 10, font: { size: 9.5 } } } },
    scales: {
      x: { ticks: { color: '#94a3b8', maxTicksLimit: 6, font: { size: 9 } }, grid: { color: '#1e293b' } },
      y: { beginAtZero: true, ticks: { color: '#94a3b8', font: { size: 9 } }, grid: { color: '#334155' } }
    }
  };
  if (queueChart) queueChart.destroy();
  if (decompChart) decompChart.destroy();

  queueChart = new Chart($('chartQueues'), {
    type: 'line',
    data: {
      labels: [],
      datasets: [
        { label: 'Waiting Pax', data: [], borderColor: '#38bdf8', pointRadius: 0, borderWidth: 2 },
        { label: 'FIFO Trike Queue', data: [], borderColor: '#f59e0b', pointRadius: 0, borderWidth: 2 }
      ]
    },
    options: opts
  });

  decompChart = new Chart($('chartDecomp'), {
    type: 'bar',
    data: {
      labels: ['Pax: No Trike', 'Pax: Fill-Up', 'Drv: FIFO Queue', 'Drv: At Front'],
      datasets: [
        { label: 'Baseline', data: [0, 0, 0, 0], backgroundColor: '#64748b' },
        { label: 'Alternative', data: [0, 0, 0, 0], backgroundColor: '#10b981' }
      ]
    },
    options: opts
  });
}

function renderSideBySidePanel() {
  if (!matchedBase || !matchedAlt) return;
  const b = matchedBase, a = matchedAlt;
  const altLim = parseFloat(ui.slAltLimit.value);
  const dp = DAY_PROFILES[ui.selDay.value];
  ui.thAltCol.textContent = `Alt (${altLim}m)`;
  ui.lblMatchedSeed.textContent = `${dp.short} · Seed #${currentSeed}`;

  // Dedicated plain-English callout answering: "How many passengers if alternative rule is implemented?"
  const paxDelta = a.paxServed - b.paxServed;
  const tripDelta = a.departures - b.departures;
  ui.altPaxCallout.innerHTML = `
    <b>Alternative Rule (${altLim}m) Passenger Summary (${ui.selDay.value}):</b>
    Served <b>${a.paxServed}</b> of ${a.totalArrived} arriving passengers (${paxDelta >= 0 ? '+' : ''}${paxDelta} vs. Baseline's ${b.paxServed}) —
    <b>${a.stuServed}</b> Students, <b>${a.wrkServed}</b> Workers, <b>${a.genServed}</b> General.
    Averaged <b>${a.paxPerTrip.toFixed(2)} pax/trip</b> across <b>${a.departures}</b> departures (${tripDelta >= 0 ? '+' : ''}${tripDelta} trips:
    ${a.fullTrips} full + ${a.partialTrips} wait-limit partial trips [1p:${a.loadBins[0]}, 2p:${a.loadBins[1]}, 3p:${a.loadBins[2]}, 4p:${a.loadBins[3]}]).
  `;

  const rows = [
    { label: 'Total Passengers Arrived', bv: b.totalArrived, av: a.totalArrived, dec: 0, lowerGood: null },
    { label: 'Total Passengers Served', bv: b.paxServed, av: a.paxServed, dec: 0, lowerGood: false, sec: true },
    { label: '↳ Students Served (STU)', bv: b.stuServed, av: a.stuServed, dec: 0, lowerGood: false, sub: true },
    { label: '↳ Workers Served (WRK)', bv: b.wrkServed, av: a.wrkServed, dec: 0, lowerGood: false, sub: true },
    { label: '↳ General Served (GEN)', bv: b.genServed, av: a.genServed, dec: 0, lowerGood: false, sub: true },
    { label: 'Avg Passengers / Trip', bv: b.paxPerTrip, av: a.paxPerTrip, dec: 2, lowerGood: null, sec: true },
    { label: 'Completed Departures', bv: b.departures, av: a.departures, dec: 0, lowerGood: false },
    { label: '↳ Full vs. Partial Trips', bv: `${b.fullTrips} / ${b.partialTrips}`, av: `${a.fullTrips} / ${a.partialTrips}`, customDiff: `${a.partialTrips - b.partialTrips >= 0 ? '+' : ''}${a.partialTrips - b.partialTrips} partial`, sub: true },
    { label: 'Passenger Wait — Total (min)', bv: b.paxWait, av: a.paxWait, dec: 2, lowerGood: true, sec: true },
    { label: '↳ Wait: No Tricycle Ready', bv: b.paxNoTrike, av: a.paxNoTrike, dec: 2, lowerGood: true, sub: true },
    { label: '↳ Wait: Filling Up at Front', bv: b.paxFillUp, av: a.paxFillUp, dec: 2, lowerGood: true, sub: true },
    { label: 'Driver Wait — Total (min)', bv: b.drvTotal, av: a.drvTotal, dec: 2, lowerGood: true, sec: true },
    { label: '↳ Before Reaching Front (FIFO)', bv: b.drvBefore, av: a.drvBefore, dec: 2, lowerGood: true, sub: true },
    { label: '↳ Spent at Loading Front', bv: b.drvFront, av: a.drvFront, dec: 2, lowerGood: true, sub: true },
    { label: 'Pax Queue (Off-Peak / Peak)', bv: `${b.offPaxQ.toFixed(1)} / ${b.pkPaxQ.toFixed(1)}`, av: `${a.offPaxQ.toFixed(1)} / ${a.pkPaxQ.toFixed(1)}`, customDiff: `${(a.offPaxQ - b.offPaxQ) >= 0 ? '+' : ''}${(a.offPaxQ - b.offPaxQ).toFixed(1)} / ${(a.pkPaxQ - b.pkPaxQ) >= 0 ? '+' : ''}${(a.pkPaxQ - b.pkPaxQ).toFixed(1)}` },
    { label: 'Trike Queue (Off-Peak / Peak)', bv: `${b.offTrikeQ.toFixed(1)} / ${b.pkTrikeQ.toFixed(1)}`, av: `${a.offTrikeQ.toFixed(1)} / ${a.pkTrikeQ.toFixed(1)}`, customDiff: `${(a.offTrikeQ - b.offTrikeQ) >= 0 ? '+' : ''}${(a.offTrikeQ - b.offTrikeQ).toFixed(1)} / ${(a.pkTrikeQ - b.pkTrikeQ) >= 0 ? '+' : ''}${(a.pkTrikeQ - b.pkTrikeQ).toFixed(1)}` },
    { label: 'Ending Waiting (Pax / Trikes)', bv: `${b.endPax} / ${b.endTrikes}`, av: `${a.endPax} / ${a.endTrikes}`, customDiff: `${a.endPax - b.endPax >= 0 ? '+' : ''}${a.endPax - b.endPax} / ${a.endTrikes - b.endTrikes >= 0 ? '+' : ''}${a.endTrikes - b.endTrikes}` }
  ];

  ui.sideBySideBody.innerHTML = rows.map(r => {
    const trCls = r.sec ? 'sec-row' : (r.sub ? 'sub-row' : '');
    if (r.customDiff !== undefined) return `<tr class="${trCls}"><td>${r.label}</td><td>${r.bv}</td><td>${r.av}</td><td class="d-neu">${r.customDiff}</td></tr>`;
    const diff = r.av - r.bv;
    let dCls = 'd-neu';
    if (Math.abs(diff) > 0.005 && r.lowerGood !== null) dCls = (r.lowerGood ? diff < 0 : diff > 0) ? 'd-good' : 'd-bad';
    return `<tr class="${trCls}"><td>${r.label}</td><td>${r.bv.toFixed(r.dec)}</td><td>${r.av.toFixed(r.dec)}</td><td class="${dCls}">${diff >= 0 ? '+' : ''}${diff.toFixed(r.dec)}</td></tr>`;
  }).join('');

  decompChart.data.datasets[0].data = [b.paxNoTrike, b.paxFillUp, b.drvBefore, b.drvFront];
  decompChart.data.datasets[1].data = [a.paxNoTrike, a.paxFillUp, a.drvBefore, a.drvFront];
  decompChart.data.datasets[1].label = `Alt (${altLim}m)`;
  decompChart.update('none');
}

function updateLiveUI() {
  if (!liveEngine) return;
  const cfg = liveEngine.cfg;
  const dp = liveEngine.inputs.dayProf;
  const isPeak = liveEngine.t >= cfg.peakStart && liveEngine.t <= cfg.peakEnd;
  const isAM = liveEngine.t < cfg.noonTime;

  ui.clock.textContent = formatClock(cfg.startClockMin, liveEngine.t);
  ui.dayBadge.textContent = `${dp.short} · ${dp.demandMult.toFixed(2)}×`;
  ui.period.textContent = isPeak ? 'PEAK HOURS' : 'OFF-PEAK';
  ui.period.className = `pill ${isPeak ? 'pill-peak' : 'pill-offpeak'}`;

  const isAlt = liveEngine.scenario === 'Alternative';
  ui.scenarioBadge.textContent = isAlt ? `ALT (${liveEngine.altWaitLimit}m)` : 'BASELINE';
  ui.scenarioBadge.className = `pill ${isAlt ? 'pill-alt' : 'pill-base'}`;

  // Objective 1: Separate AM/PM Target Rule Display
  if (cfg.capAM !== cfg.capPM) {
    ui.lblTargetRule.textContent = `AM (<12PM): ${cfg.capAM} pax | PM (≥12PM): ${cfg.capPM} pax`;
    ui.badgeTargetPhase.textContent = isAM ? `ACTIVE: AM (${cfg.capAM} PAX)` : `ACTIVE: PM (${cfg.capPM} PAX)`;
    ui.badgeTargetPhase.className = `mini-badge ${isAM ? 'badge-am' : 'badge-pm'}`;
  } else {
    ui.lblTargetRule.textContent = `All-Day Target: ${cfg.capAM} pax (AM & PM)`;
    ui.badgeTargetPhase.textContent = `ACTIVE: ${cfg.capAM} PAX`;
    ui.badgeTargetPhase.className = 'mini-badge badge-am';
  }

  // Objective 1: FIFO Next Indicator
  ui.badgeFifoNext.textContent = liveEngine.trikeQ.length > 0
    ? `NEXT: ${fmtUnit(liveEngine.trikeQ[0].id)}`
    : 'QUEUE EMPTY';

  // Rule 3: Departure Trigger & Live Countdown
  if (Number.isFinite(liveEngine.waitLimit)) {
    ui.lblTriggerRule.textContent = isAlt
      ? `Target OR ${liveEngine.waitLimit}m Pax Limit`
      : `Target OR ${liveEngine.waitLimit}m Baseline Timer`;
    if (liveEngine.front && liveEngine.front.aboard.length > 0) {
      const rem = Math.max(0, liveEngine.waitLimit - (liveEngine.t - liveEngine._getTimerRef(liveEngine.front)));
      ui.badgeTimerLive.textContent = `⏱ ${rem.toFixed(1)}m LEFT`;
      ui.badgeTimerLive.className = 'mini-badge badge-timer';
    } else {
      ui.badgeTimerLive.textContent = 'ARMED';
      ui.badgeTimerLive.className = 'mini-badge badge-muted';
    }
  } else {
    ui.lblTriggerRule.textContent = 'Puno-Puno (Wait Until Full)';
    ui.badgeTimerLive.textContent = 'NO TIMER';
    ui.badgeTimerLive.className = 'mini-badge badge-muted';
  }

  // Objective 1: Live Visual FIFO Conveyor Track
  const frontHtml = liveEngine.front
    ? `<span class="fifo-node fifo-front">FRONT: ${fmtUnit(liveEngine.front.id)} (${liveEngine.front.aboard.length}/${liveEngine.front.cap})</span>`
    : `<span class="fifo-node fifo-empty">FRONT: EMPTY</span>`;

  const maxShow = 9;
  const qNodes = liveEngine.trikeQ.slice(0, maxShow).map((tr, i) => {
    const isTail = i === liveEngine.trikeQ.length - 1;
    const cls = i === 0 ? 'fifo-next' : (isTail ? 'fifo-tail' : 'fifo-wait');
    const lbl = i === 0 ? `#1 NEXT: ${fmtUnit(tr.id)}` : (isTail ? `TAIL #${i + 1}: ${fmtUnit(tr.id)}` : `#${i + 1}: ${fmtUnit(tr.id)}`);
    return `<span class="fifo-arrow">◄</span><span class="fifo-node ${cls}">${lbl}</span>`;
  }).join('');

  const overflow = liveEngine.trikeQ.length > maxShow
    ? `<span class="fifo-arrow">◄</span><span class="fifo-node fifo-tail">+${liveEngine.trikeQ.length - maxShow} more (TAIL: ${fmtUnit(liveEngine.trikeQ[liveEngine.trikeQ.length - 1].id)})</span>`
    : '';

  ui.fifoTrack.innerHTML = frontHtml + qNodes + overflow;
  ui.fifoMeta.textContent = `Front: ${liveEngine.front ? fmtUnit(liveEngine.front.id) : 'None'} | FIFO Q: ${liveEngine.trikeQ.length} | On-Route: ${liveEngine.onRoute.length}`;

  // Objective 2: Live Passenger Classification Counts
  const cls = liveEngine.getLiveClassCounts();
  ui.cntStuLive.textContent = `${cls.wait.student} wait · ${cls.served.student} served`;
  ui.cntWrkLive.textContent = `${cls.wait.worker} wait · ${cls.served.worker} served`;
  ui.cntGenLive.textContent = `${cls.wait.general} wait · ${cls.served.general} served`;

  // Update live queue chart
  const md = liveEngine.monData;
  queueChart.data.labels = md.map(m => formatClock(cfg.startClockMin, m.time));
  queueChart.data.datasets[0].data = md.map(m => m.paxQ);
  queueChart.data.datasets[1].data = md.map(m => m.trikeQ);
  queueChart.update('none');
}

function appendLog(type, text, simMin) {
  const cfg = getActiveConfig();
  const row = document.createElement('div');
  row.className = `log-${type}`;
  row.textContent = `[${formatClock(cfg.startClockMin, simMin)}] ${text}`;
  ui.eventLog.prepend(row);
  while (ui.eventLog.children.length > 50) ui.eventLog.removeChild(ui.eventLog.lastChild);
}

// 8. SETUP, PLAYBACK & SYNCHRONIZATION
function syncControlsToTerminal() {
  const term = TERMINALS[ui.selTerminal.value];
  ui.mapTitle.textContent = term.name;
  ui.slAltLimit.value = term.defaultAltLimit;
  ui.valAltLimit.textContent = `${term.defaultAltLimit.toFixed(1)} min`;
  ui.selCapAM.value = term.capAM;
  ui.selCapPM.value = term.capPM;
  ui.slPaxBase.value = term.paxGroupOffPeak;
  ui.valPaxBase.textContent = term.paxGroupOffPeak.toFixed(1);
  ui.slPaxPeak.value = term.paxGroupPeak;
  ui.valPaxPeak.textContent = term.paxGroupPeak.toFixed(1);
  ui.slRT.value = term.roundTripMean;
  ui.valRT.textContent = term.roundTripMean;
  ui.slFleet.value = term.fleetSize;
  ui.valFleet.textContent = term.fleetSize;
  ui.selBaseTimer.value = term.baseTimerOrigin;
  const bl = Number.isFinite(term.baseTimeLimit) ? term.baseTimeLimit : 8;
  ui.slBaseLimit.value = bl;
  ui.valBaseLimit.textContent = `${bl} min`;
  ui.rowBaseLimit.style.display = term.baseTimerOrigin === 'none' ? 'none' : 'flex';
  ui.inpSeed.value = term.baseSeed + 1;
  ui.profileCard.innerHTML = term.ruleDesc;

  map.setView(term.center, term.zoom);
  snapRouteOSRM(term);
}

function resetSimulation() {
  pauseSim();
  const cfg = getActiveConfig();
  const dayName = ui.selDay.value;
  const altLim = parseFloat(ui.slAltLimit.value);
  ui.dayFactorHint.textContent = DAY_PROFILES[dayName].note;

  currentSeed = ui.chkFixedSeed.checked
    ? parseInt(ui.inpSeed.value, 10) || (cfg.baseSeed + 1)
    : Math.floor(Math.random() * 90000) + 1000;

  const matched = generateMatchedInputs(cfg, dayName, currentSeed);
  matchedBase = new TerminalDES(cfg, 'Baseline', altLim, matched, null).runFullShift();
  matchedAlt  = new TerminalDES(cfg, 'Alternative', altLim, matched, null).runFullShift();

  ui.eventLog.innerHTML = '';
  const activeScen = ui.selViewScenario.value;
  liveEngine = new TerminalDES(cfg, activeScen, altLim, matched, appendLog);
  liveEngine.stepTo(0);

  initCharts();
  drawStaticLayers();
  renderSideBySidePanel();
  renderAgents();
  updateLiveUI();
  appendLog('info', `Loaded ${cfg.id} | ${dayName} (${DAY_PROFILES[dayName].demandMult}×) | ${activeScen} | Seed #${currentSeed}`, 0);
}

function pauseSim() {
  isRunning = false;
  ui.btnPlay.textContent = '▶ Play';
  if (rafId) cancelAnimationFrame(rafId);
  lastFrameTs = null;
}

function togglePlay() {
  if (!liveEngine || liveEngine.done) resetSimulation();
  if (isRunning) { pauseSim(); return; }
  isRunning = true;
  ui.btnPlay.textContent = '⏸ Pause';
  lastFrameTs = performance.now();
  rafId = requestAnimationFrame(animateTick);
}

function animateTick(ts) {
  if (!isRunning) return;
  const dtSec = Math.min((ts - lastFrameTs) / 1000, 0.1);
  lastFrameTs = ts;
  liveEngine.stepTo(liveEngine.t + dtSec * parseFloat(ui.slSpeed.value));
  renderAgents();
  updateLiveUI();
  if (liveEngine.done) {
    pauseSim();
    appendLog('info', `Shift ended (${liveEngine.cfg.simTime}m). All events match the Side-by-Side table 1:1.`, liveEngine.t);
    return;
  }
  rafId = requestAnimationFrame(animateTick);
}

// 9. 30-REPLICATION MATCHED BATCH + CSV EXPORT
function run30RepBatch() {
  const cfg = getActiveConfig();
  const dayName = ui.selDay.value;
  const altLim = parseFloat(ui.slAltLimit.value);
  const nReps = 30;
  const baseRuns = [], altRuns = [];

  const csvRows = [[
    'Terminal', 'Day_Of_Week', 'Replication', 'Scenario', 'AM_Target', 'PM_Target', 'Alt_Wait_Limit',
    'Total_Arrived', 'Pax_Served', 'Students_Served', 'Workers_Served', 'General_Served',
    'Departures', 'Full_Trips', 'Partial_Trips', 'Avg_Pax_Per_Trip',
    'Pax_Wait_Total', 'Pax_Wait_NoTrike', 'Pax_Wait_FillUp',
    'Drv_Wait_Total', 'Drv_Wait_FIFOQueue', 'Drv_Wait_AtFront',
    'OffPeak_PaxQ', 'Peak_PaxQ', 'OffPeak_TrikeQ', 'Peak_TrikeQ', 'End_Pax', 'End_Trikes'
  ].join(',')];

  for (let r = 1; r <= nReps; r++) {
    const matched = generateMatchedInputs(cfg, dayName, cfg.baseSeed + r);
    const bm = new TerminalDES(cfg, 'Baseline', altLim, matched, null).runFullShift();
    const am = new TerminalDES(cfg, 'Alternative', altLim, matched, null).runFullShift();
    baseRuns.push(bm); altRuns.push(am);

    for (const [sc, m] of [['Baseline', bm], ['Alternative', am]]) {
      csvRows.push([
        cfg.id, dayName, r, sc, cfg.capAM, cfg.capPM, altLim,
        m.totalArrived, m.paxServed, m.stuServed, m.wrkServed, m.genServed,
        m.departures, m.fullTrips, m.partialTrips, m.paxPerTrip.toFixed(4),
        m.paxWait.toFixed(4), m.paxNoTrike.toFixed(4), m.paxFillUp.toFixed(4),
        m.drvTotal.toFixed(4), m.drvBefore.toFixed(4), m.drvFront.toFixed(4),
        m.offPaxQ.toFixed(4), m.pkPaxQ.toFixed(4), m.offTrikeQ.toFixed(4), m.pkTrikeQ.toFixed(4),
        m.endPax, m.endTrikes
      ].join(','));
    }
  }
  lastBatchCSV = csvRows.join('\n');

  const defs = [
    { key: 'paxServed',  label: 'Total Passengers Served', lowerGood: false },
    { key: 'stuServed',  label: '  ↳ Students Served (STU)', lowerGood: false },
    { key: 'paxPerTrip', label: 'Average Passengers per Trip', lowerGood: null },
    { key: 'departures', label: 'Completed Departures / Shift', lowerGood: false },
    { key: 'partialTrips', label: 'Wait-Limit Partial Departures', lowerGood: null },
    { key: 'paxWait',    label: 'Passenger Wait — Total (min)', lowerGood: true },
    { key: 'paxNoTrike', label: '  ↳ Wait: No Tricycle Ready', lowerGood: true },
    { key: 'paxFillUp',  label: '  ↳ Wait: Filling Up at Front', lowerGood: true },
    { key: 'drvTotal',   label: 'Driver Wait — Total (min)', lowerGood: true },
    { key: 'drvBefore',  label: '  ↳ Before Reaching Front (FIFO)', lowerGood: true },
    { key: 'drvFront',   label: '  ↳ Spent at Loading Front', lowerGood: true },
    { key: 'offPaxQ',    label: 'Off-Peak Passenger Queue', lowerGood: true },
    { key: 'pkPaxQ',     label: 'Peak Passenger Queue', lowerGood: true },
    { key: 'offTrikeQ',  label: 'Off-Peak FIFO Tricycle Queue', lowerGood: true },
    { key: 'pkTrikeQ',   label: 'Peak FIFO Tricycle Queue', lowerGood: true },
    { key: 'endPax',     label: 'Passengers Waiting at End', lowerGood: true }
  ];

  ui.batchTitle.textContent = `30-Rep Matched Analysis — ${cfg.id} (${dayName} · Alt ${altLim}m)`;
  ui.batchNote.textContent = `AM Target: ${cfg.capAM} pax | PM Target: ${cfg.capPM} pax | Day Factor: ${dayName} (${DAY_PROFILES[dayName].demandMult}× volume, ${Math.round(DAY_PROFILES[dayName].shares.student * 100)}% base students) | n = 30 matched shifts.`;

  ui.batchBody.innerHTML = defs.map(d => {
    const bArr = baseRuns.map(x => x[d.key]), aArr = altRuns.map(x => x[d.key]);
    const bs = statsSummary(bArr), as = statsSummary(aArr), tt = pairedTTest(aArr, bArr);
    const sig = tt.pVal < 0.05;
    let dCls = 'd-neu';
    if (sig && d.lowerGood !== null) dCls = (d.lowerGood ? tt.meanDiff < 0 : tt.meanDiff > 0) ? 'd-good' : 'd-bad';
    return `<tr>
      <td>${d.label}</td>
      <td>${bs.mean.toFixed(2)} (${bs.sd.toFixed(2)})</td>
      <td>${as.mean.toFixed(2)} (${as.sd.toFixed(2)})</td>
      <td class="${dCls}">${tt.meanDiff >= 0 ? '+' : ''}${tt.meanDiff.toFixed(2)}</td>
      <td>${tt.tStat >= 0 ? '+' : ''}${tt.tStat.toFixed(2)}</td>
      <td>${tt.pVal < 0.0001 ? tt.pVal.toExponential(2) : tt.pVal.toFixed(4)}</td>
      <td class="${sig ? 'sig-yes' : 'sig-no'}">${sig ? 'SIGNIFICANT' : 'Not Sig.'}</td>
    </tr>`;
  }).join('');

  ui.batchModal.classList.remove('hidden');
}

// 10. EDGE-CASE & RULE VERIFICATION TESTS (AM/PM + FIFO + Limit)
function runVerification() {
  const baseCfg = {
    id: 'TEST', simTime: 60, startClockMin: 390, noonTime: 20, peakStart: 500, peakEnd: 600,
    capAM: 3, capPM: 4, baseTimerOrigin: 'none', baseTimeLimit: Infinity,
    roundTripMean: 30, fleetSize: 3, initTrikes: 3, initPax: 0, boardTime: 0.25
  };

  // Test 1: AM/PM rule switches from 3 pax (<20m) to 4 pax (>=20m)
  const in1 = {
    dayName: 'Wednesday', dayProf: DAY_PROFILES.Wednesday, initPaxList: [], initReturns: [], rtDraws: [30, 30],
    paxSchedule: [
      { id: 1, arrT: 1, type: 'student', groupSize: 1, pathIdx: 0 },
      { id: 2, arrT: 2, type: 'student', groupSize: 1, pathIdx: 0 },
      { id: 3, arrT: 3, type: 'student', groupSize: 1, pathIdx: 0 },
      { id: 4, arrT: 25, type: 'worker', groupSize: 1, pathIdx: 1 },
      { id: 5, arrT: 26, type: 'worker', groupSize: 1, pathIdx: 1 },
      { id: 6, arrT: 27, type: 'worker', groupSize: 1, pathIdx: 1 },
      { id: 7, arrT: 28, type: 'worker', groupSize: 1, pathIdx: 1 }
    ]
  };
  const s1 = new TerminalDES(baseCfg, 'Baseline', 10, in1, null);
  s1.runFullShift();
  const pass1 = s1.drvLog.length === 2 && s1.drvLog[0].paxCount === 3 && s1.drvLog[1].paxCount === 4;

  // Test 2: Passenger hits waiting limit while NO tricycle is ready
  const cfg2 = { ...baseCfg, capAM: 4, capPM: 4, fleetSize: 1, initTrikes: 0 };
  const in2 = {
    dayName: 'Wednesday', dayProf: DAY_PROFILES.Wednesday, initPaxList: [],
    initReturns: [{ id: 1, returnT: 15 }], rtDraws: [30],
    paxSchedule: [{ id: 1, arrT: 2, type: 'student', groupSize: 1, pathIdx: 0 }]
  };
  const s2 = new TerminalDES(cfg2, 'Alternative', 8, in2, null);
  s2.runFullShift();
  const pass2 = s2.drvLog[0] && s2.drvLog[0].paxCount === 1 && s2.drvLog[0].byLimit === 1 &&
    Math.abs(s2.paxLog[0].waitNoTrike - 13.0) < 1e-6;

  // Test 3: Strict FIFO order (T01 departs first, T02 advances from #1 to Front, T03 becomes #1)
  const pass3 = s1.front && s1.front.id === 3 && s1.onRoute[0].id === 1 && s1.onRoute[1].id === 2;

  const card = (ok, title, txt) => `<div class="verify-item ${ok ? 'verify-pass' : 'verify-fail'}"><div><span class="v-badge ${ok ? 'v-pass' : 'v-fail'}">${ok ? 'PASS' : 'FAIL'}</span><b>${title}</b></div><div style="margin-top:3px;color:#cbd5e1">${txt}</div></div>`;
  ui.verifyBody.innerHTML = [
    card(pass1, 'Test 1: Separate AM / PM Target Rule', `AM departure left with <b>${s1.drvLog[0]?.paxCount} pax</b> (AM rule = 3); PM departure left with <b>${s1.drvLog[1]?.paxCount} pax</b> (PM rule = 4).`),
    card(pass2, 'Test 2: Waiting Limit Reached With No Tricycle Ready', `1 student waited <b>${s2.paxLog[0]?.waitNoTrike.toFixed(2)}m</b> for a unit, boarded at t=15m, and dispatched immediately under the 8m limit.`),
    card(pass3, 'Test 3: Strict FIFO Tricycle Dispatch Sequence', `Dispatched <b>${fmtUnit(s1.onRoute[0]?.id)}</b> first, then <b>${fmtUnit(s1.onRoute[1]?.id)}</b>, leaving <b>${fmtUnit(s1.front?.id)}</b> at Loading Front.`)
  ].join('');
  ui.verifyModal.classList.remove('hidden');
}

function downloadCSV() {
  const cfg = getActiveConfig();
  const blob = new Blob([lastBatchCSV], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `daet_${cfg.id.toLowerCase().replace(/\s+/g, '_')}_${ui.selDay.value.toLowerCase()}_alt${ui.slAltLimit.value}m_30reps.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// 11. EVENT LISTENERS & BOOT
ui.btnReset.addEventListener('click', resetSimulation);
ui.btnPlay.addEventListener('click', togglePlay);
ui.btnStep.addEventListener('click', () => {
  if (!liveEngine || liveEngine.done) resetSimulation();
  pauseSim();
  liveEngine.stepTo(liveEngine.t + 5);
  renderAgents(); updateLiveUI();
});
ui.btnApplyAlt.addEventListener('click', resetSimulation);
ui.btnBatch.addEventListener('click', run30RepBatch);
ui.btnVerify.addEventListener('click', runVerification);
ui.btnDownloadCSV.addEventListener('click', downloadCSV);
ui.btnCloseBatch.addEventListener('click', () => ui.batchModal.classList.add('hidden'));
ui.btnCloseVerify.addEventListener('click', () => ui.verifyModal.classList.add('hidden'));

ui.selTerminal.addEventListener('change', () => { syncControlsToTerminal(); resetSimulation(); });
ui.selViewScenario.addEventListener('change', resetSimulation);
ui.selDay.addEventListener('change', resetSimulation);
ui.selCapAM.addEventListener('change', resetSimulation);
ui.selCapPM.addEventListener('change', resetSimulation);
ui.selBaseTimer.addEventListener('change', () => {
  ui.rowBaseLimit.style.display = ui.selBaseTimer.value === 'none' ? 'none' : 'flex';
  resetSimulation();
});

ui.slAltLimit.addEventListener('input', () => { ui.valAltLimit.textContent = `${parseFloat(ui.slAltLimit.value).toFixed(1)} min`; });
ui.slSpeed.addEventListener('input', () => { ui.valSpeed.textContent = `${ui.slSpeed.value}x`; });
ui.slPaxBase.addEventListener('input', () => { ui.valPaxBase.textContent = parseFloat(ui.slPaxBase.value).toFixed(1); });
ui.slPaxPeak.addEventListener('input', () => { ui.valPaxPeak.textContent = parseFloat(ui.slPaxPeak.value).toFixed(1); });
ui.slRT.addEventListener('input', () => { ui.valRT.textContent = ui.slRT.value; });
ui.slFleet.addEventListener('input', () => { ui.valFleet.textContent = ui.slFleet.value; });
ui.slBaseLimit.addEventListener('input', () => { ui.valBaseLimit.textContent = `${ui.slBaseLimit.value} min`; });

ui.chkShowRoute.addEventListener('change', drawStaticLayers);
ui.chkSnapOSRM.addEventListener('change', () => snapRouteOSRM(TERMINALS[ui.selTerminal.value]));
ui.chkOffline.addEventListener('change', () => {
  if (ui.chkOffline.checked) map.removeLayer(osmTileLayer);
  else osmTileLayer.addTo(map);
});
window.addEventListener('resize', () => map && map.invalidateSize());

initMap();
syncControlsToTerminal();
resetSimulation();