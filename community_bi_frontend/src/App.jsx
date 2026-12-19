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
import AuthPage from "./components/AuthPage";
import AdminDashboard from "./components/AdminDashboard";

export default function App() {
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  
  const [activeMenu, setActiveMenu] = useState(() => {
    const savedMenu = localStorage.getItem("active_menu");
    return savedMenu ? savedMenu : "dashboard";
  });
  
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
      case "dashboard": return `ภาพรวมธุรกิจ`;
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
      <div className="flex bg-slate-100 text-slate-700 font-sans min-h-screen">

        <Sidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} isMobileMenuOpen={isMobileMenuOpen} setIsMobileMenuOpen={setIsMobileMenuOpen} />

        <main className="flex-1 flex flex-col h-screen overflow-hidden relative">

          {isAdminViewing && (
            <div className="bg-orange-500 text-white px-4 py-3 flex justify-between items-center shadow-md z-30">
              <div className="flex items-center gap-3 text-sm md:text-base font-bold animate-pulse">
                <EyeOff size={24} />
                <span>คุณกำลังดูข้อมูลในนาม: {user.org_name} ({user.username})</span>
              </div>
              <button onClick={handleExitAdminView} className="bg-white text-orange-600 px-4 py-2 rounded-xl text-sm font-black hover:bg-orange-50 active:scale-95 transition-all shadow-sm">
                กลับสู่ระบบ Admin
              </button>
            </div>
          )}

          <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 flex justify-between items-center shrink-0 shadow-sm z-20">
            <div className="flex items-center gap-3 sm:gap-4 shrink-0">
              {/* ✅ เปลี่ยนปุ่มให้ใช้ lg:hidden เพื่อให้โผล่มาตอนเปิดใน Tablet */}
              <button 
                onClick={() => setIsMobileMenuOpen(true)} 
                className="lg:hidden p-2.5 sm:p-3 bg-white border-2 border-slate-200 rounded-xl text-slate-700 hover:bg-slate-50 shadow-sm active:scale-95 transition-all shrink-0"
              >
                <Menu size={32} />
              </button>
              
              <div className="min-w-0">
                <h2 className="text-xl md:text-3xl font-black text-slate-800 tracking-tight truncate">{getPageTitle()}</h2>
                <p className="text-xs md:text-base font-bold text-slate-500 flex items-center gap-2 mt-1 truncate">
                  <span className={`w-2.5 h-2.5 rounded-full animate-pulse shrink-0 ${isAdminViewing ? "bg-orange-500" : "bg-emerald-500"}`}></span>
                  ระบบออนไลน์ • {user.org_name || "สาขาสุราษฎร์ธานี"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:gap-4 shrink-0">
              <button className="relative p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-600 transition-colors">
                <Bell size={24} />
                <span className="absolute top-2 right-2 w-3 h-3 bg-red-500 border-2 border-white rounded-full"></span>
              </button>

              {/* ✅ เปลี่ยนการซ่อนข้อความโปรไฟล์ให้ใช้ lg:flex เพื่อไม่ให้เบียดบนหน้าจอ Tablet */}
              <div className="hidden lg:flex items-center gap-4 pl-4 border-l-2 border-slate-100">
                <div className="text-right">
                  <p className="text-base font-black text-slate-800">{user.username || "User"}</p>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{user.role || "สมาชิก"}</p>
                </div>
              </div>
              <button onClick={handleLogout} className="group relative bg-slate-50 rounded-full p-1 border border-slate-200 hover:border-red-200 hover:bg-red-50 transition-all">
                <UserCircle size={44} className="text-slate-400 group-hover:text-red-500 transition-colors" />
                <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-1 border border-slate-200 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm">
                  <LogOut size={14} className="text-red-500" />
                </div>
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
            <div className="max-w-[1600px] mx-auto">
              {activeMenu === "dashboard" && <DashboardHome />}
              {activeMenu === "products" && <ProductManagement onCreate={() => setActiveMenu("add-product")} />}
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