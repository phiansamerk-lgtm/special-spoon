import React, { useState } from "react";
import { auth, facebookProvider, googleProvider } from "../firebase";
import { 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signInAnonymously
} from "firebase/auth";
import { Sparkles, Facebook, Mail, ShieldCheck, HelpCircle, Lock, User } from "lucide-react";

interface AuthScreenProps {
  onAuthSuccess: () => void;
  onBypassSuccess: (mockUser: any) => void;
}

export default function AuthScreen({ onAuthSuccess, onBypassSuccess }: AuthScreenProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showBypassOption, setShowBypassOption] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleBypass = () => {
    onBypassSuccess({
      uid: "simulated_guest_user",
      email: "guest_astrology@example.com",
      displayName: "ผู้รับคำพยากรณ์กิตติมศักดิ์",
      isAnonymous: true
    });
  };

  const handleError = (err: any, customMsg: string) => {
    console.error("Auth Error:", err);
    if (err?.code === "auth/operation-not-allowed" || String(err).includes("operation-not-allowed")) {
      setError("❌ ข้อผิดพลาด: ยังไม่ได้เปิดใช้งานวิธีการล็อกอินนี้ใน Firebase Console (operation-not-allowed)");
      setShowBypassOption(true);
    } else {
      setError(`${customMsg} (${err.message || err})`);
      // Also show bypass option for other blocking config/network errors to keep app fully functional
      setShowBypassOption(true);
    }
  };

  const handleFacebookLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithPopup(auth, facebookProvider);
      onAuthSuccess();
    } catch (err: any) {
      handleError(err, "ไม่สามารถเข้าสู่ระบบด้วย Facebook ได้ (อาจเกิดจากป็อปอัปถูกบล็อก หรือต้องการเปิดใช้งาน Sign-in Method ในคอนโซล)");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      onAuthSuccess();
    } catch (err: any) {
      handleError(err, "ไม่สามารถเข้าสู่ระบบด้วย Google ได้ (โปรดตรวจสอบการเปิดใช้งาน Google Provider ใน Firebase)");
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("กรุณากรอกอีเมลและรหัสผ่าน");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (isRegister) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      onAuthSuccess();
    } catch (err: any) {
      if (err.code === "auth/user-not-found" || err.code === "auth/wrong-password") {
        setError("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
      } else if (err.code === "auth/weak-password") {
        setError("รหัสผ่านควรมีความยาวอย่างน้อย 6 ตัวอักษร");
      } else if (err.code === "auth/email-already-in-use") {
        setError("อีเมลนี้ถูกใช้งานแล้ว");
      } else {
        handleError(err, "เกิดข้อผิดพลาดในการรับรองตัวตนแบบอีเมล");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInAnonymously(auth);
      onAuthSuccess();
    } catch (err: any) {
      handleError(err, "ไม่สามารถล็อกอินแบบนิรนาม (Anonymous) ผ่าน Firebase ได้");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-6 sm:my-12 animate-fadeIn">
      <div className="relative p-6 sm:p-10 bg-gradient-to-b from-slate-950 to-indigo-950/90 border border-indigo-500/30 rounded-3xl overflow-hidden shadow-2xl backdrop-blur-md">
        {/* Decorative background glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-gradient-to-br from-amber-500/10 via-indigo-500/10 to-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>

        {/* Brand Header */}
        <div className="relative z-10 text-center mb-8">
          <div className="inline-flex p-3 bg-gradient-to-br from-amber-400 via-indigo-600 to-purple-600 rounded-full shadow-lg mb-4">
            <Sparkles className="w-8 h-8 text-yellow-100 animate-pulse" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-wider bg-gradient-to-r from-amber-200 via-indigo-200 to-purple-200 bg-clip-text text-transparent">
            ศาสตร์เทพวิพากษ์ชะตา
          </h2>
          <p className="text-xs text-slate-400 mt-2">
            กรุณาเข้าสู่ระบบด้วย Facebook หรือบัญชีเพื่อเริ่มต้นสแกนลายมือและดูประวัติ
          </p>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-rose-950/50 border border-rose-800/60 rounded-2xl text-rose-200 text-xs space-y-3">
            <p className="font-semibold">{error}</p>
            {showBypassOption && (
              <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-xl space-y-2 text-slate-300">
                <p className="font-semibold text-amber-300 text-[11px]">💡 คำแนะนำการช่วยเหลือ:</p>
                <p className="leading-relaxed text-[10px]">
                  เกิดจากการล็อกอินที่ยังไม่ได้เปิดใช้งานในหน้า <b>Sign-in method</b> ของบัญชี Firebase Console หรือติดปัญหาการเชื่อมต่อระบบคลาวด์ภายนอก
                </p>
                <p className="leading-relaxed text-[10px]">
                  <b>วิธีแก้ไขถาวร:</b> ล็อกอินเข้า Google Firebase Console &gt; ไปที่เมนู Authentication &gt; แถบ Sign-in method แล้วกดเปิด (Enable) ตัวเลือก Anonymous หรือ Email/Password
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleBypass}
                    className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-600 hover:to-indigo-700 text-white font-bold rounded-lg transition-all text-xs cursor-pointer shadow-lg hover:shadow-indigo-500/20"
                  >
                    🚀 ใช้โหมดสแกนเนอร์จำลองดวงชะตาทันที (Bypass Mode)
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Auth Buttons */}
        <div className="space-y-3 relative z-10">
          {/* Facebook Login Button */}
          <button
            type="button"
            onClick={handleFacebookLogin}
            disabled={loading}
            className="w-full py-3 bg-[#1877F2] hover:bg-[#166FE5] text-slate-50 rounded-xl text-xs font-bold shadow-lg transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
          >
            <Facebook className="w-4 h-4 fill-current" />
            <span>เชื่อมต่อด้วย Facebook (แนะนำตามสถาปัตยกรรม)</span>
          </button>

          {/* Google Login Button */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full py-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-100 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>เข้าสู่ระบบด้วย Google</span>
          </button>

          {/* Divider */}
          <div className="flex items-center my-6">
            <div className="flex-1 border-t border-slate-800"></div>
            <span className="px-3 text-[10px] text-slate-500 font-mono uppercase tracking-wider">หรือ</span>
            <div className="flex-1 border-t border-slate-800"></div>
          </div>

          {/* Email login form */}
          <form onSubmit={handleEmailAuth} className="space-y-3">
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-400">ที่อยู่อีเมล (Email)</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-900/60 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-400">รหัสผ่าน (Password)</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-900/60 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition shadow-md cursor-pointer disabled:opacity-50"
            >
              {isRegister ? "ลงทะเบียนบัญชีใหม่" : "เข้าสู่ระบบด้วยอีเมล"}
            </button>
          </form>

          {/* Switch Register/Login */}
          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => setIsRegister(!isRegister)}
              className="text-[10px] text-slate-400 hover:text-slate-200 underline"
            >
              {isRegister ? "มีบัญชีอยู่แล้ว? เข้าสู่ระบบที่นี่" : "ยังไม่มีบัญชี? ลงทะเบียนที่นี่"}
            </button>
          </div>

          {/* Demo Button */}
          <div className="pt-4 border-t border-slate-800/60 mt-4 space-y-2">
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={loading}
              className="w-full py-2.5 bg-gradient-to-r from-slate-900 to-indigo-950 border border-indigo-500/20 hover:border-indigo-500/40 text-indigo-300 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <User className="w-3.5 h-3.5" />
              <span>ทดลองใช้งานผ่าน Firebase (Guest Mode)</span>
            </button>

            <button
              type="button"
              onClick={handleBypass}
              className="w-full py-2.5 bg-gradient-to-r from-amber-500/10 to-indigo-500/10 hover:from-amber-500/20 hover:to-indigo-500/20 border border-amber-500/30 text-amber-200 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>🚀 ใช้งานด่วนด้วยโหมดเครื่องจำลอง (Bypass/Offline Mode)</span>
            </button>
          </div>
        </div>

        {/* Security standards notice */}
        <div className="mt-8 p-3 bg-indigo-950/20 border border-indigo-950/50 rounded-2xl flex items-start gap-2 text-[9px] text-slate-400 leading-relaxed relative z-10">
          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
          <p>
            <strong className="text-slate-300">เข้าสู่ระบบอย่างปลอดภัย:</strong> ข้อมูลสิทธิ์การใช้งานจะถูกบันทึกผ่านทางสถาปัตยกรรม Firebase Auth ตามเงื่อนไขความลับข้อมูลส่วนบุคคลสากลสูงสุด
          </p>
        </div>
      </div>
    </div>
  );
}
