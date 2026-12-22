import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Package,
  Factory,
  BarChart3,
  FileText,
  BookOpen,
  X,
  Boxes,
  LogOut,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Info,
  HelpCircle,
  Sparkles,
  TrendingUp,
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

  const primaryMenu = [
    { id: "forecast", label: "พยากรณ์ & แนะนำการผลิต", icon: <TrendingUp size={20} /> },
    { id: "production-tracking", label: "บันทึกกำลังผลิต", icon: <Factory size={20} /> },
    { id: "stock", label: "สต็อกคงเหลือ", icon: <Boxes size={20} /> },
    { id: "sales", label: "บันทึกการขาย", icon: <BarChart3 size={20} /> },
    { id: "products", label: "จัดการสินค้า", icon: <Package size={20} /> },
  ];

  const secondaryMenu = [
    { id: "dashboard", label: "ภาพรวมธุรกิจ (เดิม)", icon: <LayoutDashboard size={19} /> },
    { id: "members", label: "บัญชีแยกประเภท", icon: <BookOpen size={19} /> },
    { id: "reports", label: "รายงานวิเคราะห์", icon: <FileText size={19} /> },
  ];

  if (userRole === "SuperAdmin" || userRole === "Admin") {
    secondaryMenu.push({
      id: "admin_panel",
      label: "ผู้ดูแลระบบ",
      icon: <ShieldCheck size={19} className="text-sky-400" />,
    });
  }

  const handleLogout = () => {
    setCustomModal({
      isOpen: true,
      title: "ยืนยันการออกจากระบบ?",
      text: "คุณต้องการออกจากระบบใช่หรือไม่",
      type: "warning",
      showCancel: true,
      confirmText: "ใช่, ออกจากระบบ",
      cancelText: "ยกเลิก",
      onConfirm: () => {
        setCustomModal({
          isOpen: true,
          title: "ออกจากระบบสำเร็จ",
          text: "กำลังนำคุณกลับสู่หน้าเข้าสู่ระบบ...",
          type: "success",
          showCancel: false,
          confirmText: "ตกลง",
          onConfirm: () => {
            localStorage.removeItem("otop_user");
            window.location.reload();
          },
        });
        setTimeout(() => {
          localStorage.removeItem("otop_user");
          window.location.reload();
        }, 1200);
      },
    });
  };

  const renderNavItem = (item) => {
    const isActive = activeMenu === item.id;
    return (
      <button
        key={item.id}
        onClick={() => {
          setActiveMenu(item.id);
          setIsMobileMenuOpen(false);
        }}
        className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-[15px] font-semibold transition-all duration-200 group relative ${
          isActive
            ? "bg-indigo-600 text-white shadow-lg shadow-indigo-900/40"
            : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
        }`}
      >
        <span
          className={`transition-colors ${
            isActive ? "text-white" : "text-slate-400 group-hover:text-indigo-300"
          }`}
        >
          {item.icon}
        </span>
        <span className="truncate">{item.label}</span>
        {isActive && (
          <span className="ml-auto w-1.5 h-1.5 rounded-full bg-sky-300 shadow-[0_0_8px_#7dd3fc]" />
        )}
      </button>
    );
  };

  return (
    <>
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 z-40 lg:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-slate-950 text-slate-100 border-r border-slate-800/80 transform transition-transform duration-300 ease-in-out lg:translate-x-0 flex flex-col shadow-2xl lg:shadow-none ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="h-20 flex items-center justify-between px-5 border-b border-slate-800/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30">
              <Sparkles size={20} />
            </div>
            <div>
              <h1 className="font-bold text-base tracking-tight text-white leading-tight">
                SmartPlan AI
              </h1>
              <p className="text-[11px] font-medium text-slate-400">
                ระบบพยากรณ์และวางแผนการผลิต
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X size={22} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-5 px-3.5 space-y-6 custom-scrollbar">
          <div>
            <p className="px-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2.5">
              วางแผนและปฏิบัติการ
            </p>
            <div className="space-y-1">{primaryMenu.map(renderNavItem)}</div>
          </div>

          <div>
            <p className="px-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2.5">
              ข้อมูลเพิ่มเติม
            </p>
            <div className="space-y-1">{secondaryMenu.map(renderNavItem)}</div>
          </div>
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800/80">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-rose-300 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 hover:text-rose-200 rounded-xl transition-all"
          >
            <LogOut size={18} />
            ออกจากระบบ
          </button>
        </div>
      </aside>

      {/* Custom Alert Modal */}
      {customModal.isOpen && (
        <div className="fixed inset-0 bg-slate-950/60 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-7 text-center border border-slate-100">
            <div className="flex justify-center mb-4">
              {customModal.type === "success" && <CheckCircle2 size={56} className="text-indigo-600" />}
              {customModal.type === "error" && <AlertCircle size={56} className="text-rose-500" />}
              {customModal.type === "warning" && <AlertCircle size={56} className="text-amber-500" />}
              {customModal.type === "info" && <Info size={56} className="text-indigo-500" />}
              {customModal.type === "question" && <HelpCircle size={56} className="text-indigo-500" />}
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">{customModal.title}</h3>
            <p className="text-sm text-slate-500 mb-6 leading-relaxed">{customModal.text}</p>
            <div className="flex gap-3">
              {customModal.showCancel && (
                <button
                  onClick={closeAlert}
                  className="px-4 py-2.5 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors w-full"
                >
                  {customModal.cancelText}
                </button>
              )}
              <button
                onClick={() => {
                  if (customModal.onConfirm) customModal.onConfirm();
                  else closeAlert();
                }}
                className={`px-4 py-2.5 text-sm font-semibold text-white rounded-xl transition-colors w-full ${
                  customModal.type === "error" || customModal.type === "warning"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-indigo-600 hover:bg-indigo-700"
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
