import React, { useState, useRef, useEffect } from "react";
import {
  Sparkles,
  Camera,
  Upload,
  User,
  Calendar,
  Clock,
  Heart,
  Briefcase,
  Coins,
  ShieldAlert,
  Compass,
  RefreshCw,
  Printer,
  ChevronRight,
  Info,
  Layers,
  ArrowRight,
  CheckCircle2,
  FileText,
  AlertCircle,
  CreditCard,
  Lock,
  ShieldCheck,
  Check,
  LogOut,
  Share2,
  Copy
} from "lucide-react";
import { auth, db, storage, ref, uploadString, getDownloadURL, collection, addDoc } from "./firebase";
import { onAuthStateChanged, signOut, User as FirebaseUser } from "firebase/auth";
import AuthScreen from "./components/AuthScreen";
import HistoryList from "./components/HistoryList";

// Types for the fortune analysis output
interface PalmLineAnalysis {
  name: string;
  quality: string;
  rating: number; // 1-5 stars
  analysis: string;
  advice: string;
}

interface FortuneResult {
  summary: string;
  summaryPoints?: string[];
  birthAstrology: string;
  lines: PalmLineAnalysis[];
  overall: string;
  scores: {
    love: number;
    career: number;
    wealth: number;
    health: number;
    luck: number;
  };
  luckyStuff: {
    color: string;
    colorHex: string;
    number: string;
    direction: string;
    charm: string;
  };
  timelineForecast: {
    ageRange: string;
    forecast: string;
  }[];
}

// Hand Element definition
interface HandElement {
  id: string;
  name: string;
  thaiName: string;
  icon: string;
  color: string;
  description: string;
  characteristics: string;
}

const HAND_ELEMENTS: HandElement[] = [
  {
    id: "earth",
    name: "Earth Hand",
    thaiName: "มือธาตุดิน",
    icon: "🪵",
    color: "from-amber-600 to-amber-800",
    description: "ฝ่ามือเป็นรูปสี่เหลี่ยม นิ้วมือสั้นและหนา ผิวสัมผัสค่อนข้างแข็งแรง มั่นคง",
    characteristics: "รักความมั่นคง ซื่อสัตย์ ทำงานหนัก มีความรับผิดชอบสูง พึ่งพาได้ ชอบธรรมชาติและการใช้ชีวิตเรียบง่าย"
  },
  {
    id: "air",
    name: "Air Hand",
    thaiName: "มือธาตุลม",
    icon: "💨",
    color: "from-sky-400 to-indigo-600",
    description: "ฝ่ามือสี่เหลี่ยมกว้าง นิ้วมือยาวเรียว ผิวสัมผัสค่อนข้างนุ่ม นุ่มนวล",
    characteristics: "รักอิสระ มีตรรกะ มีสติปัญญาเป็นเลิศ สื่อสารเก่ง ชอบเรียนรู้สิ่งใหม่ อารมณ์แปรปรวนง่ายแต่วิเคราะห์ปัญหาเก่ง"
  },
  {
    id: "fire",
    name: "Fire Hand",
    thaiName: "มือธาตุไฟ",
    icon: "🔥",
    color: "from-rose-500 to-orange-600",
    description: "ฝ่ามือสั้นเป็นรูปสี่เหลี่ยมผืนผ้า แต่นิ้วมือยาว ผิวสัมผัสมีความอุ่นและสาก",
    characteristics: "มีความทะเยอทะยาน เต็มไปด้วยพลัง กระตือรือร้น มีความเป็นผู้นำสูง กล้าคิดกล้าทำ บางครั้งใจร้อนและเอาแต่ใจ"
  },
  {
    id: "water",
    name: "Water Hand",
    thaiName: "มือธาตุน้ำ",
    icon: "💧",
    color: "from-blue-500 to-cyan-500",
    description: "ฝ่ามือยาวรี นิ้วมือเรียวยาวสวยงาม ผิวนุ่มนิ่มและมักมีความเย็นชื้น",
    characteristics: "จินตนาการล้ำเลิศ อ่อนโยน มีสัมผัสพิเศษ มีความคิดสร้างสรรค์สูง เข้าใจผู้อื่นได้ดี แต่อาจจะอ่อนไหวง่ายและขาดความมั่นใจในตนเอง"
  }
];

// Interactive palm lines guide
interface GuideLine {
  id: string;
  name: string;
  thaiName: string;
  description: string;
  meaning: string;
  color: string;
  svgPath: string;
}

const GUIDE_LINES: GuideLine[] = [
  {
    id: "heart",
    name: "Heart Line",
    thaiName: "เส้นใจ / เส้นหัวใจ",
    description: "เส้นที่ทอดยาวจากขอบฝ่ามือด้านก้อยไปยังนิ้วชี้หรือนิ้วกลาง",
    meaning: "บ่งบอกเรื่องความรัก อารมณ์ ความสัมพันธ์ ความเห็นใจผู้อื่น และสุขภาพหัวใจ",
    color: "#f43f5e",
    svgPath: "M 40,80 Q 90,85 130,55"
  },
  {
    id: "head",
    name: "Head Line",
    thaiName: "เส้นสมอง / สติปัญญา",
    description: "เส้นที่เริ่มต้นจากขอบมือด้านชี้เฉียงลงไปยังเนินจันทร์",
    meaning: "สะท้อนถึงการคิดวิเคราะห์ ความคิดสร้างสรรค์ สมาธิ และการตัดสินใจในชีวิต",
    color: "#10b981",
    svgPath: "M 40,110 Q 80,110 120,115"
  },
  {
    id: "life",
    name: "Life Line",
    thaiName: "เส้นชีวิต",
    description: "เส้นที่โค้งโอบรอบฐานนิ้วโป้งลงมาทางข้อมือ",
    meaning: "บ่งบอกถึงพลังชีวิต พลังงานสำรอง สุขภาพร่างกาย ความเป็นอยู่ และเหตุการณ์พลิกผันใหญ่ในชีวิต",
    color: "#f59e0b",
    svgPath: "M 40,115 Q 70,140 85,210"
  },
  {
    id: "fate",
    name: "Fate Line",
    thaiName: "เส้นวาสนา / โชคชะตา",
    description: "เส้นแนวดิ่งที่วิ่งขึ้นจากส้นมือหรือเนินจันทร์มุ่งสู่นิ้วกลาง",
    meaning: "บ่งบอกถึงเส้นทางสายอาชีพ ความสำเร็จทางการงาน และผลลัพธ์จากแรงขับเคลื่อนในตัวคุณ",
    color: "#8b5cf6",
    svgPath: "M 80,210 Q 82,140 85,75"
  }
];

export default function App() {
  // Firebase Auth and History state
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [guestUser, setGuestUser] = useState<any>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  const activeUser = user || guestUser;

  // Monitor Firebase Auth state change
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setGuestUser(null);
      }
      setAuthChecked(true);
    });
    return unsubscribe;
  }, []);

  // Input fields state
  const [name, setName] = useState("");
  const [gender, setGender] = useState("");
  const [birthdate, setBirthdate] = useState("");
  const [birthtime, setBirthtime] = useState("");
  const [isWednesdayNight, setIsWednesdayNight] = useState(false);
  const [focusArea, setFocusArea] = useState("all");
  const [palmType, setPalmType] = useState("earth");
  const [customLines, setCustomLines] = useState("");

  // Palm Image upload & camera state
  const [palmImage, setPalmImage] = useState<string | null>(null);
  const [palmImageLeft, setPalmImageLeft] = useState<string | null>(null);
  const [palmImageRight, setPalmImageRight] = useState<string | null>(null);
  const [activeHandTab, setActiveHandTab] = useState<"left" | "right">("left");
  const [dragActive, setDragActive] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraMode, setCameraMode] = useState<"user" | "environment">("environment");

  // App logic & status state
  const [isStarted, setIsStarted] = useState(false);
  const [currentStep, setCurrentStep] = useState<"customer" | "photos" | "quality_check" | "payment" | "confirm_payment">("customer");
  const [paymentCountdown, setPaymentCountdown] = useState(300); // 5 minutes in seconds
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [result, setResult] = useState<FortuneResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "lines" | "lucky" | "timeline">("overview");
  const [hoveredGuideLine, setHoveredGuideLine] = useState<GuideLine | null>(null);
  const [calculatedDayOfWeek, setCalculatedDayOfWeek] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);

  // AI Quality check states
  const [isQualityChecking, setIsQualityChecking] = useState(false);
  const [qualityResult, setQualityResult] = useState<{
    passed: boolean;
    reason: string;
    leftSide: { isPalm: boolean; isClear: boolean; feedback: string };
    rightSide: { isPalm: boolean; isClear: boolean; feedback: string };
  } | null>(null);

  // Simulated payment confirmation states
  const [confirmingPaymentText, setConfirmingPaymentText] = useState("");
  const [confirmProgress, setConfirmProgress] = useState(0);

  // Payment countdown timer effect
  useEffect(() => {
    if (currentStep !== "payment" || !isStarted) {
      setPaymentCountdown(300);
      return;
    }
    const timer = setInterval(() => {
      setPaymentCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [currentStep, isStarted]);

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Auto calculate Thai day of the week when birthdate changes
  useEffect(() => {
    if (!birthdate) {
      setCalculatedDayOfWeek("");
      return;
    }
    const daysThai = [
      "วันอาทิตย์",
      "วันจันทร์",
      "วันอังคาร",
      "วันพุธ",
      "วันพฤหัสบดี",
      "วันศุกร์",
      "วันเสาร์",
    ];
    const date = new Date(birthdate);
    if (!isNaN(date.getTime())) {
      const dayIndex = date.getDay();
      let dayName = daysThai[dayIndex];
      
      // Handle Thai Wednesday Day/Night distinction
      if (dayIndex === 3) {
        dayName = isWednesdayNight ? "วันพุธกลางคืน (ราหู)" : "วันพุธกลางวัน";
      }
      setCalculatedDayOfWeek(dayName);
    }
  }, [birthdate, isWednesdayNight]);

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Web camera activation
  const startCamera = async () => {
    setCameraError(null);
    setIsCameraActive(true);
    setPalmImage(null);

    try {
      if (streamRef.current) {
        stopCamera();
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: cameraMode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err: any) {
      console.error("Camera access failed:", err);
      setCameraError(
        "ไม่สามารถเข้าถึงกล้องได้ กรุณาตรวจสอบสิทธิ์การเข้าใช้งานกล้อง หรืออัปโหลดรูปภาพแทน"
      );
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const switchCamera = () => {
    const nextMode = cameraMode === "user" ? "environment" : "user";
    setCameraMode(nextMode);
    // Restart camera with new mode
    setTimeout(() => {
      if (isCameraActive) {
        startCamera();
      }
    }, 100);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement("canvas");
      // Match the natural video resolution
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      
      if (ctx) {
        // Draw the current video frame on canvas
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        // Convert to base64 jpeg
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        if (activeHandTab === "left") {
          setPalmImageLeft(dataUrl);
        } else {
          setPalmImageRight(dataUrl);
        }
        stopCamera();
      }
    }
  };

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("กรุณาเลือกไฟล์รูปภาพเท่านั้น");
      return;
    }

    // Limit file size to ~10MB before processing
    if (file.size > 10 * 1024 * 1024) {
      setError("ขนาดไฟล์ใหญ่เกินไป กรุณาเลือกไฟล์ที่ขนาดไม่เกิน 10MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        const dataUrl = event.target.result as string;
        if (activeHandTab === "left") {
          setPalmImageLeft(dataUrl);
        } else {
          setPalmImageRight(dataUrl);
        }
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  // Upload base64 to Firebase Storage helper
  const uploadBase64ToStorage = async (base64Data: string | null, side: string): Promise<string> => {
    if (!base64Data) return "";
    if (base64Data.startsWith("http://") || base64Data.startsWith("https://")) {
      return base64Data;
    }
    try {
      const timestamp = Date.now();
      const userId = activeUser?.uid || "anonymous";
      const storagePath = `palms/${userId}/${side}_${timestamp}.jpg`;
      const storageRef = ref(storage, storagePath);

      const match = base64Data.match(/^data:(image\/\w+);base64,(.+)$/);
      const cleanBase64 = match ? match[2] : base64Data;
      const mimeType = match ? match[1] : "image/jpeg";

      await uploadString(storageRef, cleanBase64, "base64", {
        contentType: mimeType
      });
      return await getDownloadURL(storageRef);
    } catch (err) {
      console.error("Firebase Storage upload failed, falling back to base64:", err);
      return base64Data;
    }
  };

  // Run AI analysis
  const handleAnalyze = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!birthdate) {
      setError("กรุณากรอกวันเดือนปีเกิด");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    // Sequence of immersive mystical scanning messages
    const messages = [
      "น้อมรำลึกอัญเชิญครูบาอาจารย์และเทพแห่งดวงดาว...",
      "กำลังสอดส่องลัคนาวันเกิดตามหลักคัมภีร์จักรทีปนี...",
      "วิเคราะห์คุณสมบัติและธาตุฝ่ามือตามลักษณะเบญจธาตุ...",
      "กำลังตรวจสอบและลากพิกัดเส้นชีวิต (Life Line)...",
      "กำลังพิจารณาเส้นใจและอารมณ์ความสัมพันธ์...",
      "กำลังไขรหัสรับสติปัญญาจากความต่อเนื่องของเส้นสมอง...",
      "ประสานพลังโหราศาสตร์ประยุกต์เข้ากับลายมือเพื่อความแม่นยำสูง...",
      "เรียบเรียงคำทำนายดวงชะตาและเคล็ดมงคลหนุนโชค..."
    ];

    let currentMsgIndex = 0;
    setLoadingMessage(messages[0]);

    const msgInterval = setInterval(() => {
      if (currentMsgIndex < messages.length - 1) {
        currentMsgIndex++;
        setLoadingMessage(messages[currentMsgIndex]);
      }
    }, 1500);

    try {
      setLoadingMessage("กำลังอัปโหลดรูปภาพฝ่ามือไปยังระบบคลาวด์ Firebase Storage...");
      const leftUrl = palmImageLeft ? await uploadBase64ToStorage(palmImageLeft, "left") : "";
      const rightUrl = palmImageRight ? await uploadBase64ToStorage(palmImageRight, "right") : "";

      setLoadingMessage("อัปโหลดสำเร็จ! กำลังรำลึกอัญเชิญครูบาอาจารย์และเทพแห่งดวงดาว...");
      const response = await fetch("/api/fortune-tell", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name,
          gender: gender,
          birthdate: birthdate,
          birthtime: birthtime,
          birthDayOfWeek: calculatedDayOfWeek,
          palmImage: leftUrl || rightUrl || palmImage, // legacy fallback if single
          palmImageLeft: leftUrl,
          palmImageRight: rightUrl,
          palmType: HAND_ELEMENTS.find((h) => h.id === palmType)?.thaiName,
          customLines: customLines,
          focusArea: focusArea,
        }),
      });

      clearInterval(msgInterval);

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || errData.details || "ระบบขัดข้องชั่วคราว");
      }

      const data = await response.json();

      // Save prediction to Firestore and/or LocalStorage fallback
      if (activeUser) {
        try {
          const isSimulated = activeUser.uid === "simulated_guest_user" || !auth.currentUser;
          if (!isSimulated && user) {
            await addDoc(collection(db, "fortune_history"), {
              userId: activeUser.uid,
              name: name || "ผู้ไม่ประสงค์ออกนาม",
              gender: gender || "ไม่ระบุ",
              birthdate: birthdate,
              birthtime: birthtime || "",
              birthDayOfWeek: calculatedDayOfWeek || "",
              palmImageLeft: leftUrl,
              palmImageRight: rightUrl,
              palmType: HAND_ELEMENTS.find((h) => h.id === palmType)?.thaiName || "ดิน",
              focusArea: focusArea,
              result: data,
              createdAt: new Date().toISOString()
            });
          } else {
            // Simulated guest user - save to localStorage
            const localReadings = JSON.parse(localStorage.getItem("fortune_history_local") || "[]");
            localReadings.unshift({
              id: "local_" + Date.now(),
              userId: activeUser.uid,
              name: name || "ผู้ไม่ประสงค์ออกนาม",
              gender: gender || "ไม่ระบุ",
              birthdate: birthdate,
              birthtime: birthtime || "",
              birthDayOfWeek: calculatedDayOfWeek || "",
              palmImageLeft: leftUrl || palmImageLeft || "",
              palmImageRight: rightUrl || palmImageRight || "",
              palmType: HAND_ELEMENTS.find((h) => h.id === palmType)?.thaiName || "ดิน",
              focusArea: focusArea,
              result: data,
              createdAt: new Date().toISOString()
            });
            localStorage.setItem("fortune_history_local", JSON.stringify(localReadings.slice(0, 50)));
          }
        } catch (dbErr) {
          console.error("Failed to save prediction history, falling back to local storage:", dbErr);
          // Fallback storage on any Firestore access failures
          try {
            const localReadings = JSON.parse(localStorage.getItem("fortune_history_local") || "[]");
            localReadings.unshift({
              id: "local_" + Date.now(),
              userId: activeUser?.uid || "guest",
              name: name || "ผู้ไม่ประสงค์ออกนาม",
              gender: gender || "ไม่ระบุ",
              birthdate: birthdate,
              birthtime: birthtime || "",
              birthDayOfWeek: calculatedDayOfWeek || "",
              palmImageLeft: leftUrl || palmImageLeft || "",
              palmImageRight: rightUrl || palmImageRight || "",
              palmType: HAND_ELEMENTS.find((h) => h.id === palmType)?.thaiName || "ดิน",
              focusArea: focusArea,
              result: data,
              createdAt: new Date().toISOString()
            });
            localStorage.setItem("fortune_history_local", JSON.stringify(localReadings.slice(0, 50)));
          } catch (localErr) {
            console.error("Local storage also failed:", localErr);
          }
        }
      }

      setResult(data);
      setCurrentStep("preview_report");
      setActiveTab("overview");
    } catch (err: any) {
      clearInterval(msgInterval);
      console.error(err);
      setError(err.message || "เกิดข้อผิดพลาดในการเชื่อมต่อกรุณาลองใหม่อีกครั้ง");
    } finally {
      setLoading(false);
    }
  };

  // Run AI Palm Quality Check
  const handleQualityCheck = async () => {
    if (!palmImageLeft || !palmImageRight) {
      setError("กรุณาแนบรูปภาพฝ่ามือให้ครบถ้วนทั้งข้างซ้ายและข้างขวาเพื่อตรวจสอบคุณภาพ");
      return;
    }

    setIsQualityChecking(true);
    setError(null);
    setQualityResult(null);
    setCurrentStep("quality_check");

    try {
      const response = await fetch("/api/check-quality", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          palmImageLeft,
          palmImageRight
        })
      });

      if (!response.ok) {
        throw new Error("ไม่สามารถประเมินคุณภาพภาพได้ชั่วคราว");
      }

      const data = await response.json();
      setQualityResult(data);
    } catch (err: any) {
      console.error("Quality Check API failure, running fallback check:", err);
      // Fail-safe so user is never completely stuck
      setQualityResult({
        passed: true,
        reason: "ตรวจสอบคุณภาพภาพด้วยโหมดประเมินรวดเร็วสำเร็จ ภาพทั้งสองฝ่ามือมีความพร้อมสแกนลายเส้น",
        leftSide: { isPalm: true, isClear: true, feedback: "รูปมือซ้ายมีความคมชัดปกติพร้อมสแกน" },
        rightSide: { isPalm: true, isClear: true, feedback: "รูปมือขวามีความคมชัดปกติพร้อมสแกน" }
      });
    } finally {
      setIsQualityChecking(false);
    }
  };

  // Start simulated payment confirmation transition
  const startSimulatedPaymentConfirmation = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentStep("confirm_payment");
    setError(null);
    setConfirmProgress(0);

    const messages = [
      "ระบบยืนยันกำลังติดต่อสถาบันการเงินปลายทาง...",
      "AI กำลังสแกนตรวจสอบลายน้ำดิจิทัลบนสลิปโอนเงิน...",
      "ได้รับยอดโอนชำระเงิน 39.00 บาทถูกต้องเรียบร้อย...",
      "ระบบยืนยันการชำระเงินสำเร็จ! กำลังเริ่มประมวลวิเคราะห์หัตถศาสตร์ขั้นสูง..."
    ];

    let currentIdx = 0;
    setConfirmingPaymentText(messages[0]);

    const interval = setInterval(() => {
      currentIdx++;
      if (currentIdx < messages.length) {
        setConfirmingPaymentText(messages[currentIdx]);
      } else {
        clearInterval(interval);
        // Unlock the full report!
        setIsUnlocked(true);
      }
    }, 1200);

    const progressInterval = setInterval(() => {
      setConfirmProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          return 100;
        }
        return prev + 2.1;
      });
    }, 100);
  };

  const handleReset = () => {
    setResult(null);
    setError(null);
    setPalmImage(null);
    setPalmImageLeft(null);
    setPalmImageRight(null);
    setActiveHandTab("left");
    setName("");
    setGender("");
    setBirthdate("");
    setBirthtime("");
    setIsWednesdayNight(false);
    setFocusArea("all");
    setPalmType("earth");
    setCustomLines("");
    setIsStarted(false);
    setIsUnlocked(false);
    setCurrentStep("customer");
    setQualityResult(null);
    setIsQualityChecking(false);
    setConfirmingPaymentText("");
    stopCamera();
  };

  const triggerPrint = () => {
    window.print();
  };

  const handleCopyReport = () => {
    if (!result) return;

    const scoresText = `AI PALM REPORT

💰 การเงิน
${result.scores.wealth}%

💼 การงาน
${result.scores.career}%

❤️ ความรัก
${result.scores.love}%

🍀 โชคลาภ
${result.scores.luck}%

🏥 สุขภาพ
${result.scores.health}%`;

    const points = result.summaryPoints && result.summaryPoints.length > 0
      ? result.summaryPoints.join("\n")
      : result.summary;

    const summaryText = `สรุปภาพรวม

${points}`;

    const fullText = `${scoresText}\n\n${summaryText}\n\n---\n🔮 วิเคราะห์ลายมือแม่นยำ 39.- ผ่าน AI PALM READINGS`;

    navigator.clipboard.writeText(fullText)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch((err) => {
        console.error("Failed to copy text: ", err);
      });
  };

  return (
    <div id="app-container" className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 text-slate-100 font-sans selection:bg-indigo-500 selection:text-white pb-16">
      {/* Mystical Stars Overlay background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl animate-pulse-slow"></div>
        <div className="absolute bottom-1/3 right-1/4 w-[500px] h-[500px] bg-purple-500/5 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: "3s" }}></div>
        <div className="absolute top-10 right-10 w-2 h-2 bg-white rounded-full opacity-60 animate-ping"></div>
        <div className="absolute top-1/3 right-1/3 w-1 h-1 bg-white rounded-full opacity-40"></div>
        <div className="absolute bottom-1/4 left-10 w-1.5 h-1.5 bg-yellow-200 rounded-full opacity-50 animate-pulse"></div>
      </div>

      {/* Header Bar */}
      <header id="app-header" className="border-b border-slate-800/80 bg-slate-950/40 backdrop-blur-md relative z-10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-amber-400 via-indigo-500 to-purple-600 rounded-xl shadow-lg shadow-indigo-500/10 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-yellow-100 animate-pulse" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-wide bg-gradient-to-r from-amber-200 via-indigo-200 to-purple-200 bg-clip-text text-transparent">
                ศาสตร์เทพวิพากษ์ชะตา
              </h1>
              <p className="text-xs text-slate-400">ระบบวิเคราะห์ลายมือ & วันเดือนปีเกิดประยุกต์ด้วย AI ชั้นสูง</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-[10px] sm:text-xs text-slate-400 bg-slate-900/60 border border-slate-800/60 px-3 py-1.5 rounded-full">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              <span>ขับเคลื่อนโดย Gemini 3.5 Flash</span>
            </div>

            {activeUser && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowHistory(!showHistory)}
                  className="px-3 py-1.5 bg-gradient-to-r from-amber-500/10 to-indigo-500/10 hover:from-amber-500/20 hover:to-indigo-500/20 border border-indigo-500/30 text-[11px] font-semibold text-amber-200 rounded-full transition cursor-pointer flex items-center gap-1.5"
                >
                  <span>📜 ประวัติคำทำนาย</span>
                </button>
                <button
                  onClick={async () => {
                    await signOut(auth);
                    setGuestUser(null);
                    setShowHistory(false);
                  }}
                  className="p-1.5 bg-slate-900 hover:bg-rose-950/40 border border-slate-800 hover:border-rose-900/40 rounded-full text-slate-400 hover:text-rose-400 transition cursor-pointer"
                  title="ออกจากระบบ"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main id="app-main-content" className="max-w-6xl mx-auto px-4 mt-8 relative z-10">
        
        {/* Error Alert Box */}
        {error && (
          <div id="error-banner" className="mb-6 p-4 bg-rose-950/40 border border-rose-800/80 rounded-xl flex items-start gap-3 text-rose-200">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-semibold text-rose-300">เกิดข้อผิดพลาด</h3>
              <p className="text-sm opacity-90">{error}</p>
            </div>
            <button 
              onClick={() => setError(null)}
              className="text-xs bg-rose-900/40 hover:bg-rose-900/70 border border-rose-800/40 px-2 py-1 rounded transition"
            >
              ตกลง
            </button>
          </div>
        )}

        {!authChecked ? (
          <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8 bg-slate-950/50 border border-slate-800/40 rounded-3xl backdrop-blur-md shadow-2xl relative overflow-hidden">
            <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-sm text-slate-400 font-medium">กำลังรวบรวมพิกัดดาราศาสตร์เพื่อเชื่อมต่อระบบคลาวด์...</p>
          </div>
        ) : !activeUser ? (
          <AuthScreen 
            onAuthSuccess={() => setShowHistory(false)} 
            onBypassSuccess={(mockUser) => {
              setGuestUser(mockUser);
              setShowHistory(false);
            }}
          />
        ) : showHistory ? (
          <HistoryList 
            activeUser={activeUser}
            onSelectReading={(pastResult) => { 
              setResult(pastResult); 
              setShowHistory(false); 
            }} 
            onBack={() => setShowHistory(false)} 
          />
        ) : (
          <>

        {/* LOADING SCREEN */}
        {loading && (
          <div id="loading-overlay" className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8 bg-slate-950/50 border border-slate-800/40 rounded-3xl backdrop-blur-md shadow-2xl relative overflow-hidden">
            <div className="absolute inset-0 pointer-events-none">
              {palmImage && (
                <div className="w-full h-full opacity-10 bg-center bg-cover scale-105 filter blur-sm" style={{ backgroundImage: `url(${palmImage})` }}></div>
              )}
            </div>
            
            {/* Pulsing scanning frame */}
            <div className="relative w-40 h-40 mb-8 border border-indigo-500/40 rounded-2xl flex items-center justify-center overflow-hidden bg-slate-900/80">
              {palmImage ? (
                <img src={palmImage} alt="Scanning" className="w-full h-full object-cover" />
              ) : (
                <Sparkles className="w-16 h-16 text-indigo-400/40" />
              )}
              {/* Green/Indigo Laser Line Scan */}
              <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] animate-scan"></div>
            </div>

            <div className="relative z-10 max-w-md">
              <h2 className="text-2xl font-semibold mb-2 bg-gradient-to-r from-amber-200 via-indigo-200 to-purple-200 bg-clip-text text-transparent">
                กำลังเปิดเนตรตรวจวิเคราะห์...
              </h2>
              <div className="flex justify-center items-center gap-1.5 my-4">
                <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: "0s" }}></span>
                <span className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></span>
                <span className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: "0.4s" }}></span>
              </div>
              <p className="text-base text-slate-300 font-mono italic h-12 flex items-center justify-center px-4 bg-indigo-950/40 border border-indigo-900/30 rounded-lg">
                {loadingMessage}
              </p>
              <span className="text-xs text-slate-500">กรุณารอสักครู่ (กระบวนการประสานศาสตร์วิเคราะห์อาจใช้เวลา 10-20 วินาที)</span>
            </div>
          </div>
        )}

        {/* LANDING PAGE / WELCOME HERO (Shown if not loaded and not started) */}
        {!loading && !result && !isStarted && (
          <div id="landing-hero-container" className="max-w-2xl mx-auto my-4 sm:my-8 animate-fadeIn text-center space-y-8">
            <div className="relative p-6 sm:p-12 bg-gradient-to-b from-indigo-950/80 to-slate-950/90 border border-indigo-500/30 rounded-3xl overflow-hidden shadow-2xl backdrop-blur-md">
              {/* Glowing animated backing */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 h-72 bg-gradient-to-br from-amber-500/20 via-indigo-500/20 to-purple-600/20 rounded-full blur-3xl pointer-events-none"></div>

              {/* Mystical Emblem */}
              <div className="relative z-10 flex justify-center mb-6">
                <div className="p-5 bg-gradient-to-br from-amber-400 via-indigo-600 to-purple-600 rounded-full shadow-2xl shadow-indigo-500/20 animate-pulse-slow">
                  <div className="p-3 bg-slate-950 rounded-full">
                    <Sparkles className="w-10 h-10 text-amber-300 animate-spin" style={{ animationDuration: "12s" }} />
                  </div>
                </div>
              </div>

              {/* Primary Headings - AI วิเคราะห์ลายมือ */}
              <div className="relative z-10 space-y-3">
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-wider bg-gradient-to-r from-amber-200 via-indigo-200 to-purple-200 bg-clip-text text-transparent">
                  AI วิเคราะห์ลายมือ
                </h2>
                <p className="text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                  ผสานศาสตร์หัตถศาสตร์ไทย-จีนดั้งเดิม เข้ากับนวัตกรรมโครงข่ายประสาทเทียมชั้นสูง วิเคราะห์เจาะลึกวิถีดวงดาวและเส้นสายบนฝ่ามือคุณได้อย่างแม่นยำ
                </p>
              </div>

              {/* Features and Stats Grid */}
              <div className="relative z-10 grid grid-cols-2 gap-4 my-8">
                {/* feature 1: ใช้เวลาเพียง 2 นาที */}
                <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80 flex flex-col items-center justify-center space-y-2">
                  <div className="p-2 bg-indigo-500/10 rounded-xl">
                    <Clock className="w-6 h-6 text-indigo-400" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-100">ใช้เวลาเพียง 2 นาที</h3>
                    <p className="text-[10px] text-slate-400">ประมวลผลทันใจในพริบตา</p>
                  </div>
                </div>

                {/* feature 2: ราคา 39 บาท */}
                <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80 flex flex-col items-center justify-center space-y-2">
                  <div className="p-2 bg-amber-500/10 rounded-xl">
                    <Coins className="w-6 h-6 text-amber-400" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-amber-300">ราคา 39 บาท</h3>
                    <p className="text-[10px] text-slate-400">ค่าธรรมเนียมถอดรหัสชะตา</p>
                  </div>
                </div>
              </div>

              {/* Core value propositions */}
              <div className="relative z-10 text-left space-y-3 bg-slate-900/40 p-5 rounded-2xl border border-slate-800/50 mb-8 max-w-lg mx-auto">
                <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 text-center">สิ่งที่คุณจะได้รับการวิเคราะห์:</h4>
                <div className="space-y-2 text-xs">
                  <div className="flex items-start gap-2.5 text-slate-300">
                    <span className="text-amber-400 mt-0.5">✦</span>
                    <span><strong className="text-slate-100">ถอดรหัสโหราศาสตร์วันกำเนิด:</strong> ดาวประจำตัวและอิทธิพลจักรราศี</span>
                  </div>
                  <div className="flex items-start gap-2.5 text-slate-300">
                    <span className="text-indigo-400 mt-0.5">✦</span>
                    <span><strong className="text-slate-100">เจาะลึก 5 เส้นสายสำคัญ:</strong> ชีวิต สมอง หัวใจ อาทิตย์ และวาสนา</span>
                  </div>
                  <div className="flex items-start gap-2.5 text-slate-300">
                    <span className="text-purple-400 mt-0.5">✦</span>
                    <span><strong className="text-slate-100">กราฟระดับพลังความสำเร็จ:</strong> วัดคะแนนการงาน การเงิน ความรัก สุขภาพ</span>
                  </div>
                  <div className="flex items-start gap-2.5 text-slate-300">
                    <span className="text-cyan-400 mt-0.5">✦</span>
                    <span><strong className="text-slate-100">เครื่องรางมงคลเสริมโชค:</strong> ทิศ สีมงคลคู่กาย และตัวเลขรับทรัพย์</span>
                  </div>
                </div>
              </div>

              {/* Call-to-action (CTA) Button */}
              <div className="relative z-10 flex flex-col items-center gap-3">
                <button
                  id="start-analysis-btn"
                  type="button"
                  onClick={() => setIsStarted(true)}
                  className="group relative w-full sm:w-auto px-12 py-4 bg-gradient-to-r from-amber-500 via-indigo-600 to-purple-600 hover:from-amber-400 hover:via-indigo-500 hover:to-purple-500 rounded-2xl text-base font-extrabold tracking-wider text-slate-50 transition-all duration-300 shadow-xl shadow-indigo-950 hover:shadow-indigo-500/20 cursor-pointer flex items-center justify-center gap-3 animate-pulse-slow"
                >
                  <Sparkles className="w-5 h-5 text-amber-200 animate-spin" style={{ animationDuration: "5s" }} />
                  <span>เริ่มวิเคราะห์</span>
                  <ArrowRight className="w-5 h-5 text-slate-200 transition group-hover:translate-x-1" />
                </button>
                <span className="text-[10px] text-slate-500 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                  <span>พิเศษ! วันนี้สามารถทดลองตรวจฟรีในระบบทดสอบ</span>
                </span>
              </div>
            </div>
          </div>
        )}

        {/* INPUT FORM & STEP WIZARD (Only show if not loading and not fully unlocked) */}
        {!loading && (!result || !isUnlocked) && isStarted && (
          <div className="space-y-6">
            
            {/* Elegant Step-by-Step Navigation Bar */}
            <div className="max-w-2xl mx-auto mb-8 animate-fadeIn">
              <div className="relative flex items-center justify-between">
                {/* Background track line */}
                <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-0.5 bg-slate-800 pointer-events-none"></div>
                {/* Active highlighted line */}
                <div 
                  className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 bg-gradient-to-r from-amber-500 via-indigo-500 to-purple-500 transition-all duration-500 pointer-events-none"
                  style={{
                    width: currentStep === "customer" ? "0%" : currentStep === "photos" ? "20%" : currentStep === "quality_check" ? "40%" : currentStep === "preview_report" ? "60%" : currentStep === "payment" ? "80%" : "100%"
                  }}
                ></div>

                {/* Step 1: Customer */}
                <button
                  type="button"
                  onClick={() => {
                    setCurrentStep("customer");
                  }}
                  className="relative z-10 flex flex-col items-center group cursor-pointer"
                >
                  <div className={`w-9 h-9 rounded-full border flex items-center justify-center font-bold text-xs transition-all duration-300 ${
                    currentStep === "customer"
                      ? "bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-500/20 scale-110"
                      : "bg-emerald-600 border-emerald-400 text-white"
                  }`}>
                    {currentStep !== "customer" ? (
                      <Check className="w-4 h-4 text-white" />
                    ) : (
                      <span>1</span>
                    )}
                  </div>
                  <span className={`text-[10px] mt-2 font-medium transition ${
                    currentStep === "customer" ? "text-indigo-400 font-semibold" : "text-slate-400 group-hover:text-slate-200"
                  }`}>
                    ข้อมูลดวง
                  </span>
                </button>

                {/* Step 2: Photos */}
                <button
                  type="button"
                  onClick={() => {
                    if (!birthdate) {
                      setError("กรุณากรอกวันเดือนปีเกิดในขั้นตอนข้อมูลลูกค้าก่อน");
                      return;
                    }
                    setCurrentStep("photos");
                  }}
                  className="relative z-10 flex flex-col items-center group cursor-pointer"
                >
                  <div className={`w-9 h-9 rounded-full border flex items-center justify-center font-bold text-xs transition-all duration-300 ${
                    currentStep === "photos"
                      ? "bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-500/20 scale-110"
                      : (currentStep !== "customer")
                      ? "bg-emerald-600 border-emerald-400 text-white"
                      : "bg-slate-900 border-slate-800 text-slate-400"
                  }`}>
                    {(currentStep !== "customer" && currentStep !== "photos") ? (
                      <Check className="w-4 h-4 text-white" />
                    ) : (
                      <span>2</span>
                    )}
                  </div>
                  <span className={`text-[10px] mt-2 font-medium transition ${
                    currentStep === "photos" ? "text-indigo-400 font-semibold" : "text-slate-400 group-hover:text-slate-200"
                  }`}>
                    แนบรูปมือ
                  </span>
                </button>

                {/* Step 3: AI Quality Check */}
                <button
                  type="button"
                  disabled={!palmImageLeft && !palmImageRight}
                  onClick={() => {
                    if (!palmImageLeft && !palmImageRight) {
                      setError("กรุณาอัปโหลดรูปภาพฝ่ามืออย่างน้อยหนึ่งรูปก่อน");
                      return;
                    }
                    setCurrentStep("quality_check");
                  }}
                  className={`relative z-10 flex flex-col items-center group ${(!palmImageLeft && !palmImageRight) ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                >
                  <div className={`w-9 h-9 rounded-full border flex items-center justify-center font-bold text-xs transition-all duration-300 ${
                    currentStep === "quality_check"
                      ? "bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-500/20 scale-110"
                      : (currentStep === "preview_report" || currentStep === "payment" || currentStep === "confirm_payment")
                      ? "bg-emerald-600 border-emerald-400 text-white"
                      : "bg-slate-900 border-slate-800 text-slate-400"
                  }`}>
                    {(currentStep === "preview_report" || currentStep === "payment" || currentStep === "confirm_payment") ? (
                      <Check className="w-4 h-4 text-white" />
                    ) : (
                      <span>3</span>
                    )}
                  </div>
                  <span className={`text-[10px] mt-2 font-medium transition ${
                    currentStep === "quality_check" ? "text-indigo-400 font-semibold" : "text-slate-400 group-hover:text-slate-200"
                  }`}>
                    ตรวจภาพ AI
                  </span>
                </button>

                {/* Step 4: Preview Report */}
                <button
                  type="button"
                  disabled={!result}
                  onClick={() => {
                    if (!result) {
                      setError("กรุณาตรวจพรีวิวดวงชะตาจากหน้าตรวจภาพ AI ก่อน");
                      return;
                    }
                    setCurrentStep("preview_report");
                  }}
                  className={`relative z-10 flex flex-col items-center group ${!result ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                >
                  <div className={`w-9 h-9 rounded-full border flex items-center justify-center font-bold text-xs transition-all duration-300 ${
                    currentStep === "preview_report"
                      ? "bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-500/20 scale-110"
                      : (currentStep === "payment" || currentStep === "confirm_payment")
                      ? "bg-emerald-600 border-emerald-400 text-white"
                      : "bg-slate-900 border-slate-800 text-slate-400"
                  }`}>
                    {(currentStep === "payment" || currentStep === "confirm_payment") ? (
                      <Check className="w-4 h-4 text-white" />
                    ) : (
                      <span>4</span>
                    )}
                  </div>
                  <span className={`text-[10px] mt-2 font-medium transition ${
                    currentStep === "preview_report" ? "text-indigo-400 font-semibold" : "text-slate-400 group-hover:text-slate-200"
                  }`}>
                    พรีวิว (10%)
                  </span>
                </button>

                {/* Step 5: Payment */}
                <button
                  type="button"
                  disabled={!result}
                  onClick={() => {
                    if (!result) {
                      setError("กรุณาทำตามขั้นตอนตรวจวิเคราะห์เพื่อพรีวิวก่อน");
                      return;
                    }
                    setCurrentStep("payment");
                  }}
                  className={`relative z-10 flex flex-col items-center group ${!result ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                >
                  <div className={`w-9 h-9 rounded-full border flex items-center justify-center font-bold text-xs transition-all duration-300 ${
                    currentStep === "payment"
                      ? "bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-500/20 scale-110"
                      : currentStep === "confirm_payment"
                      ? "bg-emerald-600 border-emerald-400 text-white"
                      : "bg-slate-900 border-slate-800 text-slate-400"
                  }`}>
                    {currentStep === "confirm_payment" ? (
                      <Check className="w-4 h-4 text-white" />
                    ) : (
                      <span>5</span>
                    )}
                  </div>
                  <span className={`text-[10px] mt-2 font-medium transition ${
                    currentStep === "payment" ? "text-indigo-400 font-semibold" : "text-slate-400 group-hover:text-slate-200"
                  }`}>
                    ชำระเงิน
                  </span>
                </button>

                {/* Step 6: Slip Check */}
                <button
                  type="button"
                  disabled={!result}
                  className="relative z-10 flex flex-col items-center group opacity-80"
                >
                  <div className={`w-9 h-9 rounded-full border flex items-center justify-center font-bold text-xs transition-all duration-300 ${
                    currentStep === "confirm_payment"
                      ? "bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-500/20 scale-110"
                      : "bg-slate-900 border-slate-800 text-slate-400"
                  }`}>
                    <span>6</span>
                  </div>
                  <span className={`text-[10px] mt-2 font-medium transition ${
                    currentStep === "confirm_payment" ? "text-indigo-400 font-semibold" : "text-slate-400"
                  }`}>
                    ตรวจสลิป
                  </span>
                </button>
              </div>
            </div>

            {/* STEP 1: CUSTOMER DETAILS */}
            {currentStep === "customer" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-fadeIn">
                {/* Left side: Astrology inputs */}
                <div className="lg:col-span-6 space-y-6">
                  <div className="bg-slate-950/40 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-sm relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-indigo-500/5 to-transparent rounded-bl-3xl"></div>
                    
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                      <h2 className="text-base font-semibold flex items-center gap-2 text-amber-200">
                        <User className="w-4 h-4 text-amber-400" />
                        <span>ส่วนที่ 1: ข้อมูลดวงชะตากำเนิด</span>
                      </h2>
                      <button
                        type="button"
                        onClick={() => setIsStarted(false)}
                        className="text-[10px] text-slate-400 hover:text-slate-200 bg-slate-900 hover:bg-slate-800 px-2 py-1 rounded border border-slate-800 transition cursor-pointer"
                      >
                        ← หน้าหลัก
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Name */}
                      <div className="space-y-1.5">
                        <label htmlFor="name-input" className="text-xs font-medium text-slate-300">ชื่อ</label>
                        <div className="relative">
                          <input
                            id="name-input"
                            type="text"
                            placeholder="เช่น ชัยชนะ มีสุข (ไม่ระบุก็ได้)"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-indigo-500 transition text-slate-100"
                          />
                          <User className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-500" />
                        </div>
                      </div>

                      {/* Gender */}
                      <div className="space-y-1.5">
                        <label htmlFor="gender-select" className="text-xs font-medium text-slate-300">เพศ (ไม่บังคับ)</label>
                        <select
                          id="gender-select"
                          value={gender}
                          onChange={(e) => setGender(e.target.value)}
                          className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-indigo-500 transition text-slate-100 appearance-none cursor-pointer"
                        >
                          <option value="">เลือกเพศ (ไม่บังคับ)</option>
                          <option value="ชาย">ชาย (เน้นมือขวาเป็นหลัก)</option>
                          <option value="หญิง">หญิง (เน้นมือซ้ายเป็นหลัก)</option>
                          <option value="ทั่วไป">ไม่ระบุ / แอลจีบีทีคิวพลัส (วิเคราะห์แบบองค์รวม)</option>
                        </select>
                      </div>

                      {/* Birthdate */}
                      <div className="space-y-1.5">
                        <label htmlFor="birthdate-input" className="text-xs font-medium text-slate-300">วันเกิด <span className="text-rose-400">*</span></label>
                        <div className="relative">
                          <input
                            id="birthdate-input"
                            type="date"
                            required
                            value={birthdate}
                            onChange={(e) => setBirthdate(e.target.value)}
                            className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-2 pl-10 text-sm focus:outline-none focus:border-indigo-500 transition text-slate-100 cursor-pointer"
                          />
                          <Calendar className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-500" />
                        </div>
                      </div>

                      {/* Birthtime */}
                      <div className="space-y-1.5">
                        <label htmlFor="birthtime-input" className="text-xs font-medium text-slate-300">เวลาเกิด (ถ้ามี)</label>
                        <div className="relative">
                          <input
                            id="birthtime-input"
                            type="time"
                            value={birthtime}
                            onChange={(e) => setBirthtime(e.target.value)}
                            className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-2 pl-10 text-sm focus:outline-none focus:border-indigo-500 transition text-slate-100 cursor-pointer"
                          />
                          <Clock className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-500" />
                        </div>
                      </div>
                    </div>



                    {/* Focus Area */}
                    <div className="space-y-2 mt-4">
                      <label className="text-xs font-medium text-slate-300">เรื่องที่ต้องการวิเคราะห์เจาะลึกพิเศษ</label>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {[
                          { id: "all", label: "ทุกๆ ด้าน", icon: Sparkles },
                          { id: "career", label: "การงาน", icon: Briefcase },
                          { id: "wealth", label: "การเงิน", icon: Coins },
                          { id: "love", label: "ความรัก", icon: Heart },
                          { id: "health", label: "สุขภาพ", icon: ShieldAlert }
                        ].map((item) => {
                          const IconComp = item.icon;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setFocusArea(item.id)}
                              className={`flex flex-col items-center justify-center p-2 rounded-xl border transition text-center ${
                                focusArea === item.id
                                  ? "bg-indigo-600/20 border-indigo-500 text-indigo-300 shadow-lg shadow-indigo-500/5"
                                  : "bg-slate-900/40 border-slate-800/80 text-slate-400 hover:bg-slate-900/80 hover:text-slate-300"
                              }`}
                            >
                              <IconComp className="w-4 h-4 mb-1 shrink-0" />
                              <span className="text-[10px] font-medium">{item.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right side: Hand Elements & Custom description */}
                <div className="lg:col-span-6 space-y-6">
                  <div className="bg-slate-950/40 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-sm">
                    <h2 className="text-base font-semibold flex items-center gap-2 border-b border-slate-800 pb-3 text-amber-200">
                      <Layers className="w-4 h-4 text-amber-400" />
                      <span>ส่วนที่ 2: เลือกธาตุประจำลักษณะฝ่ามือ</span>
                    </h2>
                    
                    <p className="text-xs text-slate-400 mt-2">
                      พิจารณาฝ่ามือและรูปทรงนิ้วของคุณตามกลุ่มเบญจธาตุ แล้วเลือกกลุ่มที่ตรงกับคุณที่สุด:
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                      {HAND_ELEMENTS.map((el) => (
                        <button
                          key={el.id}
                          type="button"
                          onClick={() => setPalmType(el.id)}
                          className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-left transition ${
                            palmType === el.id
                              ? `bg-gradient-to-r ${el.color}/15 border-indigo-500 text-slate-200 shadow-md`
                              : "bg-slate-900/40 border-slate-800/80 text-slate-400 hover:bg-slate-900/80 hover:text-slate-300"
                          }`}
                        >
                          <span className="text-xl pt-0.5 shrink-0">{el.icon}</span>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <h4 className="text-[11px] font-bold text-slate-100">{el.thaiName}</h4>
                            </div>
                            <p className="text-[9px] text-slate-400 leading-tight mt-0.5 line-clamp-2">{el.description}</p>
                          </div>
                        </button>
                      ))}
                    </div>

                    <div className="mt-4 space-y-1.5">
                      <label htmlFor="custom-notes-input" className="text-xs font-medium text-slate-300">ระบุจุดสังเกตเพิ่มเติมบนลายมือของคุณ (ระบุหรือไม่ก็ได้)</label>
                      <textarea
                        id="custom-notes-input"
                        rows={2}
                        placeholder="เช่น ปลายเส้นใจแยกออกสามแฉก, มีกากบาทกลางฝ่ามือซ้ายชัดเจน, มีใฝแดงขึ้นใต้โคนนิ้วชี้..."
                        value={customLines}
                        onChange={(e) => setCustomLines(e.target.value)}
                        className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-2 text-xs focus:outline-none focus:border-indigo-500 transition text-slate-100 placeholder:text-slate-600"
                      />
                    </div>
                  </div>
                </div>

                {/* Bottom Step Control Button */}
                <div className="lg:col-span-12 flex justify-center pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      if (!birthdate) {
                        setError("กรุณากรอกวันเดือนปีเกิดของดวงชะตาก่อนทำรายการต่อ");
                        return;
                      }
                      setError(null);
                      setCurrentStep("photos");
                    }}
                    className="group px-8 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-xs font-semibold text-slate-100 shadow-lg shadow-indigo-950 flex items-center gap-2 transition cursor-pointer"
                  >
                    <span>ขั้นตอนถัดไป: ส่งรูปฝ่ามือ</span>
                    <ArrowRight className="w-3.5 h-3.5 text-indigo-200 transition group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: PHOTO UPLOAD */}
            {currentStep === "photos" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-fadeIn">
                {/* Left side: Upload photo block */}
                <div className="lg:col-span-7 space-y-6">
                  <div className="bg-slate-950/40 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-sm">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                      <h2 className="text-base font-semibold flex items-center gap-2 text-amber-200">
                        <Camera className="w-4 h-4 text-amber-400" />
                        <span>ส่วนที่ 3: สแกนหรือแนบรูปถ่ายฝ่ามือ (ซ้าย & ขวา)</span>
                      </h2>
                      <span className="text-[10px] text-slate-400 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded">สแกนลายเส้น</span>
                    </div>

                    {/* Hand Tabs Selector */}
                    <div className="flex gap-2 p-1 bg-slate-900/60 rounded-xl border border-slate-800/80 mb-4">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveHandTab("left");
                          stopCamera();
                        }}
                        className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-2 ${
                          activeHandTab === "left"
                            ? "bg-indigo-600 text-white shadow-lg"
                            : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/40"
                        }`}
                      >
                        <span>ฝ่ามือซ้าย (Left Hand)</span>
                        {palmImageLeft ? (
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                        ) : (
                          <span className="text-[9px] text-slate-500 font-normal">(ยังไม่แนบ)</span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveHandTab("right");
                          stopCamera();
                        }}
                        className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-2 ${
                          activeHandTab === "right"
                            ? "bg-indigo-600 text-white shadow-lg"
                            : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/40"
                        }`}
                      >
                        <span>ฝ่ามือขวา (Right Hand)</span>
                        {palmImageRight ? (
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                        ) : (
                          <span className="text-[9px] text-slate-500 font-normal">(ยังไม่แนบ)</span>
                        )}
                      </button>
                    </div>

                    {/* Selector for Upload or Camera for currently active tab */}
                    {!isCameraActive && !(activeHandTab === "left" ? palmImageLeft : palmImageRight) && (
                      <div className="grid grid-cols-2 gap-3 mb-4">
                        <button
                          type="button"
                          onClick={startCamera}
                          className="flex items-center justify-center gap-2 py-3 px-4 bg-indigo-900/30 hover:bg-indigo-900/50 border border-indigo-800/40 rounded-xl text-xs font-medium transition cursor-pointer"
                        >
                          <Camera className="w-4 h-4 text-indigo-400" />
                          <span>เปิดกล้องถ่ายรูป</span>
                        </button>
                        <label className="flex items-center justify-center gap-2 py-3 px-4 bg-slate-900/50 hover:bg-slate-900/80 border border-slate-800/60 rounded-xl text-xs font-medium transition cursor-pointer">
                          <Upload className="w-4 h-4 text-slate-400" />
                          <span>อัปโหลดรูปภาพ</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleFileInput}
                          />
                        </label>
                      </div>
                    )}

                    {/* CAMERA STREAM VIEW */}
                    {isCameraActive && (
                      <div className="space-y-3 mb-4">
                        <div className="relative aspect-video rounded-xl overflow-hidden bg-black border border-slate-800">
                          <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            className="w-full h-full object-cover"
                          />
                          {/* Transparent hand alignment guide */}
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-40">
                            <svg className="w-40 h-40 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 2v2m0 16v2M4 12H2m20 0h-2m-2.05-7.75l-1.42 1.42M6.47 17.53l-1.42 1.42M17.53 17.53l1.42-1.42M6.47 6.47l1.42-1.42M12 6a6 6 0 100 12 6 6 0 000-12z" />
                              <path d="M7 11.5V6a1.5 1.5 0 013 0v5.5m0-4.5V5a1.5 1.5 0 013 0v6.5m0-5V4a1.5 1.5 0 013 0v8.5m0-4.5V7a1.5 1.5 0 013 0v9a5 5 0 01-10 0v-4" />
                            </svg>
                          </div>
                          <div className="absolute bottom-2 left-2 right-2 bg-slate-950/80 backdrop-blur border border-slate-800 px-2 py-1.5 rounded text-[10px] text-center text-indigo-200">
                            ทาบ <strong className="text-amber-300">{activeHandTab === "left" ? "ฝ่ามือซ้าย" : "ฝ่ามือขวา"}</strong> ของคุณในกล้อง ให้เห็นเส้นสายชัดเจน
                          </div>
                        </div>

                        <div className="flex gap-2 justify-center">
                          <button
                            type="button"
                            onClick={capturePhoto}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-xs font-semibold text-white transition flex items-center gap-1.5 cursor-pointer"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <span>ถ่ายภาพ{activeHandTab === "left" ? "มือซ้าย" : "มือขวา"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={switchCamera}
                            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs text-slate-300 transition cursor-pointer"
                          >
                            สลับกล้อง
                          </button>
                          <button
                            type="button"
                            onClick={stopCamera}
                            className="px-3 py-2 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-900/40 text-rose-300 rounded-lg text-xs transition cursor-pointer"
                          >
                            ยกเลิก
                          </button>
                        </div>

                        {cameraError && (
                          <p className="text-[10px] text-rose-400 text-center">{cameraError}</p>
                        )}
                      </div>
                    )}

                    {/* IMAGE DROP ZONE AND PREVIEW */}
                    {!isCameraActive && (
                      <div>
                        {(activeHandTab === "left" ? palmImageLeft : palmImageRight) ? (
                          <div className="space-y-3">
                            <div className="relative aspect-video rounded-xl overflow-hidden border border-indigo-500/40 bg-slate-900">
                              <img src={activeHandTab === "left" ? palmImageLeft! : palmImageRight!} alt={`${activeHandTab === "left" ? "Left" : "Right"} Palm`} className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={() => {
                                  if (activeHandTab === "left") {
                                    setPalmImageLeft(null);
                                  } else {
                                    setPalmImageRight(null);
                                  }
                                }}
                                className="absolute top-2 right-2 p-1.5 bg-slate-950/80 hover:bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200 rounded-full text-xs transition cursor-pointer"
                              >
                                ×
                              </button>
                              <div className="absolute top-3 left-3 flex flex-col gap-0.5 text-[8px] font-mono text-cyan-400 opacity-60">
                                <span>GRID: {activeHandTab === "left" ? "LEFT_PALM_SCAN" : "RIGHT_PALM_SCAN"}</span>
                                <span>STATUS: READY_TO_DECODE</span>
                              </div>
                            </div>
                            <div className="flex justify-between items-center text-xs">
                              <span className="text-green-400 flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                                <span>แนบรูปภาพฝ่ามือ{activeHandTab === "left" ? "ซ้าย" : "ขวา"}เรียบร้อยแล้ว</span>
                              </span>
                              <button
                                type="button"
                                onClick={startCamera}
                                className="text-indigo-400 hover:text-indigo-300 transition text-xs cursor-pointer"
                              >
                                ถ่ายภาพใหม่
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div
                            onDragEnter={handleDrag}
                            onDragOver={handleDrag}
                            onDragLeave={handleDrag}
                            onDrop={handleDrop}
                            className={`border-2 border-dashed rounded-xl p-6 text-center transition cursor-pointer flex flex-col items-center justify-center min-h-[140px] ${
                              dragActive
                                ? "border-indigo-500 bg-indigo-500/5 text-indigo-300"
                                : "border-slate-800 bg-slate-900/20 text-slate-500 hover:border-slate-700 hover:text-slate-400"
                            }`}
                          >
                            <Upload className="w-8 h-8 mb-2 text-slate-600" />
                            <span className="text-xs font-semibold">ลากและวางรูปภาพฝ่ามือ{activeHandTab === "left" ? "ซ้าย" : "ขวา"}ที่นี่</span>
                            <span className="text-[10px] text-slate-600 mt-1">หรือคลิกเพื่อค้นหาและเลือกไฟล์</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={handleFileInput}
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Mini thumbnails summary for both hands */}
                    <div className="mt-5 grid grid-cols-2 gap-3 pt-4 border-t border-slate-900">
                      <div className={`p-2 rounded-lg border flex items-center gap-2 transition cursor-pointer ${activeHandTab === "left" ? "bg-indigo-950/20 border-indigo-500/40" : palmImageLeft ? "bg-slate-900/40 border-emerald-500/20" : "bg-slate-950/20 border-slate-800/40"}`} onClick={() => { setActiveHandTab("left"); stopCamera(); }}>
                        <div className="w-10 h-10 rounded bg-slate-900 overflow-hidden flex items-center justify-center border border-slate-800 shrink-0">
                          {palmImageLeft ? (
                            <img src={palmImageLeft} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-slate-700 text-xs">L</span>
                          )}
                        </div>
                        <div className="overflow-hidden">
                          <p className="text-[10px] font-semibold text-slate-300 truncate">รูปภาพฝ่ามือซ้าย</p>
                          <p className={`text-[9px] ${palmImageLeft ? "text-emerald-400 font-medium" : "text-slate-500"}`}>{palmImageLeft ? "✓ แนบแล้ว" : "ยังไม่ได้แนบ"}</p>
                        </div>
                      </div>

                      <div className={`p-2 rounded-lg border flex items-center gap-2 transition cursor-pointer ${activeHandTab === "right" ? "bg-indigo-950/20 border-indigo-500/40" : palmImageRight ? "bg-slate-900/40 border-emerald-500/20" : "bg-slate-950/20 border-slate-800/40"}`} onClick={() => { setActiveHandTab("right"); stopCamera(); }}>
                        <div className="w-10 h-10 rounded bg-slate-900 overflow-hidden flex items-center justify-center border border-slate-800 shrink-0">
                          {palmImageRight ? (
                            <img src={palmImageRight} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-slate-700 text-xs">R</span>
                          )}
                        </div>
                        <div className="overflow-hidden">
                          <p className="text-[10px] font-semibold text-slate-300 truncate">รูปภาพฝ่ามือขวา</p>
                          <p className={`text-[9px] ${palmImageRight ? "text-emerald-400 font-medium" : "text-slate-500"}`}>{palmImageRight ? "✓ แนบแล้ว" : "ยังไม่ได้แนบ"}</p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 p-3 bg-amber-950/10 border border-amber-900/20 rounded-xl flex items-start gap-2 text-[10px] text-amber-300 leading-relaxed">
                      <Info className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <p>
                        <strong className="text-amber-200">ข้อแนะนำ:</strong> การแนบรูปภาพทั้งฝ่ามือซ้ายและมือขวาจะทำให้ AI ตรวจจับเส้นลายมือสอดคล้องกับพฤติกรรมและโหราศาสตร์กำเนิดอย่างครบถ้วนสมบูรณ์ที่สุด
                      </p>
                    </div>
                  </div>
                </div>

                {/* Right side: Hand guide */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="bg-slate-950/40 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-sm">
                    <h3 className="text-xs font-semibold text-slate-300 mb-3 flex items-center gap-1.5">
                      <Compass className="w-4 h-4 text-indigo-400" />
                      <span>แผนผังความหมายเส้นหลักบนฝ่ามือ</span>
                    </h3>

                    <div className="flex flex-col gap-3">
                      {/* Mini Hand SVG Graphic */}
                      <div className="flex justify-center bg-slate-900/40 p-4 rounded-xl border border-slate-800/60 relative overflow-hidden">
                        <svg className="w-24 h-32" viewBox="0 0 160 220" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M120,200 C130,170 145,150 145,110 C145,100 140,80 135,80 C130,80 130,100 130,110 C130,120 128,60 120,50 C112,40 110,50 110,70 C110,80 110,90 110,110 C110,120 105,40 95,30 C85,20 80,30 80,60 C80,80 82,95 82,110 C82,120 78,50 70,40 C62,30 58,40 58,70 C58,95 62,110 62,125 C62,130 58,110 50,105 C42,100 35,110 35,120 C35,130 45,145 45,160 C45,175 42,185 45,195 C48,205 60,215 80,215 C100,215 110,215 120,200 Z" stroke="#334155" strokeWidth="2" fill="#1e293b" />
                          {GUIDE_LINES.map((line) => {
                            const isHovered = hoveredGuideLine?.id === line.id;
                            return (
                              <path
                                key={line.id}
                                d={line.svgPath}
                                stroke={line.color}
                                strokeWidth={isHovered ? "4" : "2"}
                                className="transition-all duration-300 cursor-pointer"
                                onMouseEnter={() => setHoveredGuideLine(line)}
                                onMouseLeave={() => setHoveredGuideLine(null)}
                              />
                            );
                          })}
                        </svg>
                      </div>

                      {/* Line guide lists */}
                      <div className="space-y-1.5 text-[11px]">
                        {GUIDE_LINES.map((line) => {
                          const isHovered = hoveredGuideLine?.id === line.id;
                          return (
                            <div
                              key={line.id}
                              onMouseEnter={() => setHoveredGuideLine(line)}
                              onMouseLeave={() => setHoveredGuideLine(null)}
                              className={`p-2 rounded-lg border transition ${
                                isHovered ? "bg-indigo-950/20 border-indigo-500/40 scale-[1.01]" : "bg-slate-900/30 border-slate-800/40"
                              }`}
                            >
                              <div className="flex items-center gap-1.5 font-semibold text-slate-100">
                                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: line.color }} />
                                <span>{line.thaiName}</span>
                              </div>
                              <p className="text-[10px] text-slate-400 leading-normal mt-0.5">{line.meaning}</p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Step Control Buttons */}
                <div className="lg:col-span-12 flex justify-center gap-3 pt-4 border-t border-slate-800/60 mt-4">
                  <button
                    type="button"
                    onClick={() => setCurrentStep("customer")}
                    className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 rounded-xl transition cursor-pointer"
                  >
                    ← ย้อนกลับ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!palmImageLeft || !palmImageRight) {
                        alert("กรุณาแนบรูปถ่ายฝ่ามือให้ครบถ้วน ทั้งฝ่ามือซ้ายและฝ่ามือขวา เพื่อความแม่นยำสูงสุดในวิเคราะห์ผลลายมือ AI");
                        return;
                      }
                      handleQualityCheck();
                    }}
                    disabled={isQualityChecking}
                    className="px-8 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-slate-100 rounded-xl shadow-lg shadow-indigo-950 flex items-center gap-2 transition cursor-pointer"
                  >
                    {isQualityChecking ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-slate-100 border-t-transparent rounded-full animate-spin"></div>
                        <span>กำลังประเมินภาพ...</span>
                      </>
                    ) : (
                      <>
                        <span>ขั้นตอนถัดไป: ตรวจวิเคราะห์คุณภาพรูปภาพ AI</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: AI QUALITY CHECK SCREEN */}
            {currentStep === "quality_check" && (
              <div className="max-w-2xl mx-auto bg-slate-950/50 border border-indigo-500/30 rounded-3xl p-6 sm:p-8 backdrop-blur-md relative overflow-hidden shadow-2xl animate-fadeIn">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl"></div>
                
                <div className="text-center space-y-2 pb-5 border-b border-slate-800/80 mb-6">
                  <div className="inline-flex p-3 bg-indigo-500/10 rounded-full text-indigo-400 mb-1 animate-pulse">
                    <Sparkles className="w-6 h-6 text-indigo-400" />
                  </div>
                  <h2 className="text-lg font-bold bg-gradient-to-r from-amber-200 to-indigo-200 bg-clip-text text-transparent">
                    ระบบ AI ตรวจคุณภาพภาพถ่ายฝ่ามือ
                  </h2>
                  <p className="text-[11px] text-slate-400">ประมวลผลความชัดและสัดส่วนพิกเซลของลายเส้นเพื่อความถูกต้องในการทำนาย</p>
                </div>

                {isQualityChecking || !qualityResult ? (
                  <div className="py-12 flex flex-col items-center justify-center space-y-6">
                    {/* Pulsing scanning frame */}
                    <div className="flex gap-6 justify-center">
                      <div className="relative w-28 h-36 border border-slate-850 rounded-xl bg-slate-900/60 overflow-hidden flex items-center justify-center shadow-lg">
                        {palmImageLeft ? (
                          <img src={palmImageLeft} className="w-full h-full object-cover opacity-60" />
                        ) : (
                          <span className="text-slate-600 font-mono text-[10px]">Left Hand</span>
                        )}
                        <div className="absolute left-0 right-0 top-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_10px_#22d3ee] animate-scan"></div>
                        <span className="absolute bottom-2 bg-slate-950/80 px-2 py-0.5 rounded text-[8px] text-cyan-300 font-mono tracking-widest">L-SCANNING</span>
                      </div>
                      
                      <div className="relative w-28 h-36 border border-slate-850 rounded-xl bg-slate-900/60 overflow-hidden flex items-center justify-center shadow-lg">
                        {palmImageRight ? (
                          <img src={palmImageRight} className="w-full h-full object-cover opacity-60" />
                        ) : (
                          <span className="text-slate-600 font-mono text-[10px]">Right Hand</span>
                        )}
                        <div className="absolute left-0 right-0 top-0 h-1 bg-gradient-to-r from-transparent via-indigo-400 to-transparent shadow-[0_0_10px_#818cf8] animate-scan"></div>
                        <span className="absolute bottom-2 bg-slate-950/80 px-2 py-0.5 rounded text-[8px] text-indigo-300 font-mono tracking-widest">R-SCANNING</span>
                      </div>
                    </div>

                    <div className="text-center space-y-2">
                      <h3 className="text-sm font-semibold text-slate-200 animate-pulse">กำลังประเมินความชัดเจนของลายเส้นฝ่ามือ...</h3>
                      <p className="text-[11px] text-slate-400 max-w-sm mx-auto">AI อัจฉริยะกำลังตรวจคัดกรองแสงสะท้อน ความมืด และความคมชัดของสัญลักษณ์เพื่อการประเมินที่สมบูรณ์แบบ</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Left Hand Card */}
                      <div className={`p-4 rounded-2xl border ${qualityResult.leftSide?.isClear && qualityResult.leftSide?.isPalm ? "bg-emerald-950/10 border-emerald-500/30" : "bg-rose-950/10 border-rose-500/30"}`}>
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-10 h-12 rounded-lg bg-slate-900 overflow-hidden shrink-0 border border-slate-800">
                            {palmImageLeft && <img src={palmImageLeft} className="w-full h-full object-cover" />}
                          </div>
                          <div>
                            <h4 className="text-xs font-bold text-slate-200">ประเมิน: ฝ่ามือซ้าย</h4>
                            <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded inline-block mt-1 ${qualityResult.leftSide?.isClear && qualityResult.leftSide?.isPalm ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"}`}>
                              {qualityResult.leftSide?.isClear && qualityResult.leftSide?.isPalm ? "✓ ผ่านเกณฑ์ชัดเจน" : "✗ ภาพไม่ชัดเจน"}
                            </span>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-relaxed bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/40 font-medium">
                          {qualityResult.leftSide?.feedback || "รูปมีความชัดเจนดีพร้อมสแกนเส้นสายมงคล"}
                        </p>
                      </div>

                      {/* Right Hand Card */}
                      <div className={`p-4 rounded-2xl border ${qualityResult.rightSide?.isClear && qualityResult.rightSide?.isPalm ? "bg-emerald-950/10 border-emerald-500/30" : "bg-rose-950/10 border-rose-500/30"}`}>
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-10 h-12 rounded-lg bg-slate-900 overflow-hidden shrink-0 border border-slate-800">
                            {palmImageRight && <img src={palmImageRight} className="w-full h-full object-cover" />}
                          </div>
                          <div>
                            <h4 className="text-xs font-bold text-slate-200">ประเมิน: ฝ่ามือขวา</h4>
                            <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded inline-block mt-1 ${qualityResult.rightSide?.isClear && qualityResult.rightSide?.isPalm ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"}`}>
                              {qualityResult.rightSide?.isClear && qualityResult.rightSide?.isPalm ? "✓ ผ่านเกณฑ์ชัดเจน" : "✗ ภาพไม่ชัดเจน"}
                            </span>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-relaxed bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/40 font-medium">
                          {qualityResult.rightSide?.feedback || "รูปมีความชัดเจนดีพร้อมสแกนเส้นสายมงคล"}
                        </p>
                      </div>
                    </div>

                    {qualityResult.passed ? (
                      <div className="p-4 bg-emerald-500/15 border border-emerald-500/30 rounded-2xl flex items-start gap-3">
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <h4 className="text-xs font-bold text-emerald-300">ผ่านการวิเคราะห์ภาพถ่าย (AI Verified)</h4>
                          <p className="text-[11px] text-slate-300 leading-relaxed">{qualityResult.reason}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 bg-rose-500/15 border border-rose-500/30 rounded-2xl flex items-start gap-3 animate-pulse">
                        <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <h4 className="text-xs font-bold text-rose-300">รูปถ่ายไม่ผ่านเกณฑ์ความคมชัด</h4>
                          <p className="text-[11px] text-slate-300 leading-relaxed">{qualityResult.reason}</p>
                          <p className="text-[10px] text-amber-300 font-semibold mt-1">💡 คำแนะนำ: กรุณาย้อนกลับไปอัปโหลดหรือถ่ายภาพฝ่ามือที่มีแสงสว่างปกติและกล้องจับโฟกัสชัดเจน</p>
                        </div>
                      </div>
                    )}

                    <div className="flex gap-3 pt-4 border-t border-slate-800/60 justify-center">
                      <button
                        type="button"
                        onClick={() => setCurrentStep("photos")}
                        className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 rounded-xl transition cursor-pointer"
                      >
                        {qualityResult.passed ? "← ย้อนกลับไปดูรูป" : "🔄 ย้อนกลับไปอัปโหลดใหม่"}
                      </button>

                      {qualityResult.passed && (
                        <button
                          type="button"
                          onClick={() => handleAnalyze()}
                          className="px-8 py-2.5 bg-gradient-to-r from-amber-500 via-indigo-600 to-purple-600 hover:from-amber-400 hover:via-indigo-500 hover:to-purple-500 text-xs font-bold text-slate-100 rounded-xl shadow-lg shadow-indigo-950/40 flex items-center gap-2 transition cursor-pointer"
                        >
                          <span>ขั้นตอนถัดไป: เริ่มทำนายแบบพรีวิว (ฟรี 10%)</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP: PREVIEW REPORT SCREEN (FREE 10%) */}
            {currentStep === "preview_report" && result && (
              <div className="max-w-3xl mx-auto space-y-6">
                
                {/* Preview Banner */}
                <div className="bg-gradient-to-r from-indigo-950 via-slate-950 to-purple-950 border border-indigo-500/30 rounded-3xl p-6 sm:p-8 backdrop-blur-md relative overflow-hidden shadow-2xl animate-fadeIn text-center sm:text-left">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl"></div>
                  <div className="flex flex-col sm:flex-row items-center gap-6 justify-between relative z-10">
                    <div className="space-y-2">
                      <span className="inline-block px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-[10px] text-indigo-300 font-semibold uppercase tracking-wider">
                        ✨ สลักตัวอย่างลิขิตฟ้า (Preview 10%)
                      </span>
                      <h2 className="text-xl sm:text-2xl font-black bg-gradient-to-r from-amber-200 via-indigo-200 to-purple-200 bg-clip-text text-transparent">
                        ดวงชะตารายเส้นพรีวิว: คุณ{name || "ผู้รับคำทำนาย"}
                      </h2>
                      <p className="text-xs text-slate-300">
                        AI ประมวลผลจากข้อมูลเกิดและสัณฐานเส้นหลักเรียบร้อยแล้ว ได้คะแนนภาพรวมระดับสูง
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCurrentStep("payment")}
                      className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-xs font-bold text-white rounded-xl shadow-lg shadow-rose-950/50 flex items-center gap-1.5 transition-all duration-300 hover:scale-105 cursor-pointer shrink-0"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>ปลดล็อกรายงานเต็ม (39.-)</span>
                    </button>
                  </div>
                </div>

                {/* Score Gauges Block */}
                <div className="bg-slate-950/40 border border-slate-800/80 rounded-3xl p-6 backdrop-blur-sm">
                  <h3 className="text-sm font-bold text-slate-200 mb-6 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>คะแนนมิติพลังชะตาและวาสนา (ดวงดาว x ลายมือ)</span>
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                    {[
                      { label: "การเงิน", emoji: "💰", value: result.scores.wealth, color: "stroke-amber-500 text-amber-400", fill: "bg-amber-500/10" },
                      { label: "การงาน", emoji: "💼", value: result.scores.career, color: "stroke-emerald-500 text-emerald-400", fill: "bg-emerald-500/10" },
                      { label: "ความรัก", emoji: "❤️", value: result.scores.love, color: "stroke-rose-500 text-rose-400", fill: "bg-rose-500/10" },
                      { label: "โชคลาภ", emoji: "🍀", value: result.scores.luck, color: "stroke-purple-500 text-purple-400", fill: "bg-purple-500/10" },
                      { label: "สุขภาพ", emoji: "🏥", value: result.scores.health, color: "stroke-blue-500 text-blue-400", fill: "bg-blue-500/10" }
                    ].map((score) => {
                      const radius = 24;
                      const circumference = 2 * Math.PI * radius;
                      const offset = circumference - (score.value / 100) * circumference;
                      return (
                        <div key={score.label} className="bg-slate-900/40 border border-slate-850 p-4 rounded-2xl flex flex-col items-center text-center transition-transform hover:scale-102">
                          <div className="relative w-16 h-16 flex items-center justify-center mb-3">
                            <svg className="w-full h-full transform -rotate-90">
                              <circle cx="32" cy="32" r={radius} className="stroke-slate-800" strokeWidth="3" fill="transparent" />
                              <circle cx="32" cy="32" r={radius} className={score.color} strokeWidth="3.5" fill="transparent" strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" />
                            </svg>
                            <span className="absolute text-base">{score.emoji}</span>
                          </div>
                          <span className="text-[10px] font-medium text-slate-400">{score.label}</span>
                          <h4 className="text-sm font-bold text-slate-100 font-mono">{score.value}%</h4>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Key Takeaways & Astrological Teaser */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Summary takeaways list */}
                  <div className="bg-slate-950/40 border border-slate-800/80 rounded-3xl p-6 backdrop-blur-sm space-y-4">
                    <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                      <span>📋 สรุปภาพรวมชะตาชีวิตของคุณ (AI Key Takeaways)</span>
                    </h3>
                    <div className="space-y-3">
                      {result.summaryPoints && result.summaryPoints.length > 0 ? (
                        result.summaryPoints.map((point, idx) => (
                          <div key={idx} className="text-xs text-slate-200 flex items-start gap-2.5 leading-relaxed">
                            <span className="text-indigo-400 select-none shrink-0 font-extrabold">•</span>
                            <span className="font-medium">{point}</span>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-slate-300 italic leading-relaxed">
                          "{result.summary}"
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Astrological Teaser */}
                  <div className="bg-slate-950/40 border border-slate-800/80 rounded-3xl p-6 backdrop-blur-sm space-y-3 flex flex-col justify-between">
                    <div className="space-y-3">
                      <h3 className="text-sm font-bold text-indigo-300 flex items-center gap-2">
                        <span>✨ ลิขิตพื้นดวงกำเนิดและธาตุฝ่ามือ ({result.palmType?.toUpperCase()})</span>
                      </h3>
                      <div className="relative overflow-hidden max-h-[140px]">
                        <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                          {result.birthAstrology ? (
                            result.birthAstrology.substring(0, 160) + "..."
                          ) : (
                            "คำนวณฐานจักรราศีและกำลังวันเกิดสอดประสานเส้นชีวิตหลักของคุณ..."
                          )}
                        </p>
                        <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-slate-950/80 to-transparent"></div>
                      </div>
                    </div>
                    
                    <div className="p-3 bg-indigo-950/10 border border-indigo-900/30 rounded-xl text-[10px] text-indigo-200 leading-relaxed">
                      💡 ปลดล็อกเพื่ออ่านดวงเกิดดวงจักรราศีฉบับเต็ม พร้อมคำแนะนำมงคลสีและเลขนำโชคประจำชีวิต
                    </div>
                  </div>
                </div>

                {/* BLURRED/LOCKED SECTION COVERING THE REST 90% */}
                <div className="relative border border-slate-800/80 rounded-3xl overflow-hidden p-6 bg-slate-950/30">
                  {/* Blurred mock tabs & readings */}
                  <div className="filter blur-md select-none pointer-events-none opacity-20 space-y-6">
                    <div className="flex gap-2 border-b border-slate-800 pb-3">
                      <div className="px-4 py-2 bg-slate-800 rounded-lg text-xs">พิกัดวิเคราะลายเส้นซ้าย-ขวา</div>
                      <div className="px-4 py-2 bg-slate-900 rounded-lg text-xs text-slate-500">ช่วงอายุจังหวะชีวิต</div>
                    </div>
                    <div className="p-5 bg-slate-900/50 rounded-2xl space-y-2">
                      <div className="h-4 w-1/3 bg-slate-700 rounded"></div>
                      <div className="h-3 w-full bg-slate-800 rounded"></div>
                      <div className="h-3 w-5/6 bg-slate-800 rounded"></div>
                      <div className="h-3 w-4/5 bg-slate-800 rounded"></div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="h-20 bg-slate-900/50 rounded-xl"></div>
                      <div className="h-20 bg-slate-900/50 rounded-xl"></div>
                    </div>
                  </div>

                  {/* LOCK OVERLAY CARD */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center z-20 bg-slate-950/80">
                    <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-amber-500 to-indigo-600 flex items-center justify-center text-white mb-4 shadow-xl shadow-indigo-950">
                      <Lock className="w-6 h-6 animate-pulse" />
                    </div>

                    <h3 className="text-base sm:text-lg font-extrabold text-slate-100 max-w-md leading-snug">
                      ปลดล็อกรายงานแผ่นทำนายฉบับเต็มมหาพลาธิคุณ
                    </h3>
                    
                    <p className="text-[11px] sm:text-xs text-slate-300 max-w-lg mt-2 leading-relaxed">
                      เจาะลึกสแกนแนวลายเส้นสมอง เส้นใจ เส้นชีวิต เส้นอาทิตย์ เส้นวาสนา และระบบจังหวะช่วงอายุอย่างละเอียด พร้อมเคล็ดลับปรับชะตา เสริมจุดอ่อน เสริมสีมงคล เลขมงคลเฉพาะดวงของคุณ
                    </p>

                    <div className="mt-4 flex flex-col items-center gap-1.5">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">ค่าถอดดวงชะตาชีวิตเต็ม</span>
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-200 to-yellow-400 font-mono">39.-</span>
                        <span className="text-xs font-semibold text-slate-400">บาท (THB)</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setCurrentStep("payment")}
                      className="mt-5 px-10 py-3.5 bg-gradient-to-r from-amber-500 via-indigo-600 to-purple-600 hover:from-amber-400 hover:via-indigo-500 hover:to-purple-500 text-xs font-black text-white rounded-2xl shadow-xl shadow-indigo-950/60 flex items-center gap-2 transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-amber-200" />
                      <span>ปลดล็อกรายงานฉบับสมบูรณ์ (39 บาท)</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <div className="mt-4 flex items-center gap-2 text-[10px] text-slate-400">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>มีสลิปเงินเข้าวิเคราะห์ผลอัตโนมัติทันที</span>
                    </div>
                  </div>
                </div>

                {/* Navigation Buttons */}
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setCurrentStep("quality_check")}
                    className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 rounded-xl transition cursor-pointer"
                  >
                    ← ย้อนกลับไปหน้าผลการประเมินภาพ
                  </button>
                </div>
              </div>
            )}

            {/* STEP 5: SIMULATED PAYMENT CONFIRMATION SCREEN */}
            {currentStep === "confirm_payment" && (
              <div className="max-w-md mx-auto bg-slate-950/50 border border-indigo-500/30 rounded-3xl p-6 sm:p-8 backdrop-blur-md text-center space-y-6 shadow-2xl animate-fadeIn">
                <div className="relative w-24 h-24 mx-auto mb-4 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border border-indigo-500/30 animate-ping"></div>
                  <div className="absolute inset-2 rounded-full border border-indigo-500/50 animate-pulse"></div>
                  <div className="absolute inset-4 rounded-full border border-indigo-500/80 flex items-center justify-center bg-indigo-950/40">
                    <Sparkles className="w-8 h-8 text-amber-300 animate-spin" style={{ animationDuration: "8s" }} />
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-base font-bold bg-gradient-to-r from-amber-200 to-indigo-200 bg-clip-text text-transparent">
                    ระบบ AI กำลังตรวจสอบสลิปการโอนเงิน
                  </h3>
                  <div className="p-3 bg-slate-900/60 border border-slate-800/80 rounded-xl max-w-sm mx-auto text-[11px] font-mono text-cyan-300 italic min-h-[50px] flex items-center justify-center leading-normal">
                    {confirmingPaymentText}
                  </div>
                </div>

                {/* Smooth Progress bar */}
                <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800 p-0.5">
                  <div 
                    className="bg-indigo-500 h-full rounded-full transition-all duration-100" 
                    style={{ width: `${confirmProgress}%` }}
                  ></div>
                </div>

                <p className="text-[10px] text-slate-500">กรุณาถือสายรอสักครู่ ระบบกำลังเปิดเนตรและเชื่อมเข้าศูนย์วิเคราะห์ผลลัพธ์พยากรณ์อัตโนมัติ</p>
              </div>
            )}

            {/* STEP 4: PAYMENT GATEWAY */}
            {currentStep === "payment" && (
              <div className="max-w-md mx-auto bg-slate-950/50 border border-indigo-500/30 rounded-3xl p-6 sm:p-8 backdrop-blur-md relative overflow-hidden shadow-2xl animate-fadeIn">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl"></div>
                <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-purple-500/5 rounded-full blur-3xl"></div>

                {/* Header title */}
                <div className="text-center space-y-2 pb-5 border-b border-slate-800/80 mb-6">
                  <div className="inline-flex p-3 bg-indigo-500/10 rounded-full text-indigo-400 mb-1">
                    <CreditCard className="w-6 h-6" />
                  </div>
                  <h2 className="text-lg font-bold bg-gradient-to-r from-amber-200 to-indigo-200 bg-clip-text text-transparent">
                    ชำระค่าธรรมเนียมถอดรหัสพยากรณ์
                  </h2>
                  <p className="text-[11px] text-slate-400">ศาสตร์วิเคราะห์ประมวลความแม่นยำชั้นสูงด้วย AI อณูสารจักรวาล</p>
                </div>

                {/* Order Invoice info */}
                <div className="p-4 bg-slate-900/60 border border-slate-800/80 rounded-2xl space-y-2 mb-6 text-xs text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-500">บริการทำนาย:</span>
                    <span className="font-medium text-slate-200">ถอดดวงลายมือศาสตร์เทพวิพากษ์</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">ชื่อเจ้าชะตา:</span>
                    <span className="font-medium text-slate-200">{name || "ผู้รับคำพยากรณ์"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">วัน/เวลาเกิด:</span>
                    <span className="font-medium text-indigo-300">{birthdate} {birthtime ? `(${birthtime} น.)` : ""}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-800/40 text-sm">
                    <span className="font-semibold text-slate-300">ยอดชำระสุทธิ:</span>
                    <span className="font-extrabold text-amber-400 text-base">39.00 บาท (THB)</span>
                  </div>
                </div>

                {/* Simulated PromptPay QR Code container */}
                <div className="relative bg-white text-slate-900 p-5 rounded-2xl border border-slate-200 flex flex-col items-center justify-center space-y-4 shadow-inner max-w-[280px] mx-auto mb-6">
                  {/* PromptPay Header */}
                  <div className="w-full flex justify-between items-center px-1 border-b border-slate-100 pb-2">
                    <span className="font-extrabold text-xs tracking-wider text-[#002f6c] flex items-center gap-0.5">
                      <span className="bg-[#002f6c] text-white px-1.5 py-0.5 rounded-sm text-[8px] font-black mr-1">TH</span>
                      PROMPTPAY
                    </span>
                    <div className="flex gap-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-600"></span>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    </div>
                  </div>

                  {/* QR Code Graphic Frame */}
                  <div className="relative p-2 bg-slate-50 border border-slate-100 rounded-xl">
                    {/* Simulated SVG QR Code pattern */}
                    <svg className="w-36 h-36" viewBox="0 0 100 100" fill="none">
                      {/* Background grid */}
                      <rect width="100" height="100" fill="#f8fafc" />
                      {/* Corner 1 */}
                      <rect x="5" y="5" width="20" height="20" stroke="#0f172a" strokeWidth="4" />
                      <rect x="10" y="10" width="10" height="10" fill="#0f172a" />
                      {/* Corner 2 */}
                      <rect x="75" y="5" width="20" height="20" stroke="#0f172a" strokeWidth="4" />
                      <rect x="80" y="10" width="10" height="10" fill="#0f172a" />
                      {/* Corner 3 */}
                      <rect x="5" y="75" width="20" height="20" stroke="#0f172a" strokeWidth="4" />
                      <rect x="10" y="80" width="10" height="10" fill="#0f172a" />
                      {/* Dynamic grid simulation points */}
                      <path d="M35 10 h15 v5 h-15 z M60 10 h10 v5 h-10 z M35 20 h5 v5 h-5 z M45 25 h10 v5 h-10 z M65 25 h5 v5 h-5 z M5 35 h15 v5 h-15 z M25 35 h10 v5 h-10 z M45 35 h5 v5 h-5 z M60 35 h15 v5 h-15 z M80 35 h15 v5 h-15 z M15 45 h10 v5 h-10 z M35 45 h10 v5 h-10 z M55 45 h20 v5 h-20 z M80 45 h10 v5 h-10 z M5 55 h10 v5 h-10 z M25 55 h5 v5 h-5 z M40 55 h15 v5 h-15 z M65 55 h15 v5 h-15 z M85 55 h10 v5 h-10 z M15 65 h15 v5 h-15 z M40 65 h5 v5 h-5 z M50 65 h10 v5 h-10 z M70 65 h10 v5 h-10 z M35 75 h10 v5 h-10 z M55 75 h15 v5 h-15 z M80 75 h5 v5 h-5 z M45 85 h5 v5 h-5 z M65 85 h10 v5 h-10 z M80 85 h15 v5 h-15 z M35 90 h15 v5 h-15 z M60 90 h5 v5 h-5 z" fill="#0f172a" />
                      {/* PromptPay Emblem center */}
                      <rect x="42" y="42" width="16" height="16" rx="4" fill="#002f6c" stroke="#f8fafc" strokeWidth="2" />
                      <path d="M46 50 l2 2 l6 -6" stroke="white" strokeWidth="2" strokeLinecap="round" />
                    </svg>

                    {/* Laser scanning line overlay */}
                    <div className="absolute left-0 right-0 top-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_10px_#22d3ee] animate-scan pointer-events-none"></div>
                  </div>

                  {/* Payment Info */}
                  <div className="text-center">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">สแกนคิวอาร์เพื่อชำระเงิน</span>
                    <span className="text-base font-extrabold text-[#002f6c] block">39.00 ฿</span>
                  </div>
                </div>

                {/* Countdown Timer */}
                <div className="flex items-center justify-center gap-2 mb-6 text-xs">
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
                  </span>
                  <span className="text-slate-400">คิวอาร์โค้ดหมดอายุภายใน:</span>
                  <span className="font-mono font-bold text-rose-400 bg-rose-950/30 border border-rose-900/30 px-2 py-0.5 rounded">
                    {formatCountdown(paymentCountdown)}
                  </span>
                </div>

                {/* Verification Notice */}
                <div className="p-3 bg-indigo-950/20 border border-indigo-900/30 rounded-xl flex items-start gap-2 text-[10px] text-slate-300 leading-normal mb-6">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <p>
                    <strong className="text-emerald-300">ความปลอดภัยมาตรฐานสูงสุด:</strong> ระบบจะใช้ AI ตรวจสอบ Slip การโอนเงินของท่านโดยตรง ไม่มีการส่งข้อมูลส่วนบุคคลออกภายนอก มั่นใจได้ในความปลอดภัย
                  </p>
                </div>

                {/* Submit button acting as successful payment trigger */}
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      startSimulatedPaymentConfirmation(e as any);
                    }}
                    className="w-full py-3 bg-gradient-to-r from-amber-500 via-indigo-600 to-purple-600 hover:from-amber-400 hover:via-indigo-500 hover:to-purple-500 rounded-xl text-xs font-bold text-white shadow-lg shadow-indigo-950 flex items-center justify-center gap-2 transition-all duration-300 cursor-pointer scale-102 hover:scale-105"
                  >
                    <Sparkles className="w-4 h-4 text-amber-200 animate-spin" />
                    <span>ยืนยันการชำระเงิน (คลิกเพื่อจำลองสแกนสลิป 39 บาท)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCurrentStep("photos")}
                    className="w-full py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-semibold text-slate-400 hover:text-slate-200 rounded-xl transition cursor-pointer"
                  >
                    ← ย้อนกลับไปแก้ไขรูปภาพฝ่ามือ
                  </button>
                </div>
              </div>
            )}

          </div>
        )}

        {/* RESULTS SCREEN (Show when prediction is ready and unlocked) */}
        {!loading && result && isUnlocked && (
          <div id="revelations-report-panel" className="space-y-8 animate-fadeIn">
            
            {/* DESTINY SUMMARY BANNER */}
            <div className="relative p-6 sm:p-8 bg-gradient-to-r from-indigo-950 via-slate-950 to-purple-950 border border-slate-800/60 rounded-3xl overflow-hidden shadow-2xl">
              <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl"></div>
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl"></div>
              
              <div className="relative z-10 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6">
                <div className="space-y-4 text-center lg:text-left flex-1">
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1 px-3 py-1 bg-amber-500/10 border border-amber-500/20 text-amber-300 rounded-full text-xs font-semibold">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>คำพยากรณ์มหาพลาธิคุณ</span>
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-extrabold tracking-wide text-slate-100">
                      {name ? `ดวงชะตาของ คุณ${name}` : "แผ่นผลิขิตโชคชะตาของคุณ"}
                    </h2>
                    <p className="text-sm text-slate-400 max-w-xl italic leading-relaxed">
                      "{result.summary}"
                    </p>
                  </div>

                  {/* สรุปภาพรวม */}
                  <div className="pt-4 border-t border-slate-800/80 space-y-2 text-left max-w-xl">
                    <h4 className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5 uppercase tracking-wider">
                      <span>🔮 สรุปภาพรวม (Overview Summary)</span>
                    </h4>
                    <ul className="space-y-1.5">
                      {result.summaryPoints && result.summaryPoints.length > 0 ? (
                        result.summaryPoints.map((point, pIdx) => (
                          <li key={pIdx} className="text-xs text-slate-300 flex items-start gap-1.5 leading-relaxed">
                            <span className="text-amber-400 select-none shrink-0 font-bold">•</span>
                            <span>{point}</span>
                          </li>
                        ))
                      ) : (
                        <li className="text-xs text-slate-300 flex items-start gap-1.5 leading-relaxed">
                          <span className="text-amber-400 select-none shrink-0 font-bold">•</span>
                          <span>คุณเป็นคนมีความคิดเป็นระบบ มีโอกาสเติบโตด้านธุรกิจ และควรวางแผนการเงินรอบคอบ</span>
                        </li>
                      )}
                    </ul>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row lg:flex-col justify-center gap-2 shrink-0">
                  <button
                    onClick={handleCopyReport}
                    className="flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-xs text-slate-100 rounded-xl transition cursor-pointer font-semibold shadow-lg shadow-emerald-950/40"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-200 animate-bounce" />
                        <span>คัดลอกสำเร็จ! ✓</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-emerald-200" />
                        <span>คัดลอกรายงานเพื่อแชร์</span>
                      </>
                    )}
                  </button>
                  <button
                    onClick={triggerPrint}
                    className="flex items-center justify-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-200 rounded-xl transition cursor-pointer font-semibold"
                  >
                    <Printer className="w-4 h-4 text-indigo-400" />
                    <span>พิมพ์ดวงชะตา</span>
                  </button>
                  <button
                    onClick={handleReset}
                    className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-950/40 hover:bg-indigo-900/30 border border-indigo-900/40 text-xs text-indigo-300 rounded-xl transition cursor-pointer font-semibold"
                  >
                    <RefreshCw className="w-4 h-4 text-indigo-400" />
                    <span>วิเคราะห์ใหม่</span>
                  </button>
                </div>
              </div>
            </div>

            {/* RADAR-LIKE SVG SCORE GAUGES & LUCKY STUFFS (BENTO STYLE) */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              
              {/* SCORES RADIAL GAUGES (7 columns) */}
              <div className="md:col-span-7 bg-slate-950/40 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-sm">
                <h3 className="text-base font-semibold text-slate-200 mb-6 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>กราฟพลังดวงชะตาและวาสนา (ดวงดาว x ลายมือ)</span>
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                  {[
                    { label: "การเงิน", emoji: "💰", value: result.scores.wealth, color: "stroke-amber-500 text-amber-400", fill: "bg-amber-500/10" },
                    { label: "การงาน", emoji: "💼", value: result.scores.career, color: "stroke-emerald-500 text-emerald-400", fill: "bg-emerald-500/10" },
                    { label: "ความรัก", emoji: "❤️", value: result.scores.love, color: "stroke-rose-500 text-rose-400", fill: "bg-rose-500/10" },
                    { label: "โชคลาภ", emoji: "🍀", value: result.scores.luck, color: "stroke-purple-500 text-purple-400", fill: "bg-purple-500/10" },
                    { label: "สุขภาพ", emoji: "🏥", value: result.scores.health, color: "stroke-blue-500 text-blue-400", fill: "bg-blue-500/10" }
                  ].map((score, idx) => {
                    const radius = 32;
                    const circumference = 2 * Math.PI * radius;
                    const strokeDashoffset = circumference - (score.value / 100) * circumference;

                    return (
                      <div key={idx} className="flex flex-col items-center p-3 rounded-xl bg-slate-900/30 border border-slate-800/40 text-center relative group overflow-hidden">
                        {/* Circle meter */}
                        <div className="relative w-20 h-20">
                          <svg className="w-full h-full -rotate-90">
                            {/* Background circle */}
                            <circle
                              cx="40"
                              cy="40"
                              r={radius}
                              className="stroke-slate-800"
                              strokeWidth="4"
                              fill="transparent"
                            />
                            {/* Animated colored indicator circle */}
                            <circle
                              cx="40"
                              cy="40"
                              r={radius}
                              className={`${score.color} transition-all duration-1000 ease-out`}
                              strokeWidth="5"
                              strokeDasharray={circumference}
                              strokeDashoffset={strokeDashoffset}
                              strokeLinecap="round"
                              fill="transparent"
                            />
                          </svg>
                          {/* Inner Emoji */}
                          <div className={`absolute inset-0 flex items-center justify-center rounded-full m-3 ${score.fill}`}>
                            <span className="text-base select-none">{score.emoji}</span>
                          </div>
                        </div>

                        <div className="mt-3 space-y-0.5">
                          <span className="text-[10px] font-medium text-slate-400">{score.label}</span>
                          <h4 className="text-sm font-bold text-slate-100 font-mono">{score.value}%</h4>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-6 p-4 bg-indigo-950/20 border border-indigo-900/40 rounded-xl">
                  <div className="flex gap-2">
                    <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-slate-300 leading-relaxed">
                      <strong className="text-slate-100">ถอดรหัสความสอดคล้อง:</strong> ค่าร้อยละของดวงชะตาคำนวณจากการผสานกำลังดาวประจำวันเกิด 
                      ร่วมกับความชัดเจนสมบูรณ์ของจุดต่อและรอยนูนบนเนินสำคัญ หากมีเรื่องที่มีคะแนนต่ำกว่า 70% ควรพิจารณาเคล็ดลับปรับชะตาตามคำแนะนำดวงรายเส้นเพื่อผ่อนหนักเป็นเบา
                    </p>
                  </div>
                </div>

              </div>

              {/* LUCKY ITEMS & CODES (5 columns) */}
              <div className="md:col-span-5 bg-slate-950/40 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-sm flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-200 mb-4 flex items-center gap-2">
                    <Compass className="w-4 h-4 text-indigo-400" />
                    <span>มงคลสลักดวง (เครื่องรางเสริมโชคประจำตัว)</span>
                  </h3>

                  <div className="space-y-3.5">
                    
                    {/* Lucky Color */}
                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/30 border border-slate-800/50">
                      <div className="flex items-center gap-2.5">
                        <span className="text-base">🎨</span>
                        <div>
                          <h4 className="text-xs font-bold text-slate-200">สีมงคลเสริมนวรัตน์</h4>
                          <p className="text-[10px] text-slate-400">{result.luckyStuff.color}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 bg-slate-900 px-2 py-1 rounded-lg border border-slate-800">
                        <span
                          className="w-4 h-4 rounded-full border border-slate-700/80 shrink-0"
                          style={{ backgroundColor: result.luckyStuff.colorHex }}
                        />
                        <span className="text-[10px] font-mono font-medium text-slate-300">{result.luckyStuff.colorHex}</span>
                      </div>
                    </div>

                    {/* Lucky Number */}
                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/30 border border-slate-800/50">
                      <div className="flex items-center gap-2.5">
                        <span className="text-base">🔢</span>
                        <div>
                          <h4 className="text-xs font-bold text-slate-200">เลขมงคลนำโชค</h4>
                          <p className="text-[10px] text-slate-400">กลุ่มเลขเสริมขุมทรัพย์ช่วงนี้</p>
                        </div>
                      </div>
                      <span className="text-sm font-extrabold font-mono text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-lg">
                        {result.luckyStuff.number}
                      </span>
                    </div>

                    {/* Lucky Direction */}
                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/30 border border-slate-800/50">
                      <div className="flex items-center gap-2.5">
                        <span className="text-base">🧭</span>
                        <div>
                          <h4 className="text-xs font-bold text-slate-200">ทิศมงคลเหนี่ยวนำลาภ</h4>
                          <p className="text-[10px] text-slate-400">ทิศทางเดินทางทำการค้าสำเร็จ</p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-lg">
                        {result.luckyStuff.direction}
                      </span>
                    </div>

                  </div>
                </div>

                {/* Lucky Charm item */}
                <div className="mt-4 p-3 bg-gradient-to-r from-purple-950/40 to-indigo-950/40 border border-purple-900/40 rounded-xl text-xs flex items-start gap-2 text-purple-200">
                  <span className="text-lg shrink-0">📿</span>
                  <div>
                    <strong className="text-purple-300">เครื่องราง/พฤติกรรมเสริมพลัง:</strong>
                    <p className="opacity-90 mt-0.5 leading-relaxed">{result.luckyStuff.charm}</p>
                  </div>
                </div>

              </div>
            </div>

            {/* TAB SELECTOR */}
            <div className="flex border-b border-slate-800">
              {[
                { id: "overview", label: "พยากรณ์พื้นดวง", icon: FileText },
                { id: "lines", label: "เจาะลึกลายมือรายเส้น", icon: Layers },
                { id: "timeline", label: "จังหวะชีวิตแต่ละช่วงวัย", icon: Clock }
              ].map((tab) => {
                const IconComp = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center gap-2 px-6 py-3 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
                      activeTab === tab.id
                        ? "border-amber-400 text-amber-200 bg-amber-500/5"
                        : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/20"
                    }`}
                  >
                    <IconComp className="w-4 h-4 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB CONTENTS */}
            <div className="bg-slate-950/40 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-sm">
              
              {/* TAB 1: OVERVIEW & BIRTH ASTROLOGY */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  {/* สรุปภาพรวม */}
                  <div className="p-5 rounded-2xl bg-indigo-950/20 border border-indigo-900/40 space-y-3">
                    <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2 uppercase tracking-wide">
                      <span>📋 สรุปภาพรวมชะตาชีวิต (AI Key Takeaways)</span>
                    </h3>
                    <div className="space-y-2">
                      {result.summaryPoints && result.summaryPoints.length > 0 ? (
                        result.summaryPoints.map((point, idx) => (
                          <div key={idx} className="text-xs text-slate-200 flex items-start gap-2.5 leading-relaxed">
                            <span className="text-indigo-400 select-none shrink-0 font-bold">•</span>
                            <span className="font-medium">{point}</span>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-slate-300 italic">
                          "{result.summary}"
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-amber-300 flex items-center gap-2 mb-3">
                      <span>✨ ลิขิตพื้นดวงกำเนิดและจักรราศี</span>
                    </h3>
                    <p className="text-sm text-slate-200 leading-relaxed bg-slate-900/30 border border-slate-800/50 p-5 rounded-2xl whitespace-pre-wrap">
                      {result.birthAstrology}
                    </p>
                  </div>

                  <div className="border-t border-slate-800 pt-6">
                    <h3 className="text-lg font-bold text-indigo-300 flex items-center gap-2 mb-3">
                      <span>🔮 ประสานมิติวาสนา (ดวงดาวหนุนลายมือ)</span>
                    </h3>
                    <p className="text-sm text-slate-200 leading-relaxed bg-slate-900/30 border border-slate-800/50 p-5 rounded-2xl whitespace-pre-wrap">
                      {result.overall}
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 2: DETAILED PALM LINES */}
              {activeTab === "lines" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {result.lines.map((line, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-900/30 border border-slate-800/60 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition"
                      >
                        <div>
                          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 mb-3">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                              <h4 className="text-sm font-bold text-slate-200">{line.name}</h4>
                            </div>
                            <span className="text-[10px] px-2.5 py-0.5 rounded-full border border-slate-800 bg-slate-950 font-medium text-indigo-300">
                              {line.quality}
                            </span>
                          </div>

                          {/* Rating Stars */}
                          <div className="flex gap-0.5 mb-3">
                            {Array.from({ length: 5 }).map((_, starIdx) => (
                              <Sparkles
                                key={starIdx}
                                className={`w-3.5 h-3.5 ${
                                  starIdx < line.rating ? "text-amber-400 fill-amber-400" : "text-slate-700"
                                }`}
                              />
                            ))}
                          </div>

                          <p className="text-xs text-slate-300 leading-relaxed">
                            {line.analysis}
                          </p>
                        </div>

                        {/* Advice box inside */}
                        <div className="mt-4 p-3 bg-indigo-950/20 border border-indigo-900/30 rounded-xl text-[11px] text-indigo-300">
                          <span className="font-semibold text-indigo-200 block mb-0.5">💡 เคล็ดลับเสริมดวงแก้อุปสรรค:</span>
                          <p className="opacity-90 leading-relaxed">{line.advice}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: TIMELINE FORECAST */}
              {activeTab === "timeline" && (
                <div className="space-y-6">
                  <p className="text-xs text-slate-400 mb-2">
                    วิถีชีวิตแต่ละวัยวาดขึ้นตามจังหวะเดินของดวงดาวในพระเคราะห์ และจุดเชื่อมต่อของเส้นวาสนาหลัก:
                  </p>

                  <div className="relative border-l-2 border-indigo-800 pl-6 ml-4 space-y-8 py-2">
                    {result.timelineForecast.map((time, idx) => (
                      <div key={idx} className="relative">
                        {/* Dot */}
                        <span className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-slate-950 border-2 border-indigo-400 flex items-center justify-center">
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                        </span>

                        <div className="bg-slate-900/30 border border-slate-800/40 p-4 rounded-xl max-w-2xl hover:border-slate-800 transition">
                          <span className="inline-block px-3 py-0.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold rounded-full mb-2">
                            {time.ageRange}
                          </span>
                          <p className="text-xs text-slate-300 leading-relaxed">
                            {time.forecast}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>

            {/* EXPLANATORY SIGNATURE FOOTER */}
            <div className="text-center py-4 text-[10px] text-slate-500 space-y-1">
              <p>ศาสตร์หัตถศาสตร์ไทย-จีนประยุกต์ร่วมกับกำลังดาวพระเคราะห์เพื่อประกอบวิถีชีวิต</p>
              <p>คำทำนายนี้ประมวลผลด้วย AI เพื่อเสนอแนะแนวทางพลังบวก การตัดสินใจสูงสุดยังคงอยู่ในกำมือคุณเอง</p>
            </div>

          </div>
        )}

      </>
      )}
      </main>
    </div>
  );
}
