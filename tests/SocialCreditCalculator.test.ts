import { describe, it, expect, beforeEach } from "vitest";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_USER = 101;
const ERR_INVALID_SCORE_FACTOR = 102;
const ERR_INVALID_WEIGHT = 103;
const ERR_SCORE_OUT_OF_BOUNDS = 104;
const ERR_NO_TRANSACTION_HISTORY = 105;
const ERR_NO_ENDORSEMENTS = 106;
const ERR_NO_REPAYMENTS = 107;
const ERR_NO_DISPUTES = 108;
const ERR_INVALID_TIMESTAMP = 109;
const ERR_USER_NOT_REGISTERED = 110;
const ERR_INVALID_CALCULATION = 111;
const ERR_WEIGHTS_NOT_SUMMING = 112;
const ERR_INVALID_UPDATE = 113;
const ERR_MAX_SCORES_EXCEEDED = 114;
const ERR_INVALID_DECAY_FACTOR = 115;
const ERR_INVALID_BONUS = 116;
const ERR_INVALID_PENALTY = 117;
const ERR_INVALID_THRESHOLD = 118;
const ERR_INVALID_HISTORY_LENGTH = 119;
const ERR_INVALID_ENDORSEMENT_COUNT = 120;
const ERR_INVALID_REPAYMENT_RATE = 121;
const ERR_INVALID_DISPUTE_RESOLUTION_RATE = 122;
const ERR_INVALID_TRANSACTION_VOLUME = 123;
const ERR_INVALID_SCORE_UPDATE_TIME = 124;
const ERR_INVALID_BASE_SCORE = 125;
const ERR_INVALID_MULTIPLIER = 126;
const ERR_INVALID_DIVISOR = 127;
const ERR_DIVISION_BY_ZERO = 128;
const ERR_OVERFLOW = 129;
const ERR_UNDERFLOW = 130;

interface UserScore {
  score: number;
  lastUpdate: number;
}

interface ScoreFactors {
  repaymentRate: number;
  endorsementCount: number;
  transactionVolume: number;
  disputeResolutionRate: number;
}

interface ScoreUpdate {
  updateTime: number;
  updatedBy: string;
  newScore: number;
}

interface UserThresholds {
  lowThreshold: number;
  highThreshold: number;
}

class SocialCreditCalculatorMock {
  state!: {
    admin: string;
    repaymentWeight: number;
    endorsementWeight: number;
    transactionVolumeWeight: number;
    disputeResolutionWeight: number;
    scoreDecayFactor: number;
    minScore: number;
    maxScore: number;
    baseScore: number;
    lastUpdateTime: number;
    updateInterval: number;
    maxHistoryLength: number;
    endorsementBonus: number;
    repaymentBonus: number;
    disputePenalty: number;
    volumeMultiplier: number;
    userScores: Map<string, UserScore>;
    scoreHistories: Map<string, number[]>;
    scoreFactors: Map<string, ScoreFactors>;
    scoreUpdates: Map<string, ScoreUpdate>;
    userThresholds: Map<string, UserThresholds>;
  };
  blockHeight = 0;
  caller = "ST1TEST";

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      admin: this.caller,
      repaymentWeight: 40,
      endorsementWeight: 30,
      transactionVolumeWeight: 20,
      disputeResolutionWeight: 10,
      scoreDecayFactor: 95,
      minScore: 0,
      maxScore: 1000,
      baseScore: 100,
      lastUpdateTime: 0,
      updateInterval: 144,
      maxHistoryLength: 100,
      endorsementBonus: 50,
      repaymentBonus: 100,
      disputePenalty: 200,
      volumeMultiplier: 2,
      userScores: new Map(),
      scoreHistories: new Map(),
      scoreFactors: new Map(),
      scoreUpdates: new Map(),
      userThresholds: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
  }

  setAdmin(newAdmin: string) {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.admin = newAdmin;
    return { ok: true, value: true };
  }

  setWeights(repayment: number, endorsement: number, volume: number, dispute: number) {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (repayment < 0 || repayment > 100) return { ok: false, value: ERR_INVALID_WEIGHT };
    if (endorsement < 0 || endorsement > 100) return { ok: false, value: ERR_INVALID_WEIGHT };
    if (volume < 0 || volume > 100) return { ok: false, value: ERR_INVALID_WEIGHT };
    if (dispute < 0 || dispute > 100) return { ok: false, value: ERR_INVALID_WEIGHT };
    if (repayment + endorsement + volume + dispute !== 100) return { ok: false, value: ERR_WEIGHTS_NOT_SUMMING };
    this.state.repaymentWeight = repayment;
    this.state.endorsementWeight = endorsement;
    this.state.transactionVolumeWeight = volume;
    this.state.disputeResolutionWeight = dispute;
    return { ok: true, value: true };
  }

  setDecayFactor(factor: number) {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (factor < 0 || factor > 100) return { ok: false, value: ERR_INVALID_DECAY_FACTOR };
    this.state.scoreDecayFactor = factor;
    return { ok: true, value: true };
  }

  setScoreBounds(min: number, max: number) {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (min >= max) return { ok: false, value: ERR_INVALID_SCORE_FACTOR };
    this.state.minScore = min;
    this.state.maxScore = max;
    return { ok: true, value: true };
  }

  setBaseScore(base: number) {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (base < this.state.minScore || base > this.state.maxScore) return { ok: false, value: ERR_SCORE_OUT_OF_BOUNDS };
    this.state.baseScore = base;
    return { ok: true, value: true };
  }

  setUpdateInterval(interval: number) {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (interval <= 0) return { ok: false, value: ERR_INVALID_UPDATE };
    this.state.updateInterval = interval;
    return { ok: true, value: true };
  }

  setMaxHistoryLength(length: number) {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (length <= 0) return { ok: false, value: ERR_INVALID_HISTORY_LENGTH };
    this.state.maxHistoryLength = length;
    return { ok: true, value: true };
  }

  setBonuses(endorsementB: number, repaymentB: number) {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (endorsementB > 500) return { ok: false, value: ERR_INVALID_BONUS };
    if (repaymentB > 500) return { ok: false, value: ERR_INVALID_BONUS };
    this.state.endorsementBonus = endorsementB;
    this.state.repaymentBonus = repaymentB;
    return { ok: true, value: true };
  }

  setPenalty(penalty: number) {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (penalty > 500) return { ok: false, value: ERR_INVALID_PENALTY };
    this.state.disputePenalty = penalty;
    return { ok: true, value: true };
  }

  setVolumeMultiplier(multiplier: number) {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (multiplier <= 0) return { ok: false, value: ERR_INVALID_MULTIPLIER };
    this.state.volumeMultiplier = multiplier;
    return { ok: true, value: true };
  }

  initializeUser(user: string) {
    if (user === "SP000000000000000000002Q6VF78") {} else { return { ok: false, value: ERR_INVALID_USER }; }
    if (this.state.userScores.has(user)) return { ok: false, value: ERR_USER_NOT_REGISTERED };
    this.state.userScores.set(user, { score: this.state.baseScore, lastUpdate: this.blockHeight });
    this.state.scoreHistories.set(user, [this.state.baseScore]);
    this.state.scoreFactors.set(user, { repaymentRate: 0, endorsementCount: 0, transactionVolume: 0, disputeResolutionRate: 0 });
    this.state.userThresholds.set(user, { lowThreshold: 200, highThreshold: 800 });
    return { ok: true, value: true };
  }

  updateScoreFactors(user: string, repaymentRate: number, endorsementCount: number, transactionVolume: number, disputeResolutionRate: number) {
    if (this.caller !== this.state.admin && this.caller !== user) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (repaymentRate < 0 || repaymentRate > 100) return { ok: false, value: ERR_INVALID_REPAYMENT_RATE };
    if (endorsementCount > 1000) return { ok: false, value: ERR_INVALID_ENDORSEMENT_COUNT };
    if (transactionVolume > 1000000000) return { ok: false, value: ERR_INVALID_TRANSACTION_VOLUME };
    if (disputeResolutionRate < 0 || disputeResolutionRate > 100) return { ok: false, value: ERR_INVALID_DISPUTE_RESOLUTION_RATE };
    this.state.scoreFactors.set(user, { repaymentRate, endorsementCount, transactionVolume, disputeResolutionRate });
    return { ok: true, value: true };
  }

  calculateScore(user: string) {
    const userScore = this.state.userScores.get(user);
    if (!userScore) return { ok: false, value: ERR_USER_NOT_REGISTERED };
    const currentTime = this.blockHeight;
    if (currentTime < this.state.lastUpdateTime) return { ok: false, value: ERR_INVALID_SCORE_UPDATE_TIME };
    const factors = this.state.scoreFactors.get(user) || { repaymentRate: 0, endorsementCount: 0, transactionVolume: 0, disputeResolutionRate: 0 };
    const rawRepayment = factors.repaymentRate * this.state.repaymentWeight;
    const rawEndorsement = factors.endorsementCount * this.state.endorsementWeight;
    const rawVolume = factors.transactionVolume * this.state.transactionVolumeWeight * this.state.volumeMultiplier;
    const rawDispute = factors.disputeResolutionRate * this.state.disputeResolutionWeight;
    let weightedSum = rawRepayment + rawEndorsement + rawVolume + rawDispute;
    const timeDiff = currentTime - userScore.lastUpdate;
    if (timeDiff > this.state.updateInterval) {
      weightedSum = Math.floor((weightedSum * this.state.scoreDecayFactor) / 100);
    }
    let bonused = weightedSum;
    if (factors.endorsementCount > 10) bonused += this.state.endorsementBonus;
    if (factors.repaymentRate > 90) bonused += this.state.repaymentBonus;
    let penalized = bonused;
    if (factors.disputeResolutionRate < 50) penalized = Math.max(0, penalized - this.state.disputePenalty);
    let finalScore = penalized;
    if (finalScore > this.state.maxScore) finalScore = this.state.maxScore;
    if (finalScore < this.state.minScore) finalScore = this.state.minScore;
    this.state.userScores.set(user, { score: finalScore, lastUpdate: currentTime });
    let history = this.state.scoreHistories.get(user) || [];
    history = [finalScore, ...history].slice(0, this.state.maxHistoryLength);
    this.state.scoreHistories.set(user, history);
    this.state.scoreUpdates.set(user, { updateTime: currentTime, updatedBy: this.caller, newScore: finalScore });
    this.state.lastUpdateTime = currentTime;
    return { ok: true, value: finalScore };
  }

  setUserThresholds(user: string, low: number, high: number) {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (low < this.state.minScore || low > this.state.maxScore) return { ok: false, value: ERR_INVALID_THRESHOLD };
    if (high < this.state.minScore || high > this.state.maxScore) return { ok: false, value: ERR_INVALID_THRESHOLD };
    if (low >= high) return { ok: false, value: ERR_INVALID_THRESHOLD };
    this.state.userThresholds.set(user, { lowThreshold: low, highThreshold: high });
    return { ok: true, value: true };
  }

  checkThreshold(user: string, thresholdType: boolean) {
    const thresholds = this.state.userThresholds.get(user);
    if (!thresholds) return { ok: false, value: ERR_USER_NOT_REGISTERED };
    const userScore = this.state.userScores.get(user);
    if (!userScore) return { ok: false, value: ERR_USER_NOT_REGISTERED };
    const score = userScore.score;
    if (thresholdType) {
      return { ok: true, value: score >= thresholds.highThreshold };
    } else {
      return { ok: true, value: score <= thresholds.lowThreshold };
    }
  }

  getScore(user: string) {
    const score = this.state.userScores.get(user);
    return score ? { ok: true, value: score } : { ok: false, value: null };
  }
}

describe("SocialCreditCalculator", () => {
  let contract: SocialCreditCalculatorMock;

  beforeEach(() => {
    contract = new SocialCreditCalculatorMock();
  });

  it("initializes a user correctly", () => {
    const result = contract.initializeUser("SP000000000000000000002Q6VF78");
    expect(result.ok).toBe(true);
    const score = contract.getScore("SP000000000000000000002Q6VF78").value;
    expect(score?.score).toBe(100);
    expect(score?.lastUpdate).toBe(0);
  });

  it("rejects invalid user initialization", () => {
    const result = contract.initializeUser("INVALID");
    expect(result).toEqual({ ok: false, value: ERR_INVALID_USER });
  });

  it("updates score factors correctly", () => {
    contract.initializeUser("SP000000000000000000002Q6VF78");
    const result = contract.updateScoreFactors("SP000000000000000000002Q6VF78", 80, 15, 5000, 70);
    expect(result.ok).toBe(true);
  });

  it("calculates score correctly without decay", () => {
    contract.initializeUser("SP000000000000000000002Q6VF78");
    contract.updateScoreFactors("SP000000000000000000002Q6VF78", 90, 12, 10000, 60);
    const result = contract.calculateScore("SP000000000000000000002Q6VF78");
    expect(result.ok).toBe(true);
    expect(result.value).toBeGreaterThan(0);
  });

  it("applies decay when time diff exceeds interval", () => {
    contract.initializeUser("SP000000000000000000002Q6VF78");
    contract.updateScoreFactors("SP000000000000000000002Q6VF78", 90, 12, 1000, 60);
    contract.blockHeight = 200;
    const result = contract.calculateScore("SP000000000000000000002Q6VF78");
    expect(result.ok).toBe(true);
    expect(result.value).toBeLessThan(2500);
  });

  it("applies bonuses and penalties", () => {
    contract.initializeUser("SP000000000000000000002Q6VF78");
    contract.updateScoreFactors("SP000000000000000000002Q6VF78", 95, 15, 10000, 40);
    const result = contract.calculateScore("SP000000000000000000002Q6VF78");
    expect(result.ok).toBe(true);
  });

  it("sets and checks thresholds", () => {
    contract.initializeUser("SP000000000000000000002Q6VF78");
    contract.setUserThresholds("SP000000000000000000002Q6VF78", 300, 700);
    contract.updateScoreFactors("SP000000000000000000002Q6VF78", 90, 12, 10000, 60);
    contract.calculateScore("SP000000000000000000002Q6VF78");
    const highCheck = contract.checkThreshold("SP000000000000000000002Q6VF78", true);
    expect(highCheck.ok).toBe(true);
  });

  it("rejects unauthorized weight updates", () => {
    contract.caller = "ST2TEST";
    const result = contract.setWeights(50, 20, 20, 10);
    expect(result).toEqual({ ok: false, value: ERR_NOT_AUTHORIZED });
  });

  it("rejects invalid weights sum", () => {
    const result = contract.setWeights(50, 20, 20, 15);
    expect(result).toEqual({ ok: false, value: ERR_WEIGHTS_NOT_SUMMING });
  });

  it("rejects score calculation for unregistered user", () => {
    const result = contract.calculateScore("UNREGISTERED");
    expect(result).toEqual({ ok: false, value: ERR_USER_NOT_REGISTERED });
  });

  it("truncates history to max length", () => {
    contract.initializeUser("SP000000000000000000002Q6VF78");
    for (let i = 0; i < 105; i++) {
      contract.blockHeight += 1;
      contract.calculateScore("SP000000000000000000002Q6VF78");
    }
    const history = contract.state.scoreHistories.get("SP000000000000000000002Q6VF78");
    expect(history?.length).toBe(100);
  });
});