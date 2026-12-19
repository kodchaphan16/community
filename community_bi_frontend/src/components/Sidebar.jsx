import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Package,
  Factory,
  BarChart3,
  FileText,
  Users,
  X,
  Store,
  LogOut,
  ShieldCheck, 
  AlertCircle,
  CheckCircle2,
  Info,
  HelpCircle
} from "lucide-react";

export default function Sidebar({
  activeMenu,
  setActiveMenu,
  isMobileMenuOpen,
  setIsMobileMenuOpen,
}) {
  const [userRole, setUserRole] = useState("");

  const [customModal, setCustomModal] = useState({
    isOpen: false,
    title: "",
    text: "",
    type: "info",
    showCancel: false,
    confirmText: "ตกลง",
    cancelText: "ยกเลิก",
    onConfirm: null,
  });

  const closeAlert = () => {
    setCustomModal((prev) => ({ ...prev, isOpen: false }));
  };

  useEffect(() => {
    try {
      const userStr = localStorage.getItem("otop_user");
      if (userStr) {
        const user = JSON.parse(userStr);
        setUserRole(user.role || ""); 
      }
    } catch (e) {
      console.error("Error reading user role:", e);
    }
  }, []);

  const menuItems = [
    { id: "dashboard", label: "ภาพรวม", icon: <LayoutDashboard size={26} /> },
    { id: "products", label: "ผลิตสินค้า", icon: <Package size={26} /> },
    { id: "production-tracking", label: "กำลังผลิต", icon: <Factory size={26} /> },
    { id: "stock", label: "สต็อกสินค้า", icon: <Store size={26} /> },
    { id: "sales", label: "บันทึกการขาย", icon: <BarChart3 size={26} /> },
    { id: "members", label: "บัญชีแยกประเภท", icon: <Users size={26} /> },
    { id: "reports", label: "รายงาน", icon: <FileText size={26} /> },
  ];

  if (userRole === "SuperAdmin" || userRole === "Admin") {
      menuItems.push({ 
          id: "admin_panel", 
          label: "ผู้ดูแลระบบ", 
          icon: <ShieldCheck size={26} className="text-indigo-500" />
      });
  }

  const handleLogout = () => {
    setCustomModal({
      isOpen: true,
      title: 'ยืนยันการออกจากระบบ?',
      text: "คุณต้องการออกจากระบบใช่หรือไม่",
      type: 'warning',
      showCancel: true,
      confirmText: 'ใช่, ออกจากระบบ',
      cancelText: 'ยกเลิก',
      onConfirm: () => {
        setCustomModal({
          isOpen: true,
          title: 'ออกจากระบบสำเร็จ!',
          text: 'กำลังนำคุณกลับสู่หน้าเข้าสู่ระบบ...',
          type: 'success',
          showCancel: false,
          confirmText: 'ตกลง',
          onConfirm: () => {
            localStorage.removeItem("otop_user");
            window.location.reload();
          }
        });
        setTimeout(() => {
          localStorage.removeItem("otop_user");
          window.location.reload();
        }, 1500);
      }
    });
  };

  return (
    <>
      {/* Mobile Overlay - ✅ เปลี่ยนจาก md:hidden เป็น lg:hidden */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Container - ✅ เปลี่ยน md เป็น lg ทั้งหมด */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-[85%] sm:w-80 bg-white border-r border-slate-200 transform transition-transform duration-300 ease-in-out lg:translate-x-0 flex flex-col shadow-2xl lg:shadow-none ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo Area */}
        <div className="h-24 flex items-center justify-between px-6 border-b border-slate-100 bg-gradient-to-r from-emerald-600 to-teal-600 shrink-0">
          <div className="flex items-center gap-4 text-white">
            <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm border border-white/10 shadow-sm">
              <Store size={28} />
            </div>
            <div>
              <h1 className="font-black text-lg md:text-xl tracking-tight leading-snug">
                ระบบธุรกิจอัจฉริยะ<br/>
                <span className="text-sm md:text-base font-medium opacity-90">สำหรับวิสาหกิจชุมชน</span>
              </h1>
            </div>
          </div>
          {/* ✅ เปลี่ยน md:hidden เป็น lg:hidden */}
          <button
            onClick={() => setIsMobileMenuOpen(false)}
            className="lg:hidden p-2 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition-colors active:scale-95"
          >
            <X size={28} />
          </button>
        </div>

        {/* Menu Items */}
        <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-2 custom-scrollbar">
          <p className="px-4 text-sm font-black text-slate-400 uppercase tracking-widest mb-4">
            เมนูการใช้งาน
          </p>

          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveMenu(item.id);
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl text-base md:text-lg font-bold transition-all duration-200 group relative overflow-hidden active:scale-95 ${
                activeMenu === item.id
                  ? "bg-emerald-50 text-emerald-700 shadow-sm ring-1 ring-emerald-200"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {activeMenu === item.id && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-10 bg-emerald-500 rounded-r-full shadow-sm" />
              )}
              <span
                className={`transition-transform duration-200 ${
                  activeMenu === item.id
                    ? "scale-110 text-emerald-600"
                    : "text-slate-400 group-hover:text-slate-600"
                }`}
              >
                {item.icon}
              </span>
              {item.label}
            </button>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 pb-safe">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-3 px-4 py-4 text-base md:text-lg font-black text-red-600 bg-white border-2 border-red-100 hover:bg-red-50 hover:border-red-200 rounded-2xl transition-all active:scale-95 shadow-sm"
          >
            <LogOut size={24} />
            ออกจากระบบ
          </button>
        </div>
      </aside>

      {/* --- Custom Alert Modal --- */}
      {customModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-[100] flex items-center justify-center p-4 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-sm md:max-w-md p-8 animate-in zoom-in-95 duration-200 text-center">
            <div className="flex justify-center mb-6">
              {customModal.type === 'success' && <CheckCircle2 size={70} className="text-emerald-500" />}
              {customModal.type === 'error' && <AlertCircle size={70} className="text-red-500" />}
              {customModal.type === 'warning' && <AlertCircle size={70} className="text-amber-500" />}
              {customModal.type === 'info' && <Info size={70} className="text-indigo-500" />}
              {customModal.type === 'question' && <HelpCircle size={70} className="text-indigo-500" />}
            </div>
            <h3 className="text-2xl font-black text-slate-800 mb-3">{customModal.title}</h3>
            <p className="text-base md:text-lg font-medium text-slate-500 mb-8 leading-relaxed">{customModal.text}</p>
            <div className="flex flex-col sm:flex-row justify-center gap-3">
              {customModal.showCancel && (
                <button 
                  onClick={closeAlert}
                  className="px-6 py-4 text-base md:text-lg font-black text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-2xl transition-all active:scale-95 w-full border border-slate-200"
                >
                  {customModal.cancelText}
                </button>
              )}
              <button 
                onClick={() => {
                  if (customModal.onConfirm) {
                    customModal.onConfirm();
                  } else {
                    closeAlert();
                  }
                }}
                className={`px-6 py-4 text-base md:text-lg font-black text-white rounded-2xl transition-all active:scale-95 shadow-lg w-full ${
                  customModal.type === 'error' || customModal.type === 'warning' 
                    ? 'bg-red-500 hover:bg-red-600 shadow-red-500/30' 
                    : customModal.type === 'info' || customModal.type === 'question'
                      ? 'bg-indigo-500 hover:bg-indigo-600 shadow-indigo-500/30'
                      : 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/30'
                }`}
              >
                {customModal.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}