import express from "express";
import cors from "cors";
import "dotenv/config";
import Database from "better-sqlite3";

const app = express();
const PORT = 3001;

// ==========================================
// 1. INISIALISASI DATABASE SQLITE
// ==========================================
const db = new Database("pln_reviews.db");

db.exec(`
  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source TEXT NOT NULL,
    author TEXT,
    review_text TEXT,
    rating INTEGER,
    category TEXT,
    sentiment TEXT,
    intent TEXT,
    action_plan TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    is_deleted INTEGER DEFAULT 0
  )
`);


db.exec(`
  CREATE TABLE IF NOT EXISTS fetched_reviews_log (
    review_id TEXT PRIMARY KEY
  )
`);

console.log("✅ Database SQLite siap digunakan.");

// ==========================================
// 2. KONFIGURASI MIDDLEWARE
// ==========================================
app.use(
  cors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
    methods: ["GET", "POST", "DELETE"],
    credentials: true,
  })
);
app.use(express.json({ limit: "15mb" }));

// ==========================================
// 3. ENDPOINT ANALISIS AI (GROQ)
// ==========================================
app.post("/api/analyze-review", async (req, res) => {
  try {
    const { image, reviewText = "", rating = 5 } = req.body || {};

    if (!process.env.GROQ_API_KEY) return res.status(500).json({ error: "API key Groq belum diatur." });
    if (typeof image !== "string" || !image) return res.status(400).json({ error: "Foto belum dikirim." });

    const imageMatch = image.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\r\n]+)$/);
    if (!imageMatch) return res.status(400).json({ error: "Format foto harus JPG, PNG, atau WEBP." });

    const imageBytes = Buffer.from(imageMatch[2], "base64");
    if (imageBytes.length === 0 || imageBytes.length > 10 * 1024 * 1024) {
      return res.status(400).json({ error: "Ukuran foto kosong atau melebihi batas 10 MB." });
    }

    const prompt = `Anda adalah analis keluhan pelanggan PT PLN (Persero) UID RKR.
Tugas Anda: Baca tulisan di gambar, deskripsikan visual, tentukan kategori, sentimen, maksud pelanggan, dan rekomendasi tindakan.
Teks tambahan: ${String(reviewText).slice(0, 3000) || "Tidak ada"}
Rating: ${Number(rating) || 5} dari 5.
Aturan: Jika tidak ada tulisan, isi extractedText kosong. Jangan mengarang fakta.
Kategori: Pemadaman, kWh Meter & Token, Aplikasi PLN Mobile, Pelayanan Pelanggan / ULP.
Sentimen: Positif, Netral, Negatif.
Kembalikan JSON: { "extractedText": "", "visualDescription": "", "category": "", "sentiment": "", "intent": "", "actionPlan": "" }`;

    const groqResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "qwen/qwen3.8-27b",
        messages: [{ role: "user", content: [{ type: "text", text: prompt }, { type: "image_url", image_url: { url: image } }] }],
        response_format: { type: "json_object" },
        temperature: 0.1,
        max_completion_tokens: 1200,
      }),
    });

    if (!groqResponse.ok) {
      const errorData = await groqResponse.json().catch(() => ({}));
      return res.status(groqResponse.status === 429 ? 429 : 502).json({ error: `Groq gagal: ${errorData.error?.message || 'Unknown error'}` });
    }

    const resultData = await groqResponse.json();
    const content = resultData.choices?.[0]?.message?.content;
    if (!content) throw new Error("Groq tidak mengembalikan hasil.");

    const cleanContent = content.replace(/```json/g, "").replace(/```/g, "").trim();
    const analysis = JSON.parse(cleanContent);

    // Simpan ke Database
    const insertDb = db.prepare(`INSERT INTO reviews (source, author, review_text, rating, category, sentiment, intent, action_plan) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
    const dbResult = insertDb.run("Manual Input", "Pelanggan", reviewText || analysis.extractedText || "Tanpa Teks", rating, analysis.category, analysis.sentiment, analysis.intent, analysis.actionPlan);

    return res.json({ ...analysis, dbId: dbResult.lastInsertRowid });

  } catch (error) {
    console.error("Backend error:", error.message);
    return res.status(500).json({ error: error.message || "Gagal menganalisis foto." });
  }
});

// ==========================================
// 4. FITUR AUTO-SYNC SERPAPI (GOOGLE REVIEWS)
// ==========================================
async function syncSerpApiReviews() {
  const apiKey = process.env.SERPAPI_API_KEY;
  const dataId = process.env.PLN_DATA_ID;

  if (!apiKey || !dataId) {
    console.log("⚠️ SerpApi Key / Data ID belum diatur. Auto-sync dilewati.");
    return;
  }

  try {
    const url = `https://serpapi.com/search.json?engine=google_maps_reviews&data_id=${dataId}&api_key=${apiKey}&hl=id&sort_by=newest_first`;
    const response = await fetch(url);
    
    if (!response.ok) return console.error("Gagal ambil SerpApi:", response.status);

    const data = await response.json();
    const reviews = data.reviews || [];

    let newReviewsCount = 0;
    const insertDb = db.prepare(`INSERT INTO reviews (source, author, review_text, rating, category, sentiment, intent, action_plan) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
    const checkLog = db.prepare('SELECT review_id FROM fetched_reviews_log WHERE review_id = ?');
    const insertLog = db.prepare('INSERT INTO fetched_reviews_log (review_id) VALUES (?)');

        for (const review of reviews) {
      const authorName = review.user?.name || "Anonim";
      const reviewText = review.snippet || "";
      const rating = review.rating || 0;
      
      // 1. Ambil Waktu Asli dari Google (Unix Timestamp ke Format Tanggal)
      let reviewDate = new Date();
      if (review.time) {
        reviewDate = new Date(review.time * 1000); 
      }
      const formattedDate = reviewDate.toISOString().replace('T', ' ').substring(0, 19);

      // Kita gunakan kombinasi penulis dan teks sebagai ID unik
      const uniqueReviewId = `${authorName}_${reviewText.substring(0, 50)}`;
      
      // 2. Cek apakah ulasan sudah ada di DATABASE (untuk update tanggal)
      const existingReview = db.prepare("SELECT id FROM reviews WHERE author = ? AND review_text = ?").get(authorName, reviewText);
      
      // 3. Cek apakah sudah pernah ditarik sebelumnya (dari Log)
      const alreadyFetched = checkLog.get(uniqueReviewId);
      
      if (existingReview) {
        // JIKA SUDAH ADA DI DB: Perbarui tanggalnya saja agar sesuai waktu asli Google
        db.prepare("UPDATE reviews SET created_at = ? WHERE id = ?").run(formattedDate, existingReview.id);
      } else if (!alreadyFetched && reviewText.trim() !== "") {
        // JIKA BELUM ADA: Masukkan sebagai ulasan baru (termasuk tanggalnya)
        db.prepare(`
          INSERT INTO reviews (source, author, review_text, rating, category, sentiment, intent, action_plan, created_at) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          "Google Reviews", 
          authorName, 
          reviewText, 
          rating, 
          "Belum dianalisis", 
          "Belum dianalisis", 
          "-", 
          "-",
          formattedDate // <-- Tanggal asli Google dimasukkan ke sini
        );
        
        // Catat ke Log agar tidak ditarik lagi
        insertLog.run(uniqueReviewId);
        newReviewsCount++;
      }
    }

    if (newReviewsCount > 0) {
      console.log(`✅ Auto-sync: ${newReviewsCount} ulasan BARU dari Google berhasil disimpan.`);
    } else {
      console.log("🔄 Auto-sync: Tidak ada ulasan baru dari Google.");
    }
  } catch (error) {
    console.error("Error auto-sync SerpApi:", error.message);
  }
}

// Jalankan saat server menyala & atur interval (misal setiap 30 menit)
syncSerpApiReviews();
setInterval(syncSerpApiReviews, 30 * 60 * 1000); 

// ==========================================
// 5. ENDPOINT UNTUK FRONTEND (MENGAMBIL DATA)
// ==========================================
app.get("/api/reviews", (req, res) => {
  try {
    const allReviews = db.prepare("SELECT * FROM reviews WHERE is_deleted = 0 ORDER BY created_at DESC").all();
    res.json({ reviews: allReviews });
  } catch (error) {
    res.status(500).json({ error: "Gagal mengambil data." });
  }
});

// ==========================================
// ENDPOINT UNTUK FITUR SAMPAH (TRASH)
// ==========================================

// 1. Ambil data dari Sampah
app.get("/api/reviews/trash", (req, res) => {
  try {
    const trashed = db.prepare("SELECT * FROM reviews WHERE is_deleted = 1 ORDER BY created_at DESC").all();
    res.json({ reviews: trashed });
  } catch (error) {
    res.status(500).json({ error: "Gagal mengambil data sampah." });
  }
});

// 2. Pindahkan ke Sampah (Soft Delete)
app.delete("/api/reviews/:id", (req, res) => {
  try {
    db.prepare("UPDATE reviews SET is_deleted = 1 WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Gagal memindahkan ke sampah." });
  }
});

// 3. Kembalikan dari Sampah (Restore)
app.post("/api/reviews/:id/restore", (req, res) => {
  try {
    db.prepare("UPDATE reviews SET is_deleted = 0 WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Gagal mengembalikan ulasan." });
  }
});

// 4. Hapus Permanen
app.delete("/api/reviews/:id/permanent", (req, res) => {
  try {
    db.prepare("DELETE FROM reviews WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Gagal menghapus permanen." });
  }
});



// 1. Endpoint untuk menganalisis TEKS SAJA (dari Inbox)
app.post("/api/analyze-text", async (req, res) => {
  try {
    const { reviewId, text, rating } = req.body;
    
    if (!process.env.GROQ_API_KEY) return res.status(500).json({ error: "API key Groq belum diatur." });

    const prompt = `Anda adalah analis keluhan pelanggan PLN UID RKR.
Tugas: Analisis teks ulasan berikut, tentukan kategori, sentimen, maksud, dan rekomendasi tindakan.
Teks: "${text}"
Rating: ${rating} dari 5.
Kategori: Pemadaman, kWh Meter & Token, Aplikasi PLN Mobile, Pelayanan Pelanggan / ULP.
Sentimen: Positif, Netral, Negatif.
Format JSON: { "category": "", "sentiment": "", "intent": "", "actionPlan": "" }`;

    const groqResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "qwen/qwen3.8-27b", 
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        temperature: 0.1,
      }),
    });

    if (!groqResponse.ok) throw new Error("Gagal menghubungi Groq.");
    const resultData = await groqResponse.json();
    const analysis = JSON.parse(resultData.choices[0].message.content.replace(/```json/g, "").replace(/```/g, "").trim());

    // Simpan hasil analisis langsung ke database
    const updateDb = db.prepare(`
      UPDATE reviews SET category = ?, sentiment = ?, intent = ?, action_plan = ? WHERE id = ?
    `);
    updateDb.run(analysis.category, analysis.sentiment, analysis.intent, analysis.actionPlan, reviewId);

    return res.json({ ...analysis, dbId: reviewId });
  } catch (error) {
    console.error("Error analisis teks:", error.message);
    return res.status(500).json({ error: error.message });
  }
});

// 2. Endpoint update status (untuk Kanban / Simpan)
app.post("/api/update-status", (req, res) => {
  const { id, status } = req.body;
  try {
    db.prepare("UPDATE reviews SET status = ? WHERE id = ?").run(status, id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Gagal update status" });
  }
});

// ==========================================
// ENDPOINT UNTUK FITUR SAMPAH (TRASH)
// ==========================================

// 1. Ambil Data Sampah
app.get("/api/reviews/trash", (req, res) => {
  try {
    const trashed = db.prepare("SELECT * FROM reviews WHERE is_deleted = 1 ORDER BY created_at DESC").all();
    res.json({ reviews: trashed });
  } catch (error) {
    res.status(500).json({ error: "Gagal mengambil data sampah." });
  }
});

// 2. Kembalikan dari Sampah
app.post("/api/reviews/:id/restore", (req, res) => {
  try {
    db.prepare("UPDATE reviews SET is_deleted = 0 WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Gagal restore." });
  }
});

// 3. Hapus Permanen 1 Ulasan
app.delete("/api/reviews/:id/permanent", (req, res) => {
  try {
    db.prepare("DELETE FROM reviews WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Gagal hapus permanen." });
  }
});

// 4. Hapus Semua Sampah
app.delete("/api/reviews/trash/empty", (req, res) => {
  try {
    db.prepare("DELETE FROM reviews WHERE is_deleted = 1").run();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Gagal mengosongkan sampah." });
  }
});

// Jalankan Server
app.listen(PORT, "127.0.0.1", () => {
  console.log(`✅ Backend PLN berjalan di http://127.0.0.1:${PORT}`);
  console.log(`Menunggu request dari Frontend...`);
});