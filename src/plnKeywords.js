
// plnKeywords.js - Korpus Dataset Cerdas & Dinamis (Anti-Kaku)

// ==========================================
// 1. DATABASE KATEGORI PLN
// ==========================================

export const PLN_CORPUS_DATABASE = [
  {
    category: "Pemadaman",
    sentimentKeywords: [
      "padam", "mati", "gelap", "blackout", "anjlok",
      "konslet", "korsleting", "trafo", "gardu",
      "penyulang", "tiang", "kabel", "terbakar",
      "petir", "byar pet", "seharian", "berjam-jam"
    ],
    actionPlanTemplate: (text) =>
      `1. Koordinasi kilat dengan Supervisor Teknik ULP terkait pengecekan gardu/penyulang untuk laporan: "${text}".\n2. Kirim update status penanganan gangguan fisik ke lapangan.`
  },

  {
    category: "kWh Meter & Token",
    sentimentKeywords: [
      "token", "meteran", "kwh", "pulsa", "gagal",
      "periksa", "stroom", "error", "ampere",
      "segel", "mcb", "bip", "bunyi", "lcd",
      "layar", "angka", "bocor", "daya"
    ],
    actionPlanTemplate: (text) =>
      `1. Lakukan pengecekan status server prabayar pusat terkait keluhan: "${text}".\n2. Jadwalkan petugas teknik/P2TL untuk inspeksi langsung ke lokasi.`
  },

  {
    category: "Aplikasi PLN Mobile",
    sentimentKeywords: [
      "aplikasi", "pln mobile", "apk", "login",
      "error", "update", "transaksi", "otp",
      "bayar", "lemot", "susah", "ribet",
      "runyam", "email", "nomor", "hp",
      "verifikasi", "sandi", "menu", "crash",
      "loading"
    ],
    actionPlanTemplate: (text) =>
      `1. Teruskan log kendala teknis aplikasi ini ke Tim IT / ICON Plus UID RKR: "${text}".\n2. Pandu pelanggan melakukan clear cache, update versi terbaru, atau reinstalasi aplikasi.`
  },

  {
    category: "Pelayanan Pelanggan / ULP",
    sentimentKeywords: [
      "petugas", "respon", "cepat", "ramah",
      "pelayanan", "mantap", "terima kasih",
      "puas", "sigap", "membantu", "keren",
      "terbaik", "luar biasa", "bagus", "mudah",
      "canggih", "solutif", "gercep"
    ],
    actionPlanTemplate: (text) =>
      `1. Berikan apresiasi / reward kinerja kepada regu/petugas terkait atas ulasan: "${text}".\n2. Jadikan studi kasus best practice pelayanan prima.`
  }
];


// ==========================================
// 2. KAMUS SENTIMEN
// ==========================================

const NEGATIVE_KEYWORDS = [
  "buruk",
  "kecewa",
  "lambat",
  "lemot",
  "parah",
  "gagal",
  "susah",
  "sulit",
  "ribet",
  "runyam",
  "marah",
  "kecewa",
  "mengecewakan",
  "gangguan",
  "bermasalah",
  "terhambat",
  "terganggu",
  "tidak puas",
  "tidak nyaman",
  "tidak membantu",
  "tidak responsif",
  "tidak jelas",
  "tidak berfungsi",
  "tidak bisa",
  "tidak dapat"
];

const POSITIVE_KEYWORDS = [
  "bagus",
  "baik",
  "mantap",
  "ramah",
  "cepat",
  "puas",
  "sigap",
  "membantu",
  "terbaik",
  "keren",
  "mudah",
  "canggih",
  "solutif",
  "gercep",
  "terima kasih",
  "luar biasa",
  "memuaskan",
  "profesional",
  "responsif",
  "sangat baik",
  "sangat puas",
  "sangat membantu"
];

const NEGATION_WORDS = [
  "tidak",
  "bukan",
  "belum",
  "kurang",
  "tak",
  "jangan",
  "tanpa"
];


// ==========================================
// 3. FUNGSI PENCOCOKAN KEYWORD
// ==========================================

function createKeywordRegex(keyword) {
  const escaped = keyword
    .toLowerCase()
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\s+/g, "\\s+");

  return new RegExp(`(^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`, "g");
}

function containsKeyword(text, keyword) {
  return createKeywordRegex(keyword).test(text);
}


// ==========================================
// 4. ANALISIS SENTIMEN DENGAN NEGASI
// ==========================================

function analyzeSentimentFromText(text) {
  let positiveScore = 0;
  let negativeScore = 0;

  function processKeywords(keywords, originalSentiment) {
    keywords.forEach((keyword) => {
      const regex = createKeywordRegex(keyword);
      let match;

      while ((match = regex.exec(text)) !== null) {
        const beforeKeyword = text
          .slice(0, match.index + match[1].length)
          .trim();

        const previousWords = beforeKeyword
          .split(/\s+/)
          .filter(Boolean)
          .slice(-3);

        const isNegated = previousWords.some((word) =>
          NEGATION_WORDS.includes(word)
        );

        const finalSentiment = isNegated
          ? originalSentiment === "Positif"
            ? "Negatif"
            : "Positif"
          : originalSentiment;

        const weight = keyword.length >= 8 ? 2 : 1;

        if (finalSentiment === "Positif") {
          positiveScore += weight;
        } else {
          negativeScore += weight;
        }
      }
    });
  }

  processKeywords(POSITIVE_KEYWORDS, "Positif");
  processKeywords(NEGATIVE_KEYWORDS, "Negatif");

  if (positiveScore > negativeScore) {
    return "Positif";
  }

  if (negativeScore > positiveScore) {
    return "Negatif";
  }

  return "Netral";
}


// ==========================================
// 5. FUNGSI UTAMA ANALISIS REVIEW
// ==========================================

export function analyzeReviewWithoutAI(rawText, manualRating = 5) {
  const textClean = (rawText || "").trim();
  const textLower = textClean.toLowerCase();

  // Validasi rating
  const rating = Number(manualRating);
  const validRating =
    Number.isFinite(rating) && rating >= 1 && rating <= 5
      ? rating
      : null;

  // ========================================
  // A. PENCOCOKAN KATEGORI
  // ========================================

  let bestMatch = null;
  let highestScore = 0;

  PLN_CORPUS_DATABASE.forEach((item) => {
    let currentScore = 0;

    item.sentimentKeywords.forEach((keyword) => {
      if (containsKeyword(textLower, keyword)) {
        currentScore += keyword.length + 2;
      }
    });

    if (currentScore > highestScore) {
      highestScore = currentScore;
      bestMatch = item;
    }
  });

  // ========================================
  // B. PENENTUAN SENTIMEN
  // ========================================

  let sentiment = analyzeSentimentFromText(textLower);

  // Rating hanya digunakan jika teks tidak
  // menunjukkan sentimen positif atau negatif.
  if (sentiment === "Netral" && validRating !== null) {
    if (validRating <= 2) {
      sentiment = "Negatif";
    } else if (validRating >= 4) {
      sentiment = "Positif";
    }
  }

  // ========================================
  // C. JIKA TIDAK ADA KEYWORD YANG COCOK
  // ========================================

  if (!bestMatch || highestScore === 0) {
    return {
      category: "Pelayanan Pelanggan / ULP",
      sentiment: sentiment,
      intent: textClean
        ? `Pelanggan menyampaikan aspirasi atau laporan spesifik: "${textClean}"`
        : "Belum terdapat informasi ulasan yang cukup untuk dianalisis.",
      actionPlan: textClean
        ? `1. Lakukan verifikasi manual terhadap isi laporan: "${textClean}".\n2. Teruskan kepada unit pelayanan terkait untuk ditindaklanjuti.`
        : "1. Periksa kembali kelengkapan ulasan pelanggan.\n2. Lakukan verifikasi manual sebelum menentukan tindak lanjut.",
      matchScore: 0
    };
  }

  // ========================================
  // D. HASIL ANALISIS DINAMIS
  // ========================================

  const dynamicIntent =
    `Pelanggan memberikan ulasan terkait ${bestMatch.category}: "${textClean}"`;

  const dynamicActionPlan =
    bestMatch.actionPlanTemplate(textClean);

  return {
    category: bestMatch.category,
    sentiment: sentiment,
    intent: dynamicIntent,
    actionPlan: dynamicActionPlan,
    matchScore: highestScore
  };
}
