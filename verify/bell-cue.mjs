#!/usr/bin/env node
/**
 * Bell-cue lab ledger verification.
 *
 * Runs the 16 opening-bell samples through the repository's bundled Meyda
 * build for rect / Hanning / Hamming windows and locks every number in the
 * task statement. It also checks that the stage page keeps the two required
 * full-precision cells visible in the initial HTML.
 *
 * Usage: node verify/bell-cue.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const require = createRequire(import.meta.url);

const data = require(join(root, "bell-cue-lab.data.js"));
const Meyda = require(join(root, "dist", "node", "main.js"));

const FEATURES = [
  "energy",
  "rms",
  "spectralCentroid",
  "spectralFlatness",
  "spectralSpread",
  "spectralCrest",
  "spectralRolloff",
  "zcr",
  "loudness",
  "perceptualSpread",
  "perceptualSharpness"
];

const SCALAR_KEYS = [
  "energy",
  "rms",
  "spectralCentroid",
  "spectralFlatness",
  "spectralSpread",
  "spectralCrest",
  "spectralRolloff",
  "zcr",
  "loudnessTotal",
  "perceptualSpread",
  "perceptualSharpness"
];

function check(checks, name, ok, detail = "") {
  checks.push({ name, ok: Boolean(ok), detail: String(detail) });
}

function deepEqual(a, b) {
  if (a === b) return true;
  if (typeof a !== typeof b) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((value, index) => Object.is(value, b[index]))
    );
  }
  if (a && b && typeof a === "object") {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    return (
      keysA.length === keysB.length &&
      keysA.every((key) => Object.is(a[key], b[key]))
    );
  }
  return Object.is(a, b);
}

function extractWindow(windowId, sampleRate = data.sampleRate) {
  Meyda.bufferSize = data.bufferSize;
  Meyda.sampleRate = sampleRate;
  Meyda.windowingFunction = windowId;
  const features = Meyda.extract(FEATURES, data.samples);
  return {
    energy: features.energy,
    rms: features.rms,
    spectralCentroid: features.spectralCentroid,
    spectralFlatness: features.spectralFlatness,
    spectralSpread: features.spectralSpread,
    spectralCrest: features.spectralCrest,
    spectralRolloff: features.spectralRolloff,
    zcr: features.zcr,
    loudnessTotal: features.loudness.total,
    loudnessSpecific: Array.from(features.loudness.specific),
    perceptualSpread: features.perceptualSpread,
    perceptualSharpness: features.perceptualSharpness
  };
}

function ordinaryDoubleEnergy(samples) {
  return samples.reduce((sum, sample) => sum + sample * sample, 0);
}

function float32InputEnergy(samples) {
  const typed = Float32Array.from(samples);
  return Array.from(typed).reduce((sum, sample) => sum + sample * sample, 0);
}

export function buildBellCueReport() {
  const checks = [];
  const live = {};

  check(
    checks,
    "16 个采样的次序与题面完全一致",
    deepEqual(data.samples, [
      0.2, 0.5, 0.8, 0.4, -0.1, -0.6, -0.3, 0.1,
      0.7, 0.2, -0.4, -0.8, -0.2, 0.3, 0.6, 0
    ]),
    `length=${data.samples.length}`
  );
  check(checks, "缓冲区长度为 16（2 的幂）", data.bufferSize === 16, data.bufferSize);
  check(checks, "初始采样率为 8000", data.sampleRate === 8000, data.sampleRate);
  check(checks, "响度 24 段", data.barkBands === 24, data.barkBands);

  for (const windowId of data.windowOrder) {
    const expected = data.windows[windowId];
    const actual = extractWindow(windowId);
    live[windowId] = actual;

    for (const key of SCALAR_KEYS) {
      const actualValue = key === "loudnessTotal" ? actual.loudnessTotal : actual[key];
      const ok = Object.is(actualValue, expected[key]);
      check(
        checks,
        `${expected.name} ${key} 精确等于题面值`,
        ok,
        `expected=${String(expected[key])} actual=${String(actualValue)}`
      );
    }

    check(
      checks,
      `${expected.name} 24 段响度数组逐段精确一致`,
      deepEqual(actual.loudnessSpecific, expected.loudnessSpecific),
      actual.loudnessSpecific.map((value) => String(value)).join(",")
    );

    check(
      checks,
      `${expected.name} 过零次数为 4`,
      actual.zcr === 4,
      actual.zcr
    );
    check(
      checks,
      `${expected.name} 8000 Hz 滚降为 Nyquist 4000`,
      actual.spectralRolloff === 4000,
      actual.spectralRolloff
    );
    check(
      checks,
      `${expected.name} 响度首段与末段符合题面`,
      Object.is(actual.loudnessSpecific[0], expected.loudnessSpecific[0]) &&
        Object.is(actual.loudnessSpecific[23], 0),
      `first=${String(actual.loudnessSpecific[0])}, last=${String(actual.loudnessSpecific[23])}`
    );
  }

  const plainSum = ordinaryDoubleEnergy(data.samples);
  const f32Sum = float32InputEnergy(data.samples);
  const ledger = data.ledger;

  check(
    checks,
    "普通双精度逐元素平方再相加为 3.3800000000000003",
    Object.is(plainSum, ledger.ordinaryFloat64SquareSum),
    String(plainSum)
  );
  check(
    checks,
    "Float32 入样后的平方和等于库矩形窗能量",
    Object.is(f32Sum, ledger.float32InputSquareSum) &&
      Object.is(live.rect.energy, ledger.float32InputSquareSum),
    `float32Sum=${String(f32Sum)}, library=${String(live.rect.energy)}`
  );
  check(
    checks,
    "库矩形能量减普通双精度和为 1.0669231498283693e-7",
    Object.is(live.rect.energy - plainSum, ledger.libraryMinusOrdinaryFloat64Sum),
    String(live.rect.energy - plainSum)
  );
  check(
    checks,
    "十进制字面量 3.38 减库能量为 -1.0669231542692614e-7",
    Object.is(3.38 - live.rect.energy, ledger.decimalLiteral3Point38MinusLibrary),
    String(3.38 - live.rect.energy)
  );
  check(
    checks,
    "汉宁 RMS 平方乘 16 减能量为 2.220446049250313e-16",
    Object.is(
      live.hanning.rms * live.hanning.rms * 16 - live.hanning.energy,
      ledger.hanningRmsSquaredTimes16MinusEnergy
    ),
    String(live.hanning.rms * live.hanning.rms * 16 - live.hanning.energy)
  );

  check(
    checks,
    "矩形能量减汉宁能量为 2.2487698890187184",
    Object.is(
      live.rect.energy - live.hanning.energy,
      ledger.rectEnergyMinusHanningEnergy
    ),
    String(live.rect.energy - live.hanning.energy)
  );
  check(
    checks,
    "海明能量减汉宁能量为 0.20257765781580872",
    Object.is(
      live.hamming.energy - live.hanning.energy,
      ledger.hammingEnergyMinusHanningEnergy
    ),
    String(live.hamming.energy - live.hanning.energy)
  );
  check(
    checks,
    "响度合计：矩形高于海明，差为 1.1328207850456238",
    live.rect.loudnessTotal > live.hamming.loudnessTotal &&
      Object.is(
        live.rect.loudnessTotal - live.hamming.loudnessTotal,
        ledger.rectLoudnessMinusHammingLoudness
      ),
    String(live.rect.loudnessTotal - live.hamming.loudnessTotal)
  );
  check(
    checks,
    "响度合计：海明高于汉宁，差为 0.06218254566192627",
    live.hamming.loudnessTotal > live.hanning.loudnessTotal &&
      Object.is(
        live.hamming.loudnessTotal - live.hanning.loudnessTotal,
        ledger.hammingLoudnessMinusHanningLoudness
      ),
    String(live.hamming.loudnessTotal - live.hanning.loudnessTotal)
  );
  check(
    checks,
    "质心：汉宁减海明为 0.09716805282641294",
    Object.is(
      live.hanning.spectralCentroid - live.hamming.spectralCentroid,
      ledger.hanningCentroidMinusHammingCentroid
    ),
    String(live.hanning.spectralCentroid - live.hamming.spectralCentroid)
  );
  check(
    checks,
    "质心：海明减矩形为 0.7553103112728734",
    Object.is(
      live.hamming.spectralCentroid - live.rect.spectralCentroid,
      ledger.hammingCentroidMinusRectCentroid
    ),
    String(live.hamming.spectralCentroid - live.rect.spectralCentroid)
  );

  check(
    checks,
    "能量/RMS 排序为矩形 > 海明 > 汉宁",
    live.rect.energy > live.hamming.energy &&
      live.hamming.energy > live.hanning.energy &&
      live.rect.rms > live.hamming.rms &&
      live.hamming.rms > live.hanning.rms,
    `energy ${live.rect.energy} > ${live.hamming.energy} > ${live.hanning.energy}; rms ${live.rect.rms} > ${live.hamming.rms} > ${live.hanning.rms}`
  );
  check(
    checks,
    "质心排序为汉宁 > 海明 > 矩形",
    live.hanning.spectralCentroid > live.hamming.spectralCentroid &&
      live.hamming.spectralCentroid > live.rect.spectralCentroid,
    `${live.hanning.spectralCentroid} > ${live.hamming.spectralCentroid} > ${live.rect.spectralCentroid}`
  );

  const rate = data.sampleRateVariation;
  const at44100 = extractWindow("hanning", rate.toSampleRate);
  live.rate44100Hanning = at44100;
  check(
    checks,
    "采样率改为 44100 后汉宁能量不变",
    Object.is(at44100.energy, rate.energy),
    String(at44100.energy)
  );
  check(
    checks,
    "采样率改为 44100 后汉宁 RMS 不变",
    Object.is(at44100.rms, rate.rms),
    String(at44100.rms)
  );
  check(
    checks,
    "采样率改为 44100 后汉宁质心不变",
    Object.is(at44100.spectralCentroid, rate.spectralCentroid),
    String(at44100.spectralCentroid)
  );
  check(
    checks,
    "采样率改为 44100 后滚降为 22050（Nyquist）",
    at44100.spectralRolloff === rate.rolloffAt44100,
    String(at44100.spectralRolloff)
  );

  const indexPath = join(root, "index.html");
  let page = "";
  try {
    page = readFileSync(indexPath, "utf8");
  } catch {
    page = "";
  }
  check(
    checks,
    "舞台页存在并同时挂载两个优先格",
    page.includes('id="rect-energy-value"') &&
      page.includes('id="hanning-centroid-value"'),
    page ? "index.html found" : "index.html missing"
  );
  check(
    checks,
    "矩形窗能量格保留完整精度 3.3800001066923153，不收成 3.38",
    page.includes(String(data.windows.rect.energy)) &&
      /id="rect-energy-value"[^>]*>\s*3\.3800001066923153\s*</.test(page),
    String(data.windows.rect.energy)
  );
  check(
    checks,
    "汉宁窗质心格保留完整精度 3.0966622469418246",
    page.includes(String(data.windows.hanning.spectralCentroid)) &&
      /id="hanning-centroid-value"[^>]*>\s*3\.0966622469418246\s*</.test(page),
    String(data.windows.hanning.spectralCentroid)
  );
  check(
    checks,
    "页面加载共享台账与仓库内 Meyda 浏览器包",
    page.includes("bell-cue-lab.data.js") && page.includes("./dist/web/meyda.js"),
    "bell-cue-lab.data.js + dist/web/meyda.js"
  );

  const failed = checks.filter((item) => !item.ok);
  return {
    generatedAt: new Date().toISOString(),
    task: data.task,
    summary: {
      totalChecks: checks.length,
      passedChecks: checks.length - failed.length,
      failedChecks: failed.length
    },
    canonical: data,
    live,
    ledgerCalculations: {
      ordinaryFloat64SquareSum: plainSum,
      float32InputSquareSum: f32Sum
    },
    checks
  };
}

function main() {
  const report = buildBellCueReport();
  writeFileSync(join(root, "bell-cue-report.json"), `${JSON.stringify(report, null, 2)}\n`, "utf8");

  console.log("Bell-cue lab ledger verification");
  console.log(
    `rect energy=${report.live.rect.energy}; hanning centroid=${report.live.hanning.spectralCentroid}`
  );
  console.log(
    `ordinary double sum=${report.ledgerCalculations.ordinaryFloat64SquareSum}; Float32 sum=${report.ledgerCalculations.float32InputSquareSum}`
  );
  for (const item of report.checks) {
    console.log(`${item.ok ? "PASS" : "FAIL"}  ${item.name}  [${item.detail}]`);
  }
  console.log(
    report.summary.failedChecks === 0
      ? `All ${report.summary.totalChecks} bell-cue checks passed; wrote bell-cue-report.json.`
      : `${report.summary.failedChecks} check(s) failed; wrote bell-cue-report.json.`
  );
  if (report.summary.failedChecks > 0) process.exitCode = 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main();
}
