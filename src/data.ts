export interface CampusHub {
  id: string;
  name: string;
  locationDescription: string;
  xPercent: number; // For plotting on our SVG campus blueprint map
  yPercent: number; 
  status: string;
  itemCount: number;
}

export const CAMPUS_HUBS: CampusHub[] = [
  {
    id: "HUB-01",
    name: "학생회관 Hub",
    locationDescription: "학생회관 1층 은행 ATM 부스 옆",
    xPercent: 30,
    yPercent: 65,
    status: "정상 운영 중",
    itemCount: 2
  },
  {
    id: "HUB-02",
    name: "제1공학관 Hub",
    locationDescription: "제1공학관 1층 중앙 로비 엘리베이터 앞",
    xPercent: 75,
    yPercent: 40,
    status: "정상 운영 중",
    itemCount: 1
  },
  {
    id: "HUB-03",
    name: "학술정보관 Hub",
    locationDescription: "학술정보관 1층 스마트 가이드 키오스크 옆",
    xPercent: 55,
    yPercent: 25,
    status: "정상 운영 중",
    itemCount: 1
  },
  {
    id: "HUB-04",
    name: "정문 Hub",
    locationDescription: "정문 버스 정류장 셔틀버스 사무소 옆",
    xPercent: 15,
    yPercent: 90,
    status: "정상 운영 중",
    itemCount: 0
  }
];

export const CATEGORY_FILTERS = [
  "최신순",
  "전자기기",
  "지갑",
  "교재",
  "키링",
  "기타"
];

export const REF_CHAT_PRESETS = [
  "에어팟 보관 유무 확인해줘",
  "몽블랑 지갑 비밀번호 발급 조건",
  "습득자 코인 보상 한도가 어떻게 되나요?",
  "에타 파편화 문제 해결 원리가 무엇인가요?"
];
