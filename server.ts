import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Initialize the server-side Gemini client in case they want AI smart keyword classification or search assistance
let ai: GoogleGenAI | null = null;
try {
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    console.log("Gemini API client initialized successfully for search assistance.");
  }
} catch (error) {
  console.error("Failed to initialize Gemini API client:", error);
}

// -------------------------------------------------------------------------
// Seed Mock Data Structures for LinkLocker
// -------------------------------------------------------------------------
interface LostItem {
  id: string;
  name: string;
  category: string;
  hub: string;
  timeText: string;
  depositTime: string;
  imageUrl: string;
  pointsNeeded: number;
  tags: string[];
  status: "available" | "reserved" | "claimed";
  reservedBy?: string;
  otpCode?: string;
}

interface ReceiptLog {
  id: string;
  userId: string;
  completionTime: string;
  hubLocation: string;
  itemName: string;
  secLogId: string;
  signatureDataUrl?: string; // Canvas drawn signature
}

let lostItems: LostItem[] = [
  {
    id: "ITM-001",
    name: "에어팟 프로 (AirPods Pro)",
    category: "전자기기",
    hub: "학술정보관 Hub",
    timeText: "10분 전",
    depositTime: "2026-06-01 13:20",
    imageUrl: "https://images.unsplash.com/photo-1588449668338-d1516882e223?q=80&w=600&auto=format&fit=crop",
    pointsNeeded: 200,
    tags: ["흰색", "애플", "3층 열람실"],
    status: "available"
  },
  {
    id: "ITM-002",
    name: "검은색 가죽 장지갑 (Montblanc)",
    category: "지갑",
    hub: "학생회관 Hub",
    timeText: "1시간 전",
    depositTime: "2026-06-01 12:30",
    imageUrl: "https://images.unsplash.com/photo-1627124357626-d68a2d1d57fb?q=80&w=600&auto=format&fit=crop",
    pointsNeeded: 200,
    tags: ["검은색", "가죽", "몽블랑", "식당근처"],
    status: "available"
  },
  {
    id: "ITM-003",
    name: "파란색 파이썬 프로기초 교과서",
    category: "교재",
    hub: "제1공학관 Hub",
    timeText: "3시간 전",
    depositTime: "2026-06-01 10:15",
    imageUrl: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?q=80&w=600&auto=format&fit=crop",
    pointsNeeded: 100,
    tags: ["파란색", "IT", "교재", "201호"],
    status: "available"
  },
  {
    id: "ITM-004",
    name: "디즈니 우디 인형 키링",
    category: "키링",
    hub: "학생회관 Hub",
    timeText: "5시간 전",
    depositTime: "2026-06-01 08:30",
    imageUrl: "https://images.unsplash.com/photo-1559251606-c623743a6d76?q=80&w=600&auto=format&fit=crop",
    pointsNeeded: 50,
    tags: ["인형", "열쇠고리", "벤치"],
    status: "available"
  }
];

let receiptLogs: ReceiptLog[] = [
  {
    id: "OSS-LOG-001",
    userId: "oss0001",
    completionTime: "2026-05-11 14:32",
    hubLocation: "학술정보관 Hub",
    itemName: "버즈2 프로 무선이어폰",
    secLogId: "4892-X",
    signatureDataUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAABQCAYAAACObEfFAAAAcElEQVR42u3QIQAAMAzAsOf7N66H9A0hIDGZqFqgGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgOdwK/oA6V/H6oGAAAAABJRU5ErkJggg=="
  }
];

let userPoints = 1250;
let todayAccessCount = 1; // 1 out of 3 limit

// -------------------------------------------------------------------------
// API Endpoints
// -------------------------------------------------------------------------

// Retrieve dynamic list of lost items
app.get("/api/items", (req, res) => {
  return res.json({ success: true, items: lostItems });
});

// Mock registering/depositing a new lost item by a finder (습득물 기탁)
app.post("/api/items/deposit", (req, res) => {
  const { name, category, hub, tags, imageUrl } = req.body;
  if (!name || !category || !hub) {
    return res.status(400).json({ error: "Missing required properties" });
  }

  const defaultImages: Record<string, string> = {
    "전자기기": "https://images.unsplash.com/photo-1546868871-7041f2a55e12?q=80&w=600",
    "지갑": "https://images.unsplash.com/photo-1588449668338-d1516882e223?q=80&w=600",
    "교재": "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?q=80&w=600",
    "키링": "https://images.unsplash.com/photo-1559251606-c623743a6d76?q=80&w=600",
    "기타": "https://images.unsplash.com/photo-1583394838336-acd977736f90?q=80&w=600"
  };

  const finalImageUrl = imageUrl || defaultImages[category] || "https://images.unsplash.com/photo-1583394838336-acd977736f90?q=80&w=600";
  const newItem: LostItem = {
    id: `ITM-0${lostItems.length + 1}`,
    name,
    category,
    hub,
    timeText: "방금 전",
    depositTime: new Date().toISOString().replace('T', ' ').substring(0, 16),
    imageUrl: finalImageUrl,
    pointsNeeded: category === "전자기기" || category === "지갑" ? 200 : category === "교재" ? 100 : 50,
    tags: tags ? tags.split(",").map((s: string) => s.trim()) : ["기탁됨", "습득물"],
    status: "available"
  };

  lostItems.unshift(newItem);
  
  // Rewarded finders get +100 Coins instantly
  userPoints += 100;

  return res.json({
    success: true,
    item: newItem,
    newPoints: userPoints,
    message: "분실물이 스마트 Hub에 안전하게 등록되었으며, 습득 포상금 +100포인트가 즉시 적립되었습니다."
  });
});

// Get user state information (points/access usage)
app.get("/api/user/profile", (req, res) => {
  return res.json({
    success: true,
    userId: "oss0001",
    points: userPoints,
    accessCount: todayAccessCount,
    maxAccess: 3
  });
});

// Update profile points
app.post("/api/user/points/adjust", (req, res) => {
  const { amount } = req.body;
  if (amount !== undefined) {
    userPoints += Number(amount);
  }
  return res.json({ success: true, points: userPoints });
});

// Make claim reservation & issue OTP (F-005, F-006)
app.post("/api/items/reserve", (req, res) => {
  const { itemId } = req.body;
  const item = lostItems.find((i) => i.id === itemId);

  if (!item) {
    return res.status(404).json({ error: "Item not found" });
  }

  if (item.status !== "available") {
    return res.status(400).json({ error: "Item is already reserved or claimed" });
  }

  if (todayAccessCount >= 3) {
    return res.status(400).json({ error: "오늘 일일 Hub 수령 횟수 제한(3회)를 임시 초과했습니다." });
  }

  // Generate random 6 digit OTP Code
  const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
  item.status = "reserved";
  item.otpCode = otpCode;
  item.reservedBy = "oss0001";

  return res.json({
    success: true,
    item,
    otpCode,
    message: "OTP 수령코드가 발급되었습니다. 5분 안에 사물함 패널에 입력해주세요."
  });
});

// Complete claim receipt with digital signature (F-007)
app.post("/api/items/claim-complete", (req, res) => {
  const { itemId, signatureDataUrl, byAd } = req.body;
  const item = lostItems.find((i) => i.id === itemId);

  if (!item) {
    return res.status(404).json({ error: "Item not found" });
  }

  // Deduct points unless bypassed via AD sponsor
  if (!byAd) {
    if (userPoints < item.pointsNeeded) {
      return res.status(400).json({ error: "포인트가 부족하여 수령이 거부되었습니다. 광고 시청 완료 후 무료 수령을 선택해 보세요." });
    }
    userPoints -= item.pointsNeeded;
  }

  item.status = "claimed";
  todayAccessCount++;

  // Create receipt log
  const newLogId = "OSS-LOG-" + Math.floor(1000 + Math.random() * 9000);
  const newLog: ReceiptLog = {
    id: newLogId,
    userId: "oss0001",
    completionTime: new Date().toISOString().replace('T', ' ').substring(0, 16),
    hubLocation: item.hub,
    itemName: item.name,
    secLogId: Math.floor(1000 + Math.random() * 9000).toString() + "-X",
    signatureDataUrl: signatureDataUrl || "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAABQCAYAAACObEfFAAAAcElEQVR42u3QIQAAMAzAsOf7N66H9A0hIDGZqFqgGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgaqBqoGqgOdwK/oA6V/H6oGAAAAABJRU5ErkJggg=="
  };

  receiptLogs.unshift(newLog);

  return res.json({
    success: true,
    log: newLog,
    newPoints: userPoints,
    item,
    message: "물품 수령이 성공적으로 승인되었습니다. 디지털 보안로그 원장이 발행되었습니다."
  });
});

// Fetch signature database logs (Screen 1)
app.get("/api/logs", (req, res) => {
  return res.json({ success: true, logs: receiptLogs });
});

// Intelligent AI Chatbot consultation helper
app.post("/api/chat", async (req, res) => {
  const { message } = req.body;
  if (!message) {
    return res.status(400).json({ error: "Missing query message" });
  }

  // Support smart lost item recommendations dynamically matching user statement
  const lowerQuery = message.toLowerCase();
  let matches = lostItems.filter((item) => {
    return item.name.toLowerCase().includes(lowerQuery) || 
           item.category.toLowerCase().includes(lowerQuery) || 
           item.tags.some(t => t.toLowerCase().includes(lowerQuery));
  });

  const replyPrefix = ai ? "Gemini Matching System Alert: " : "";
  let botReply = "";

  if (matches.length > 0) {
    botReply = `검색하신 징후에 부합하는 분실물이 현재 스마트 Hub에 보관 중입니다. 대표적으로 **${matches[0].name}**(${matches[0].hub} 보관)을 확인해 보세요. 모르는 사람과 따로 통화하거나 약 일정을 조율할 필요 없이, OTP 버튼을 눌러 지정 Locker에서 비대면 즉시 수령할 수 있어요!`;
  } else if (lowerQuery.includes("에타") || lowerQuery.includes("에브리타임")) {
    botReply = "에타나 에브리타임 게시판처럼 불특정 다수가 보는 곳에 개인정보나 연락처를 남기지 마세요! LinkLocker를 통해 학내 이메일 인증된 학생끼리 비대면 스마트 사물함으로 연동되므로 안전하게 도난 위험 없이 되찾으실 수 있습니다.";
  } else if (lowerQuery.includes("코인") || lowerQuery.includes("포인트") || lowerQuery.includes("돈")) {
    botReply = "LinkLocker는 양측 모두 윈윈하는 게이미피케이션 가치를 추구합니다. 습득자는 분실물을 Hub에 넣어 기탁하면 +100포인트를 적립 받아 카페 제휴 할인 등으로 교환할 수 있고, 분실자는 물건 수령 시 포인트를 차감하거나, 혹시 포인트가 부족하다면 15초 짧은 광고 시청으로 무료 승인을 받을 수도 있어요!";
  } else {
    botReply = `안녕하세요! LinkLocker 안내 도우미봇입니다. 현재 캠퍼스 내에 학술정보관, 학생회관, 제1공학관 등에 스마트 Hub가 설치되어 운용 중입니다. '에어팟', '지갑', '교과서' 등 키워드를 작성해 주시면 실시간 보관 기록을 추적하여 안전히 비대면 OTP 발급을 도울게요.`;
  }

  return res.json({
    success: true,
    reply: replyPrefix + botReply,
    matchedItems: matches
  });
});

// Startup handling
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LinkLocker server running on http://localhost:${PORT}`);
  });
}

startServer();
