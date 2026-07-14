import React, { useEffect, useState } from "react";
import { db, auth } from "../firebase";
import { collection, getDocs, query, where, orderBy } from "firebase/firestore";
import { Calendar, User, Clock, FileText, ChevronRight, Sparkles, Heart, Briefcase, Coins, ShieldCheck, Trash2 } from "lucide-react";

interface SavedReading {
  id: string;
  userId: string;
  name: string;
  gender: string;
  birthdate: string;
  birthtime: string;
  birthDayOfWeek: string;
  palmImageLeft: string;
  palmImageRight: string;
  palmType: string;
  focusArea: string;
  result: any;
  createdAt: string;
}

interface HistoryListProps {
  activeUser: any;
  onSelectReading: (reading: any) => void;
  onBack: () => void;
}

export default function HistoryList({ activeUser, onSelectReading, onBack }: HistoryListProps) {
  const [readings, setReadings] = useState<SavedReading[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLocalMode, setIsLocalMode] = useState(false);

  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      setError(null);
      setIsLocalMode(false);
      
      if (!activeUser) {
        setError("กรุณาเข้าสู่ระบบเพื่อเรียกดูประวัติของคุณ");
        setLoading(false);
        return;
      }

      // Check if we are in simulated mode or anonymous guest mode
      const isSimulated = activeUser.uid === "simulated_guest_user" || !auth.currentUser;

      if (isSimulated) {
        // Load only from localStorage
        try {
          const localReadings = JSON.parse(localStorage.getItem("fortune_history_local") || "[]");
          setReadings(localReadings);
          setIsLocalMode(true);
        } catch (err) {
          console.error("Failed to parse local history:", err);
          setError("ไม่สามารถดึงข้อมูลประวัติคำทำนายเครื่องได้");
        } finally {
          setLoading(false);
        }
        return;
      }

      try {
        // Fetch user history from Firestore
        const historyRef = collection(db, "fortune_history");
        const q = query(
          historyRef,
          where("userId", "==", activeUser.uid),
          orderBy("createdAt", "desc")
        );

        const querySnapshot = await getDocs(q);
        const fetchedReadings: SavedReading[] = [];
        querySnapshot.forEach((doc) => {
          fetchedReadings.push({
            id: doc.id,
            ...doc.data()
          } as SavedReading);
        });

        setReadings(fetchedReadings);
      } catch (err: any) {
        console.error("Error fetching Firestore history, falling back to local storage:", err);
        // Fallback to local storage
        try {
          const localReadings = JSON.parse(localStorage.getItem("fortune_history_local") || "[]");
          setReadings(localReadings);
          setIsLocalMode(true);
          setError("⚠️ ข้อมูลนี้โหลดจากหน่วยความจำเครื่องเนื่องจากเกิดข้อผิดพลาดในการเชื่อมต่อคลาวด์");
        } catch (localErr) {
          setError("ไม่สามารถดึงข้อมูลประวัติคำทำนายได้ทั้งจากคลาวด์และในเครื่อง");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [activeUser]);

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "";
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;
      return date.toLocaleDateString("th-TH", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      }) + " น.";
    } catch {
      return dateStr;
    }
  };

  const getFocusAreaLabel = (area: string) => {
    switch (area) {
      case "love": return "ความรักความสัมพันธ์";
      case "career": return "การงานและความสำเร็จ";
      case "wealth": return "การเงินโชคลาภ";
      case "health": return "สุขภาพพลังชีวิต";
      default: return "วิเคราะห์รอบด้าน";
    }
  };

  const getFocusAreaIcon = (area: string) => {
    switch (area) {
      case "love": return <Heart className="w-4 h-4 text-rose-400" />;
      case "career": return <Briefcase className="w-4 h-4 text-indigo-400" />;
      case "wealth": return <Coins className="w-4 h-4 text-amber-400" />;
      default: return <Sparkles className="w-4 h-4 text-yellow-300 animate-pulse" />;
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-amber-200 flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-400" />
            <span>ประวัติทำนายดวงชะตาของฉัน</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">ประวัติผลสแกนลายฝ่ามือและกำลังวันเกิดที่บันทึกบนระบบก้อนเมฆ (Firestore)</p>
        </div>
        <button
          onClick={onBack}
          className="text-xs bg-slate-900 hover:bg-slate-800 border border-slate-800 px-4 py-2 rounded-xl transition cursor-pointer text-slate-300"
        >
          กลับหน้าทำนายดวง
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-950/30 border border-rose-800/50 rounded-2xl text-rose-200 text-xs">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-4">
          <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm text-slate-400">กำลังดึงข้อมูลสแกนลายมือจาก Firestore...</p>
        </div>
      ) : readings.length === 0 ? (
        <div className="text-center py-16 bg-slate-950/30 border border-slate-800/60 rounded-3xl p-8">
          <div className="p-4 bg-slate-900/60 rounded-full inline-flex mb-4 border border-slate-800">
            <FileText className="w-8 h-8 text-slate-500" />
          </div>
          <h3 className="text-base font-semibold text-slate-300">ยังไม่พบประวัติการทำนายดวงชะตา</h3>
          <p className="text-xs text-slate-500 mt-1.5 max-w-sm mx-auto">
            ผลการพยากรณ์ลายมือและดวงชะตาทุกครั้งที่คุณแนบรูปถ่ายฝ่ามือและสแกนด้วย AI จะถูกเก็บบันทึกไว้อย่างปลอดภัยที่นี่
          </p>
          <button
            onClick={onBack}
            className="mt-6 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white rounded-xl transition cursor-pointer"
          >
            วิเคราะห์ลายมือของคุณตอนนี้
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {readings.map((reading) => (
            <div
              key={reading.id}
              onClick={() => onSelectReading(reading.result)}
              className="group bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-800 hover:border-indigo-500/40 rounded-2xl p-5 transition-all duration-300 cursor-pointer hover:shadow-xl hover:shadow-indigo-950/40 relative overflow-hidden flex flex-col justify-between"
            >
              {/* Corner accent glow */}
              <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-indigo-500/5 to-transparent rounded-bl-3xl"></div>

              <div>
                {/* Header info */}
                <div className="flex items-center justify-between gap-2 border-b border-slate-800/50 pb-2 mb-3">
                  <span className="text-[10px] font-mono text-indigo-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-slate-500" />
                    <span>{formatDate(reading.createdAt)}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-slate-900 border border-slate-800 text-[9px] font-medium rounded-full text-amber-300">
                    {getFocusAreaIcon(reading.focusArea)}
                    <span>{getFocusAreaLabel(reading.focusArea)}</span>
                  </span>
                </div>

                {/* Main Details */}
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-1.5">
                  <User className="w-4 h-4 text-slate-400" />
                  <span>ดวงชะตาของ คุณ{reading.name || "ผู้รับคำพยากรณ์"}</span>
                </h3>

                <div className="grid grid-cols-2 gap-2 my-3 text-[11px] text-slate-400">
                  <div>
                    <span className="text-slate-500">วันเกิดดั้งเดิม:</span>
                    <p className="font-medium text-slate-300">{reading.birthdate}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">ธาตุลักษณะฝ่ามือ:</span>
                    <p className="font-medium text-amber-200">{reading.palmType || "วิเคราะห์องค์รวม"}</p>
                  </div>
                </div>

                {/* Thumbnails of palm images saved in Storage */}
                {(reading.palmImageLeft || reading.palmImageRight) && (
                  <div className="flex gap-1.5 my-3">
                    {reading.palmImageLeft && (
                      <div className="w-10 h-10 rounded border border-slate-800 overflow-hidden shrink-0 bg-slate-950">
                        <img src={reading.palmImageLeft} className="w-full h-full object-cover" />
                      </div>
                    )}
                    {reading.palmImageRight && (
                      <div className="w-10 h-10 rounded border border-slate-800 overflow-hidden shrink-0 bg-slate-950">
                        <img src={reading.palmImageRight} className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>
                )}

                {/* Summary quote */}
                <p className="text-xs text-slate-400 italic mt-2 line-clamp-2 leading-relaxed border-l-2 border-indigo-900 pl-2">
                  "{reading.result?.summary}"
                </p>
              </div>

              {/* Action indicator */}
              <div className="flex items-center justify-end text-[10px] text-indigo-400 group-hover:text-indigo-300 font-semibold mt-4 gap-1">
                <span>เปิดอ่านคำทำนายอย่างละเอียด</span>
                <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
