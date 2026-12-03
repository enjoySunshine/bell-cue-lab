/*!
 * bell-cue-lab canonical ledger.
 *
 * The numbers below are the exact shortest decimal strings returned by the
 * repository's bundled Meyda build for the 16 opening-bell samples with
 * bufferSize = 16. The browser page and the Node verification script share this
 * file so the stage and the regression ledger never drift apart.
 */
(function (root, factory) {
  const data = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = data;
  }
  if (root) {
    root.BELL_CUE_LAB_DATA = data;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const samples = [
    0.2, 0.5, 0.8, 0.4, -0.1, -0.6, -0.3, 0.1,
    0.7, 0.2, -0.4, -0.8, -0.2, 0.3, 0.6, 0
  ];

  const windows = {
    rect: {
      id: "rect",
      name: "矩形窗",
      english: "Rectangular",
      color: "#f2c14e",
      energy: 3.3800001066923153,
      rms: 0.45961941502537695,
      spectralCentroid: 2.2441838828425382,
      spectralFlatness: 0.558333373844274,
      spectralSpread: 1.4476965018705688,
      spectralCrest: 2.0927798301828195,
      spectralRolloff: 4000,
      zcr: 4,
      loudnessTotal: 7.1996816992759705,
      loudnessSpecific: [
        1.080461859703064, 0, 0, 0, 0, 0,
        1.1871541738510132, 0, 0, 0, 0, 0,
        1.2118393182754517, 0, 0, 0, 1.364802360534668,
        0, 0, 0.9233822822570801, 0, 0.6802173852920532,
        0.7518243193626404, 0
      ],
      perceptualSpread: 0.6568060825962418,
      perceptualSharpness: 0.6362665000118585
    },
    hanning: {
      id: "hanning",
      name: "汉宁窗",
      english: "Hanning",
      color: "#67e8f9",
      energy: 1.1312302176735969,
      rms: 0.26589826739676176,
      spectralCentroid: 3.0966622469418246,
      spectralFlatness: 0.5850756175021318,
      spectralSpread: 1.4793904992051063,
      spectralCrest: 2.181851642222762,
      spectralRolloff: 4000,
      zcr: 4,
      loudnessTotal: 6.00467836856842,
      loudnessSpecific: [
        0.7253772616386414, 0, 0, 0, 0, 0,
        0.6565704941749573, 0, 0, 0, 0, 0,
        1.1049504280090332, 0, 0, 0, 1.2116992473602295,
        0, 0, 0.9956254959106445, 0, 0.6922504901885986,
        0.6182049512863159, 0
      ],
      perceptualSpread: 0.6371351631617188,
      perceptualSharpness: 0.6810752318837179
    },
    hamming: {
      id: "hamming",
      name: "海明窗",
      english: "Hamming",
      color: "#c4b5fd",
      energy: 1.3338078754894056,
      rms: 0.2887265007201241,
      spectralCentroid: 2.9994941941154116,
      spectralFlatness: 0.5623851849701939,
      spectralSpread: 1.3953849165304093,
      spectralCrest: 2.2516631330696257,
      spectralRolloff: 4000,
      zcr: 4,
      loudnessTotal: 6.066860914230347,
      loudnessSpecific: [
        0.6481108069419861, 0, 0, 0, 0, 0,
        0.7962960004806519, 0, 0, 0, 0, 0,
        1.1223993301391602, 0, 0, 0, 1.243137001991272,
        0, 0, 0.9755053520202637, 0, 0.6566817164421082,
        0.6247307062149048, 0
      ],
      perceptualSpread: 0.6321742592786688,
      perceptualSharpness: 0.6930913954810596
    }
  };

  const sampleRateVariation = {
    fromSampleRate: 8000,
    toSampleRate: 44100,
    window: "hanning",
    unchanged: ["energy", "rms", "spectralCentroid"],
    energy: 1.1312302176735969,
    rms: 0.26589826739676176,
    spectralCentroid: 3.0966622469418246,
    rolloffAt8000: 4000,
    rolloffAt44100: 22050
  };

  const ledger = {
    ordinaryFloat64SquareSum: 3.3800000000000003,
    float32InputSquareSum: 3.3800001066923153,
    libraryMinusOrdinaryFloat64Sum: 1.0669231498283693e-7,
    decimalLiteral3Point38MinusLibrary: -1.0669231542692614e-7,
    hanningRmsSquaredTimes16MinusEnergy: 2.220446049250313e-16,
    rectEnergyMinusHanningEnergy: 2.2487698890187184,
    hammingEnergyMinusHanningEnergy: 0.20257765781580872,
    rectLoudnessMinusHammingLoudness: 1.1328207850456238,
    hammingLoudnessMinusHanningLoudness: 0.06218254566192627,
    hanningCentroidMinusHammingCentroid: 0.09716805282641294,
    hammingCentroidMinusRectCentroid: 0.7553103112728734
  };

  return {
    task: "bell-cue-lab",
    title: "开场铃 · 三窗特征台",
    bufferSize: 16,
    sampleRate: 8000,
    barkBands: 24,
    samples,
    windowOrder: ["rect", "hanning", "hamming"],
    windows,
    sampleRateVariation,
    ledger
  };
});
