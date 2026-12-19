import React, { useState, useMemo, useEffect } from "react";
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Banknote,
  Save,
  ArrowLeft,
  Loader2,
  Package,
  X,
  Tags,
  AlertCircle,
  CheckCircle2,
  Info,
  HelpCircle,
  Calendar,
  Check,
  History,
  Clock,
  ChevronRight,
  Receipt,
  Gift,
  Tag
} from "lucide-react";
import { apiUrl, uploadUrl } from "../config";

// --- Helper: จัดการ URL รูปภาพ (ปลอดภัยจาก Null) ---
const getSafeImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith("http") || path.startsWith("blob:") || path.startsWith("data:")) {
    return path;
  }
  return uploadUrl(path); 
};

export default function SalesAction({ onBack, onRecordSale }) {
  const getLocalDate = () => new Date().toLocaleDateString('sv-SE');

  const formatThaiDate = (dateStr, includeTime = false) => {
    if (!dateStr) return "";
    const parts = dateStr.split(" ");
    const datePart = parts[0];
    const timePart = parts[1];
    
    const [year, month, day] = datePart.split("-");
    const date = new Date(year, month - 1, day);
    
    const dateFormatted = date.toLocaleDateString('th-TH', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });

    return includeTime && timePart ? `${dateFormatted} ${timePart.substring(0, 5)} น.` : dateFormatted;
  };

  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [orgId, setOrgId] = useState(null);
  const [saleDate, setSaleDate] = useState(getLocalDate());
  const [isCartOpen, setIsCartOpen] = useState(false);
  
  const [sessionHistory, setSessionHistory] = useState([]);
  
  const [selectedBill, setSelectedBill] = useState(null);
  const [isBillModalOpen, setIsBillModalOpen] = useState(false);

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

  const showConfirm = (title, text, onConfirmCallback) => {
    setCustomModal({
      isOpen: true,
      title,
      text,
      type: "question",
      showCancel: true,
      confirmText: "ยืนยันการขาย",
      cancelText: "ยกเลิก",
      onConfirm: onConfirmCallback,
    });
  };

  const closeAlert = () => {
    setCustomModal((prev) => ({ ...prev, isOpen: false }));
  };

  useEffect(() => {
    const userStr = localStorage.getItem("otop_user");
    if (userStr) {
      const user = JSON.parse(userStr);
      setOrgId(user.organization_id);
      fetch(apiUrl(`/products?org_id=${user.organization_id}`))
        .then((res) => res.json())
        .then((data) => {
          // ✅ ป้องกันค่า Null จาก API
          setProducts(Array.isArray(data) ? data : []);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  // ✅ ระบบค้นหาพร้อมป้องกันหน้าจอขาว
  const filteredProducts = useMemo(
    () => products.filter((p) => String(p.name || "").toLowerCase().includes(String(searchTerm || "").toLowerCase())),
    [searchTerm, products]
  );

  const addToCart = (product) => {
    if (product.stock <= 0) return showAlert("สินค้าหมด!", "สินค้านี้ไม่มีในสต็อก", "error");
    const existing = cart.find((item) => item.id === product.id);
    if (existing) {
      if (existing.qty + 1 > product.stock)
        return showAlert("สต็อกไม่พอ", "จำนวนในตะกร้าเกินสต็อกที่มี", "warning");
      setCart(cart.map((item) => (item.id === product.id ? { ...item, qty: item.qty + 1 } : item)));
    } else {
      setCart([...cart, { ...product, qty: 1, discount: 0, isSample: false }]);
    }
  };

  const updateQty = (id, delta) => {
    setCart(
      cart
        .map((item) => {
          if (item.id === id) {
            const product = products.find((p) => p.id === id);
            const newQty = Math.max(0, item.qty + delta);
            if (newQty > product.stock) {
              showAlert("สต็อกไม่พอ", "ไม่สามารถเพิ่มได้มากกว่านี้", "warning");
              return item;
            }
            return { ...item, qty: newQty };
          }
          return item;
        })
        .filter((item) => item.qty > 0)
    );
  };

  const setExactQty = (id, exactQty) => {
    setCart((prevCart) =>
      prevCart
        .map((item) => {
          if (item.id === id) {
            const product = products.find((p) => p.id === id);
            let newQty = parseInt(exactQty, 10);
            if (isNaN(newQty) || newQty < 0) newQty = 0;
            
            if (newQty > product.stock) {
              showAlert("สต็อกไม่พอ", `สินค้านี้มีสต็อกสูงสุดเพียง ${product.stock} ชิ้น`, "warning");
              return { ...item, qty: product.stock }; 
            }
            return { ...item, qty: newQty };
          }
          return item;
        })
        .filter((item) => item.qty > 0) 
    );
  };

  const updateDiscount = (id, amount) => {
    setCart(
      cart.map((item) => {
        if (item.id === id) {
          let disc = Math.max(0, Number(amount));
          if (disc > item.price * item.qty) disc = item.price * item.qty;
          return { ...item, discount: disc, isSample: false };
        }
        return item;
      })
    );
  };

  const toggleSample = (id) => {
    setCart(
      cart.map((item) => {
        if (item.id === id) {
          const isS = !item.isSample;
          return { ...item, isSample: isS, discount: isS ? item.price * item.qty : 0 };
        }
        return item;
      })
    );
  };

  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.qty - (item.discount || 0), 0);
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);

  const executeSave = async () => {
    const userStr = localStorage.getItem("otop_user");
    const userData = userStr ? JSON.parse(userStr) : null;

    if (!orgId || !userData?.id) {
      return showAlert("ข้อมูลไม่ครบ", "ไม่พบข้อมูลผู้ใช้ กรุณาเข้าสู่ระบบใหม่อีกครั้ง", "error");
    }

    setCustomModal((p) => ({ ...p, isOpen: false }));

    const now = new Date();
    const currentTimeStr = now.toTimeString().split(' ')[0];
    const fullSaleDateTime = `${saleDate} ${currentTimeStr}`;

    const orderData = {
      org_id: Number(orgId),
      user_id: Number(userData.id),
      customer_name: "ลูกค้าทั่วไป",
      payment_method: "เงินสด",
      channel: "หน้าร้าน",
      total_amount: Number(totalAmount) || 0,
      sale_date: fullSaleDateTime,
      items: cart.map((item) => {
        let finalPrice = (item.price * item.qty - (item.discount || 0)) / item.qty;
        if (item.isSample || finalPrice <= 0) finalPrice = 0.01;

        return {
          product_id: item.id,
          quantity: item.qty,
          price: Number(finalPrice),
          cost: Number(item.cost) || 0,
        };
      }),
    };

    try {
      const res = await fetch(apiUrl("/orders"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderData),
      });

      const result = await res.json();

      if (res.ok) {
        const newHistory = {
          id: result.orderId,
          bill_number: result.orderId,
          time: now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
          date: formatThaiDate(saleDate),
          summary: cart.map(i => `${i.name} (x${i.qty})`).join(", "),
          total: totalAmount,
          org_name: userData.org_name || "กลุ่มวิสาหกิจชุมชน",
          channel: "หน้าร้าน",
          items: cart.map(i => ({
            name: i.name,
            qty: i.qty,
            total_price: i.isSample ? 0 : (i.price * i.qty) - (i.discount || 0),
            is_trial: i.isSample
          })),
          subtotal: cart.reduce((sum, item) => sum + (item.price * item.qty), 0),
          discount: cart.reduce((sum, item) => sum + (item.discount || 0), 0) + 
                    cart.reduce((sum, item) => sum + (item.isSample ? item.price * item.qty : 0), 0),
          net_total: totalAmount
        };
        setSessionHistory(prev => [newHistory, ...prev]);

        setCustomModal({
          isOpen: true,
          title: "สำเร็จ!",
          text: `บันทึกการขายเรียบร้อย เลขที่ #${result.orderId}`,
          type: "success",
          showCancel: false,
          confirmText: "ตกลง",
          onConfirm: () => {
            onBack(); 
            closeAlert();
          }
        });

        if (onRecordSale) {
          onRecordSale({
            totalAmount,
            ref: `ORD-${result.orderId}`,
            date: fullSaleDateTime,
          });
        }

        setCart([]);
        setIsCartOpen(false);
      } else {
        showAlert("ผิดพลาด", result.message || "Data incomplete", "error");
      }
    } catch (error) {
      showAlert("Error", "เชื่อมต่อ Server ไม่ได้ กรุณาตรวจสอบการเชื่อมต่อ", "error");
    }
  };

  const handleConfirmClick = () => {
    if (cart.length === 0) return showAlert("ตะกร้าว่าง", "กรุณาเลือกสินค้าก่อน", "warning");
    const itemsSummary = cart.map(item => `${item.name} (x${item.qty})`).join("\n");
    
    showConfirm(
      "ยืนยันการขาย?",
      `รายการสินค้า:\n${itemsSummary}\n\nยอดรวมทั้งหมด: ${totalAmount.toLocaleString()} บาท\nวันที่บันทึก: ${formatThaiDate(saleDate)}`,
      executeSave
    );
  };

  if (loading)
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-500 gap-5">
        <Loader2 className="animate-spin text-emerald-500" size={80} />
        <p className="text-2xl font-black">กำลังโหลดสินค้า...</p>
      </div>
    );

  return (
    <div className="w-full h-screen flex flex-col bg-slate-100 font-sans overflow-hidden">
      
      {/* -------------------- HEADER -------------------- */}
      <div className="bg-white border-b border-slate-200 px-4 py-4 md:px-8 flex flex-col sm:flex-row gap-4 justify-between items-center z-20 shadow-sm shrink-0">
        <div className="flex items-center gap-4 w-full">
          <button onClick={onBack} className="p-3 md:p-4 bg-slate-100 hover:bg-slate-200 rounded-2xl active:scale-95 transition-all text-slate-700">
            <ArrowLeft size={28} />
          </button>
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={28} />
            <input
              type="text"
              placeholder="ค้นหาชื่อสินค้า..."
              className="w-full pl-14 pr-4 h-14 md:h-16 rounded-2xl bg-slate-50 border-2 border-slate-200 text-lg md:text-xl font-bold focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white transition-all outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        
        {/* -------------------- LEFT: CATALOG -------------------- */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 p-4 md:p-8 overflow-y-auto pb-6 custom-scrollbar">
            
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6 mb-10">
              {filteredProducts.map((p) => {
                const inCart = cart.find(item => item.id === p.id);
                return (
                  <div
                    key={p.id}
                    onClick={() => addToCart(p)}
                    className={`bg-white p-4 rounded-3xl border-2 transition-all active:scale-[0.98] cursor-pointer relative group flex flex-col ${inCart ? "border-indigo-500 shadow-lg ring-4 ring-indigo-500/10" : "border-slate-200 shadow-sm"} ${p.stock <= 0 ? "opacity-50 grayscale pointer-events-none" : "hover:border-emerald-400 hover:shadow-md"}`}
                  >
                    {inCart && (
                      <div className="absolute -top-3 -right-3 bg-indigo-600 text-white w-12 h-12 rounded-full flex items-center justify-center text-xl font-black shadow-lg z-10 border-4 border-white">
                        {inCart.qty}
                      </div>
                    )}
                    
                    {p.stock <= 0 ? (
                      <div className="absolute top-3 left-3 px-3 py-1.5 rounded-xl text-xs md:text-sm font-black bg-rose-500 text-white shadow-md z-10 border-2 border-rose-400">
                        ❌ หมดแล้ว
                      </div>
                    ) : p.stock < 20 ? (
                      <div className="absolute top-3 left-3 px-3 py-1.5 rounded-xl text-xs md:text-sm font-black bg-orange-500 text-white shadow-md z-10 border-2 border-orange-400 animate-pulse">
                        ⚠️ เหลือน้อย ({p.stock})
                      </div>
                    ) : (
                      <div className="absolute top-3 left-3 px-3 py-1.5 rounded-xl text-xs md:text-sm font-black bg-emerald-500 text-white shadow-md z-10 border-2 border-emerald-400">
                        เหลือ {p.stock}
                      </div>
                    )}
                    
                    <div className="aspect-square bg-slate-50 rounded-2xl mb-3 overflow-hidden flex items-center justify-center p-3 relative border border-slate-100">
                      <img src={getSafeImageUrl(p.image_url) || "https://via.placeholder.com/200"} className="max-w-full max-h-full object-contain mix-blend-multiply" alt={p.name} onError={(e) => (e.target.src = "https://via.placeholder.com/200?text=No+Image")} />
                      {inCart && <div className="absolute inset-0 bg-indigo-500/10 flex items-center justify-center"><Check className="text-indigo-600 opacity-40" size={60} /></div>}
                    </div>
                    
                    <div className="flex flex-col flex-1 justify-between">
                        <h3 className="font-black text-slate-800 line-clamp-2 text-base md:text-lg leading-snug mb-3">{p.name}</h3>
                        <p className="text-emerald-600 font-black text-xl md:text-2xl mt-auto">{Number(p.price || 0).toLocaleString()} บาท</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* -------------------- ประวัติการขายในรอบนี้ -------------------- */}
            {sessionHistory.length > 0 && (
              <div className="mt-8 border-t-2 border-slate-200 pt-8 animate-in slide-in-from-bottom-4">
                <div className="flex items-center gap-3 mb-6">
                   <div className="p-3 bg-indigo-100 text-indigo-600 rounded-xl"><History size={28} /></div>
                   <h3 className="font-black text-slate-800 text-xl md:text-2xl">ประวัติการขายรอบนี้</h3>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                   {sessionHistory.map((h) => (
                     <div 
                        key={h.id} 
                        onClick={() => {
                          setSelectedBill(h);
                          setIsBillModalOpen(true);
                        }}
                        className="bg-white p-5 rounded-2xl border-2 border-slate-200 flex items-center justify-between shadow-sm transition-all hover:border-indigo-400 hover:shadow-md cursor-pointer group"
                     >
                        <div className="flex items-center gap-4">
                           <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0"><CheckCircle2 size={28} /></div>
                           <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-black text-slate-800 text-lg md:text-xl">บิล #{h.id}</span>
                                <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded-lg flex items-center gap-1 border border-slate-200">
                                  <Clock size={14}/> {h.time}
                                </span>
                              </div>
                              <p className="text-sm font-bold text-slate-500 truncate max-w-[200px] md:max-w-xs">{h.summary}</p>
                           </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                            <span className="text-xl md:text-2xl font-black text-slate-800">{h.total.toLocaleString()} บาท</span>
                            <span className="text-sm font-bold text-indigo-500 group-hover:text-indigo-600 flex items-center gap-1">ดูรายละเอียด <ChevronRight size={18} /></span>
                        </div>
                     </div>
                   ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* -------------------- RIGHT: CART (DESKTOP) -------------------- */}
        <div className="hidden lg:flex w-[480px] bg-white border-l-2 border-slate-200 flex-col shadow-2xl z-30 overflow-hidden">
          <CartContent
            cart={cart}
            setCart={setCart}
            updateQty={updateQty}
            setExactQty={setExactQty}
            updateDiscount={updateDiscount}
            toggleSample={toggleSample}
            saleDate={saleDate}
            setSaleDate={setSaleDate}
            totalAmount={totalAmount}
            onSave={handleConfirmClick}
            formatThaiDate={formatThaiDate}
          />
        </div>
      </div>

      {/* -------------------- MOBILE UI BUTTONS -------------------- */}
      <div className="lg:hidden fixed bottom-0 left-0 w-full bg-white border-t-2 border-slate-200 p-4 z-40 shadow-[0_-10px_20px_rgba(0,0,0,0.05)] pb-safe">
        <button onClick={() => setIsCartOpen(true)} className="w-full bg-slate-900 hover:bg-black text-white rounded-[2rem] py-5 px-6 flex justify-between items-center active:scale-95 transition-all shadow-xl">
          <div className="flex items-center gap-4">
            <div className="bg-emerald-500 p-2.5 rounded-2xl text-white"><ShoppingCart size={28} /></div>
            <span className="font-black text-2xl">ตะกร้า ({totalItems})</span>
          </div>
          <span className="font-black text-2xl md:text-3xl">{totalAmount.toLocaleString()} บาท</span>
        </button>
      </div>

      {/* -------------------- MOBILE CART MODAL -------------------- */}
      {isCartOpen && (
        <div className="lg:hidden fixed inset-0 z-[100] flex flex-col justify-end">
          <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm" onClick={() => setIsCartOpen(false)}></div>
          <div className="bg-white w-full rounded-t-[2.5rem] relative z-10 flex flex-col h-[90vh] animate-in slide-in-from-bottom duration-300 shadow-2xl">
            <div className="flex justify-between items-center p-6 md:p-8 border-b-2 border-slate-100">
              <h2 className="text-2xl font-black flex items-center gap-3 text-slate-800"><ShoppingCart className="text-emerald-500" size={32}/> รายการขาย</h2>
              <button onClick={() => setIsCartOpen(false)} className="p-3 bg-red-50 hover:bg-red-100 text-red-500 rounded-full transition-colors active:scale-95"><X size={28} /></button>
            </div>
            
            <div className="p-5 bg-slate-50 border-b-2 border-slate-200">
                <div className="bg-white p-5 md:p-6 rounded-3xl border-2 border-indigo-200 shadow-md relative group cursor-pointer flex justify-between items-center active:scale-95 transition-all overflow-hidden">
                    <div className="flex flex-col gap-2 pointer-events-none">
                        <label className="text-base font-bold text-indigo-500 flex items-center gap-2">
                            <Calendar size={24} /> วันที่บันทึกการขาย
                        </label>
                        <span className="text-2xl font-black text-slate-800">
                            {formatThaiDate(saleDate)}
                        </span>
                    </div>
                    <div className="bg-indigo-100 text-indigo-700 px-4 py-3 rounded-2xl font-black text-base flex items-center gap-2 pointer-events-none shadow-sm">
                        เปลี่ยน <ChevronRight size={24} className="text-indigo-600" />
                    </div>
                    <input
                        type="date"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:cursor-pointer z-10"
                        value={saleDate}
                        onChange={(e) => setSaleDate(e.target.value)}
                        max={new Date().toLocaleDateString('sv-SE')} 
                    />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar bg-slate-50">
              <CartItemsList 
                cart={cart} 
                setCart={setCart} 
                updateQty={updateQty} 
                setExactQty={setExactQty}
                updateDiscount={updateDiscount} 
                toggleSample={toggleSample} 
              />
            </div>
            <div className="p-6 md:p-8 bg-white border-t-2 border-slate-100 pb-safe shadow-[0_-10px_20px_rgba(0,0,0,0.05)]">
              <div className="flex justify-between items-end mb-6">
                <span className="text-slate-500 text-xl font-black">ยอดสุทธิรวม</span>
                <span className="text-4xl md:text-5xl font-black text-slate-900">{totalAmount.toLocaleString()} บาท</span>
              </div>
              <button onClick={handleConfirmClick} disabled={cart.length === 0} className={`w-full py-5 rounded-2xl font-black text-2xl shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3 ${cart.length > 0 ? 'bg-emerald-500 hover:bg-emerald-600 text-white' : 'bg-slate-200 text-slate-400'}`}>
                <Save size={28}/> ยืนยันการขาย
              </button>
            </div>
          </div>
        </div>
      )}

      {/* -------------------- 🌟 CUSTOM ALERT MODAL -------------------- */}
      {customModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/70 z-[120] flex items-center justify-center p-4 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md p-8 md:p-10 animate-in zoom-in-95 text-center">
            <div className="flex justify-center mb-6">
              {customModal.type === "success" ? <CheckCircle2 size={90} className="text-emerald-500" /> : customModal.type === "error" ? <AlertCircle size={90} className="text-rose-500" /> : <HelpCircle size={90} className="text-indigo-500" />}
            </div>
            <h3 className="text-2xl md:text-3xl font-black text-slate-800 mb-4">{customModal.title}</h3>
            <p className="text-slate-600 mb-8 whitespace-pre-wrap text-lg md:text-xl font-bold leading-relaxed">{customModal.text}</p>
            <div className="flex flex-col sm:flex-row gap-4">
              {customModal.showCancel && <button onClick={() => setCustomModal((p) => ({ ...p, isOpen: false }))} className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-black text-xl transition-colors active:scale-95">ยกเลิก</button>}
              <button onClick={() => customModal.onConfirm ? customModal.onConfirm() : setCustomModal((p) => ({ ...p, isOpen: false }))} className="flex-[2] py-4 bg-slate-900 hover:bg-black text-white rounded-2xl font-black text-xl active:scale-95 transition-all shadow-xl">{customModal.confirmText}</button>
            </div>
          </div>
        </div>
      )}

      <BillModal 
        isOpen={isBillModalOpen} 
        onClose={() => setIsBillModalOpen(false)} 
        billData={selectedBill} 
      />

    </div>
  );
}

// --- Sub-Components ---

function QtyInput({ item, setExactQty }) {
  const [val, setVal] = useState(item.qty);

  useEffect(() => {
    setVal(item.qty);
  }, [item.qty]);

  const handleBlur = () => {
    let num = parseInt(val, 10);
    if (isNaN(num) || num <= 0) {
      setExactQty(item.id, 0);
    } else {
      setExactQty(item.id, num);
    }
  };

  return (
    <input
      type="number"
      style={{ WebkitAppearance: "none", MozAppearance: "textfield" }}
      className="text-2xl md:text-3xl font-black w-20 text-center tabular-nums text-slate-800 bg-slate-200 hover:bg-slate-300 focus:bg-indigo-100 focus:text-indigo-700 rounded-xl py-2 outline-none transition-colors cursor-text m-0"
      value={val}
      onChange={(e) => setVal(e.target.value)}
      onBlur={handleBlur}
      onKeyDown={(e) => e.key === "Enter" && e.target.blur()}
      onClick={(e) => e.target.select()}
      title="คลิกเพื่อพิมพ์จำนวน"
    />
  );
}

function CartContent({ cart, setCart, updateQty, setExactQty, updateDiscount, toggleSample, saleDate, setSaleDate, totalAmount, onSave, formatThaiDate }) {
  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="p-6 md:p-8 border-b-2 border-slate-200 bg-white space-y-5 shadow-sm z-10">
        
        <div className="bg-indigo-50 p-6 rounded-3xl border-2 border-indigo-200 shadow-sm relative group hover:border-indigo-400 hover:shadow-md transition-all cursor-pointer active:scale-95 overflow-hidden">
          <div className="flex justify-between items-start mb-3 pointer-events-none">
            <label className="text-lg font-black text-indigo-600 flex items-center gap-2">
              <Calendar size={28} /> วันที่บันทึก
            </label>
            <span className="bg-white text-indigo-600 text-sm font-bold px-3 py-1.5 rounded-xl border border-indigo-100 shadow-sm">
              แตะเพื่อเปลี่ยน
            </span>
          </div>
          
          <div className="flex items-center justify-between relative pointer-events-none">
            <span className="text-3xl font-black text-indigo-900 tracking-tight">
              {formatThaiDate(saleDate)}
            </span>
          </div>
          
          <input
            type="date"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:cursor-pointer z-10"
            value={saleDate}
            onChange={(e) => setSaleDate(e.target.value)}
            max={new Date().toLocaleDateString('sv-SE')} 
          />
        </div>
        
        <h2 className="text-3xl font-black flex items-center gap-3 text-slate-800 pt-2"><ShoppingCart className="text-emerald-500" size={32}/> ตะกร้าสินค้า</h2>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 custom-scrollbar">
        <CartItemsList cart={cart} setCart={setCart} updateQty={updateQty} setExactQty={setExactQty} updateDiscount={updateDiscount} toggleSample={toggleSample} />
      </div>
      
      <div className="p-6 md:p-8 border-t-2 border-slate-200 bg-white shadow-[0_-10px_30px_rgba(0,0,0,0.05)] shrink-0 z-10">
        <div className="flex justify-between items-end mb-6 px-2">
          <span className="font-black text-slate-500 text-xl">ยอดสุทธิรวม</span>
          <span className="text-5xl md:text-6xl font-black text-emerald-600 tracking-tighter tabular-nums">{totalAmount.toLocaleString()} บาท</span>
        </div>
        <button
          onClick={onSave}
          disabled={cart.length === 0}
          className={`w-full py-5 rounded-[1.5rem] font-black text-2xl shadow-xl transition-all active:scale-95 flex items-center justify-center gap-3 ${cart.length > 0 ? "bg-slate-900 text-white hover:bg-black" : "bg-slate-200 text-slate-400"}`}
        >
          <Save size={28}/> ยืนยันการขาย
        </button>
      </div>
    </div>
  );
}

function CartItemsList({ cart, setCart, updateQty, setExactQty, updateDiscount, toggleSample }) {
  const [showD, setShowD] = useState({});
  
  if (cart.length === 0)
    return (
      <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-5 opacity-70 mt-10">
        <div className="bg-slate-200 p-8 rounded-full"><ShoppingCart size={80} className="text-slate-500" /></div>
        <p className="font-black text-2xl">ยังไม่มีสินค้าในตะกร้า</p>
      </div>
    );

  return cart.map((item) => (
    <div key={item.id} className={`flex flex-col gap-4 p-5 rounded-[2rem] transition-all border-2 shadow-sm ${item.isSample ? "border-amber-300 bg-amber-50" : "border-slate-200 bg-white"}`}>
      
      <div className="flex gap-4">
        <div className="w-24 h-24 bg-slate-50 rounded-2xl overflow-hidden shrink-0 flex items-center justify-center p-2 border border-slate-100 shadow-inner">
          <img src={getSafeImageUrl(item.image_url) || "https://via.placeholder.com/200"} className="max-w-full max-h-full object-contain" alt="" onError={(e) => (e.target.src = "https://via.placeholder.com/200?text=No+Img")}/>
        </div>
        <div className="flex-1 min-w-0 flex flex-col justify-between py-1">
          <div className="flex justify-between items-start gap-2">
            <h4 className="font-black text-xl md:text-2xl text-slate-800 line-clamp-2 pr-2 leading-snug">{item.name}</h4>
            <button onClick={() => setCart(cart.filter((i) => i.id !== item.id))} className="p-3 bg-red-50 text-red-500 hover:text-white hover:bg-red-500 rounded-xl transition-colors shrink-0 active:scale-90">
              <Trash2 size={24} />
            </button>
          </div>
          <span className={`text-2xl font-black mt-2 ${item.isSample ? "text-slate-400 line-through" : "text-emerald-600"}`}>
              {Number(item.price || 0).toLocaleString()} บาท
          </span>
        </div>
      </div>

      <div className="flex justify-between items-center bg-slate-100 p-3 rounded-3xl border border-slate-200">
        <div className="flex items-center gap-2 bg-white rounded-2xl p-1.5 shadow-sm border border-slate-200">
          <button onClick={() => updateQty(item.id, -1)} className="w-14 h-14 flex items-center justify-center text-slate-600 bg-slate-50 hover:bg-slate-200 rounded-xl transition-colors active:scale-90"><Minus size={28} strokeWidth={3} /></button>
          <QtyInput item={item} setExactQty={setExactQty} />
          <button onClick={() => updateQty(item.id, 1)} className="w-14 h-14 flex items-center justify-center text-slate-600 bg-slate-50 hover:bg-slate-200 rounded-xl transition-colors active:scale-90"><Plus size={28} strokeWidth={3}/></button>
        </div>
        
        <div className="text-right tabular-nums pr-2">
          {item.isSample ? (
            <span className="text-amber-600 font-black text-lg bg-amber-100 px-4 py-2 rounded-xl border border-amber-200">
                ฟรี
            </span>
          ) : (
            <span className="text-slate-800 font-black text-3xl md:text-4xl">
                {((item.price * item.qty) - (item.discount || 0)).toLocaleString()} บาท
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mt-2">
         <button 
            onClick={() => toggleSample(item.id)} 
            className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl font-black text-base transition-all border-2 active:scale-95 ${item.isSample ? "bg-amber-100 border-amber-400 text-amber-700 shadow-inner" : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"}`}
         >
            <Gift size={24} /> {item.isSample ? "✅ เปิดโหมดแจกฟรี" : "ตั้งเป็นสินค้าแจกฟรี"}
         </button>

         {!item.isSample && (
           <div className="flex-1 flex flex-col">
             {(!showD[item.id] && !item.discount) ? (
                <button 
                  onClick={() => setShowD((p) => ({ ...p, [item.id]: true }))} 
                  className="w-full py-4 rounded-2xl font-black text-base bg-white border-2 border-dashed border-indigo-300 text-indigo-600 hover:bg-indigo-50 flex justify-center items-center gap-2 active:scale-95 transition-all"
                > 
                  <Tag size={24}/> เพิ่มส่วนลด 
                </button>
             ) : (
                <div className="flex items-center bg-red-50 border-2 border-red-200 rounded-2xl overflow-hidden p-1 shadow-inner h-[56px]">
                   <div className="px-4 text-red-500 font-black text-base shrink-0 border-r border-red-200 h-full flex items-center">ลด (บาท)</div>
                   <input 
                     type="number" 
                     className="w-full h-full px-3 text-xl md:text-2xl font-black text-red-600 bg-transparent border-none outline-none text-right placeholder-red-300" 
                     placeholder="ระบุตัวเลข" 
                     value={item.discount || ""} 
                     onChange={(e) => updateDiscount(item.id, e.target.value)} 
                   />
                   <button 
                     onClick={() => { updateDiscount(item.id, 0); setShowD((p) => ({ ...p, [item.id]: false })) }} 
                     className="p-3 text-red-400 hover:bg-red-200 hover:text-red-600 rounded-xl ml-1 active:scale-90 transition-colors"
                   >
                     <X size={24}/>
                   </button>
                </div>
             )}
           </div>
         )}
      </div>

    </div>
  ));
}

function BillModal({ isOpen, onClose, billData }) {
  if (!isOpen || !billData) return null;

  const isTrialProduct = (item) => {
    if (item.is_trial === true) return true;
    const unitPrice = item.price !== undefined ? item.price : (item.total_price / item.qty);
    return unitPrice <= 0.01;
  };

  return (
    <div className="fixed inset-0 z-[130] flex items-end md:items-center justify-center bg-slate-900/60 backdrop-blur-md sm:p-4 animate-in fade-in duration-200">
      
      {/* Mobile Drag Indicator / Background Click */}
      <div className="absolute inset-0" onClick={onClose}></div>

      <div className="bg-white w-full max-w-2xl rounded-t-[2.5rem] md:rounded-[3rem] shadow-2xl overflow-hidden animate-in slide-in-from-bottom-10 md:zoom-in-95 duration-300 relative z-10 flex flex-col max-h-[90vh]">
        
        <div className="w-full flex justify-center pt-4 pb-2 md:hidden" onClick={onClose}>
            <div className="w-16 h-1.5 bg-slate-200 rounded-full"></div>
        </div>

        <div className="flex items-center justify-between px-6 md:px-10 py-5 border-b-2 border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-indigo-100 text-indigo-600 rounded-2xl shadow-sm">
              <Receipt size={32} />
            </div>
            <div>
               <h2 className="text-sm font-bold text-slate-500 mb-1 uppercase tracking-widest">ใบเสร็จรับเงิน</h2>
               <p className="text-2xl md:text-3xl font-black text-slate-800">
                 #{billData.bill_number}
               </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-3 bg-slate-200 text-slate-500 hover:text-red-600 hover:bg-red-100 rounded-full transition-colors active:scale-90 shadow-sm"
          >
            <X size={28} />
          </button>
        </div>

        <div className="p-6 md:p-10 space-y-6 md:space-y-8 overflow-y-auto custom-scrollbar">
          <div className="flex flex-col sm:flex-row justify-between gap-4 p-5 bg-indigo-50 rounded-3xl border-2 border-indigo-100">
            <div>
              <p className="text-xs md:text-sm font-black text-indigo-400 mb-1 uppercase">กลุ่มวิสาหกิจ</p>
              <p className="font-black text-indigo-900 text-lg md:text-xl">{billData.org_name || 'วิสาหกิจชุมชน'}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs md:text-sm font-black text-indigo-400 mb-1 uppercase">ช่องทางจำหน่าย</p>
              <p className="font-black text-indigo-900 text-lg md:text-xl">{billData.channel || 'หน้าร้าน'}</p>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-4 text-xs md:text-sm font-black text-slate-400 uppercase tracking-widest px-2 border-b-2 border-slate-200 pb-3">
            <div className="col-span-7">รายการสินค้า</div>
            <div className="col-span-2 text-center">จำนวน</div>
            <div className="col-span-3 text-right">รวม</div>
          </div>

          <div className="space-y-4 max-h-[300px] overflow-y-auto custom-scrollbar px-2 pb-2">
            {billData.items.map((item, index) => (
              <div key={index} className="grid grid-cols-12 gap-4 items-center py-4 border-b-2 border-slate-50 last:border-0">
                <div className="col-span-7">
                  <div className="flex flex-col gap-2">
                    <span className="font-black text-slate-800 text-lg md:text-xl leading-snug">{item.name}</span>
                    {isTrialProduct(item) && (
                      <span className="inline-flex items-center gap-1.5 w-fit px-3 py-1 rounded-xl text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200">
                        <Gift size={14} /> สินค้าแจกฟรี
                      </span>
                    )}
                  </div>
                </div>
                <div className="col-span-2 text-center font-black text-xl text-slate-600 bg-slate-100 rounded-xl py-2">
                  {item.qty}
                </div>
                <div className="col-span-3 text-right font-black text-xl md:text-2xl text-slate-800">
                  {isTrialProduct(item) ? "0" : Number(item.total_price || 0).toLocaleString()}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-slate-100 rounded-[2rem] p-6 md:p-8 space-y-4 border-2 border-slate-200 shadow-inner">
            <div className="flex justify-between items-center text-lg font-bold text-slate-500">
              <span>ยอดรวมสินค้า</span>
              <span className="text-xl md:text-2xl text-slate-700 font-black">{billData.subtotal ? Number(billData.subtotal).toLocaleString() : Number(billData.net_total).toLocaleString()} บาท</span>
            </div>
            {(billData.discount > 0) && (
              <div className="flex justify-between items-center text-lg font-bold text-rose-500">
                <span className="flex items-center gap-2">
                  <Tag size={20} /> ส่วนลดทั้งหมด
                </span>
                <span className="text-xl md:text-2xl font-black">-{Number(billData.discount).toLocaleString()} บาท</span>
              </div>
            )}
            <div className="pt-6 mt-4 border-t-2 border-slate-300 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2">
              <span className="text-xl font-black text-slate-600 uppercase tracking-widest">ยอดสุทธิ</span>
              <div className="text-right">
                <span className="text-4xl md:text-5xl font-black text-indigo-600 tracking-tighter">
                  {Number(billData.net_total || 0).toLocaleString()} 
                </span>
                <span className="text-lg md:text-2xl font-bold text-indigo-400 ml-2">บาท</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 bg-white border-t-2 border-slate-100 pb-safe">
           <button onClick={onClose} className="w-full bg-slate-900 hover:bg-slate-800 text-white py-5 rounded-2xl font-black text-xl shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2">
             ปิดหน้าต่าง
           </button>
        </div>
      </div>
    </div>
  );
}