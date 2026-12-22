import React, { useState, useEffect, useCallback } from "react";
import { Bell, Menu, UserCircle, LogOut, EyeOff } from "lucide-react";
import Swal from "sweetalert2";

// --- Import Components ---
import Sidebar from "./components/Sidebar";
import DashboardHome from "./components/DashboardHome";
import ProductManagement from "./components/ProductManagement";
import AddProduct from "./components/AddProduct";
import StockMovement from "./components/StockMovement";
import StockView from "./components/StockView";
import SalesRecord from "./components/SalesRecord";
import SalesAction from "./components/SalesAction";
import ReportAnalytics from "./components/ReportAnalytics";
import GeneralLedger from "./components/GeneralLedger";
import ProductionCalculator from "./components/ProductionCalculator";
import ProductionTracking from "./components/ProductionTracking";
import ForecastDashboard from "./components/ForecastDashboard";
import AuthPage from "./components/AuthPage";
import AdminDashboard from "./components/AdminDashboard";

export default function App() {
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  
  const [activeMenu, setActiveMenu] = useState(() => {
    const savedMenu = localStorage.getItem("active_menu");
    return savedMenu ? savedMenu : "forecast";
  });
  const [productTab, setProductTab] = useState("list");
  
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAdminViewing, setIsAdminViewing] = useState(false);

  const [ledgerEntries, setLedgerEntries] = useState(() => {
    const savedData = localStorage.getItem("myLedgerData");
    return savedData ? JSON.parse(savedData) : [];
  });

  useEffect(() => {
    const savedUser = localStorage.getItem("otop_user");
    const originalAdmin = localStorage.getItem("original_admin");

    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    if (originalAdmin) {
      setIsAdminViewing(true);
    }
    setLoadingAuth(false);
  }, []);

  useEffect(() => {
    if (!user) return; 

    let timeoutId;

    const handleTimeout = () => {
      if (isAdminViewing) {
        const originalAdmin = localStorage.getItem("original_admin");
        Swal.fire({
          title: 'ไม่มีการใช้งาน',
          text: 'ระบบกำลังนำคุณกลับสู่โหมดผู้ดูแลระบบ...',
          icon: 'info',
          timer: 2000,
          showConfirmButton: false
        }).then(() => {
          if (originalAdmin) {
            localStorage.setItem("otop_user", originalAdmin);
            localStorage.removeItem("original_admin");
          }
          window.location.reload();
        });
      } else {
        Swal.fire({
          title: 'หมดเวลาการใช้งาน',
          text: 'ไม่มีการเคลื่อนไหวเกินกำหนด ระบบจะออกจากระบบเพื่อความปลอดภัย',
          icon: 'warning',
          timer: 3000,
          showConfirmButton: false
        }).then(() => {
          setUser(null);
          localStorage.removeItem("otop_user");
          localStorage.removeItem("original_admin");
          setIsAdminViewing(false);
          window.location.reload();
        });
      }
    };

    const resetTimer = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(handleTimeout, 7200000); 
    };

    const events = ["mousedown", "mousemove", "keypress", "scroll", "touchstart"];
    events.forEach((name) => window.addEventListener(name, resetTimer));

    resetTimer();

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      events.forEach((name) => window.removeEventListener(name, resetTimer));
    };
  }, [user, isAdminViewing]);

  useEffect(() => {
    localStorage.setItem("myLedgerData", JSON.stringify(ledgerEntries));
  }, [ledgerEntries]);

  useEffect(() => {
    localStorage.setItem("active_menu", activeMenu);
  }, [activeMenu]);

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    localStorage.setItem("otop_user", JSON.stringify(userData));
    localStorage.removeItem("original_admin");
    setIsAdminViewing(false);
  };

  const handleLogout = () => {
    Swal.fire({
      title: 'ยืนยันการออกจากระบบ?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'ใช่, ออกจากระบบ',
      cancelButtonText: 'ยกเลิก'
    }).then((result) => {
      if (result.isConfirmed) {
        setUser(null);
        localStorage.removeItem("otop_user");
        localStorage.removeItem("original_admin");
        setIsAdminViewing(false);
        window.location.reload();
      }
    });
  };

  const handleAdminSwitchUser = (targetUser) => {
    Swal.fire({
      title: 'สลับบัญชี...',
      text: `เข้าสู่ระบบในนาม "${targetUser.username}"`,
      icon: 'success',
      timer: 1000,
      showConfirmButton: false
    }).then(() => {
      localStorage.setItem("original_admin", JSON.stringify(user));
      localStorage.setItem("otop_user", JSON.stringify(targetUser));
      window.location.reload();
    });
  };

  const handleExitAdminView = () => {
    const originalAdmin = localStorage.getItem("original_admin");
    if (originalAdmin) {
      localStorage.setItem("otop_user", originalAdmin);
      localStorage.removeItem("original_admin");
    }
    window.location.reload();
  };

  const handleRecordSale = (saleData) => {
    const newEntry = {
      date: new Date().toISOString().split("T")[0],
      description: saleData.description || `ขายสินค้า (${saleData.itemsCount || 0} รายการ)`,
      category: "รายรับ (ขายสินค้า)",
      ref: saleData.ref || `POS-${Date.now().toString().slice(-6)}`,
      debit: parseFloat(saleData.totalAmount) || 0,
      credit: 0,
      timestamp: Date.now(),
    };
    setLedgerEntries((prev) => [...prev, newEntry]);
  };

  const getPageTitle = () => {
    switch (activeMenu) {
      case "forecast": return `พยากรณ์ & แนะนำการผลิต`;
      case "dashboard": return `ภาพรวมธุรกิจ (เดิม)`;
      case "products": return `จัดการสินค้า`;
      case "add-product": return `เพิ่มสินค้าใหม่`;
      case "stock": return `สต็อกสินค้า`;
      case "stock-view": return `ตรวจสอบสต็อกสินค้า`;
      case "sales": return `ข้อมูลการขาย`;
      case "sale-action": return `จุดขายหน้าร้าน`;
      case "production": return `คำนวณต้นทุนการผลิต`;
      case "production-tracking": return `บันทึกการผลิต (กำลังผลิต)`;
      case "members": return `บัญชีแยกประเภท`;
      case "reports": return `รายงานวิเคราะห์`;
      case "admin_panel": return `จัดการระบบ`;
      default: return "OTOP Enterprise System";
    }
  };

  if (loadingAuth) return null;
  if (!user) return <AuthPage onLoginSuccess={handleLoginSuccess} />;

  return (
    <>
      <div className="flex bg-[#f4f6fb] text-slate-800 font-sans min-h-screen">

        <Sidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} isMobileMenuOpen={isMobileMenuOpen} setIsMobileMenuOpen={setIsMobileMenuOpen} />

        <main className="flex-1 flex flex-col h-screen overflow-hidden relative">

          {isAdminViewing && (
            <div className="bg-amber-500 text-white px-4 py-2.5 flex justify-between items-center shadow-sm z-30">
              <div className="flex items-center gap-2.5 text-sm font-semibold">
                <EyeOff size={20} />
                <span>กำลังดูข้อมูลในนาม: {user.org_name} ({user.username})</span>
              </div>
              <button onClick={handleExitAdminView} className="bg-white text-amber-700 px-3.5 py-1.5 rounded-lg text-xs font-bold hover:bg-amber-50 transition-all shadow-sm">
                กลับสู่โหมด Admin
              </button>
            </div>
          )}

          <header className="bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 h-20 flex justify-between items-center shrink-0 z-20">
            <div className="flex items-center gap-3 sm:gap-4 shrink-0">
              <button 
                onClick={() => setIsMobileMenuOpen(true)} 
                className="lg:hidden p-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 transition-colors shrink-0"
              >
                <Menu size={24} />
              </button>
              
              <div className="min-w-0">
                <h2 className="text-lg md:text-2xl font-bold text-slate-900 tracking-tight truncate">{getPageTitle()}</h2>
                <p className="text-xs md:text-sm font-medium text-slate-500 flex items-center gap-2 mt-0.5 truncate">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${isAdminViewing ? "bg-amber-500" : "bg-indigo-500"}`}></span>
                  {user.org_name || "วิสาหกิจชุมชนตำบลท่าเคย"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button className="relative p-2.5 bg-slate-100/80 hover:bg-slate-200/70 rounded-xl text-slate-600 transition-colors">
                <Bell size={20} />
                <span className="absolute top-2 right-2 w-2 h-2 bg-indigo-600 rounded-full"></span>
              </button>

              <div className="hidden lg:flex items-center gap-3 pl-3 border-l border-slate-200">
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-800 leading-tight">{user.username || "User"}</p>
                  <p className="text-[11px] font-semibold text-indigo-600 uppercase tracking-wider">{user.role || "สมาชิก"}</p>
                </div>
              </div>
              <button onClick={handleLogout} title="ออกจากระบบ" className="group relative bg-indigo-50 rounded-full p-1 border border-indigo-100 hover:border-rose-200 hover:bg-rose-50 transition-all">
                <UserCircle size={36} className="text-indigo-500 group-hover:text-rose-500 transition-colors" />
                <div className="absolute -bottom-0.5 -right-0.5 bg-white rounded-full p-0.5 border border-slate-200 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm">
                  <LogOut size={12} className="text-rose-500" />
                </div>
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
            <div className="max-w-[1600px] mx-auto">
              {activeMenu === "forecast" && <ForecastDashboard />}
              {activeMenu === "dashboard" && <DashboardHome />}
              {activeMenu === "products" && (
                <div className="space-y-5">
                  <div className="inline-flex p-1 bg-white border border-slate-200 rounded-xl">
                    {[{ id: "list", label: "รายการสินค้า" }, { id: "cost", label: "คำนวณต้นทุนการผลิต" }].map((t) => (
                      <button key={t.id} onClick={() => setProductTab(t.id)} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${productTab === t.id ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{t.label}</button>
                    ))}
                  </div>
                  {productTab === "list" ? <ProductManagement onCreate={() => setActiveMenu("add-product")} /> : <ProductionCalculator />}
                </div>
              )}
              {activeMenu === "add-product" && <AddProduct onBack={() => setActiveMenu("products")} />}
              {activeMenu === "stock" && <StockMovement onNavigate={(page) => setActiveMenu(page)} />}
              {activeMenu === "stock-view" && <StockView onBack={() => setActiveMenu("stock")} />}
              {activeMenu === "sales" && <SalesRecord onCreate={() => setActiveMenu("sale-action")} />}
              {activeMenu === "sale-action" && <SalesAction onBack={() => setActiveMenu("sales")} onRecordSale={handleRecordSale} />}
              {activeMenu === "production" && <ProductionCalculator />}
              {activeMenu === "production-tracking" && <ProductionTracking />}
              {activeMenu === "members" && <GeneralLedger accountName="เงินสด" accountNumber="101" initialData={ledgerEntries} />}
              {activeMenu === "reports" && <ReportAnalytics />}
              {activeMenu === "admin_panel" && <AdminDashboard onSwitchUser={handleAdminSwitchUser} />}
            </div>
          </div>
        </main>
      </div>
    </>
  );
}