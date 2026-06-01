import React, { useState, useEffect, useRef } from "react";
import {
  MapPin,
  Search,
  FileText,
  Gift,
  Shield,
  Fingerprint,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCcw,
  PlusCircle,
  HelpCircle,
  Sparkles,
  Camera,
  Layers,
  ChevronRight,
  UserCheck,
  Send,
  Download,
  Trash2,
  ExternalLink,
  Lock,
  ShoppingBag,
  Bell
} from "lucide-react";

import { CAMPUS_HUBS, CATEGORY_FILTERS, REF_CHAT_PRESETS } from "./data";
import { LostItem, ReceiptLog, Profile, ChatMessage } from "./types";

export default function App() {
  // Navigation tab states: 'map' | 'search' | 'records' | 'rewards'
  const [activeTab, setActiveTab] = useState<"map" | "search" | "records" | "rewards">("map");

  // Core Data States
  const [items, setItems] = useState<LostItem[]>([]);
  const [logs, setLogs] = useState<ReceiptLog[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  
  // Selection / Modal state
  const [selectedItem, setSelectedItem] = useState<LostItem | null>(null);
  const [showOtpModal, setShowOtpModal] = useState<boolean>(false);
  const [activeOtp, setActiveOtp] = useState<string>("");
  const [otpCountDown, setOtpCountDown] = useState<number>(178); // 2 mins 58 seconds like screen 2
  const [selectedHub, setSelectedHub] = useState<string>("All");
  const [selectedCategory, setSelectedCategory] = useState<string>("최신순");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Payment choice modal: 'choose' | 'ad' | 'direct'
  const [showPaymentChoice, setShowPaymentChoice] = useState<boolean>(false);
  const [isPlayingAd, setIsPlayingAd] = useState<boolean>(false);
  const [adSeconds, setAdSeconds] = useState<number>(7);

  // Digital Signature Canvas references
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [hasSigned, setHasSigned] = useState<boolean>(false);
  const [signingLogContext, setSigningLogContext] = useState<LostItem | null>(null);

  // Gold confetti celebration for rewards and finder submission
  const [showCelebration, setShowCelebration] = useState<boolean>(false);
  const [celebrationMessage, setCelebrationMessage] = useState<string>("");

  // Finder submit form model
  const [finderName, setFinderName] = useState<string>("");
  const [finderCategory, setFinderCategory] = useState<string>("전자기기");
  const [finderHub, setFinderHub] = useState<string>("학술정보관 Hub");
  const [finderTags, setFinderTags] = useState<string>("");

  // Chatbot Assistant states
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "bot-welcome",
      role: "assistant",
      text: "안녕하세요! LinkLocker 스마트 도우미봇입니다. 에타(Everytime)나 오픈채팅방처럼 도난 우려가 있는 파편화된 공간에서 소환하는 수고를 덜어드려요. 찾으시는 물품 종류를 알려주시면 Hub 사물함 실시간 기록을 조회해 드릴게요!",
      timestamp: "방금 전"
    }
  ]);
  const [chatInputText, setChatInputText] = useState<string>("");
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);

  // Initialize and Fetch Core payloads
  useEffect(() => {
    fetchProfile();
    fetchItems();
    fetchLogs();
  }, []);

  // OTP Countdown timer trigger
  useEffect(() => {
    let timer: any;
    if (showOtpModal && otpCountDown > 0) {
      timer = setInterval(() => {
        setOtpCountDown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [showOtpModal, otpCountDown]);

  // AD Player timer trigger
  useEffect(() => {
    let adTimer: any;
    if (isPlayingAd && adSeconds > 0) {
      adTimer = setInterval(() => {
        setAdSeconds((prev) => {
          if (prev <= 1) {
            setIsPlayingAd(false);
            // Auto trigger OTP modal as reward for viewing ad
            triggerOtpGeneration(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(adTimer);
  }, [isPlayingAd, adSeconds]);

  const fetchProfile = async () => {
    try {
      const res = await fetch("/api/user/profile");
      const data = await res.json();
      if (data.success) {
        setProfile({
          userId: data.userId,
          points: data.points,
          accessCount: data.accessCount,
          maxAccess: data.maxAccess
        });
      }
    } catch (e) {
      console.error(e);
      // fallback
      setProfile({ userId: "oss0001", points: 1250, accessCount: 1, maxAccess: 3 });
    }
  };

  const fetchItems = async () => {
    try {
      const res = await fetch("/api/items");
      const data = await res.json();
      if (data.success) {
        setItems(data.items);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await fetch("/api/logs");
      const data = await res.json();
      if (data.success) {
        setLogs(data.logs);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Convert seconds to MM:SS format like "02:58"
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const leftSecs = secs % 60;
    return `${mins.toString().padStart(2, "0")}:${leftSecs.toString().padStart(2, "0")}`;
  };

  // -------------------------------------------------------------------------
  // drawing signature pad setup F-007
  // -------------------------------------------------------------------------
  useEffect(() => {
    if (activeTab === "records" && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.strokeStyle = "#0b2a55"; // Deep Trust Blue
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
      }
    }
  }, [activeTab, signingLogContext]);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    setIsDrawing(true);
    setHasSigned(true);

    const pos = getEventCoords(e, canvas);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !canvasRef.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const pos = getEventCoords(e, canvas);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSigned(false);
  };

  const getEventCoords = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>,
    canvas: HTMLCanvasElement
  ) => {
    const rect = canvas.getBoundingClientRect();
    
    // Calculate clientX/clientY based on mouse vs touch
    let clientX = 0;
    let clientY = 0;
    
    if ("touches" in e) {
      if (e.touches.length > 0) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      }
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    // Account for styling scaling
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  // -------------------------------------------------------------------------
  // Interaction Logic
  // -------------------------------------------------------------------------

  // Finder Deposit form submission
  const handleFinderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!finderName.trim()) {
      alert("분실물 이름을 입력해 주세요.");
      return;
    }

    try {
      const response = await fetch("/api/items/deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: finderName,
          category: finderCategory,
          hub: finderHub,
          tags: finderTags
        })
      });

      const data = await response.json();
      if (data.success) {
        // Trigger coin animation
        setCelebrationMessage(`🎉 ${finderHub} 보관함에 분실물 기탁이 완료되었습니다! 습득 포상금 +100 Coins이 지급되었습니다.`);
        setShowCelebration(true);
        
        // Reset form
        setFinderName("");
        setFinderTags("");

        // Refresh lists
        fetchItems();
        fetchProfile();

        setTimeout(() => {
          setShowCelebration(false);
        }, 5000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Trigger Point Choice modal or Auto ad bypass
  const handleClaimReservationInit = (item: LostItem) => {
    setSelectedItem(item);
    setShowPaymentChoice(true);
  };

  const selectPayOption = async (option: "points" | "ad") => {
    setShowPaymentChoice(false);
    if (option === "points") {
      if (profile && profile.points < (selectedItem?.pointsNeeded || 0)) {
        alert("보유하고 계신 포인트가 부족합니다. 대안인 '광고 시청 후 무료 승인'을 이용해 보세요!");
        setShowPaymentChoice(true);
        return;
      }
      triggerOtpGeneration(false);
    } else {
      // play mock 7 seconds ad
      setAdSeconds(7);
      setIsPlayingAd(true);
    }
  };

  const triggerOtpGeneration = async (byAd: boolean) => {
    if (!selectedItem) return;
    try {
      const response = await fetch("/api/items/reserve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: selectedItem.id })
      });
      const data = await response.json();
      if (data.success) {
        setActiveOtp(data.otpCode);
        setOtpCountDown(178); // Reset timer to 2:58
        setShowOtpModal(true);

        // Store if the claim was funded by ad to send to complete endpoint later
        (window as any).isClaimByAd = byAd;
      } else {
        alert(data.error || "OTP 발급 과정 도중 장애가 발생했습니다.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Finish receipt locker verification from OTP screen F-007
  const handleOtpVerifiedComplete = () => {
    setShowOtpModal(false);
    // Switch directly to records tab to draw digital signature F-007, C-2
    setSigningLogContext(selectedItem);
    setActiveTab("records");
    setTimeout(() => {
      // scroll to signature module
      const sigElement = document.getElementById("digital-signature-card");
      sigElement?.scrollIntoView({ behavior: "smooth" });
    }, 200);
  };

  // Submit actual digital signature to write ledger log & permanently claim item
  const handleSignatureSubmit = async () => {
    if (!hasSigned) {
      alert("안전한 인계보호를 위해 캔버스 패드에 서명을 완성해주세요.");
      return;
    }

    const canvas = canvasRef.current;
    const signatureDataUrl = canvas ? canvas.toDataURL("image/png") : undefined;
    const targetItem = signingLogContext || selectedItem;

    if (!targetItem) {
      alert("서명을 적용할 물품 컨텍스트를 찾을 수 없습니다.");
      return;
    }

    try {
      const response = await fetch("/api/items/claim-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: targetItem.id,
          signatureDataUrl: signatureDataUrl,
          byAd: (window as any).isClaimByAd || false
        })
      });

      const data = await response.json();
      if (data.success) {
        alert("🔓 스마트 사물함의 잠금이 안전하게 해제되었습니다! 보증 서명이 원장 데이터에 암호화 보관 처리 되었습니다.");
        
        // Reset states
        clearCanvas();
        setSigningLogContext(null);
        setSelectedItem(null);
        (window as any).isClaimByAd = false;

        // Refresh dynamic feeds
        fetchItems();
        fetchLogs();
        fetchProfile();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Direct chatbot helper responses
  const handleSendQuery = async (presetText?: string) => {
    const textToSend = presetText || chatInputText;
    if (!textToSend.trim()) return;

    const userMsg: ChatMessage = {
      id: `chat-u-${Date.now()}`,
      role: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setChatInputText("");
    setIsChatLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: textToSend })
      });

      const data = await response.json();
      if (data.success) {
        setChatMessages((prev) => [
          ...prev,
          {
            id: `chat-b-${Date.now()}`,
            role: "assistant",
            text: data.reply,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          }
        ]);
        // If matched items were received and user clicks search tab, prefill or guide them
        if (data.matchedItems && data.matchedItems.length > 0) {
          setSearchQuery(textToSend);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Filter items based on selected parameters
  const filteredItems = items.filter((item) => {
    // Hub filter
    if (selectedHub !== "All" && item.hub !== selectedHub) return false;
    
    // Category filter
    if (selectedCategory !== "최신순" && item.category !== selectedCategory) return false;

    // Search text query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const matchesName = item.name.toLowerCase().includes(query);
      const matchesCategory = item.category.toLowerCase().includes(query);
      const matchesTags = item.tags.some((t) => t.toLowerCase().includes(query));
      if (!matchesName && !matchesCategory && !matchesTags) return false;
    }

    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800 pb-16 antialiasing">
      
      {/* Dynamic Celebration Toast for Coins */}
      {showCelebration && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 bg-amber-500 text-white font-semibold px-6 py-4 rounded-2xl shadow-2xl z-50 flex items-center gap-3 border border-amber-400 animate-bounce tracking-wide text-xs">
          <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-amber-500 text-lg font-black animate-spin">
            🪙
          </div>
          <div>{celebrationMessage}</div>
        </div>
      )}

      {/* Payment Option Modal overlay */}
      {showPaymentChoice && selectedItem && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in" id="pay-select-modal">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-100 flex flex-col">
            <div className="w-12 h-12 bg-blue-50 text-brand-blue rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="font-display font-bold text-center text-slate-900 text-base mb-1">수령 승인 방식 선택</h3>
            <p className="text-xs text-slate-400 text-center mb-6 leading-relaxed">
              분실물 <strong>'{selectedItem.name}'</strong>의 무인 locker 접근 및 보안 촬영 대장을 구성하기 위해 차감 방식을 정해 주세요.
            </p>

            <div className="space-y-3">
              {/* Option 1: Deduct points */}
              <button
                onClick={() => selectPayOption("points")}
                className="w-full text-left p-4 rounded-2xl border-2 border-slate-150 hover:border-brand-blue hover:bg-slate-50 transition-all flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <span className="text-xs font-bold text-slate-800 block">내 보유 포인트에서 차감</span>
                  <span className="text-[11px] text-brand-accent font-mono block mt-0.5">-{selectedItem.pointsNeeded} P 차감 (보유: {profile?.points} P)</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-brand-blue group-hover:translate-x-1 transition-all" />
              </button>

              {/* Option 2: Watch Ad to bypass points deduction */}
              <button
                onClick={() => selectPayOption("ad")}
                className="w-full text-left p-4 rounded-2xl border-2 border-amber-200 bg-amber-50/10 hover:border-amber-500 hover:bg-amber-50/30 transition-all flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-amber-800">광고 시청 후 무료 수령</span>
                    <span className="text-[9px] bg-amber-500 text-white font-extrabold px-1.5 py-0.5 rounded-full uppercase">Sponsor Match</span>
                  </div>
                  <span className="text-[11px] text-slate-500 block mt-0.5">제휴사 7초 비대면 광고사널 시청 완료 시 무료 수령</span>
                </div>
                <Play className="w-4 h-4 text-amber-500 group-hover:scale-110 transition-transform" />
              </button>
            </div>

            <button
              onClick={() => setShowPaymentChoice(false)}
              className="mt-6 text-xs font-semibold text-slate-400 hover:text-slate-600 self-center uppercase py-2 cursor-pointer"
            >
              취소하기
            </button>
          </div>
        </div>
      )}

      {/* Simulated Sponsor AD Player F-005, D-3 */}
      {isPlayingAd && (
        <div className="fixed inset-0 bg-slate-950 flex items-center justify-center z-50 p-6 animate-fade-in" id="mock-ad-player">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-6 text-center text-white flex flex-col justify-between aspect-video relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-tr from-amber-500/10 via-transparent to-blue-500/10 pointer-events-none" />
            
            <div className="flex justify-between items-center z-10">
              <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase">Sponsored Campaign</span>
              <span className="text-xs bg-black/40 text-amber-400 px-3 py-1 rounded-full font-mono font-bold">
                {adSeconds}s left
              </span>
            </div>

            <div className="my-8 z-10">
              <p className="text-amber-400 font-display font-extrabold text-base tracking-tight mb-2 uppercase animate-pulse">
                Campus Partners AD
              </p>
              <h4 className="font-display font-bold text-lg mb-2">한양대 사물함 무인 혁신 캠페인</h4>
              <p className="text-xs text-slate-400 max-w-[300px] mx-auto leading-relaxed">
                "도난 안전망을 위해 대학생의 동선을 가치 있게 연결합니다. LinkLocker 캠퍼스 생태계를 응원합니다."
              </p>
            </div>

            <div className="text-[9px] text-slate-500 z-10">
              광고 완료 시 자동으로 OTP 수령 비밀번호가 안전하게 발급됩니다. 잠시만 기다려주세요.
            </div>
          </div>
        </div>
      )}

      {/* Screen 2: OTP Issued Modal Overlay */}
      {showOtpModal && selectedItem && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in" id="otp-issued-modal">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-100 flex flex-col animate-scale-up">
            
            {/* Lock Icon */}
            <div className="w-16 h-16 bg-blue-50 text-brand-blue rounded-full flex items-center justify-center mx-auto mb-4 border border-blue-105">
              <Lock className="w-6 h-6 text-brand-blue" />
            </div>

            {/* Title / Subtitle */}
            <h3 className="font-display font-extrabold text-center text-slate-900 text-lg">수령 OTP 발급 완료</h3>
            <p className="text-xs text-slate-400 text-center mt-1">본인 확인을 위한 보안 코드입니다</p>

            {/* 6 Grid Block OTP Number Display */}
            <div className="grid grid-cols-6 gap-2 my-6">
              {activeOtp.split("").map((digit, i) => (
                <div
                  key={i}
                  className="aspect-square bg-blue-50 border-b-[3px] border-brand-blue text-brand-dark font-display font-bold text-[22px] rounded-xl flex items-center justify-center shadow-xs"
                >
                  {digit}
                </div>
              ))}
            </div>

            {/* Countdown timer pill */}
            <div className="bg-rose-50 border border-rose-100 text-rose-600 text-xs font-mono font-bold px-4 py-2 rounded-full self-center flex items-center gap-2 mb-6">
              <Clock className="w-3.5 h-3.5 animate-pulse" />
              <span>{formatTime(otpCountDown)}</span>
            </div>

            {/* Warning Card */}
            <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100 text-xs text-slate-600 flex gap-3 mb-6 leading-relaxed items-start">
              <div className="w-5 h-5 bg-white text-brand-blue border border-blue-200 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                <Camera className="w-3 h-3" />
              </div>
              <div>
                <p className="font-bold text-slate-800 mb-0.5">사물함 화면에 코드를 입력하고 물건을 꺼내주세요.</p>
                <p className="text-[11px] text-rose-500 font-semibold">도난 방지를 위해 수령 시 얼굴이 촬영됩니다.</p>
              </div>
            </div>

            {/* Complete action CTA */}
            <button
              onClick={handleOtpVerifiedComplete}
              className="w-full bg-brand-dark hover:bg-brand-blue text-white font-semibold py-3.5 rounded-2xl transition-all shadow-lg active:scale-98 cursor-pointer"
              id="otp-claim-verify-confirm-btn"
            >
              수령 완료
            </button>
          </div>
        </div>
      )}

      {/* TOP Header Area matching mobile viewport */}
      <header className="bg-white border-b border-slate-100 sticky top-0 z-40 px-6 py-4 shadow-xs">
        <div className="max-w-4xl mx-auto flex justify-between items-center gap-3">
          
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-200">
              <img
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=150&auto=format&fit=crop"
                alt="Active Profile Student"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <div className="flex items-center gap-1">
                <h1 className="font-display font-black text-sm text-brand-dark tracking-tight">LinkLocker</h1>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse mt-0.5" />
              </div>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest leading-none mt-0.5">Campus Safe Hub</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* University verification batch */}
            <div className="hidden sm:inline-flex items-center gap-1 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] px-2.5 py-1 rounded-full font-semibold">
              <UserCheck className="w-3 h-3" />
              <span>HYU 학생인증완료</span>
            </div>

            {/* Point label matching Screen 1 */}
            <div className="bg-blue-50 border border-blue-200 text-brand-blue font-display font-medium text-xs px-3.5 py-1.5 rounded-full flex items-center gap-1.5 tracking-wide">
              <Gift className="w-3.5 h-3.5 text-brand-blue" />
              <span>{profile ? profile.points.toLocaleString() : "1,250"} pts</span>
            </div>
          </div>

        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-lg mx-auto px-4 mt-6 flex-1 flex flex-col gap-6 w-full">

        {/* Global Access Limitation Counter / Quick Info panel */}
        <div className="bg-gradient-to-r from-slate-900 to-indigo-950 p-4 rounded-3xl text-white shadow-lg overflow-hidden relative">
          <div className="absolute right-0 top-0 translate-x-1/4 -translate-y-1/4 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl" />
          <div className="flex justify-between items-center relative z-10">
            <div>
              <span className="text-[10px] font-bold text-blue-300 tracking-widest uppercase">Access Safety Guard</span>
              <h3 className="font-display font-extrabold text-sm mt-0.5">비대면 무인 OTP 수령 시스템</h3>
              <p className="text-[11px] text-slate-300 mt-1 max-w-[280px] leading-relaxed">
                모르는 이용자와 직접 연락하는 불편 부담 없이, 캠퍼스 거점 Hub 사물함에서 OTP 코드로 한 번에 꺼내 수령하세요.
              </p>
            </div>
            
            {/* Daily limit gauge */}
            <div className="text-center bg-white/10 px-3 py-2 rounded-2xl border border-white/5 shrink-0 select-none">
              <span className="text-[9px] font-semibold text-blue-200 block uppercase tracking-wider">Access usage</span>
              <span className="text-lg font-mono font-black text-white">{profile?.accessCount} <span className="text-xs text-slate-400">/ {profile?.maxAccess}</span></span>
            </div>
          </div>
        </div>

        {/* -------------------------------------------------------------------------
            TAB VIEW SWITCHER CONTENT
           ------------------------------------------------------------------------- */}

        {/* TAB 1: CAMPUS MAP AND HUBS EXPLORER */}
        {activeTab === "map" && (
          <div className="flex flex-col gap-6" id="main-map-tab">
            
            {/* Interactive Campus Blueprint Map Panel */}
            <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100 flex flex-col">
              <div className="flex justify-between items-center mb-3">
                <span className="text-[10px] font-black tracking-wider uppercase text-slate-400 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-brand-blue" />
                  실시간 위치별 스마트 Hub 대시보드
                </span>
                <span className="text-[11px] font-medium text-emerald-500">
                  ● 4 Locations Live
                </span>
              </div>

              {/* Blueprint Layout representation */}
              <div className="w-full aspect-[16/10] bg-slate-900 rounded-2xl relative overflow-hidden shadow-inner border border-slate-800">
                
                {/* Simulated blueprint grids */}
                <div className="absolute inset-0 grid grid-cols-8 grid-rows-5 pointer-events-none opacity-[0.05]">
                  {Array.from({ length: 40 }).map((_, i) => (
                    <div key={i} className="border border-white" />
                  ))}
                </div>

                {/* Simulated campus road vectors */}
                <svg className="absolute inset-0 w-full h-full opacity-10" pointerEvents="none">
                  <path d="M 0 40 L 400 250 M 200 0 L 200 400 M 0 200 H 400" stroke="white" strokeWidth="6" fill="transparent" />
                  <circle cx="200" cy="200" r="140" stroke="white" strokeWidth="2" fill="transparent" />
                </svg>

                {/* Plot active marker nodes */}
                {CAMPUS_HUBS.map((hub) => {
                  const itemsInHubCount = items.filter(it => it.hub === hub.name && it.status === "available").length;
                  const isSelected = selectedHub === hub.name;
                  return (
                    <button
                      key={hub.id}
                      onClick={() => setSelectedHub(hub.name)}
                      className="absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer transition-all duration-350"
                      style={{ left: `${hub.xPercent}%`, top: `${hub.yPercent}%` }}
                      id={`map-node-${hub.id}`}
                    >
                      {/* Pulse circle for interactive look */}
                      {itemsInHubCount > 0 && (
                        <div className="absolute inset-0 -m-3 bg-brand-blue/30 rounded-full animate-ping pointer-events-none" />
                      )}

                      {/* Actual pin element */}
                      <div className={`p-2 rounded-xl flex items-center gap-1.5 shadow-lg transition-all ${
                        isSelected 
                          ? "bg-brand-blue text-white scale-110 ring-2 ring-white" 
                          : "bg-white text-slate-800 hover:bg-slate-50"
                      }`}>
                        <MapPin className={`w-3.5 h-3.5 ${isSelected ? "text-white" : "text-brand-blue"}`} />
                        <span className="text-[9px] font-bold tracking-tight uppercase whitespace-nowrap">
                          {hub.name.split(" ")[0]}
                        </span>
                        
                        {/* count badge */}
                        <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-md ${
                          isSelected ? "bg-white text-brand-blue" : "bg-blue-50 text-brand-blue"
                        }`}>
                          {itemsInHubCount}
                        </span>
                      </div>
                    </button>
                  );
                })}

                <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm px-2.5 py-1 rounded-lg text-[9px] text-slate-400 font-mono">
                  한양대학교 ERICA 캠퍼스 모식도 v1.0
                </div>
              </div>

              {/* Legend selection summary tag */}
              <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
                <button
                  onClick={() => setSelectedHub("All")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    selectedHub === "All"
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                  }`}
                  id="filter-hub-all"
                >
                  캠퍼스 전체 {items.filter(it => it.status === "available").length}
                </button>
                {CAMPUS_HUBS.map((hub) => (
                  <button
                    key={hub.id}
                    onClick={() => setSelectedHub(hub.name)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      selectedHub === hub.name
                        ? "bg-brand-blue text-white"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                    }`}
                    id={`filter-hub-${hub.id}`}
                  >
                    {hub.name} ({items.filter(it => it.hub === hub.name && it.status === "available").length})
                  </button>
                ))}
              </div>
            </div>

            {/* List of elements inside selected hub container */}
            <div className="flex flex-col gap-3">
              <div className="flex justify-between items-center px-1">
                <h3 className="font-display font-extrabold text-sm text-slate-900">
                  {selectedHub === "All" ? "최신 등록 분실물 전체" : `${selectedHub} 보관 보드`}
                </h3>
                <span className="text-[11px] text-slate-400">
                  {filteredItems.filter((i) => i.status === "available").length} 건 검색됨
                </span>
              </div>

              <div className="space-y-3">
                {filteredItems.length === 0 ? (
                  <div className="bg-white rounded-3xl p-8 border border-slate-100 text-center flex flex-col items-center">
                    <AlertTriangle className="w-8 h-8 text-amber-500 mb-2.5" />
                    <h4 className="font-display font-bold text-slate-700 text-xs">일치하는 보관물이 물색되지 않았습니다</h4>
                    <p className="text-[11px] text-slate-400 max-w-[280px] mt-1">
                      해당 스마트 Hub에 아직 안전기탁 완료된 습득물이 없습니다. 새로운 분실물이 들어오는 즉시 알림 토글을 받아보세요.
                    </p>
                  </div>
                ) : (
                  filteredItems.map((item) => {
                    const isAvai = item.status === "available";
                    return (
                      <div
                        key={item.id}
                        className={`bg-white rounded-3xl border border-slate-100 p-4 shadow-xs transition-all ${
                          isAvai ? "hover:border-slate-200" : "opacity-60"
                        }`}
                        id={`lost-item-card-${item.id}`}
                      >
                        <div className="flex gap-3.5">
                          {/* Item Thumbnail */}
                          <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-100 border border-slate-100 shrink-0 relative">
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute top-1 left-1 bg-black/60 text-white text-[8px] font-bold px-1 py-0.5 rounded-md">
                              {item.category}
                            </span>
                          </div>

                          {/* Item text */}
                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div>
                              <div className="flex justify-between items-start gap-1">
                                <h4 className="font-display font-bold text-xs text-slate-800 leading-tight truncate">
                                  {item.name}
                                </h4>
                                <span className="text-[10px] text-slate-400 font-mono shrink-0 select-none">
                                  {item.timeText}
                                </span>
                              </div>
                              
                              {/* Location pill */}
                              <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1 font-medium">
                                <MapPin className="w-3 h-3 text-brand-blue" />
                                {item.hub}
                              </p>

                              {/* tags */}
                              <div className="flex gap-1 flex-wrap mt-1.5">
                                {item.tags.map(t => (
                                  <span key={t} className="text-[9px] bg-slate-105 text-slate-500 px-1.5 py-0.5 rounded-md font-medium">
                                    #{t}
                                  </span>
                                ))}
                              </div>
                            </div>

                            {/* Core Reservation trigger button */}
                            <div className="mt-3.5 pt-3.5 border-t border-slate-50 flex justify-between items-center">
                              <div>
                                <span className="text-[9px] text-slate-400 block uppercase font-bold tracking-wider leading-none">수령 차감 비용</span>
                                <span className="text-xs text-brand-blue font-mono font-bold leading-none">{item.pointsNeeded} P <span className="text-[10px] text-slate-400 font-normal">또는 7초 광고</span></span>
                              </div>

                              {isAvai ? (
                                <button
                                  onClick={() => handleClaimReservationInit(item)}
                                  className="bg-brand-blue hover:bg-brand-dark text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-sm active:scale-95 cursor-pointer flex items-center gap-1"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  찾아기기 승인
                                </button>
                              ) : (
                                <span className="text-xs font-bold text-slate-350 bg-slate-50 px-3 py-1.5 rounded-xl uppercase tracking-wider select-none">
                                  수령 대기 / 완료
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

          </div>
        )}

        {/* TAB 2: DETAILED FILTER SEARCH TERMINAL */}
        {activeTab === "search" && (
          <div className="flex flex-col gap-6" id="search-terminal-view">
            
            {/* Search inputs */}
            <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100 flex flex-col gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="예: 에어팟, 몽블랑, 파형색 교재..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-slate-800 font-medium focus:border-brand-blue focus:ring-1 focus:ring-brand-blue focus:outline-hidden transition-all"
                  id="lost-search-input"
                />
              </div>

              {/* Category Filter Chips */}
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {CATEGORY_FILTERS.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                      selectedCategory === cat
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 hover:bg-slate-250 text-slate-600"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Results feed list */}
            <div className="flex flex-col gap-3">
              <div className="flex justify-between items-center px-1">
                <span className="text-xs font-bold text-slate-500 uppercase">Search Results</span>
                <span className="text-xs text-slate-400 font-mono">{filteredItems.length} items found</span>
              </div>

              <div className="space-y-3">
                {filteredItems.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-3xl border border-slate-100 p-4 flex gap-3.5 shadow-xs"
                  >
                    <div className="w-14 h-14 rounded-2xl overflow-hidden bg-slate-100 border border-slate-50 shrink-0">
                      <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex justify-between items-start gap-1">
                        <span className="text-[10px] bg-blue-50 text-brand-blue font-bold px-2 py-0.5 rounded-md uppercase">
                          {item.category}
                        </span>
                        <span className="text-[10px] text-slate-400">{item.timeText}</span>
                      </div>
                      <h4 className="font-display font-bold text-xs text-slate-800 leading-tight truncate mt-1">
                        {item.name}
                      </h4>
                      <p className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-2.5 h-2.5" />
                        {item.hub}
                      </p>

                      <div className="mt-3.5 flex justify-between items-center pt-2.5 border-t border-slate-50">
                        <span className="text-[10px] text-brand-blue font-bold font-mono">{item.pointsNeeded} P</span>
                        {item.status === "available" ? (
                          <button
                            onClick={() => handleClaimReservationInit(item)}
                            className="bg-brand-blue hover:bg-brand-dark text-white text-[10px] font-bold px-3 py-1.5 rounded-lg mr-1 cursor-pointer"
                          >
                            상세수령
                          </button>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-350 select-none">수령 완료</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Help desk AI Consultant Assistant block */}
            <div className="bg-white rounded-3xl p-5 border border-slate-105 shadow-xs flex flex-col gap-4 mt-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-blue-50 text-brand-blue flex items-center justify-center animate-pulse">
                  <Sparkles className="w-4 h-4 text-brand-blue" />
                </div>
                <div>
                  <h4 className="font-display font-extrabold text-xs text-slate-800 leading-none">
                    LinkLocker 스마트 검색 헬퍼 데스크
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-1">에브리타임 파편화로 고통 받는 학우를 위한 자동 지시 시스템</p>
                </div>
              </div>

              {/* Chat messages list */}
              <div className="bg-slate-50 text-xs rounded-2xl p-4.5 space-y-3 max-h-[180px] overflow-y-auto">
                {chatMessages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`p-3 rounded-2xl text-[11px] leading-relaxed max-w-[85%] ${
                      msg.role === 'user' 
                        ? 'bg-brand-blue text-white rounded-tr-none' 
                        : 'bg-white border border-slate-100 text-slate-700 rounded-tl-none'
                    }`}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                {isChatLoading && (
                  <span className="text-[10px] text-slate-400 animate-pulse italic block">도우미봇이 기록을 추적하고 있습니다...</span>
                )}
              </div>

              {/* Presets suggestions tags */}
              <div className="flex flex-wrap gap-1">
                {REF_CHAT_PRESETS.map((pst, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendQuery(pst)}
                    disabled={isChatLoading}
                    className="text-[9px] font-semibold bg-blue-50/50 hover:bg-blue-100 border border-blue-150 text-slate-600 px-2 py-1 rounded-lg cursor-pointer"
                  >
                    "{pst}"
                  </button>
                ))}
              </div>

              {/* Custom input */}
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="보관중인 잃어버린 버즈가 있는지 물어보세요..."
                  value={chatInputText}
                  onChange={(e) => setChatInputText(e.target.value)}
                  className="flex-1 bg-slate-50 border border-slate-200 text-[11px] rounded-xl px-3 py-2"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSendQuery();
                  }}
                />
                <button
                  onClick={() => handleSendQuery()}
                  disabled={isChatLoading || !chatInputText.trim()}
                  className="bg-brand-dark hover:bg-brand-blue text-white text-[11px] font-bold px-3.5 py-2 rounded-xl shrink-0 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

          </div>
        )}

        {/* TAB 3: RECEIPT SIGNATURE LOGS SCREEN (Image 1 perfectly recreated) */}
        {activeTab === "records" && (
          <div className="flex flex-col gap-6" id="receipt-logs-tab">
            
            {/* Display header matches Image 1 */}
            <div className="text-center py-4">
              <h2 className="font-display font-black text-2xl text-slate-900 tracking-tight">수령 완료 로그</h2>
              <p className="text-xs text-slate-500 mt-2.5 max-w-[340px] mx-auto leading-relaxed">
                물품 수령이 성공적으로 확인되었습니다.<br />
                보안과 기록 보관을 위해 아래 영역에 서명을 남겨주세요.
              </p>
            </div>

            {/* CARD 1: Digital signature pad matches Image 1 */}
            <div className="bg-white rounded-[32px] p-6 shadow-sm border border-slate-100 flex flex-col" id="digital-signature-card">
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 bg-blue-50 text-brand-blue border border-blue-200 rounded-lg flex items-center justify-center shrink-0">
                    💅
                  </span>
                  <span className="font-display font-black text-slate-800 text-sm">디지털 서명</span>
                </div>
                
                {/* Clear utility button */}
                <button
                  onClick={clearCanvas}
                  className="text-xs font-semibold text-slate-400 hover:text-rose-500 flex items-center gap-1 cursor-pointer"
                  id="clear-sig-btn"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  지우기
                </button>
              </div>

              {/* Drawn Canvas matches Screen 1 style pad */}
              <div className="w-full aspect-square md:aspect-video bg-slate-50 rounded-2xl border border-dashed border-slate-400 relative overflow-hidden flex items-center justify-center cursor-crosshair">
                <canvas
                  ref={canvasRef}
                  width={340}
                  height={220}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                  className="absolute inset-0 w-full h-full z-10"
                  id="canvas-signature"
                />
                
                {/* Visual grid overlay dots */}
                <div className="absolute inset-0 grid grid-cols-6 grid-rows-4 pointer-events-none opacity-20">
                  {Array.from({ length: 24 }).map((_, i) => (
                    <div key={i} className="border-[0.5px] border-slate-500 border-dashed" />
                  ))}
                </div>

                {!hasSigned && (
                  <div className="text-slate-400 text-xs font-semibold flex flex-col items-center gap-2 pointer-events-none z-0">
                    <span>이곳에 서명을 그려주세요.</span>
                    <div className="w-8 h-8 rounded-full border border-slate-300 flex items-center justify-center bg-white">
                      ✓
                    </div>
                  </div>
                )}
              </div>

              {/* Warning clause banner */}
              <div className="mt-4 p-4 rounded-2xl bg-blue-50 border border-blue-105 text-xs text-slate-600 flex gap-3 leading-relaxed items-start">
                <div className="w-5 h-5 bg-white text-brand-blue border border-blue-250 rounded-full flex items-center justify-center shrink-0 mt-0.5 select-none font-bold">
                  i
                </div>
                <div>
                  작성된 서명은 암호화되어 안전하게 보관되며, 수령 분쟁 발생 시 법적 효력을 가질 수 있습니다.
                </div>
              </div>

              {/* Submit ledger button matching screen 1 text */}
              <button
                onClick={handleSignatureSubmit}
                className="w-full bg-brand-blue hover:bg-brand-dark text-white font-semibold py-4 rounded-2xl transition-all shadow-md active:scale-98 mt-6 cursor-pointer"
                id="submit-sig-btn"
              >
                수령 완료 및 서명 제출
              </button>
            </div>

            {/* CARD 2: Active receipt logs summary metadata matches Image 1 */}
            <div className="bg-white rounded-[32px] p-6 shadow-sm border border-slate-100 flex flex-col">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-5 h-5 bg-blue-50 text-brand-blue border border-blue-200 rounded-lg flex items-center justify-center shrink-0">
                  📁
                </span>
                <span className="font-display font-black text-slate-800 text-sm">수령 기록 정보</span>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 block uppercase tracking-widest leading-none mb-1.5">User ID</label>
                  <div className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-850 font-mono font-bold flex justify-between items-center">
                    <span>{signingLogContext ? "oss0001" : logs[0]?.userId || "oss0001"}</span>
                    <Fingerprint className="w-4 h-4 text-slate-300" />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 block uppercase tracking-widest leading-none mb-1.5">Completion Time</label>
                  <div className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-850 font-mono font-bold flex justify-between items-center">
                    <span>{signingLogContext ? "2026-06-01 13:20" : logs[0]?.completionTime || "2026-05-11 14:32"}</span>
                    <Clock className="w-4 h-4 text-slate-300" />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 block uppercase tracking-widest leading-none mb-1.5">Hub Location</label>
                  <div className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-850 font-mono font-bold flex justify-between items-center">
                    <span>{signingLogContext ? signingLogContext.hub : logs[0]?.hubLocation || "학술정보관 Hub"}</span>
                    <MapPin className="w-4 h-4 text-slate-300" />
                  </div>
                </div>
              </div>

              {/* Footer labels matching Screen 1 bottom tags */}
              <div className="mt-5 pt-4 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400 font-mono">
                <span className="flex items-center gap-1.5 font-bold text-emerald-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  보안 통신 활성화됨
                </span>
                <span>SEC-LOG-ID: {logs[0]?.secLogId || "4892-X"}</span>
              </div>
            </div>

            {/* Bottom Card representation from Screen 1 */}
            <div className="bg-brand-blue text-white rounded-3xl p-5 border border-blue-500 flex justify-between items-center relative overflow-hidden shadow-md">
              <div className="absolute right-0 top-0 translate-x-1/4 -translate-y-1/4 w-24 h-24 bg-white/5 rounded-full border border-white/5 pointer-events-none" />
              <div>
                <h4 className="font-display font-extrabold text-xs">보안 신뢰성 보장</h4>
                <p className="text-[10px] text-blue-105 mt-1">
                  LinkLocker의 모든 거래는 256비트 암호화 특서명 법적 대장 보호를 받습니다.
                </p>
              </div>
            </div>

            {/* Past historic log table list under record */}
            <div className="flex flex-col gap-2 mt-4">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1">과거 수령 승인 원장 목록 ({logs.length})</span>
              <div className="space-y-2">
                {logs.map((log) => (
                  <div key={log.id} className="bg-white border border-slate-100 rounded-2xl p-3 flex justify-between items-center text-xs">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-extrabold text-slate-800">{log.itemName}</span>
                        <span className="text-[9px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-md font-mono">{log.id}</span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        {log.hubLocation} • {log.completionTime}
                      </p>
                    </div>
                    {log.signatureDataUrl && (
                      <div className="w-10 h-7 border border-slate-200 bg-slate-50 rounded-md overflow-hidden shrink-0">
                        <img src={log.signatureDataUrl} alt="sig preview" className="w-full h-full object-contain filter contrast-125 select-none" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* TAB 4: MOCK COIN WALLET & RECOGNISED REWARDS FINDERS */}
        {activeTab === "rewards" && (
          <div className="flex flex-col gap-6" id="rewards-tab">
            
            {/* Finder deposit trigger point card */}
            <div className="bg-white rounded-[32px] p-6 shadow-sm border border-slate-100 flex flex-col">
              <div className="flex justify-between items-center mb-4">
                <span className="text-[10px] font-black tracking-wider uppercase text-slate-400 flex items-center gap-1">
                  <PlusCircle className="w-4 h-4 text-brand-blue" />
                  비대면 분실물 스마트 기탁
                </span>
                <span className="text-[10px] bg-yellow-500 text-white font-extrabold px-2 py-0.5 rounded-full uppercase leading-none">
                  FINDER BONUS +100P
                </span>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed mb-4">
                학교 캠퍼스에서 다른 사람의 물건을 찾으셨나요? 직접 주인을 소정 만나거나 전화할 필요가 전무합니다. 아래 폼을 기재하고 가까운 스마트 Hub 사물함에 넣으시면 **+100포인트**가 계정에 즉시 지급됩니다!
              </p>

              {/* Submission form */}
              <form onSubmit={handleFinderSubmit} className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 block uppercase tracking-widest leading-none mb-1.5">분실물 명칭</label>
                  <input
                    type="text"
                    required
                    placeholder="예: 3층 열람실 흰색 에어팟, 갤럭시 버즈..."
                    value={finderName}
                    onChange={(e) => setFinderName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:border-brand-blue focus:ring-1 focus:ring-brand-blue transition-all"
                    id="finder-item-name"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block uppercase tracking-widest leading-none mb-1.5">카테고리</label>
                    <select
                      value={finderCategory}
                      onChange={(e) => setFinderCategory(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold focus:border-brand-blue"
                    >
                      <option value="전자기기">🎧 전자기기</option>
                      <option value="지갑">👛 지갑</option>
                      <option value="교재">📘 교재</option>
                      <option value="키링">🔑 키링</option>
                      <option value="기타">📦 기타</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block uppercase tracking-widest leading-none mb-1.5">기탁할 Hub 위치</label>
                    <select
                      value={finderHub}
                      onChange={(e) => setFinderHub(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold focus:border-brand-blue"
                    >
                      {CAMPUS_HUBS.map(h => (
                        <option key={h.id} value={h.name}>{h.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 block uppercase tracking-widest leading-none mb-1.5">식별 태그 (콤마 구분)</label>
                  <input
                    type="text"
                    placeholder="흰색, 3층열람실, 우디인형"
                    value={finderTags}
                    onChange={(e) => setFinderTags(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:border-brand-blue"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-brand-dark hover:bg-brand-blue text-white font-semibold py-3.5 rounded-2xl transition-all shadow-md active:scale-98 cursor-pointer flex items-center justify-center gap-1.5"
                  id="submit-finder-btn"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Hub에 등록하고 +100포인트 적립받기
                </button>
              </form>
            </div>

            {/* Shopping exchange list */}
            <div className="bg-white rounded-[32px] p-6 shadow-sm border border-slate-100 flex flex-col">
              <span className="text-[10px] font-black tracking-wider uppercase text-slate-400 block mb-3">
                포인트 제휴 할인 교환 목록
              </span>

              <div className="grid grid-cols-1 gap-3">
                <div className="p-4 rounded-2xl border border-slate-100 flex justify-between items-center hover:bg-slate-50 shadow-xs">
                  <div>
                    <h4 className="font-display font-extrabold text-xs text-slate-800">캠퍼스 복지 매점 카페 10% 쿠폰</h4>
                    <span className="text-[11px] text-amber-500 font-bold tracking-tight">500 P 소각</span>
                  </div>
                  <button
                    onClick={() => {
                      if (profile && profile.points >= 500) {
                        alert("교환이 즉시 완료되었습니다! 학생 매점에서 모바일 바코드를 제시해 주세요.");
                        fetch("/api/user/points/adjust", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ amount: -500 })
                        }).then(() => fetchProfile());
                      } else {
                        alert("교환할 포인트가 충분하지 않습니다.");
                      }
                    }}
                    className="bg-slate-900 hover:bg-brand-blue text-white text-[10px] font-bold px-3 py-2 rounded-lg cursor-pointer"
                  >
                    교환하기
                  </button>
                </div>

                <div className="p-4 rounded-2xl border border-slate-100 flex justify-between items-center hover:bg-slate-50 shadow-xs">
                  <div>
                    <h4 className="font-display font-extrabold text-xs text-slate-800">교내 대학교 서점 교과서 2,000원 할인권</h4>
                    <span className="text-[11px] text-amber-500 font-bold tracking-tight">800 P 소각</span>
                  </div>
                  <button
                    onClick={() => {
                      if (profile && profile.points >= 800) {
                        alert("교외 수서실 우대 서점에서 교환처리가 지급 되었습니다!");
                        fetch("/api/user/points/adjust", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ amount: -800 })
                        }).then(() => fetchProfile());
                      } else {
                        alert("교환할 포인트가 충분하지 않습니다.");
                      }
                    }}
                    className="bg-slate-900 hover:bg-brand-blue text-white text-[10px] font-bold px-3 py-2 rounded-lg cursor-pointer"
                  >
                    교환하기
                  </button>
                </div>

                <div className="p-4 rounded-2xl border border-slate-100 flex justify-between items-center hover:bg-slate-50 shadow-xs">
                  <div>
                    <h4 className="font-display font-extrabold text-xs text-slate-800">스마트 Hub 유휴 개인사물함 임시 24시간 대여권</h4>
                    <span className="text-[11px] text-amber-500 font-bold tracking-tight">300 P 소각</span>
                  </div>
                  <button
                    onClick={() => {
                      if (profile && profile.points >= 300) {
                        alert("유휴 사물함 대여 사용권이 충전되었습니다! 마이 보증 탭에서 OTP를 입력 후 비밀 locker로 이용하세요.");
                        fetch("/api/user/points/adjust", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ amount: -300 })
                        }).then(() => fetchProfile());
                      } else {
                        alert("교환할 포인트가 충분하지 않습니다.");
                      }
                    }}
                    className="bg-slate-900 hover:bg-brand-blue text-white text-[10px] font-bold px-3 py-2 rounded-lg cursor-pointer"
                  >
                    교환하기
                  </button>
                </div>
              </div>
            </div>

          </div>
        )}

      </main>

      {/* Persistent Bottom Tabbed Menu bar matches mobile viewport perfectly */}
      <footer className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-40 shadow-xl px-4 py-2">
        <div className="max-w-lg mx-auto flex justify-around items-center">
          
          <button
            onClick={() => setActiveTab("map")}
            className={`flex flex-col items-center gap-1 py-1.5 focus:outline-hidden transition-all percent-25 cursor-pointer ${
              activeTab === "map" ? "text-brand-blue scale-105" : "text-slate-400 hover:text-slate-650"
            }`}
            id="tab-btn-map"
          >
            <MapPin className="w-5 h-5" />
            <span className="text-[10px] font-bold tracking-tight">Map</span>
          </button>

          <button
            onClick={() => setActiveTab("search")}
            className={`flex flex-col items-center gap-1 py-1.5 focus:outline-hidden transition-all percent-25 cursor-pointer ${
              activeTab === "search" ? "text-brand-blue scale-105" : "text-slate-400 hover:text-slate-650"
            }`}
            id="tab-btn-search"
          >
            <Search className="w-5 h-5" />
            <span className="text-[10px] font-bold tracking-tight">Search</span>
          </button>

          <button
            onClick={() => setActiveTab("records")}
            className={`flex flex-col items-center gap-1 py-1.5 focus:outline-hidden transition-all percent-25 cursor-pointer ${
              activeTab === "records" ? "text-brand-blue scale-105" : "text-slate-400 hover:text-slate-650"
            }`}
            id="tab-btn-records"
          >
            <FileText className="w-5 h-5" />
            <span className="text-[10px] font-bold tracking-tight">Records</span>
          </button>

          <button
            onClick={() => setActiveTab("rewards")}
            className={`flex flex-col items-center gap-1 py-1.5 focus:outline-hidden transition-all percent-25 cursor-pointer ${
              activeTab === "rewards" ? "text-brand-blue scale-105" : "text-slate-400 hover:text-slate-650"
            }`}
            id="tab-btn-rewards"
          >
            <Gift className="w-5 h-5" />
            <span className="text-[10px] font-bold tracking-tight">Rewards</span>
          </button>

        </div>
      </footer>

    </div>
  );
}
