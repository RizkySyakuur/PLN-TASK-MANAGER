import React, { useState, useEffect } from 'react';
import { 
  Zap, 
  BarChart3, 
  MessageSquare, 
  Kanban, 
  Download, 
  Sparkles, 
  Star, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  ArrowRight,
  Check,
  RefreshCw,
  Sun,
  Moon,
  X,
  Building2,
  Cpu,
  Layers,
  Globe,
  ShieldAlert,
  FileText,
  Trash2,
  Database,
  CheckCheck,
  Upload,
  Image as ImageIcon
} from 'lucide-react';

import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell 
} from 'recharts';

import { analyzeReviewWithoutAI } from './plnKeywords';
import { analyzeReviewWithLlamaVision } from './llamaVisionService';

// URL Base API Backend SQLite
const API_BASE_URL = "http://127.0.0.1:3001";

function TypewriterText() {
  const phrases = [
    "Integrasi Layanan & Ulasan Pelanggan PLN UID RKR",
    "Analisis Cerdas Berbasis Korpus & Dataset Lokal",
    "Manajemen Task Operasional Tim Teknik #SatSet"
  ];
  
  const [currentText, setCurrentText] = useState("");
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [typingSpeed, setTypingSpeed] = useState(100);

  useEffect(() => {
    const fullText = phrases[phraseIndex];

    const handleTyping = () => {
      if (!isDeleting) {
        setCurrentText(fullText.substring(0, currentText.length + 1));
        if (currentText === fullText) {
          setTimeout(() => setIsDeleting(true), 2000);
          setTypingSpeed(50);
        }
      } else {
        setCurrentText(fullText.substring(0, currentText.length - 1));
        if (currentText === "") {
          setIsDeleting(false);
          setPhraseIndex((prev) => (prev + 1) % phrases.length);
          setTypingSpeed(100);
        }
      }
    };

    const timer = setTimeout(handleTyping, typingSpeed);
    return () => clearTimeout(timer);
  }, [currentText, isDeleting, phraseIndex, typingSpeed]);

  return (
    <span>
      {currentText}
      <span className="animate-pulse text-[#d79f1e] ml-1">|</span>
    </span>
  );
}

export default function App() {
  const [showLanding, setShowLanding] = useState(true);
  const [activeTab, setActiveTab] = useState('feed');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [theme, setTheme] = useState('light');
  const toggleTheme = () => setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  const isDark = theme === 'dark';

  const [pendingDraft, setPendingDraft] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(true);

  const [analyzingId, setAnalyzingId] = useState(null);
  const [trashedReviews, setTrashedReviews] = useState([]);
  const [selectedTrashIds, setSelectedTrashIds] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

    const [bgIndex, setBgIndex] = useState(0);
  const landingImages = [
    "https://images.unsplash.com/photo-1541888020182-6b9769566892?q=80&w=2070&auto=format&fit=crop", // Ganti dengan URL foto gedung PLN
    "https://images.unsplash.com/photo-1581092921461-eab62e97a780?q=80&w=2070&auto=format&fit=crop", // Ganti dengan URL foto pelayanan
    "https://images.unsplash.com/photo-1497435334941-8c899ee9e8e9?q=80&w=2070&auto=format&fit=crop"  // Ganti dengan URL foto teknisi
  ];

  const handleAnalyzeInbox = async (item) => {
    setAnalyzingId(item.id);
    try {
      const response = await fetch(`${API_BASE_URL}/api/analyze-text`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId: item.id, text: item.text, rating: item.rating }),
      });
      if (!response.ok) throw new Error("Gagal menganalisis");
      await fetchReviewsFromBackend();
    } catch (error) {
      alert("Gagal menganalisis ulasan: " + error.message);
    } finally {
      setAnalyzingId(null);
    }
  };

    // Efek untuk mengganti background landing page tiap 3 detik
  useEffect(() => {
    if (showLanding) {
      const slideInterval = setInterval(() => {
        setBgIndex((prev) => (prev + 1) % landingImages.length);
      }, 3000);
      return () => clearInterval(slideInterval);
    }
  }, [showLanding, landingImages.length]);

  const fetchReviewsFromBackend = async () => {
    try {
      setIsLoadingData(true);
      const response = await fetch(`${API_BASE_URL}/api/reviews`);
      if (!response.ok) throw new Error("Gagal mengambil data");
      const data = await response.json();
      
            const formattedData = data.reviews.map(item => {
        let taskStatus = 'done';
        if (item.sentiment === 'Negatif' || item.sentiment === 'Belum dianalisis') taskStatus = 'pending';
        
        return {
          id: item.id,
          name: item.author,
          rating: item.rating,
          sentiment: item.sentiment === 'Belum dianalisis' ? 'Netral' : item.sentiment,
          category: item.category === 'Belum dianalisis' ? 'Pelayanan Pelanggan / ULP' : item.category,
          text: item.review_text,
          intent: item.intent,
          actionPlan: item.action_plan,
          status: taskStatus, 
          date: item.created_at,
          imageUrl: null,
          source: item.source,
          isDeleted: item.is_deleted // <--- TAMBAHKAN BARIS INI
        };
      });
      formattedData.sort((a, b) => new Date(b.date) - new Date(a.date));
      setReviews(formattedData);
    } catch (error) {
      console.error("Gagal load data:", error);
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    fetchReviewsFromBackend();
    const interval = setInterval(fetchReviewsFromBackend, 30000); 
    return () => clearInterval(interval);
  }, []);

  const [formData, setFormData] = useState({
    name: '',
    rating: 5,
    text: '',
  });

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedImage && !formData.text.trim()) {
      alert('Mohon unggah foto bukti ATAU tuliskan teks ulasan terlebih dahulu.');
      return;
    }

    setIsSubmitting(true);

    try {
      let analysisResult;
      let finalName = formData.name.trim() || "Pengguna Google";
      let finalRating = Number(formData.rating);
      let finalText = formData.text.trim();

      if (selectedImage) {
        const base64Image = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = error => reject(error);
          reader.readAsDataURL(selectedImage);
        });

        const aiResponse = await analyzeReviewWithLlamaVision(base64Image, finalText, finalRating);
        
        analysisResult = {
          category: aiResponse.category || "Pelayanan Pelanggan / ULP",
          sentiment: aiResponse.sentiment || "Netral",
          intent: aiResponse.intent || "Analisis keluhan dari foto bukti lapangan.",
          actionPlan: aiResponse.actionPlan || "1. Tindak lanjuti bukti foto ke unit terkait."
        };

        if (!finalText) {
          finalText = `[Bukti Visual Foto] ${aiResponse.intent}`;
        }
      } else {
        analysisResult = analyzeReviewWithoutAI(finalText, finalRating);
        
        await fetch(`${API_BASE_URL}/api/manual-review`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: finalName,
            text: finalText,
            rating: finalRating,
            category: analysisResult.category,
            sentiment: analysisResult.sentiment,
            intent: analysisResult.intent,
            actionPlan: analysisResult.actionPlan
          })
        });
      }

      setPendingDraft({
        name: finalName,
        rating: finalRating,
        sentiment: analysisResult.sentiment,
        category: analysisResult.category,
        text: finalText,
        intent: analysisResult.intent,
        actionPlan: analysisResult.actionPlan,
        imageUrl: imagePreview
      });

      fetchReviewsFromBackend();

    } catch (error) {
      console.error("Detail Error Analisis:", error);
      alert(`Detail Error: ${error.message || "Gagal memproses ulasan."}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmAndSaveToTask = () => {
    if (!pendingDraft) return;
    setPendingDraft(null);
    setFormData({ name: '', rating: 5, text: '' });
    clearImage();
    setActiveTab('kanban');
  };

      const moveTask = async (id, newStatus) => {
    try {
      setReviews(reviews.map(item => item.id === id ? { ...item, status: newStatus } : item));
      await fetch(`${API_BASE_URL}/api/update-status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus })
      });
    } catch (error) {
      console.error("Gagal update status:", error);
    }
  };

    const deleteReview = async (id) => {
    if (window.confirm("Pindahkan ulasan ini ke Room Sampah?")) {
      try {
        // 1. Kirim perintah hapus ke database
        const response = await fetch(`${API_BASE_URL}/api/reviews/${id}`, {
          method: 'DELETE'
        });
        
        if (!response.ok) throw new Error("Gagal menghapus di server");

        // 2. Hapus dari tampilan layar
        setReviews(reviews.filter(item => item.id !== id));
        alert("Ulasan berhasil dipindahkan ke Sampah.");
      } catch (error) {
        console.error(error);
        alert("Gagal menghapus ulasan. Pastikan server backend menyala.");
      }
    }
  };

  // === FUNGSI UNTUK ROOM SAMPAH ===

  const fetchTrash = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/reviews/trash`);
      const data = await res.json();
      setTrashedReviews(data.reviews);
      setSelectedTrashIds([]); // Reset pilihan
    } catch (error) {
      console.error("Gagal load sampah:", error);
    }
  };

  const handleSelectTrash = (id) => {
    if (selectedTrashIds.includes(id)) {
      setSelectedTrashIds(selectedTrashIds.filter(item => item !== id));
    } else {
      setSelectedTrashIds([...selectedTrashIds, id]);
    }
  };

  const handleSelectAllTrash = () => {
    if (selectedTrashIds.length === trashedReviews.length) {
      setSelectedTrashIds([]); // Unselect all
    } else {
      setSelectedTrashIds(trashedReviews.map(r => r.id)); // Select all
    }
  };

  const restoreFromTrash = async (id) => {
    await fetch(`${API_BASE_URL}/api/reviews/${id}/restore`, { method: 'POST' });
    fetchReviewsFromBackend(); // Refresh data utama
    fetchTrash(); // Refresh sampah
  };

  const permanentDelete = async (id) => {
    if (window.confirm("Hapus permanen ulasan ini? Tidak bisa dikembalikan.")) {
      await fetch(`${API_BASE_URL}/api/reviews/${id}/permanent`, { method: 'DELETE' });
      fetchTrash();
    }
  };

  const handleBulkDelete = async () => {
    if (selectedTrashIds.length === 0) return alert("Pilih ulasan dulu.");
    if (window.confirm(`Hapus permanen ${selectedTrashIds.length} ulasan ini?`)) {
      for (const id of selectedTrashIds) {
        await fetch(`${API_BASE_URL}/api/reviews/${id}/permanent`, { method: 'DELETE' });
      }
      fetchTrash();
    }
  };

  const emptyTrash = async () => {
    if (window.confirm("Hapus SEMUA ulasan di sampah secara permanen?")) {
      await fetch(`${API_BASE_URL}/api/reviews/trash/empty`, { method: 'DELETE' });
      fetchTrash();
    }
  };

  const totalReviews = reviews.length;
  const posCount = reviews.filter(r => r.sentiment === 'Positif').length;
  const negCount = reviews.filter(r => r.sentiment === 'Negatif').length;
  const neuCount = reviews.filter(r => r.sentiment === 'Netral').length;
  const pendingTasks = reviews.filter(r => r.status === 'pending').length;
  const inProgTasks = reviews.filter(r => r.status === 'in_progress').length;
  const doneTasks = reviews.filter(r => r.status === 'done').length;
  const avgRating = totalReviews ? (reviews.reduce((acc, r) => acc + r.rating, 0) / totalReviews).toFixed(1) : 0;

  const exportToCSV = () => {
    const headers = ["ID", "Nama Pengulas", "Rating", "Sentimen", "Kategori", "Ulasan", "Maksud Ulasan", "Tindakan PLN", "Status Task", "Tanggal", "Sumber"];
    const rows = reviews.map(r => [
      r.id, 
      `"${r.name}"`, 
      r.rating, 
      r.sentiment, 
      r.category, 
      `"${r.text.replace(/"/g, '""')}"`, 
      `"${r.intent.replace(/"/g, '""')}"`, 
      `"${r.actionPlan.replace(/"/g, '""')}"`, 
      r.status, 
      r.date,
      r.source
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `PLN_Review_Database_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const partnerLogos = [
    { name: 'PT PLN (Persero)', icon: Zap, color: 'text-amber-500' },
    { name: 'SerpApi Google Maps', icon: Globe, color: 'text-emerald-500' },
    { name: 'SQLite Database', icon: Database, color: 'text-amber-400' },
    { name: 'Llama Vision API (Groq)', icon: Cpu, color: 'text-cyan-500' },
    { name: 'React.js', icon: Sparkles, color: 'text-sky-500' },
    { name: 'Tailwind CSS', icon: CheckCircle2, color: 'text-teal-500' }
  ];

  const themeClasses = {
    bgMain: isDark ? 'bg-[#0b0d12] text-[#e8ebf2]' : 'bg-slate-100 text-slate-800',
    headerBg: isDark ? 'bg-[#0b0d12]/80 border-[#232836]' : 'bg-white/80 border-slate-200 shadow-sm',
    liquidGlassCard: isDark 
      ? 'bg-[rgba(255,255,255,0.01)] backdrop-blur-md border border-[rgba(255,255,255,0.08)] shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)]' 
      : 'bg-white/80 backdrop-blur-md border border-slate-200/80 shadow-md text-slate-800',
    cardInner: isDark ? 'bg-[#11141b]/60 border-[#232836] text-[#9aa3b5]' : 'bg-slate-50 border-slate-200 text-slate-700',
    inputBg: isDark ? 'bg-[#11141b]/60 border-[#232836] text-[#e8ebf2] placeholder:text-[#9aa3b5]/50' : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400',
    textMuted: isDark ? 'text-[#9aa3b5]' : 'text-slate-500',
    borderCol: isDark ? 'border-[#232836]' : 'border-slate-200',
    kanbanCol: isDark ? 'bg-[#11141b]/40 border-[#232836]' : 'bg-white/60 border-slate-200 shadow-sm',
    kanbanCard: isDark ? 'bg-[#11141b]/70 border-[#232836] text-[#9aa3b5]' : 'bg-white border-slate-200 text-slate-700 shadow-sm',
    marqueeBg: isDark ? 'bg-[#11141b]/50 border-[#232836]' : 'bg-white/80 border-slate-200 shadow-sm'
  };

  if (showLanding) {
    return (
      <div className={`min-h-screen overflow-y-auto ${isDark ? 'bg-[#0b0d12] text-white' : 'bg-white text-slate-900'} relative overflow-hidden flex flex-col items-center justify-between p-6 select-none font-sans transition-colors duration-300`}>
        <style>{`
          @keyframes move3DFloor {
            0% { background-position: 0 0; }
            100% { background-position: 0 80px; }
          }
          .grid-flat-top {
            background-image: linear-gradient(to right, ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'} 1px, transparent 1px),
                              linear-gradient(to bottom, ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'} 1px, transparent 1px);
            background-size: 50px 50px;
          }
          .perspective-floor-wrapper {
            perspective: 400px;
            perspective-origin: 50% 0%;
          }
          .grid-3d-bottom {
            background-image: linear-gradient(to right, ${isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.12)'} 1.5px, transparent 1.5px),
                              linear-gradient(to bottom, ${isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.12)'} 1.5px, transparent 1.5px);
            background-size: 60px 80px;
            transform: rotateX(65deg);
            transform-origin: top center;
            animation: move3DFloor 2s linear infinite;
          }
        `}</style>

        <div className="absolute inset-x-0 top-0 h-[55vh] grid-flat-top pointer-events-none z-0" />
        <div className="absolute inset-x-0 bottom-0 h-[50vh] perspective-floor-wrapper pointer-events-none z-0 overflow-hidden flex justify-center">
          <div className="w-[200%] h-[200%] grid-3d-bottom" />
          <div className={`absolute inset-0 bg-gradient-to-t ${isDark ? 'from-[#0b0d12]/20 via-[#0b0d12] to-[#0b0d12]' : 'from-white/20 via-white to-white'} pointer-events-none`} />
        </div>

        <div className="w-full max-w-7xl flex items-center justify-between z-10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-br from-[#d79f1e] to-amber-500 text-slate-950 shadow-lg">
              <Zap className="w-5 h-5 fill-current stroke-[2.5]" />
            </div>
            <span className="font-bold tracking-wide text-sm sm:text-base bg-gradient-to-r from-[#d79f1e] via-[#4c7894] to-[#dd7bbb] bg-clip-text text-transparent">
              PLN UID RKR
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-xl border transition-all ${isDark ? 'border-[#232836] bg-[#11141b] text-amber-400' : 'border-slate-300 bg-white text-blue-600 shadow-sm'}`}
              title="Ganti Tema"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="flex flex-col items-center text-center max-w-3xl my-auto z-10 space-y-6 px-4 pt-6">
          <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold backdrop-blur-md ${isDark ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-blue-500/10 border-blue-500/20 text-blue-600'}`}>
            <Sparkles className="w-3.5 h-3.5 animate-spin" />
            <span>Review Intelligence & Cloud Command Center (Multimodal)</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight min-h-[120px] sm:min-h-[140px] flex items-center justify-center">
            <span className="bg-gradient-to-r from-[#d79f1e] via-[#4c7894] to-[#dd7bbb] bg-clip-text text-transparent">
              <TypewriterText />
            </span>
          </h1>

          <p className={`text-sm sm:text-base max-w-lg backdrop-blur-sm py-1 ${themeClasses.textMuted}`}>
            Analisis ulasan berbasis Llama Vision API & korpus dataset lokal PLN UID RKR #SatSet!
          </p>

          <div className="pt-2">
            <button
              onClick={() => setShowLanding(false)}
              className="group relative inline-flex items-center gap-3 px-8 py-4 rounded-full font-bold text-sm text-white bg-gradient-to-r from-[#d79f1e] via-amber-500 to-[#dd7bbb] shadow-xl shadow-amber-500/20 hover:scale-105 active:scale-95 transition-all duration-300 z-20"
            >
              <span>Mulai Sekarang</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>

              {/* ======================================================== */}
        {/* BAGIAN BARU: KONTEN SCROLLABLE & GRAFIK RE CHARTS        */}
        {/* ======================================================== */}
        <div className="w-full max-w-7xl z-10 mt-16 mb-12 px-4">
          
          {/* Kartu Statistik Real-Time */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className={`p-6 rounded-3xl border backdrop-blur-lg shadow-lg text-center ${isDark ? 'bg-[#11141b]/60 border-[#232836]' : 'bg-white/80 border-slate-200'}`}>
              <p className={`text-xs font-semibold mb-2 ${themeClasses.textMuted}`}>Total Ulasan</p>
              <h3 className="text-3xl font-black text-[#d79f1e]">{totalReviews}</h3>
            </div>
            <div className={`p-6 rounded-3xl border backdrop-blur-lg shadow-lg text-center ${isDark ? 'bg-[#11141b]/60 border-[#232836]' : 'bg-white/80 border-slate-200'}`}>
              <p className={`text-xs font-semibold mb-2 ${themeClasses.textMuted}`}>Positif</p>
              <h3 className="text-3xl font-black text-[#5a922c]">{posCount}</h3>
            </div>
            <div className={`p-6 rounded-3xl border backdrop-blur-lg shadow-lg text-center ${isDark ? 'bg-[#11141b]/60 border-[#232836]' : 'bg-white/80 border-slate-200'}`}>
              <p className={`text-xs font-semibold mb-2 ${themeClasses.textMuted}`}>Negatif</p>
              <h3 className="text-3xl font-black text-rose-500">{negCount}</h3>
            </div>
            <div className={`p-6 rounded-3xl border backdrop-blur-lg shadow-lg text-center ${isDark ? 'bg-[#11141b]/60 border-[#232836]' : 'bg-white/80 border-slate-200'}`}>
              <p className={`text-xs font-semibold mb-2 ${themeClasses.textMuted}`}>Task Selesai</p>
              <h3 className="text-3xl font-black text-[#4c7894]">{doneTasks}</h3>
            </div>
          </div>

          {/* Bagian Grafik Recharts */}
          <div className={`p-6 md:p-8 rounded-3xl border shadow-xl ${isDark ? 'bg-[#11141b]/80 border-[#232836]' : 'bg-white/90 border-slate-200'}`}>
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#4c7894]" />
              Visualisasi Data Ulasan
            </h2>
            
            <div className="w-full h-[300px] md:h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[
                    { name: 'Positif', total: posCount, fill: '#5a922c' },
                    { name: 'Netral', total: neuCount, fill: '#64748b' },
                    { name: 'Negatif', total: negCount, fill: '#f43f5e' },
                  ]}
                  margin={{ top: 20, right: 30, left: 0, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#232836' : '#e2e8f0'} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: isDark ? '#9aa3b5' : '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: isDark ? '#9aa3b5' : '#64748b' }} axisLine={false} tickLine={false} />
                  <RechartsTooltip 
                    cursor={{ fill: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }}
                    contentStyle={{ 
                      backgroundColor: isDark ? '#11141b' : '#ffffff', 
                      borderColor: isDark ? '#232836' : '#e2e8f0',
                      color: isDark ? '#e8ebf2' : '#0f172a',
                      borderRadius: '12px'
                    }} 
                  />
                  <Bar dataKey="total" radius={[8, 8, 0, 0]}>
                    {[
                      { fill: '#5a922c' }, // Positif (Hijau)
                      { fill: '#64748b' }, // Netral (Abu-abu)
                      { fill: '#f43f5e' }, // Negatif (Merah)
                    ].map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
        {/* ======================================================== */}

        <div className={`text-[11px] z-10 opacity-70 ${themeClasses.textMuted}`}>
          © 2026 PT PLN (Persero) • Unit Induk Distribusi Riau & Kepulauan Riau
        </div>
      </div>
    );
  }
    return (
    <div className={`min-h-screen ${themeClasses.bgMain} font-sans antialiased selection:bg-[#dd7bbb] selection:text-[#0b0d12] transition-colors duration-300`}>
      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee-smooth {
          display: flex;
          width: max-content;
          animation: marquee 32s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-marquee-smooth {
            animation: none !important;
          }
        }
      `}</style>

      <div className={`fixed top-0 left-1/4 w-[300px] sm:w-[500px] h-[300px] sm:h-[500px] ${isDark ? 'bg-[#dd7bbb]/10' : 'bg-[#dd7bbb]/15'} rounded-full blur-[100px] pointer-events-none animate-pulse`} />
      <div className={`fixed bottom-0 right-1/4 w-[250px] sm:w-[400px] h-[250px] sm:h-[400px] ${isDark ? 'bg-[#d79f1e]/10' : 'bg-[#d79f1e]/15'} rounded-full blur-[100px] pointer-events-none animate-pulse`} />

      <header className={`sticky top-0 z-50 backdrop-blur-md border-b ${themeClasses.headerBg} transition-colors duration-300`}>
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-2">
          
          <div className="flex items-center gap-3 min-w-0">
            <button 
              onClick={() => setShowLanding(true)}
              className="relative p-2 sm:p-2.5 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#d79f1e] via-yellow-400 to-amber-500 text-slate-950 shadow-lg shadow-amber-500/20 shrink-0 hover:scale-105 transition-transform"
              title="Kembali ke Landing Page"
            >
              <Zap className="w-5 h-5 sm:w-6 sm:h-6 fill-current stroke-slate-950 stroke-[2.5]" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="text-base sm:text-xl font-bold tracking-wide bg-gradient-to-r from-[#d79f1e] via-[#4c7894] to-[#dd7bbb] bg-clip-text text-transparent truncate">
                  PLN UID RKR
                </h1>
                <span className="text-[9px] sm:text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-bold uppercase tracking-wider flex items-center gap-1">
                  <Database className="w-3 h-3" /> SQLite
                </span>
              </div>
              <p className={`text-[11px] sm:text-xs truncate ${themeClasses.textMuted}`}>Review Intelligence & Cloud Command Center</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <div className={`hidden lg:flex items-center gap-6 px-4 py-2 rounded-xl border text-xs ${isDark ? 'bg-[#11141b]/60 border-[#232836]' : 'bg-slate-50 border-slate-200'}`}>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#5a922c] animate-pulse" />
                <span className={themeClasses.textMuted}>Database:</span>
                <span className="text-[#5a922c] font-semibold">Connected</span>
              </div>
              <div className={`h-4 w-px ${isDark ? 'bg-[#232836]' : 'bg-slate-300'}`} />
              <div>
                <span className={themeClasses.textMuted}>Perlu Tindakan: </span>
                <span className="font-bold text-[#d79f1e]">{pendingTasks}</span>
              </div>
              <div className={`h-4 w-px ${isDark ? 'bg-[#232836]' : 'bg-slate-300'}`} />
              <div>
                <span className={themeClasses.textMuted}>Avg Rating: </span>
                <span className="font-bold text-[#4c7894]">{avgRating} / 5.0</span>
              </div>
            </div>

            <button
              onClick={toggleTheme}
              className={`p-2 sm:p-2.5 rounded-xl border transition-all duration-200 flex items-center justify-center ${
                isDark 
                  ? 'bg-[#11141b] border-[#232836] text-[#d79f1e] hover:bg-[#232836]/50' 
                  : 'bg-white border-slate-300 text-amber-600 hover:bg-slate-50 shadow-sm'
              }`}
              title="Ganti Tema Terang / Gelap"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button 
              onClick={exportToCSV}
              className="flex items-center gap-1.5 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-gradient-to-r from-[#5a922c] to-[#4c7894] hover:opacity-95 text-xs font-semibold text-white transition-all duration-200 shadow-md"
            >
              <Download className="w-4 h-4 text-emerald-200" />
              <span className="hidden sm:inline">Export CSV</span>
              <span className="sm:hidden">CSV</span>
            </button>
          </div>
        </div>
      </header>

      {/* MARQUEE */}
      <div className={`w-full border-b overflow-hidden py-2.5 sm:py-3 backdrop-blur-md relative ${themeClasses.marqueeBg} transition-colors duration-300`}>
        <div className={`absolute left-0 top-0 bottom-0 w-12 sm:w-16 bg-gradient-to-r ${isDark ? 'from-[#0b0d12]' : 'from-slate-100'} to-transparent z-10 pointer-events-none`} />
        <div className={`absolute right-0 top-0 bottom-0 w-12 sm:w-16 bg-gradient-to-l ${isDark ? 'from-[#0b0d12]' : 'from-slate-100'} to-transparent z-10 pointer-events-none`} />

        <div className="animate-marquee-smooth hover:[animation-play-state:paused]">
          <div className="flex items-center gap-8 sm:gap-10 px-4 sm:px-5 shrink-0">
            {partnerLogos.map((item, idx) => {
              const IconComp = item.icon;
              return (
                <div key={`g1-${idx}`} className="flex items-center gap-2 group cursor-pointer transition-transform hover:scale-105">
                  <div className={`p-1.5 rounded-lg border border-slate-500/10 bg-slate-500/5 ${item.color}`}>
                    <IconComp className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.2]" />
                  </div>
                  <span className={`text-[11px] sm:text-xs font-semibold tracking-wide whitespace-nowrap transition-colors ${isDark ? 'text-slate-300 group-hover:text-amber-400' : 'text-slate-700 group-hover:text-amber-600'}`}>
                    {item.name}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-8 sm:gap-10 px-4 sm:px-5 shrink-0" aria-hidden="true">
            {partnerLogos.map((item, idx) => {
              const IconComp = item.icon;
              return (
                <div key={`g2-${idx}`} className="flex items-center gap-2 group cursor-pointer transition-transform hover:scale-105">
                  <div className={`p-1.5 rounded-lg border border-slate-500/10 bg-slate-500/5 ${item.color}`}>
                    <IconComp className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.2]" />
                  </div>
                  <span className={`text-[11px] sm:text-xs font-semibold tracking-wide whitespace-nowrap transition-colors ${isDark ? 'text-slate-300 group-hover:text-amber-400' : 'text-slate-700 group-hover:text-amber-600'}`}>
                    {item.name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">

        {/* TAB NAVIGASI STICKY DI ATAS */}
                            <div className={`grid grid-cols-1 sm:grid-cols-5 gap-2 p-1.5 rounded-2xl border w-full md:w-auto ${isDark ? 'bg-[#11141b]/90 border-[#232836]' : 'bg-white border-slate-200 shadow-md'}`}>
            
            {/* 1. TOMBOL INBOX */}
            <button
              onClick={() => setActiveTab('inbox')}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-xl text-xs font-medium transition-all duration-200 ${
                activeTab === 'inbox'
                  ? 'bg-gradient-to-r from-[#dd7bbb] to-[#4c7894] text-[#0b0d12] font-bold shadow-lg shadow-[#dd7bbb]/20'
                  : `${themeClasses.textMuted} hover:text-[#e8ebf2]`
              }`}
            >
              <ImageIcon className="w-4 h-4 shrink-0" />
              <span className="text-center">Inbox Ulasan</span>
            </button>

            {/* 2. TOMBOL ANALISIS */}
            <button
              onClick={() => setActiveTab('feed')}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-xl text-xs font-medium transition-all duration-200 ${
                activeTab === 'feed'
                  ? 'bg-gradient-to-r from-[#dd7bbb] to-[#4c7894] text-[#0b0d12] font-bold shadow-lg shadow-[#dd7bbb]/20'
                  : `${themeClasses.textMuted} hover:text-[#e8ebf2]`
              }`}
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span className="text-center">Analisis Review & Foto</span>
            </button>

            {/* 3. TOMBOL KANBAN */}
            <button
              onClick={() => setActiveTab('kanban')}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-xl text-xs font-medium transition-all duration-200 relative ${
                activeTab === 'kanban'
                  ? 'bg-gradient-to-r from-[#dd7bbb] to-[#4c7894] text-[#0b0d12] font-bold shadow-lg shadow-[#dd7bbb]/20'
                  : `${themeClasses.textMuted} hover:text-[#e8ebf2]`
              }`}
            >
              <Kanban className="w-4 h-4 shrink-0" />
              <span className="text-center">Task Management</span>
              {pendingTasks > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${activeTab === 'kanban' ? 'bg-[#0b0d12] text-[#dd7bbb]' : 'bg-amber-500/20 text-[#d79f1e] border border-amber-500/30'}`}>
                  {pendingTasks}
                </span>
              )}
            </button>

            {/* 4. TOMBOL ANALITIK */}
            <button
              onClick={() => setActiveTab('analytics')}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-xl text-xs font-medium transition-all duration-200 ${
                activeTab === 'analytics'
                  ? 'bg-gradient-to-r from-[#dd7bbb] to-[#4c7894] text-[#0b0d12] font-bold shadow-lg shadow-[#dd7bbb]/20'
                  : `${themeClasses.textMuted} hover:text-[#e8ebf2]`
              }`}
            >
              <BarChart3 className="w-4 h-4 shrink-0" />
              <span className="text-center">Analitik & Trend</span>
            </button>

            {/* 5. TOMBOL SAMPAH */}
            <button
              onClick={() => { setActiveTab('trash'); fetchTrash(); }}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-xl text-xs font-medium transition-all duration-200 ${
                activeTab === 'trash'
                  ? 'bg-gradient-to-r from-rose-500 to-rose-700 text-white font-bold shadow-lg shadow-rose-500/20'
                  : `${themeClasses.textMuted} hover:text-rose-500`
              }`}
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span className="text-center">Sampah</span>
            </button>

          </div>

                  {activeTab === 'inbox' && (
          <div className="space-y-4">
            <div className={`${themeClasses.liquidGlassCard} rounded-3xl p-6 space-y-4`}>
              <h2 className="text-lg font-bold text-[#dd7bbb]">Inbox Ulasan Masuk</h2>
              <p className={`text-xs ${themeClasses.textMuted}`}>Ulasan otomatis dari Google Maps (SerpApi). Klik analisis untuk memproses.</p>
            </div>

            {reviews.filter(r => r.sentiment === 'Netral' || r.sentiment === 'Belum dianalisis' || r.intent === '-').map((item) => (
              <div key={item.id} className={`${themeClasses.liquidGlassCard} rounded-2xl p-5 border-l-4 border-l-[#dd7bbb] space-y-4`}>
                <div className="flex justify-between items-start">
                  <div>
                    <p className={`text-[11px] ${themeClasses.textMuted}`}>
  Dikirim oleh <span className="font-bold text-slate-700">{item.name}</span> pada {item.date} • {item.source}
</p>
                  </div>
                  <div className="flex gap-2">
                    <span className="px-2 py-1 bg-yellow-500/10 text-yellow-500 rounded text-xs font-bold">★ {item.rating}</span>
                  </div>
                </div>

                <p className="text-xs italic opacity-90">"{item.text}"</p>

                {item.intent === '-' ? (
                  <button 
                    onClick={() => handleAnalyzeInbox(item)}
                    disabled={analyzingId === item.id}
                    className="w-full py-2 bg-gradient-to-r from-[#4c7894] to-[#dd7bbb] text-white rounded-xl text-xs font-bold flex justify-center items-center gap-2 hover:opacity-90"
                  >
                    {analyzingId === item.id ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    {analyzingId === item.id ? "Menganalisis..." : "Analisis Sekarang"}
                  </button>
                ) : (
                  <div className="space-y-3">
                    <div className={`p-3 rounded-xl border ${themeClasses.cardInner}`}>
                      <span className="font-bold text-cyan-400 text-xs">Maksud:</span>
                      <p className="text-[11px] mt-1">{item.intent}</p>
                    </div>
                    <div className={`p-3 rounded-xl border ${themeClasses.cardInner}`}>
                      <span className="font-bold text-amber-400 text-xs">Rekomendasi PLN:</span>
                      <p className="text-[11px] mt-1 whitespace-pre-line">{item.actionPlan}</p>
                    </div>
                    
                    <div className="flex gap-2 pt-2">
                      <button 
                        onClick={() => moveTask(item.id, 'pending')}
                        className="flex-1 py-2 bg-rose-500/20 text-rose-500 border border-rose-500/30 rounded-xl text-xs font-bold"
                      >
                        Tandai Perlu Tindakan
                      </button>
                      <button 
                        onClick={() => moveTask(item.id, 'done')}
                        className="flex-1 py-2 bg-emerald-500 text-white rounded-xl text-xs font-bold"
                      >
                        Setujui & Selesai
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
            
            {reviews.filter(r => r.sentiment === 'Netral' || r.sentiment === 'Belum dianalisis' || r.intent === '-').length === 0 && (
              <div className="text-center p-8 text-slate-500 text-sm">Tidak ada ulasan baru di Inbox.</div>
            )}
          </div>
        )}

        {activeTab === 'inbox' && (
          <div className="space-y-4">
            <div className={`${themeClasses.liquidGlassCard} rounded-3xl p-6 space-y-4`}>
              <h2 className="text-lg font-bold text-[#dd7bbb]">Inbox Ulasan Masuk</h2>
              <p className={`text-xs ${themeClasses.textMuted}`}>Ulasan otomatis dari Google Maps (SerpApi). Klik analisis untuk memproses.</p>
            </div>

            {reviews.filter(r => r.sentiment === 'Netral' || r.sentiment === 'Belum dianalisis' || r.intent === '-').map((item) => (
              <div key={item.id} className={`${themeClasses.liquidGlassCard} rounded-2xl p-5 border-l-4 border-l-[#dd7bbb] space-y-4`}>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-sm">{item.name}</h3>
                    <p className={`text-[11px] ${themeClasses.textMuted}`}>{item.date} • {item.source}</p>
                  </div>
                  <div className="flex gap-2">
                    <span className="px-2 py-1 bg-yellow-500/10 text-yellow-500 rounded text-xs font-bold">★ {item.rating}</span>
                  </div>
                </div>

                <p className="text-xs italic opacity-90">"{item.text}"</p>

                {item.intent === '-' ? (
                  <button 
                    onClick={() => handleAnalyzeInbox(item)}
                    disabled={analyzingId === item.id}
                    className="w-full py-2 bg-gradient-to-r from-[#4c7894] to-[#dd7bbb] text-white rounded-xl text-xs font-bold flex justify-center items-center gap-2 hover:opacity-90"
                  >
                    {analyzingId === item.id ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    {analyzingId === item.id ? "Menganalisis..." : "Analisis Sekarang"}
                  </button>
                ) : (
                  <div className="space-y-3">
                    <div className={`p-3 rounded-xl border ${themeClasses.cardInner}`}>
                      <span className="font-bold text-cyan-400 text-xs">Maksud:</span>
                      <p className="text-[11px] mt-1">{item.intent}</p>
                    </div>
                    <div className={`p-3 rounded-xl border ${themeClasses.cardInner}`}>
                      <span className="font-bold text-amber-400 text-xs">Rekomendasi PLN:</span>
                      <p className="text-[11px] mt-1 whitespace-pre-line">{item.actionPlan}</p>
                    </div>
                    
                    <div className="flex gap-2 pt-2">
                      <button 
                        onClick={() => moveTask(item.id, 'pending')}
                        className="flex-1 py-2 bg-rose-500/20 text-rose-500 border border-rose-500/30 rounded-xl text-xs font-bold"
                      >
                        Tandai Perlu Tindakan
                      </button>
                      <button 
                        onClick={() => moveTask(item.id, 'done')}
                        className="flex-1 py-2 bg-emerald-500 text-white rounded-xl text-xs font-bold"
                      >
                        Setujui & Selesai
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
            
            {reviews.filter(r => r.sentiment === 'Netral' || r.sentiment === 'Belum dianalisis' || r.intent === '-').length === 0 && (
              <div className="text-center p-8 text-slate-500 text-sm">Tidak ada ulasan baru di Inbox.</div>
            )}
          </div>
        )}

                {activeTab === 'trash' && (
          <div className="space-y-4">
            <div className={`${themeClasses.liquidGlassCard} rounded-3xl p-6 flex flex-col md:flex-row justify-between items-center gap-4`}>
              <div>
                <h2 className="text-lg font-bold text-rose-500 flex items-center gap-2">
                  <Trash2 className="w-5 h-5"/> Room Sampah
                </h2>
                <p className={`text-xs mt-1 ${themeClasses.textMuted}`}>Ulasan di sini tidak akan tampil di halaman utama.</p>
              </div>
              <div className="flex gap-2 w-full md:w-auto">
                <button 
                  onClick={handleSelectAllTrash}
                  className="flex-1 md:flex-none px-4 py-2 rounded-xl border text-xs font-bold border-slate-300 text-slate-600 hover:bg-slate-100"
                >
                  {selectedTrashIds.length === trashedReviews.length && trashedReviews.length > 0 ? "Batal Pilih" : "Pilih Semua"}
                </button>
                <button 
                  onClick={handleBulkDelete}
                  disabled={selectedTrashIds.length === 0}
                  className="flex-1 md:flex-none px-4 py-2 rounded-xl bg-rose-500 text-white text-xs font-bold disabled:opacity-50"
                >
                  Hapus Terpilih ({selectedTrashIds.length})
                </button>
                <button 
                  onClick={emptyTrash}
                  className="flex-1 md:flex-none px-4 py-2 rounded-xl bg-red-700 text-white text-xs font-bold"
                >
                  Kosongkan Sampah
                </button>
              </div>
            </div>

            {trashedReviews.map((item) => (
              <div key={item.id} className={`${themeClasses.liquidGlassCard} rounded-2xl p-5 border-l-4 ${selectedTrashIds.includes(item.id) ? 'border-l-blue-500 bg-blue-50/50' : 'border-l-rose-500'} space-y-4`}>
                <div className="flex items-start gap-3">
                  <input 
                    type="checkbox" 
                    checked={selectedTrashIds.includes(item.id)}
                    onChange={() => handleSelectTrash(item.id)}
                    className="mt-1 w-5 h-5 accent-rose-500 cursor-pointer"
                  />
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-bold text-sm text-slate-700">{item.author}</h3>
                        <p className={`text-[11px] ${themeClasses.textMuted}`}>{item.created_at} • {item.source}</p>
                      </div>
                      <span className="px-2 py-1 bg-rose-500/10 text-rose-500 rounded text-xs font-bold">Dihapus</span>
                    </div>
                    <p className="text-xs italic line-through opacity-60 mt-2">"{item.review_text}"</p>
                    
                    <div className="flex gap-2 pt-3">
                      <button 
                        onClick={() => restoreFromTrash(item.id)}
                        className="px-4 py-1.5 bg-emerald-500 text-white rounded-lg text-xs font-bold hover:bg-emerald-600"
                      >
                        Kembalikan
                      </button>
                      <button 
                        onClick={() => permanentDelete(item.id)}
                        className="px-4 py-1.5 bg-slate-700 text-white rounded-lg text-xs font-bold hover:bg-slate-800"
                      >
                        Hapus Permanen
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            
            {trashedReviews.length === 0 && (
              <div className="text-center p-12 text-slate-500">
                <Trash2 className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Room sampah kosong.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'feed' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
            <div className="lg:col-span-4 space-y-6">
              <div className={`${themeClasses.liquidGlassCard} rounded-3xl p-5 sm:p-6 shadow-2xl relative overflow-hidden transition-colors duration-300`}>
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#dd7bbb]/5 rounded-full blur-2xl pointer-events-none" />

                <div className="flex items-center gap-3 mb-5 sm:mb-6">
                  <div className="p-2 rounded-xl bg-[#d79f1e]/10 text-[#d79f1e] border border-[#d79f1e]/20">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold">Uji Ulasan & Foto</h2>
                    <p className={`text-xs ${themeClasses.textMuted}`}>Llama Vision API & Korpus Lokal</p>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                  <div>
                    <label className="block font-semibold mb-1.5 opacity-90">1. Nama Pengulas</label>
                    <input
                      type="text"
                      placeholder="Contoh: Ahmad Syahrul Umar"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:border-[#dd7bbb] transition-all ${themeClasses.inputBg}`}
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1.5 opacity-90">2. Unggah Foto Bukti / Screenshot (Opsional)</label>
                    <div className="space-y-2">
                      {!imagePreview ? (
                        <label className={`flex flex-col items-center justify-center w-full h-28 border-2 border-dashed rounded-xl cursor-pointer hover:border-[#dd7bbb] transition-all ${themeClasses.inputBg}`}>
                          <div className="flex flex-col items-center justify-center pt-4 pb-5 text-center px-2">
                            <Upload className="w-5 h-5 mb-1.5 text-[#d79f1e]" />
                            <p className="text-[11px] font-semibold">Klik pilih foto / screenshot</p>
                            <p className="text-[9px] text-slate-400 mt-0.5">Analisis otomatis via Llama Vision</p>
                          </div>
                          <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                        </label>
                      ) : (
                        <div className="relative rounded-xl overflow-hidden border border-amber-500/30 group">
                          <img src={imagePreview} alt="Preview Bukti" className="w-full h-32 object-cover" />
                          <button
                            type="button"
                            onClick={clearImage}
                            className="absolute top-2 right-2 p-1.5 bg-rose-600 text-white rounded-full hover:bg-rose-700 transition-colors shadow-lg"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1.5 opacity-90">3. Rating Bintang</label>
                    <div className={`flex items-center gap-2 p-2 rounded-xl border ${themeClasses.inputBg}`}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setFormData({ ...formData, rating: star })}
                          className="p-1 hover:scale-110 transition-transform"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              star <= formData.rating
                                ? 'fill-[#d79f1e] text-[#d79f1e]'
                                : 'text-slate-500 opacity-40'
                            }`}
                          />
                        </button>
                      ))}
                      <span className="ml-auto text-xs font-bold text-[#d79f1e] pr-2">
                        {formData.rating} Bintang
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1.5 opacity-90">4. Teks Ulasan Pelanggan</label>
                    <textarea
                      rows={3}
                      placeholder="Ketik ulasan atau deskripsi keluhan di sini..."
                      value={formData.text}
                      onChange={(e) => setFormData({ ...formData, text: e.target.value })}
                      className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:border-[#dd7bbb] transition-all resize-none ${themeClasses.inputBg}`}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`w-full mt-2 py-3 rounded-xl font-bold hover:opacity-95 transition-all duration-200 shadow-lg flex items-center justify-center gap-2 disabled:opacity-55 ${
                      isDark 
                        ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 text-slate-950 shadow-amber-500/20' 
                        : 'bg-gradient-to-r from-blue-600 via-sky-500 to-blue-700 text-white shadow-blue-500/20'
                    }`}
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>{selectedImage ? "Menganalisis Llama Vision..." : "Menganalisis Korpus..."}</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>{selectedImage ? "Analisis Foto via Llama Vision" : "Analisis Korpus & Tinjau"}</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
                        <div className="lg:col-span-8 space-y-6">
              {pendingDraft ? (
                <div className={`${themeClasses.liquidGlassCard} rounded-3xl p-6 border-2 border-amber-500/50 space-y-4 shadow-2xl transition-colors duration-300`}>
                  <div className="flex items-center justify-between border-b pb-3">
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> Pratinjau Hasil Analisis {pendingDraft.imageUrl ? "Llama Vision API" : "Korpus Lokal"}
                    </span>
                    <button onClick={() => setPendingDraft(null)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
                  </div>

                  {pendingDraft.imageUrl && (
                    <div className="w-full h-40 rounded-xl overflow-hidden border border-slate-700">
                      <img src={pendingDraft.imageUrl} alt="Bukti Upload" className="w-full h-full object-cover" />
                    </div>
                  )}

                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="font-semibold opacity-80">Nama Pengulas:</label>
                        <input type="text" value={pendingDraft.name} onChange={e => setPendingDraft({ ...pendingDraft, name: e.target.value })} className={`w-full mt-1 px-3 py-2 rounded-xl border ${themeClasses.inputBg}`} />
                      </div>
                      <div>
                        <label className="font-semibold opacity-80">Kategori Terdeteksi:</label>
                        <select value={pendingDraft.category} onChange={e => setPendingDraft({ ...pendingDraft, category: e.target.value })} className={`w-full mt-1 px-3 py-2 rounded-xl border ${themeClasses.inputBg}`}>
                          <option value="Pemadaman">Pemadaman</option>
                          <option value="kWh Meter & Token">kWh Meter & Token</option>
                          <option value="Aplikasi PLN Mobile">Aplikasi PLN Mobile</option>
                          <option value="Pelayanan Pelanggan / ULP">Pelayanan Pelanggan / ULP</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="font-semibold opacity-80">Isi Teks Ulasan / Deskripsi Visual:</label>
                      <textarea rows={2} value={pendingDraft.text} onChange={e => setPendingDraft({ ...pendingDraft, text: e.target.value })} className={`w-full mt-1 px-3 py-2 rounded-xl border ${themeClasses.inputBg}`} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className={`p-3 rounded-xl border ${themeClasses.cardInner}`}>
                        <span className="font-bold text-cyan-400">Maksud Pelanggan:</span>
                        <p className="mt-1 text-[11px] opacity-90">{pendingDraft.intent}</p>
                      </div>
                      <div className={`p-3 rounded-xl border ${themeClasses.cardInner}`}>
                        <span className="font-bold text-amber-400">Rekomendasi Tindakan PLN:</span>
                        <p className="mt-1 text-[11px] whitespace-pre-line opacity-90">{pendingDraft.actionPlan}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button onClick={() => setPendingDraft(null)} className="flex-1 py-3 rounded-xl border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 font-semibold text-xs">Batalkan</button>
                    <button onClick={handleConfirmAndSaveToTask} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold shadow-lg flex items-center justify-center gap-2 text-xs">
                      <CheckCheck className="w-4 h-4" /> Setujui & Kirim ke Task
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="flex items-center justify-between mb-2">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <span>Daftar Ulasan & Task Cloud</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#dd7bbb]/10 text-[#dd7bbb] border border-[#dd7bbb]/20 text-xs font-semibold">
                    {reviews.length} Ulasan
                  </span>
                </h2>
              </div>

              {isLoadingData ? (
                <div className={`${themeClasses.liquidGlassCard} rounded-2xl p-8 text-center space-y-3 transition-colors duration-300`}>
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#d79f1e]" />
                  <p className="text-xs">Memuat data dari SQLite Backend...</p>
                </div>
              ) : reviews.map((item) => (
                <div
                  key={item.id}
                  className={`${themeClasses.liquidGlassCard} rounded-2xl p-4 sm:p-6 transition-colors duration-300 shadow-xl relative overflow-hidden group space-y-4`}
                >
                  <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3 ${themeClasses.borderCol}`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full border flex items-center justify-center font-bold text-sm shrink-0 ${isDark ? 'bg-[#11141b] border-[#232836] text-[#e8ebf2]' : 'bg-slate-100 border-slate-300 text-slate-700'}`}>
                        {item.name?.charAt(0) || 'P'}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm truncate">{item.name} <span className="text-[10px] ml-2 px-1.5 py-0.5 rounded bg-slate-500/20">{item.source}</span></h3>
                        <p className={`text-[11px] ${themeClasses.textMuted}`}>{item.date}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#d79f1e]/10 border border-[#d79f1e]/20 text-[#d79f1e] text-xs font-bold">
                        <Star className="w-3.5 h-3.5 fill-[#d79f1e] text-[#d79f1e]" />
                        <span>{item.rating}.0</span>
                      </div>

                      <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                        item.sentiment === 'Positif' 
                          ? 'bg-[#5a922c]/10 text-[#5a922c] border-[#5a922c]/20' 
                          : item.sentiment === 'Negatif'
                          ? 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                          : 'bg-slate-500/10 text-slate-500 border-slate-500/20'
                      }`}>
                        {item.sentiment}
                      </span>

                      <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#4c7894]/10 text-[#4c7894] border border-[#4c7894]/20">
                        {item.category}
                      </span>

                      <button
                        onClick={() => deleteReview(item.id)}
                        className="p-1.5 rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white transition-colors ml-1"
                        title="Hapus Ulasan"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {item.imageUrl && (
                    <div className="w-full h-36 rounded-xl overflow-hidden border border-slate-700/50">
                      <img src={item.imageUrl} alt="Bukti Foto" className="w-full h-full object-cover" />
                    </div>
                  )}

                  <p className="text-xs leading-relaxed italic opacity-90 break-words">
                    "{item.text}"
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                    <div className={`p-3 rounded-xl border ${themeClasses.cardInner}`}>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-400 mb-1">
                        <FileText className="w-3.5 h-3.5" />
                        <span>Maksud Ulasan Pelanggan:</span>
                      </div>
                      <p className="text-[11px] leading-relaxed opacity-90">{item.intent}</p>
                    </div>

                    <div className={`p-3 rounded-xl border ${themeClasses.cardInner}`}>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400 mb-1">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>Tindakan Eksekusi PLN:</span>
                      </div>
                      <p className="text-[11px] leading-relaxed whitespace-pre-line opacity-90">{item.actionPlan}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'kanban' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            <div className={`${themeClasses.liquidGlassCard} rounded-3xl p-4 sm:p-5 shadow-xl flex flex-col h-full ${themeClasses.kanbanCol} transition-colors duration-300`}>
              <div className={`flex items-center justify-between mb-4 pb-3 border-b ${themeClasses.borderCol}`}>
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-[#d79f1e]/10 text-[#d79f1e] border border-[#d79f1e]/20">
                    <AlertCircle className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-xs uppercase tracking-wider text-[#d79f1e]">Perlu Tindakan</h3>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#d79f1e]/10 text-[#d79f1e] border border-[#d79f1e]/20 text-xs font-bold">
                  {reviews.filter(r => r.status === 'pending' && !r.isDeleted).length}
                </span>
              </div>

              <div className="space-y-4 flex-1">
                {reviews.filter(r => r.status === 'pending' && !r.isDeleted).map(item => (
                  <div key={item.id} className={`p-4 rounded-2xl border transition-colors duration-300 space-y-3 ${themeClasses.kanbanCard}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold truncate pr-2">{item.name}</span>
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/10 text-rose-500 font-bold shrink-0">{item.category}</span>
                        <button onClick={() => deleteReview(item.id)} className="text-rose-500 p-1 hover:bg-rose-500/10 rounded" title="Hapus Task">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {item.imageUrl && (
                      <div className="w-full h-24 rounded-lg overflow-hidden border border-slate-700/50">
                        <img src={item.imageUrl} alt="Thumbnail" className="w-full h-full object-cover" />
                      </div>
                    )}
                    <p className={`text-xs line-clamp-2 ${themeClasses.textMuted}`}>{item.text}</p>
                    <div className="text-[11px] p-2 rounded bg-amber-500/10 border border-amber-500/20 text-amber-300">
                      <strong>Tindakan PLN:</strong> {item.actionPlan?.split('\n')[0]}
                    </div>
                    <button 
                      onClick={() => moveTask(item.id, 'in_progress')}
                      className="w-full py-2 rounded-xl bg-[#11141b]/60 hover:bg-[#11141b] border border-[#232836] text-xs font-semibold text-[#d79f1e] flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>Proses Keluhan</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className={`${themeClasses.liquidGlassCard} rounded-3xl p-4 sm:p-5 shadow-xl flex flex-col h-full ${themeClasses.kanbanCol} transition-colors duration-300`}>
              <div className={`flex items-center justify-between mb-4 pb-3 border-b ${themeClasses.borderCol}`}>
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-[#4c7894]/10 text-[#4c7894] border border-[#4c7894]/20">
                    <Clock className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-xs uppercase tracking-wider text-[#4c7894]">Sedang Diproses</h3>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#4c7894]/10 text-[#4c7894] border border-[#4c7894]/20 text-xs font-bold">
                  {reviews.filter(r => r.status === 'in_progress' && !r.isDeleted).length}
                </span>
              </div>

              <div className="space-y-4 flex-1">
                {reviews.filter(r => r.status === 'in_progress' && !r.isDeleted).map(item => (
                  <div key={item.id} className={`p-4 rounded-2xl border transition-colors duration-300 space-y-3 ${themeClasses.kanbanCard}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold truncate pr-2">{item.name}</span>
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] px-2 py-0.5 rounded bg-[#4c7894]/10 text-[#4c7894] font-bold shrink-0">{item.category}</span>
                        <button onClick={() => deleteReview(item.id)} className="text-rose-500 p-1 hover:bg-rose-500/10 rounded" title="Hapus Task">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {item.imageUrl && (
                      <div className="w-full h-24 rounded-lg overflow-hidden border border-slate-700/50">
                        <img src={item.imageUrl} alt="Thumbnail" className="w-full h-full object-cover" />
                      </div>
                    )}
                    <p className={`text-xs line-clamp-2 ${themeClasses.textMuted}`}>{item.text}</p>
                    
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button 
                        onClick={() => moveTask(item.id, 'pending')}
                        className="py-1.5 px-2 rounded-xl bg-slate-500/10 hover:bg-slate-500/20 border border-slate-500/30 text-[11px] font-semibold text-slate-400 flex items-center justify-center gap-1 transition-colors"
                      >
                        <span>← Mundur</span>
                      </button>
                      <button 
                        onClick={() => moveTask(item.id, 'done')}
                        className="py-1.5 px-2 rounded-xl bg-[#4c7894]/10 hover:bg-[#4c7894]/20 border border-[#4c7894]/30 text-[11px] font-semibold text-[#4c7894] flex items-center justify-center gap-1 transition-colors"
                      >
                        <span>Selesai →</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={`${themeClasses.liquidGlassCard} rounded-3xl p-4 sm:p-5 shadow-xl flex flex-col h-full ${themeClasses.kanbanCol} transition-colors duration-300`}>
              <div className={`flex items-center justify-between mb-4 pb-3 border-b ${themeClasses.borderCol}`}>
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-[#5a922c]/10 text-[#5a922c] border border-[#5a922c]/20">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-xs uppercase tracking-wider text-[#5a922c]">Selesai Ditangani</h3>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#5a922c]/10 text-[#5a922c] border border-[#5a922c]/20 text-xs font-bold">
                  {reviews.filter(r => r.status === 'done' && !r.isDeleted).length}
                </span>
              </div>

              <div className="space-y-4 flex-1">
                {reviews.filter(r => r.status === 'done' && !r.isDeleted).map(item => (
                  <div key={item.id} className={`p-4 rounded-2xl border space-y-3 ${themeClasses.kanbanCard} transition-colors duration-300`}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold truncate pr-2">{item.name}</span>
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] px-2 py-0.5 rounded bg-[#5a922c]/10 text-[#5a922c] font-bold shrink-0">Tuntas</span>
                        <button onClick={() => deleteReview(item.id)} className="text-rose-500 p-1 hover:bg-rose-500/10 rounded" title="Hapus Task">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {item.imageUrl && (
                      <div className="w-full h-24 rounded-lg overflow-hidden border border-slate-700/50">
                        <img src={item.imageUrl} alt="Thumbnail" className="w-full h-full object-cover" />
                      </div>
                    )}
                    <p className={`text-xs line-clamp-2 ${themeClasses.textMuted}`}>{item.text}</p>
                    
                    <button 
                      onClick={() => moveTask(item.id, 'in_progress')}
                      className="w-full py-1.5 rounded-xl bg-slate-500/10 hover:bg-slate-500/20 border border-slate-500/30 text-[11px] font-semibold text-slate-400 flex items-center justify-center gap-1 transition-colors"
                    >
                      <span>← Kembalikan ke Proses</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className={`${themeClasses.liquidGlassCard} rounded-2xl p-5 transition-colors duration-300`}>
                <p className={`text-xs mb-1 ${themeClasses.textMuted}`}>Total Ulasan di Cloud</p>
                <div className="flex items-baseline justify-between">
                  <h3 className="text-2xl font-bold">{totalReviews}</h3>
                  <span className="text-xs text-[#5a922c] font-semibold">Cloud Active</span>
                </div>
              </div>

              <div className={`${themeClasses.liquidGlassCard} rounded-2xl p-5 transition-colors duration-300`}>
                <p className={`text-xs mb-1 ${themeClasses.textMuted}`}>Sentimen Positif</p>
                <div className="flex items-baseline justify-between">
                  <h3 className="text-2xl font-bold text-[#5a922c]">
                    {totalReviews ? Math.round((posCount / totalReviews) * 100) : 0}%
                  </h3>
                  <span className={`text-xs ${themeClasses.textMuted}`}>{posCount} Ulasan</span>
                </div>
              </div>

              <div className={`${themeClasses.liquidGlassCard} rounded-2xl p-5 transition-colors duration-300`}>
                <p className={`text-xs mb-1 ${themeClasses.textMuted}`}>Sentimen Negatif</p>
                <div className="flex items-baseline justify-between">
                  <h3 className="text-2xl font-bold text-rose-500">
                    {totalReviews ? Math.round((negCount / totalReviews) * 100) : 0}%
                  </h3>
                  <span className={`text-xs ${themeClasses.textMuted}`}>{negCount} Ulasan</span>
                </div>
              </div>

              <div className={`${themeClasses.liquidGlassCard} rounded-2xl p-5 transition-colors duration-300`}>
                <p className={`text-xs mb-1 ${themeClasses.textMuted}`}>Task Belum Selesai</p>
                <div className="flex items-baseline justify-between">
                  <h3 className={`text-2xl font-bold ${isDark ? 'text-amber-400' : 'text-blue-600'}`}>{pendingTasks + inProgTasks}</h3>
                  <span className={`text-xs font-semibold ${isDark ? 'text-amber-500' : 'text-blue-500'}`}>Perlu Atensi</span>
                </div>
              </div>
            </div>

            <div className={`${themeClasses.liquidGlassCard} rounded-3xl p-6 space-y-3 transition-colors duration-300`}>
              <div className="flex items-center gap-2 text-sm font-bold text-cyan-400">
                <Sparkles className="w-4 h-4 animate-bounce" />
                <h3>Narasi Kesimpulan Command Center PLN UID RKR</h3>
              </div>
              <p className="text-xs leading-relaxed opacity-90">
                Berdasarkan agregasi dari <strong>{totalReviews} ulasan dan laporan pelanggan</strong> yang tersimpan di SQLite Database, tren kepuasan berada di kisaran <strong>{avgRating} / 5.0</strong>. Seluruh data keluhan dan progres task manajemen tersimpan secara real-time.
              </p>
            </div>

            <div className={`${themeClasses.liquidGlassCard} rounded-3xl p-6 space-y-6 transition-colors duration-300`}>
              <h3 className="text-sm font-bold">Grafik Distribusi Sentimen & Task Operasional</h3>
              
              <div className="space-y-4 text-xs">
                <div className="group relative cursor-pointer">
                  <div className="flex justify-between mb-1 font-semibold">
                    <span>Sentimen Positif ({posCount} ulasan)</span>
                    <span className="text-[#5a922c]">{totalReviews ? Math.round((posCount / totalReviews) * 100) : 0}%</span>
                  </div>
                  <div className={`h-5 w-full rounded-lg overflow-hidden p-0.5 border ${isDark ? 'bg-[#0b0d12] border-[#232836]' : 'bg-slate-200 border-slate-300'}`}>
                    <div 
                      style={{ width: `${totalReviews ? (posCount / totalReviews) * 100 : 0}%` }} 
                      className="h-full bg-[#5a922c] rounded-md transition-all duration-500 group-hover:brightness-125" 
                    />
                  </div>
                </div>

                <div className="group relative cursor-pointer">
                  <div className="flex justify-between mb-1 font-semibold">
                    <span>Sentimen Netral / Saran ({neuCount} ulasan)</span>
                    <span className="text-slate-400">{totalReviews ? Math.round((neuCount / totalReviews) * 100) : 0}%</span>
                  </div>
                  <div className={`h-5 w-full rounded-lg overflow-hidden p-0.5 border ${isDark ? 'bg-[#0b0d12] border-[#232836]' : 'bg-slate-200 border-slate-300'}`}>
                    <div 
                      style={{ width: `${totalReviews ? (neuCount / totalReviews) * 100 : 0}%` }} 
                      className="h-full bg-slate-500 rounded-md transition-all duration-500 group-hover:brightness-125" 
                    />
                  </div>
                </div>

                <div className="group relative cursor-pointer">
                  <div className="flex justify-between mb-1 font-semibold">
                    <span>Sentimen Negatif / Komplain ({negCount} ulasan)</span>
                    <span className="text-rose-500">{totalReviews ? Math.round((negCount / totalReviews) * 100) : 0}%</span>
                  </div>
                  <div className={`h-5 w-full rounded-lg overflow-hidden p-0.5 border ${isDark ? 'bg-[#0b0d12] border-[#232836]' : 'bg-slate-200 border-slate-300'}`}>
                    <div 
                      style={{ width: `${totalReviews ? (negCount / totalReviews) * 100 : 0}%` }} 
                      className="h-full bg-rose-500 rounded-md transition-all duration-500 group-hover:brightness-125" 
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-700/50 grid grid-cols-3 gap-3 text-center text-xs">
                <div className={`p-3 rounded-xl border transition-colors ${
                  isDark ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-blue-500/10 border-blue-500/20 text-blue-600'
                }`}>
                  <span className="block text-lg font-bold">{pendingTasks}</span>
                  <span className="text-[10px] opacity-80">Task Pending</span>
                </div>
                <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-500">
                  <span className="block text-lg font-bold">{inProgTasks}</span>
                  <span className="text-[10px] opacity-80">Dalam Proses</span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
                  <span className="block text-lg font-bold">{doneTasks}</span>
                  <span className="text-[10px] opacity-80">Tuntas Ditangani</span>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}