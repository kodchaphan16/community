import React, { useState } from "react";
import {
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  CheckCircle2,
  Building2,
  TrendingUp,
  Factory,
  ClipboardCheck,
  AlertCircle,
  Info,
  HelpCircle,
} from "lucide-react";
import { apiUrl } from "../config";

export default function AuthPage({ onLoginSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    orgName: "",
    username: "",
    password: "",
    confirmPassword: "",
  });

  const [customModal, setCustomModal] = useState({
    isOpen: false,
    title: "",
    text: "",
    type: "info",
    confirmText: "ตกลง",
    onConfirm: null,
  });

  const showAlert = (
    title,
    text,
    type = "info",
    confirmText = "ตกลง",
    onConfirmCallback = null
  ) => {
    setCustomModal({
      isOpen: true,
      title,
      text,
      type,
      confirmText,
      onConfirm: onConfirmCallback,
    });
  };

  const closeAlert = () => {
    setCustomModal((prev) => ({ ...prev, isOpen: false }));
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(apiUrl("/login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: formData.username.trim(),
          password: formData.password,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showAlert(
          "เข้าสู่ระบบสำเร็จ",
          "กำลังพาคุณเข้าสู่หน้าหลักของระบบ...",
          "success",
          "เข้าสู่หน้าหลัก",
          () => {
            closeAlert();
            onLoginSuccess(data);
          }
        );
      } else {
        showAlert(
          "เข้าสู่ระบบไม่สำเร็จ",
          "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบแล้วลองอีกครั้ง",
          "error"
        );
      }
    } catch (error) {
      console.error(error);
      showAlert(
        "เชื่อมต่อระบบไม่ได้",
        "กรุณาตรวจสอบว่าเปิดเซิร์ฟเวอร์แล้ว และลองใหม่อีกครั้ง",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      showAlert(
        "รหัสผ่านไม่ตรงกัน",
        "กรุณากรอกรหัสผ่านทั้ง 2 ช่องให้เหมือนกัน",
        "warning"
      );
      return;
    }
    if (!formData.orgName || !formData.username || !formData.password) {
      showAlert(
        "กรอกข้อมูลไม่ครบ",
        "กรุณากรอกข้อมูลให้ครบทุกช่องก่อนกดลงทะเบียน",
        "warning"
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(apiUrl("/register"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          org_name: formData.orgName.trim(),
          username: formData.username.trim(),
          password: formData.password,
          role: "User",
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showAlert(
          "ลงทะเบียนสำเร็จ",
          "สร้างบัญชีเรียบร้อยแล้ว กดปุ่มด้านล่างเพื่อเข้าสู่ระบบได้เลย",
          "success",
          "ไปหน้าเข้าสู่ระบบ",
          () => {
            closeAlert();
            setIsLogin(true);
            setFormData({ ...formData, password: "", confirmPassword: "" });
          }
        );
      } else {
        showAlert(
          "ลงทะเบียนไม่สำเร็จ",
          data.message || "ชื่อผู้ใช้นี้อาจถูกใช้งานไปแล้ว กรุณาลองชื่ออื่น",
          "error"
        );
      }
    } catch (error) {
      console.error("Network Error:", error);
      showAlert("เชื่อมต่อระบบไม่ได้", "กรุณาลองใหม่อีกครั้งภายหลัง", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-slate-100 via-indigo-50/80 to-sky-50 font-sans">
      <div className="w-full max-w-[960px] bg-white rounded-3xl shadow-2xl shadow-slate-300/60 border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Brand Panel: เน้นแค่ชื่อระบบ โทนสบายตา */}
        <div className="lg:col-span-5 bg-gradient-to-b from-indigo-600 to-indigo-800 text-white px-8 py-10 lg:py-0 flex flex-col items-center justify-center text-center min-h-[200px] lg:min-h-[520px]">
          <div className="w-16 h-16 rounded-2xl bg-white/15 flex items-center justify-center mb-6">
            <TrendingUp size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold leading-snug">
            ระบบทำนายยอดขาย
            <br />
            และการผลิต
          </h1>
          <div className="w-12 h-1 rounded-full bg-white/40 my-5" />
          <p className="text-indigo-100 text-base">
            วิสาหกิจชุมชนแปรรูปอาหาร
            <br />
            ตำบลท่าเคย
          </p>
        </div>
        {/* Right Login Form Panel (ใช้งานง่าย ชัดเจน) */}
        <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center bg-white">
          <div className="mb-6 pb-4 border-b border-slate-100">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              {isLogin ? "เข้าสู่ระบบใช้งาน" : "สมัครใช้งานกลุ่มใหม่"}
            </h2>
            <p className="text-sm sm:text-base text-slate-500 mt-1">
              {isLogin
                ? "กรอกชื่อผู้ใช้และรหัสผ่านด้านล่าง แล้วกดปุ่มสีน้ำเงิน"
                : "กรอกข้อมูลให้ครบทั้ง 4 ช่อง เพื่อสร้างบัญชีใหม่"}
            </p>
          </div>

          <form
            onSubmit={isLogin ? handleLogin : handleRegister}
            className="space-y-5"
          >
            {!isLogin && (
              <div>
                <label
                  htmlFor="orgName"
                  className="block text-base font-bold text-slate-800 mb-2"
                >
                  1. ชื่อกลุ่มวิสาหกิจชุมชน
                </label>
                <div className="relative">
                  <Building2
                    size={20}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="orgName"
                    type="text"
                    name="orgName"
                    value={formData.orgName}
                    onChange={handleChange}
                    placeholder="เช่น กลุ่มแปรรูปอาหารตำบลท่าเคย"
                    className="w-full h-14 pl-12 pr-4 rounded-2xl border-2 border-slate-300 bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 outline-none text-base sm:text-lg font-medium text-slate-900 placeholder:text-slate-400 transition-all"
                    required
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="username"
                className="block text-base font-bold text-slate-800 mb-2"
              >
                {isLogin ? "1. ชื่อผู้ใช้" : "2. ชื่อผู้ใช้สำหรับเข้าสู่ระบบ"}
              </label>
              <div className="relative">
                <User
                  size={20}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="username"
                  type="text"
                  name="username"
                  autoComplete="username"
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="พิมพ์ชื่อผู้ใช้ที่นี่ (เช่น thakeoy)"
                  className="w-full h-14 pl-12 pr-4 rounded-2xl border-2 border-slate-300 bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 outline-none text-base sm:text-lg font-medium text-slate-900 placeholder:text-slate-400 transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-base font-bold text-slate-800 mb-2"
              >
                {isLogin ? "2. รหัสผ่าน" : "3. ตั้งรหัสผ่าน"}
              </label>
              <div className="relative">
                <Lock
                  size={20}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="พิมพ์รหัสผ่านที่นี่"
                  className="w-full h-14 pl-12 pr-28 rounded-2xl border-2 border-slate-300 bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 outline-none text-base sm:text-lg font-medium text-slate-900 placeholder:text-slate-400 transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition-colors"
                >
                  {showPassword ? (
                    <>
                      <EyeOff size={16} /> ซ่อน
                    </>
                  ) : (
                    <>
                      <Eye size={16} /> ดูรหัส
                    </>
                  )}
                </button>
              </div>
            </div>

            {!isLogin && (
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-base font-bold text-slate-800 mb-2"
                >
                  4. ยืนยันรหัสผ่านอีกครั้ง
                </label>
                <div className="relative">
                  <Lock
                    size={20}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    autoComplete="new-password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="พิมพ์รหัสผ่านเดิมซ้ำอีกครั้ง"
                    className="w-full h-14 pl-12 pr-28 rounded-2xl border-2 border-slate-300 bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 outline-none text-base sm:text-lg font-medium text-slate-900 placeholder:text-slate-400 transition-all"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition-colors"
                  >
                    {showConfirmPassword ? (
                      <>
                        <EyeOff size={16} /> ซ่อน
                      </>
                    ) : (
                      <>
                        <Eye size={16} /> ดูรหัส
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-14 mt-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-60 text-white font-bold text-lg flex items-center justify-center gap-2.5 shadow-lg shadow-indigo-600/25 transition-all"
            >
              {loading ? (
                <>
                  <Loader2 size={22} className="animate-spin" />
                  กำลังเข้าสู่ระบบ...
                </>
              ) : (
                <>
                  {isLogin ? "เข้าสู่ระบบ" : "ยืนยันการลงทะเบียน"}
                  <ArrowRight size={22} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 text-center space-y-3">
            {isLogin ? (
              <p className="text-sm sm:text-base text-slate-600">
                ยังไม่มีบัญชีใช้งาน?{" "}
                <button
                  type="button"
                  onClick={() => setIsLogin(false)}
                  className="font-bold text-indigo-600 hover:text-indigo-800 underline underline-offset-4"
                >
                  ลงทะเบียนกลุ่มใหม่
                </button>
              </p>
            ) : (
              <p className="text-sm sm:text-base text-slate-600">
                มีบัญชีอยู่แล้ว?{" "}
                <button
                  type="button"
                  onClick={() => setIsLogin(true)}
                  className="font-bold text-indigo-600 hover:text-indigo-800 underline underline-offset-4"
                >
                  กลับไปหน้าเข้าสู่ระบบ
                </button>
              </p>
            )}

            <div className="flex items-center justify-center gap-2 text-xs sm:text-sm text-slate-500 bg-slate-50 border border-slate-200/80 rounded-xl py-2.5 px-3">
              <HelpCircle size={16} className="text-indigo-500 shrink-0" />
              <span>หากจำรหัสผ่านไม่ได้ กรุณาติดต่อผู้ดูแลกลุ่มวิสาหกิจ</span>
            </div>
          </div>
        </div>
      </div>

      {/* Custom Alert Modal */}
      {customModal.isOpen && (
        <div className="fixed inset-0 bg-slate-950/50 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-7 text-center border border-slate-100">
            <div className="flex justify-center mb-4">
              {customModal.type === "success" && (
                <CheckCircle2 size={60} className="text-indigo-600" />
              )}
              {customModal.type === "error" && (
                <AlertCircle size={60} className="text-rose-500" />
              )}
              {customModal.type === "warning" && (
                <AlertCircle size={60} className="text-amber-500" />
              )}
              {customModal.type === "info" && (
                <Info size={60} className="text-indigo-500" />
              )}
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">
              {customModal.title}
            </h3>
            <p className="text-base text-slate-600 mb-6 leading-relaxed">
              {customModal.text}
            </p>
            <button
              onClick={() => {
                if (customModal.onConfirm) customModal.onConfirm();
                else closeAlert();
              }}
              className={`w-full py-3.5 rounded-2xl font-bold text-base text-white transition-colors ${
                customModal.type === "error" || customModal.type === "warning"
                  ? "bg-rose-600 hover:bg-rose-700"
                  : "bg-indigo-600 hover:bg-indigo-700"
              }`}
            >
              {customModal.confirmText}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
