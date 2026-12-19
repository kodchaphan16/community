import React, { useState, useMemo, useEffect } from "react";
import {
  Search,
  Filter,
  ShoppingBag,
  Plus,
  Loader2,
  Receipt,
  Calendar,
  User,
  Monitor,
  Store,
  Smartphone,
  X,
  Box,
  AlertCircle,
  CheckCircle2,
  Info,
  HelpCircle,
  FileSpreadsheet,
} from "lucide-react";
import { apiUrl } from "../config";

export default function SalesRecord({ onCreate }) {
  const [salesData, setSalesData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [orgName, setOrgName] = useState("");
  const [isXlsxReady, setIsXlsxReady] = useState(false);

  // State สำหรับ Modal รายละเอียดบิล
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderItems, setOrderItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(false);

  // Custom Alert Modal State (Senior-Friendly)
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

  const showAlert = (title, text, type = "info") => {
    setCustomModal({
      isOpen: true,
      title,
      text,
      type,
      showCancel: false,
      confirmText: "ตกลง",
      onConfirm: null,
    });
  };

  const closeAlert = () => {
    setCustomModal((prev) => ({ ...prev, isOpen: false }));
  };

  // โหลด XLSX Library
  useEffect(() => {
    if (window.XLSX) {
      setIsXlsxReady(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://cdn.sheetjs.com/xlsx-0.20.1/package/dist/xlsx.full.min.js";
    script.async = true;
    script.onload = () => setIsXlsxReady(true);
    document.body.appendChild(script);
  }, []);

  // ดึงข้อมูลบิลขาย
  useEffect(() => {
    let orgId = "";
    try {
      const userStr = localStorage.getItem("otop_user");
      if (userStr) {
        const user = JSON.parse(userStr);
        orgId = user.organization_id;
        setOrgName(user.org_name || "");
      }
    } catch (e) {
      console.error(e);
    }

    if (!orgId) {
      setLoading(false);
      return;
    }

    fetch(apiUrl(`/orders?org_id=${orgId}`))
      .then((res) => res.json())
      .then((data) => {
        // ✅ ป้องกันค่า null/undefined จาก API
        setSalesData(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Fetch Error:", err);
        setLoading(false);
      });
  }, []);

  // ✅ ระบบค้นหาพร้อมป้องกันจอขาว (Null Safety)
  const filteredData = useMemo(() => {
    return salesData
      .filter((item) => {
        if (!item) return false;
        const searchLower = String(searchTerm || "").toLowerCase();
        const matchId = String(item.id || "").includes(searchLower);
        const matchName = String(item.customer_name || "").toLowerCase().includes(searchLower);
        
        // กรองเฉพาะบิลเงินสด
        const isCash = item.payment_method === "Cash" || item.payment_method === "เงินสด";
        
        return (matchId || matchName) && isCash;
      })
      .sort((a, b) => b.id - a.id);
  }, [salesData, searchTerm]);

  // คำนวณยอดขายรวม
  const totalRevenue = filteredData.reduce(
    (sum, item) => sum + Number(item?.total_amount || 0),
    0,
  );

  // ฟังก์ชัน Export Excel (XLSX)
  const handleExportExcel = () => {
    if (!isXlsxReady || !window.XLSX) {
      return showAlert(
        "ระบบยังไม่พร้อม",
        "กำลังโหลดส่วนประกอบสำหรับการส่งออกไฟล์ กรุณาลองใหม่ในอีกสักครู่",
        "warning",
      );
    }

    if (filteredData.length === 0) {
      return showAlert("ไม่พบข้อมูล", "ไม่มีรายการขายสำหรับส่งออก", "info");
    }

    const timestamp = new Date().toLocaleString("th-TH");

    const reportHeader = [
      ["รายงานบันทึกการขาย (เงินสด)"],
      [`กลุ่มวิสาหกิจ: ${orgName}`],
      [`วันที่พิมพ์รายงาน: ${timestamp}`],
      [`จำนวนรายการทั้งหมด: ${filteredData.length} รายการ`],
      [`ยอดขายรวมสุทธิ: ${totalRevenue.toLocaleString()} บาท`],
      [], 
      ["เลขที่บิล", "วันที่", "เวลา", "ยอดสุทธิ (บาท)"], 
    ];

    const reportRows = filteredData.map((item) => [
      `#${item.id}`,
      new Date(item.order_date).toLocaleDateString("th-TH"),
      new Date(item.order_date).toLocaleTimeString("th-TH", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      Number(item.total_amount || 0),
    ]);

    const finalContent = [...reportHeader, ...reportRows];

    const XLSX_LIB = window.XLSX;
    const wb = XLSX_LIB.utils.book_new();
    const ws = XLSX_LIB.utils.aoa_to_sheet(finalContent);

    ws["!cols"] = [{ wch: 15 }, { wch: 15 }, { wch: 12 }, { wch: 20 }];

    XLSX_LIB.utils.book_append_sheet(wb, ws, "Sales_Record");
    XLSX_LIB.writeFile(wb, `รายงานการขาย_${orgName}.xlsx`);
  };

  const handleRowClick = async (order) => {
    setSelectedOrder(order);
    setLoadingItems(true);
    try {
      const res = await fetch(apiUrl(`/orders/${order.id}/items`));
      const data = await res.json();
      setOrderItems(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching items:", error);
    } finally {
      setLoadingItems(false);
    }
  };

  const closeModal = () => {
    setSelectedOrder(null);
    setOrderItems([]);
  };

  if (loading)
    return (
      <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-4">
        <Loader2 className="animate-spin text-indigo-500" size={60} />
        <p className="text-xl font-bold text-slate-500">กำลังโหลดข้อมูลการขาย...</p>
      </div>
    );

  return (
    <div className="w-full flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-2 duration-300 font-sans pb-24 md:pb-10 relative">
      
      {/* -------------------- HEADER -------------------- */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-5">
        <div>
          <h1 className="text-3xl md:text-4xl font-black text-slate-800 flex items-center gap-4">
            <span className="p-3 bg-indigo-100 text-indigo-700 rounded-2xl shadow-sm">
              <Receipt size={32} />
            </span>
            บันทึกการขาย
          </h1>
          <p className="text-slate-500 text-base mt-2 ml-1 font-bold uppercase tracking-wider">
            วิสาหกิจ: <span className="text-indigo-600">{orgName}</span>
          </p>
        </div>
        
        {/* Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
          <button
            onClick={handleExportExcel}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-4 bg-emerald-50 text-emerald-700 border-2 border-emerald-200 rounded-2xl hover:bg-emerald-100 font-black text-lg transition-all active:scale-95 shadow-sm"
          >
            <FileSpreadsheet size={24} /> ส่งออก Excel
          </button>
          <button
            onClick={onCreate}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 shadow-xl shadow-indigo-600/20 font-black text-lg transition-all active:scale-95"
          >
            <Plus size={24} strokeWidth={3} /> เปิดบิลขายใหม่
          </button>
        </div>
      </div>

      {/* -------------------- STATS CARDS -------------------- */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        <div className="bg-gradient-to-br from-indigo-600 to-violet-600 p-8 md:p-10 rounded-[2rem] md:rounded-[2.5rem] shadow-xl text-white relative overflow-hidden group">
          <div className="absolute -right-10 -top-10 w-48 h-48 bg-white/10 rounded-full blur-3xl group-hover:scale-110 transition-transform"></div>
          <div className="relative z-10">
             <p className="text-indigo-100 text-base md:text-lg font-bold uppercase tracking-wider mb-2">
               ยอดขายเงินสดรวม
             </p>
             <h2 className="text-5xl md:text-6xl font-black tracking-tight flex items-baseline gap-3 truncate">
               {totalRevenue.toLocaleString()}{" "}
               <span className="text-2xl md:text-3xl font-bold opacity-80">บาท</span>
             </h2>
          </div>
        </div>

        <div className="bg-white p-8 md:p-10 rounded-[2rem] md:rounded-[2.5rem] shadow-sm border border-slate-200 flex flex-col justify-center transition-all hover:shadow-md">
          <p className="text-slate-400 text-base md:text-lg font-bold uppercase tracking-wider mb-2">
            จำนวนบิลเงินสดทั้งหมด
          </p>
          <h2 className="text-5xl md:text-6xl font-black text-slate-800 flex items-baseline gap-3">
            {filteredData.length}{" "}
            <span className="text-2xl md:text-3xl text-slate-400 font-bold">รายการ</span>
          </h2>
        </div>
      </div>

      {/* -------------------- SEARCH BAR -------------------- */}
      <div className="bg-white p-3 md:p-4 rounded-3xl shadow-sm border border-slate-200 flex gap-3 items-center relative z-20">
        <div className="relative flex-1">
          <Search
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            size={24}
          />
          <input
            type="text"
            placeholder="ค้นหาเลขที่บิล, หรือชื่อลูกค้า..."
            className="w-full pl-12 pr-4 h-14 md:h-16 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 placeholder:text-slate-400 font-bold text-lg md:text-xl transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* -------------------- TABLE & CARDS -------------------- */}
      <div className="bg-transparent md:bg-white md:rounded-[2.5rem] md:shadow-sm md:border md:border-slate-200 overflow-hidden flex-1 flex flex-col">
        
        {/* 💻 Desktop Table (ซ่อนบนจอเล็ก) */}
        <div className="hidden md:block overflow-x-auto custom-scrollbar min-h-[400px]">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-sm font-black uppercase tracking-wider">
              <tr>
                <th className="p-6 pl-8">เลขที่บิล</th>
                <th className="p-6">วันที่ & เวลา</th>
                <th className="p-6">ชื่อลูกค้า</th>
                <th className="p-6 text-center">ช่องทางการขาย</th>
                <th className="p-6 pr-8 text-right">ยอดสุทธิ (บาท)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-base">
              {filteredData.length > 0 ? (
                filteredData.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => handleRowClick(item)}
                    className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                  >
                    <td className="p-6 pl-8">
                      <span className="font-black text-lg text-indigo-700 bg-indigo-50 px-4 py-2 rounded-xl border border-indigo-100 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                        #{item.id}
                      </span>
                    </td>
                    <td className="p-6 text-slate-600">
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-800 flex items-center gap-2">
                          <Calendar size={18} className="text-slate-400" />
                          {new Date(item.order_date).toLocaleDateString("th-TH")}
                        </span>
                        <span className="text-sm font-bold text-slate-400 pl-7 mt-0.5">
                          {new Date(item.order_date).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })} น.
                        </span>
                      </div>
                    </td>
                    <td className="p-6 font-black text-lg text-slate-700">
                      {item.customer_name || "ลูกค้าทั่วไป"}
                    </td>
                    <td className="p-6 text-center">
                      <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-white border-2 border-slate-100 text-slate-600 text-sm font-bold shadow-sm">
                        {item.channel === "Online" ? <Monitor size={16} className="text-blue-500" /> : item.channel === "Store" ? <Store size={16} className="text-emerald-500" /> : <Smartphone size={16} className="text-purple-500" />}
                        {item.channel || "หน้าร้าน"}
                      </span>
                    </td>
                    <td className="p-6 pr-8 text-right">
                      <span className="text-2xl font-black text-indigo-600">
                        {Number(item.total_amount || 0).toLocaleString()}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="py-32 text-center text-slate-400">
                     <div className="flex flex-col items-center gap-4">
                        <div className="w-24 h-24 bg-slate-50 border-2 border-dashed border-slate-200 rounded-full flex items-center justify-center mb-2">
                           <ShoppingBag size={48} className="text-slate-300 opacity-70" />
                        </div>
                        <p className="font-black text-2xl text-slate-500">ไม่พบรายการขาย</p>
                        <p className="text-base font-bold text-slate-400">ลองเปลี่ยนคำค้นหา หรือเปิดบิลใหม่ดูนะครับ</p>
                     </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 📱 Mobile Card List (แสดงเฉพาะจอมือถือ) */}
        <div className="md:hidden flex flex-col gap-4">
           {filteredData.length > 0 ? (
               filteredProductsMobile(filteredData, handleRowClick)
           ) : (
               <div className="bg-white rounded-[2rem] border border-slate-200 p-12 text-center flex flex-col items-center">
                   <div className="w-20 h-20 bg-slate-50 border-2 border-dashed border-slate-200 rounded-full flex items-center justify-center mb-4">
                       <ShoppingBag size={40} className="text-slate-300 opacity-70" />
                   </div>
                   <p className="font-black text-xl text-slate-500">ไม่พบรายการขาย</p>
               </div>
           )}
        </div>
      </div>

      {/* -------------------- ✅ MODAL DETAILS -------------------- */}
      {selectedOrder && (
        <div className="fixed inset-0 z-[110] flex items-end md:items-center justify-center p-0 md:p-6 pointer-events-none">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300 pointer-events-auto" onClick={closeModal} />
          
          <div className="bg-white w-full md:max-w-3xl rounded-t-[2.5rem] md:rounded-[3rem] max-h-[90vh] flex flex-col pointer-events-auto relative z-10 animate-in slide-in-from-bottom-10 md:zoom-in-95 duration-300 shadow-2xl">
            
            {/* Drag Handle Mobile */}
            <div className="w-full flex justify-center pt-4 pb-2 md:hidden" onClick={closeModal}>
              <div className="w-16 h-1.5 bg-slate-200 rounded-full"></div>
            </div>

            {/* Header */}
            <div className="p-6 md:p-8 border-b-2 border-slate-100 flex justify-between items-center bg-white rounded-t-[3rem]">
              <div className="flex items-center gap-3 md:gap-4">
                <div className="p-3 md:p-4 bg-indigo-100 text-indigo-700 rounded-2xl">
                   <Receipt size={28} />
                </div>
                <div>
                   <h3 className="font-black text-2xl md:text-3xl text-slate-800">
                     บิล #{selectedOrder.id}
                   </h3>
                   <p className="text-sm md:text-base font-bold text-slate-400 mt-1">รายละเอียดสินค้าที่ขาย</p>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="p-3 bg-slate-100 text-slate-500 hover:bg-red-100 hover:text-red-600 rounded-full transition-colors active:scale-95"
              >
                <X size={28} />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 md:p-8 overflow-y-auto flex-1 custom-scrollbar pb-10">
              {loadingItems ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                  <Loader2 className="animate-spin text-indigo-500" size={60} />
                  <p className="font-bold text-lg text-slate-500">กำลังโหลดรายการสินค้า...</p>
                </div>
              ) : (
                <div className="space-y-6 md:space-y-8">
                  
                  {/* Info Box */}
                  <div className="flex flex-col sm:flex-row justify-between p-5 md:p-6 bg-indigo-50 border-2 border-indigo-100 rounded-3xl gap-4">
                    <div>
                      <p className="text-indigo-400 text-xs md:text-sm font-black uppercase tracking-wider mb-1">
                        ลูกค้า / ผู้ซื้อ
                      </p>
                      <p className="font-black text-xl md:text-2xl text-indigo-900 flex items-center gap-2">
                        <User size={24} className="opacity-50"/> {selectedOrder.customer_name || "ลูกค้าทั่วไป"}
                      </p>
                    </div>
                    <div className="sm:text-right">
                      <p className="text-indigo-400 text-xs md:text-sm font-black uppercase tracking-wider mb-1">
                        ช่องทางการจำหน่าย
                      </p>
                      <p className="font-black text-xl md:text-2xl text-indigo-900 flex items-center sm:justify-end gap-2">
                        {selectedOrder.channel === "Online" ? <Monitor size={24} className="opacity-50" /> : selectedOrder.channel === "Store" ? <Store size={24} className="opacity-50" /> : <Smartphone size={24} className="opacity-50" />}
                        {selectedOrder.channel || "หน้าร้าน"}
                      </p>
                    </div>
                  </div>

                  {/* Items List */}
                  <div>
                      <h4 className="font-black text-lg md:text-xl text-slate-800 mb-4 flex items-center gap-2">
                         <Box size={24} className="text-slate-400"/> รายการสินค้า ({orderItems.length})
                      </h4>
                      <div className="border-2 border-slate-100 rounded-3xl overflow-hidden shadow-sm">
                        <table className="w-full text-left">
                          <thead className="bg-slate-50 text-slate-500 text-sm md:text-base font-black border-b-2 border-slate-100">
                            <tr>
                              <th className="p-4 md:p-5 pl-6">ชื่อสินค้า</th>
                              <th className="p-4 md:p-5 text-center w-32">จำนวน</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y-2 divide-slate-50 bg-white">
                            {orderItems.map((item, idx) => (
                              <tr key={idx} className="hover:bg-slate-50 transition-colors">
                                <td className="p-4 md:p-5 pl-6">
                                  <p className="font-black text-lg text-slate-700">
                                    {item?.product_name || "ไม่ระบุชื่อสินค้า"}
                                  </p>
                                </td>
                                <td className="p-4 md:p-5 text-center">
                                  <span className="inline-block bg-slate-100 text-slate-700 font-black text-lg px-4 py-1.5 rounded-xl border border-slate-200">
                                     {item?.quantity || 0} <span className="text-sm opacity-70">{item?.unit || "ชิ้น"}</span>
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Footer Summary */}
            <div className="p-6 md:p-8 border-t-2 border-slate-100 bg-slate-50 flex justify-between items-center pb-safe">
              <span className="text-slate-500 font-black uppercase tracking-widest text-sm md:text-base">
                ยอดสุทธิรวม
              </span>
              <span className="text-4xl md:text-5xl font-black text-indigo-600 truncate pl-4">
                ฿{Number(selectedOrder?.total_amount || 0).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* --- Custom Alert Modal --- */}
      {customModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-[120] flex items-center justify-center p-4 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-sm md:max-w-md p-8 animate-in zoom-in-95 duration-200 text-center">
            <div className="flex justify-center mb-6">
              {customModal.type === "success" && <CheckCircle2 size={70} className="text-emerald-500" />}
              {customModal.type === "error" && <AlertCircle size={70} className="text-red-500" />}
              {customModal.type === "warning" && <AlertCircle size={70} className="text-amber-500" />}
              {customModal.type === "info" && <Info size={70} className="text-indigo-500" />}
            </div>
            <h3 className="text-2xl font-black text-slate-800 mb-3">{customModal.title}</h3>
            <p className="text-lg font-medium text-slate-500 mb-8 leading-relaxed">{customModal.text}</p>
            <div className="flex flex-col sm:flex-row justify-center gap-3">
              {customModal.showCancel && (
                <button
                  onClick={closeAlert}
                  className="px-6 py-4 text-lg font-black text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-2xl transition-colors w-full active:scale-95 border border-slate-200"
                >
                  {customModal.cancelText}
                </button>
              )}
              <button
                onClick={() => {
                  if (customModal.onConfirm) customModal.onConfirm();
                  else closeAlert();
                }}
                className={`px-6 py-4 text-lg font-black text-white rounded-2xl transition-all shadow-lg w-full active:scale-95 ${customModal.type === "error" || customModal.type === "warning" ? "bg-red-500 hover:bg-red-600 shadow-red-500/30" : "bg-indigo-500 hover:bg-indigo-600 shadow-indigo-500/30"}`}
              >
                {customModal.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// 📱 Sub-Component สำหรับวาดการ์ดบนมือถือ
function filteredProductsMobile(filteredData, handleRowClick) {
    return filteredData.map((item) => (
        <div 
            key={item.id} 
            onClick={() => handleRowClick(item)}
            className="bg-white p-5 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col gap-4 active:scale-[0.98] transition-transform cursor-pointer"
        >
            <div className="flex justify-between items-center pb-3 border-b border-slate-50">
                <div className="text-sm font-bold text-slate-500 flex items-center gap-2">
                    <Calendar size={18} className="text-slate-400"/>
                    {new Date(item.order_date).toLocaleDateString("th-TH")} 
                </div>
                <span className="font-black text-lg text-indigo-700 bg-indigo-50 px-3 py-1 rounded-xl border border-indigo-100">
                    #{item.id}
                </span>
            </div>

            <div>
                <p className="text-xs font-bold text-slate-400 mb-1 uppercase">ชื่อลูกค้า</p>
                <p className="font-black text-xl text-slate-800">{item.customer_name || "ลูกค้าทั่วไป"}</p>
            </div>

            <div className="flex items-end justify-between mt-2">
                <div>
                   <p className="text-xs font-bold text-slate-400 mb-1 uppercase">ช่องทาง</p>
                   <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-sm font-bold">
                       {item.channel === "Online" ? <Monitor size={14} className="text-blue-500" /> : item.channel === "Store" ? <Store size={14} className="text-emerald-500" /> : <Smartphone size={14} className="text-purple-500" />}
                       {item.channel || "หน้าร้าน"}
                   </span>
                </div>
                <div className="text-right">
                   <p className="text-xs font-bold text-slate-400 mb-1 uppercase">ยอดสุทธิ</p>
                   <span className="text-2xl font-black text-indigo-600">
                     ฿{Number(item.total_amount || 0).toLocaleString()}
                   </span>
                </div>
            </div>
        </div>
    ));
}