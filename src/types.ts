export interface LostItem {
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

export interface ReceiptLog {
  id: string;
  userId: string;
  completionTime: string;
  hubLocation: string;
  itemName: string;
  secLogId: string;
  signatureDataUrl?: string;
}

export interface Profile {
  userId: string;
  points: number;
  accessCount: number;
  maxAccess: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
}
