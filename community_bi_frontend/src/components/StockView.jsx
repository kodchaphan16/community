import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  ArrowLeft,
  Search,
  Loader2,
  X,
  Tag,
  Layers,
  ShoppingBag,
  ChevronDown,
  CheckSquare,
  XCircle,
  PackageX,
  Check,
  Lock,
  PackageSearch,
  AlertTriangle,
  CheckCircle2, // ✅ ใส่กลับมาแล้วครับ
  Box           // ✅ ใส่กลับมาแล้วครับ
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

// --- ✨ Compact Dropdown (ปรับไซส์ใหญ่พิเศษ สำหรับผู้สูงอายุ) ---
const MultiSelectFilter = ({
  title,
  options = [],
  selected = [],
  onChange,
  icon: Icon,
  subLabels = {},
  disabled = false,
  align = "left",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchQuery("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleOption = (option) => {
    if (selected.includes(option)) {
      onChange(selected.filter((item) => item !== option));
    } else {
      onChange([...selected, option]);
    }
  };

  const selectAll = () => {
    if (selected.length === options.length) onChange([]);
    else onChange(options);
  };

  const filteredOptions = options.filter((opt) =>
    String(opt || "").toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const safeTitle = String(title || "");

  return (
    <div className="relative w-full sm:w-auto" ref={dropdownRef}>
      <button
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`w-full sm:w-auto h-14 md:h-16 flex items-center justify-between sm:justify-start gap-3 px-5 rounded-2xl text-base md:text-lg font-black transition-all border-2 shadow-sm select-none whitespace-nowrap active:scale-95 ${
          disabled
            ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed"
            : selected.length > 0
              ? "bg-indigo-50 border-indigo-300 text-indigo-700"
              : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
        }`}
      >
        <div className="flex items-center gap-3">
          {disabled ? <Lock size={24} /> : Icon && <Icon size={24} />}
          <span>{safeTitle}</span>
        </div>

        <div className="flex items-center gap-2">
          {!disabled && selected.length > 0 && (
            <span className="flex items-center justify-center bg-indigo-600 text-white text-sm h-7 min-w-[28px] px-2 rounded-full">
              {selected.length}
            </span>
          )}
          {!disabled && (
            <ChevronDown
              size={24}
              className={`opacity-50 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
            />
          )}
        </div>
      </button>

      {isOpen && !disabled && (
        <div
          className={`absolute top-full mt-2 bg-white border-2 border-slate-200 rounded-2xl shadow-2xl z-[100] overflow-hidden animate-in fade-in zoom-in-95 duration-200 w-full sm:w-[320px] max-w-[90vw]
            ${align === "right" ? "sm:right-0 sm:origin-top-right" : "sm:left-0 sm:origin-top-left"}
            `}
        >
          <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-3">
            <div className="relative">
              <Search
                size={24}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="ค้นหาตัวเลือก..."
                className="w-full pl-12 pr-4 py-3.5 text-base md:text-lg font-bold rounded-xl border-2 border-slate-200 focus:border-indigo-500 focus:ring-0 bg-white outline-none"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
              />
            </div>

            <div className="flex justify-between items-center px-1">
              <button
                onClick={selectAll}
                className="text-sm md:text-base font-black text-indigo-700 bg-indigo-100 px-4 py-2.5 rounded-xl hover:bg-indigo-200 transition-colors active:scale-95 flex items-center gap-2"
              >
                <CheckSquare size={20}/> {selected.length === options.length ? "ล้างทั้งหมด" : "เลือกทั้งหมด"}
              </button>
              {selected.length > 0 && (
                <button
                  onClick={() => onChange([])}
                  className="text-sm md:text-base font-black text-red-600 bg-red-100 px-4 py-2.5 rounded-xl hover:bg-red-200 transition-colors active:scale-95 flex items-center gap-2"
                >
                  <XCircle size={20}/> รีเซ็ต
                </button>
              )}
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto p-2 custom-scrollbar">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <div
                  key={option}
                  onClick={() => toggleOption(option)}
                  className={`flex items-start gap-4 p-4 rounded-xl cursor-pointer transition-all mb-1 border-2 ${
                    selected.includes(option)
                      ? "bg-indigo-50 border-indigo-200 text-indigo-900"
                      : "bg-white border-transparent hover:border-slate-100 hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <div
                    className={`w-8 h-8 mt-0.5 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors ${
                      selected.includes(option)
                        ? "bg-indigo-600 border-indigo-600"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {selected.includes(option) && <Check size={20} className="text-white font-black" />}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className={`text-base md:text-lg truncate ${selected.includes(option) ? "font-black" : "font-bold"}`}>
                      {option}
                    </span>
                    {subLabels[option] && (
                      <span className="text-sm text-slate-500 font-bold mt-1 flex items-center gap-1.5 truncate">
                        <Tag size={14} className="opacity-60" /> {subLabels[option]}
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-slate-400 flex flex-col items-center gap-2">
                <PackageX size={40} className="opacity-50" />
                <span className="text-base font-bold text-slate-500">ไม่พบข้อมูล</span>
              </div>
            )}
          </div>
          <div className="bg-slate-100 p-4 text-sm text-center text-slate-600 border-t border-slate-200 font-black">
            ทั้งหมด {filteredOptions.length} รายการ
          </div>
        </div>
      )}
    </div>
  );
};

export default function StockView({ onBack }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);

  useEffect(() => {
    let currentOrgId = "";
    try {
      const userStr = localStorage.getItem("otop_user");
      if (userStr) currentOrgId = JSON.parse(userStr).organization_id;
    } catch (e) { }

    fetch(apiUrl(`/products?org_id=${currentOrgId}`))
      .then((res) => res.json())
      .then((data) => {
        if (!Array.isArray(data)) {
            setProducts([]);
            setLoading(false);
            return;
        }
        
        const processed = data.map((p) => {
          if (!p) return null;
          let variantsList = [];
          try {
            variantsList = typeof p.variants === "string" ? JSON.parse(p.variants) : p.variants || [];
          } catch (e) { }

          return {
            ...p,
            price: Number(p?.price || 0),
            cost: Number(p?.cost || 0),
            stock: variantsList.length > 0 
                    ? variantsList.reduce((sum, v) => sum + (Number(v?.stock || 0)), 0) 
                    : (Number(p?.stock || 0)),
            variants: variantsList,
          };
        }).filter(Boolean);
        
        setProducts(processed);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    setSelectedProducts([]);
  }, [selectedCategories]);

  const uniqueCategories = useMemo(() => {
    return [...new Set(products.map((p) => p?.category).filter(Boolean))].sort();
  }, [products]);

  const availableProducts = useMemo(() => {
    if (selectedCategories.length === 0) return [];
    const filteredByCat = products.filter((p) =>
      selectedCategories.includes(p?.category),
    );
    return [
      ...new Set(filteredByCat.map((p) => p?.name).filter(Boolean)),
    ].sort();
  }, [products, selectedCategories]);

  const productCategoryMap = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      if (p?.name) map[p.name] = p?.category || "ไม่ระบุ";
    });
    return map;
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p) return false;
      const searchLower = String(searchTerm || "").toLowerCase();
      const matchesSearch =
        String(p.name || "").toLowerCase().includes(searchLower) ||
        String(p.id || "").includes(searchLower);
      const matchesCategory =
        selectedCategories.length === 0 ||
        selectedCategories.includes(p.category);
      const matchesProduct =
        selectedProducts.length === 0 || selectedProducts.includes(p.name);
      return matchesSearch && matchesCategory && matchesProduct;
    });
  }, [products, searchTerm, selectedCategories, selectedProducts]);

  const selectedProduct = products.find((p) => p?.id === selectedId);

  const getStockStatus = (stock) => {
    if (stock <= 0)
      return { label: "หมดแล้ว", bg: "bg-rose-500", text: "text-rose-600", lightBg: "bg-rose-100" };
    if (stock < 20)
      return { label: "ใกล้หมด", bg: "bg-amber-500", text: "text-amber-600", lightBg: "bg-amber-100" };
    return { label: "มีของ", bg: "bg-emerald-500", text: "text-emerald-600", lightBg: "bg-emerald-100" };
  };

  if (loading) {
    return (
      <div className="w-full h-screen flex flex-col items-center justify-center bg-slate-50 gap-5">
        <Loader2 className="animate-spin text-indigo-500" size={80} />
        <span className="text-2xl font-black text-slate-500">
          กำลังโหลดข้อมูลสต็อก...
        </span>
      </div>
    );
  }

  return (
    <div className="w-full h-screen bg-slate-50/50 flex flex-col overflow-hidden relative">
      {/* -------------------- HEADER -------------------- */}
      <div className="bg-white px-4 md:px-8 pt-5 pb-5 shadow-sm z-10 flex flex-col gap-5 shrink-0 border-b border-slate-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4 md:gap-5">
            <button
              onClick={onBack}
              className="p-4 md:p-5 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 transition text-slate-600 shadow-sm"
            >
              <ArrowLeft size={32} />
            </button>
            <div>
              <h1 className="text-3xl md:text-4xl font-black text-slate-800 tracking-tight">คลังสินค้า</h1>
              <p className="text-base md:text-lg font-bold text-slate-500 mt-1">ภาพรวมและตรวจสอบสินค้าคงเหลือ</p>
            </div>
          </div>
          <span className="hidden md:inline-flex items-center justify-center text-lg font-black bg-indigo-100 text-indigo-700 px-5 py-3 rounded-2xl shadow-sm border border-indigo-200">
            ทั้งหมด {filteredProducts.length} รายการ
          </span>
        </div>

        <div className="flex flex-col md:flex-row gap-4 mt-2">
          <div className="relative flex-1">
            <Search
              className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400"
              size={28}
            />
            <input
              className="w-full pl-16 pr-5 h-14 md:h-16 rounded-2xl bg-slate-100 border-2 border-slate-200 focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition-all text-lg md:text-xl font-bold outline-none text-slate-800 placeholder:text-slate-400"
              placeholder="ค้นหาชื่อ หรือ รหัสสินค้า..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex sm:flex-row flex-col gap-3 md:gap-4">
            <MultiSelectFilter
              title="หมวดหมู่"
              icon={Layers}
              options={uniqueCategories}
              selected={selectedCategories}
              onChange={setSelectedCategories}
            />
            <MultiSelectFilter
              title="ชื่อสินค้า"
              icon={PackageSearch}
              options={availableProducts}
              selected={selectedProducts}
              onChange={setSelectedProducts}
              subLabels={productCategoryMap}
              disabled={selectedCategories.length === 0}
              align="right"
            />
          </div>
        </div>
      </div>

      {/* -------------------- PRODUCT GRID -------------------- */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 pb-32 custom-scrollbar">
        {filteredProducts.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 md:gap-8">
            {filteredProducts.map((p) => {
              const status = getStockStatus(p?.stock || 0);
              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className="bg-white rounded-[2rem] shadow-sm border-2 border-slate-200 active:scale-[0.98] transition-transform overflow-hidden cursor-pointer group flex flex-col hover:shadow-xl hover:border-indigo-300"
                >
                  <div className="relative aspect-square sm:aspect-video md:aspect-square bg-slate-50 border-b-2 border-slate-100 flex items-center justify-center p-4">
                    {p?.image_url ? (
                      <img
                        src={getSafeImageUrl(p.image_url)}
                        className="w-full h-full object-contain mix-blend-multiply transition-transform group-hover:scale-105 duration-500"
                        alt={p.name}
                        onError={(e) => (e.target.src = "https://via.placeholder.com/300?text=No+Image")}
                      />
                    ) : (
                      <ShoppingBag className="text-slate-300" size={80} />
                    )}
                    
                    <div className="absolute top-4 right-4">
                      {p?.stock > 0 ? (
                         <span className="bg-emerald-500 text-white text-sm md:text-base px-4 py-2 rounded-xl font-black shadow-lg flex items-center gap-2">
                           <CheckCircle2 size={20} /> มีของ
                         </span>
                      ) : (
                         <span className="bg-rose-500 text-white text-sm md:text-base px-4 py-2 rounded-xl font-black shadow-lg flex items-center gap-2 animate-pulse">
                           <AlertTriangle size={20} /> หมด!
                         </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="p-5 md:p-6 flex flex-col flex-1">
                    <div className="mb-3">
                      <span className="text-sm md:text-base font-bold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg flex items-center gap-2 w-fit border border-slate-200">
                        <Tag size={16} className="text-slate-400" /> {p?.category || "ไม่ระบุ"}
                      </span>
                    </div>
                    <h3 className="text-xl md:text-2xl font-black text-slate-800 line-clamp-2 leading-snug mb-5 group-hover:text-indigo-700 transition-colors">
                      {p?.name || "ไม่มีชื่อ"}
                    </h3>
                    
                    <div className="mt-auto flex items-end justify-between border-t-2 border-slate-100 pt-4">
                      <div>
                        <p className="text-sm font-bold text-slate-400 mb-1">ราคาขาย</p>
                        <span className="text-indigo-600 font-black text-2xl md:text-3xl">
                          ฿{Number(p?.price || 0).toLocaleString()}
                        </span>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-slate-400 mb-1">คงเหลือ</p>
                        <span className={`text-xl md:text-2xl font-black px-4 py-1.5 rounded-xl inline-block border ${status.lightBg} ${status.text} border-current/20`}>
                          {p?.stock || 0} <span className="text-sm md:text-base font-bold opacity-70">{p?.unit || "ชิ้น"}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 pb-20 gap-5">
            <div className="w-32 h-32 bg-slate-100 border-4 border-dashed border-slate-200 rounded-full flex items-center justify-center mb-2">
              <ShoppingBag size={64} className="text-slate-300 opacity-70" />
            </div>
            <p className="font-black text-3xl text-slate-500">ไม่พบสินค้าในระบบ</p>
            <p className="text-xl font-bold text-slate-400">
              ลองเปลี่ยนคำค้นหา หรือกดเคลียร์ตัวกรองดูนะครับ
            </p>
          </div>
        )}
      </div>

      {/* -------------------- ✅ MODAL DETAIL -------------------- */}
      {selectedProduct && (
        <div className="fixed inset-0 z-[110] flex items-end md:items-center justify-center p-0 md:p-6 pointer-events-none">
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300 pointer-events-auto"
            onClick={() => setSelectedId(null)}
          />

          <div className="bg-white w-full md:max-w-4xl rounded-t-[2.5rem] md:rounded-[3rem] max-h-[90vh] flex flex-col pointer-events-auto relative z-10 animate-in slide-in-from-bottom-10 md:zoom-in-95 duration-300 shadow-2xl">
            
            <div className="w-full flex justify-center pt-4 pb-2 md:hidden" onClick={() => setSelectedId(null)}>
              <div className="w-20 h-2 bg-slate-200 rounded-full cursor-pointer hover:bg-slate-300 transition-colors"></div>
            </div>

            <div className="flex justify-between items-center px-6 md:px-10 py-5 md:py-6 border-b-2 border-slate-100">
              <span className="text-lg md:text-xl font-black text-slate-500 uppercase tracking-widest flex items-center gap-3">
                <Box size={28}/> ข้อมูลสต็อกเชิงลึก
              </span>
              <button
                onClick={() => setSelectedId(null)}
                className="p-3 bg-slate-100 hover:bg-red-100 hover:text-red-600 rounded-full text-slate-500 transition-colors active:scale-95"
              >
                <X size={32} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 md:px-10 pb-10 pt-6 custom-scrollbar">
              
              <div className="flex flex-col sm:flex-row gap-6 md:gap-10 mb-10 items-center sm:items-start text-center sm:text-left">
                <div className="w-40 h-40 md:w-56 md:h-56 rounded-[2rem] overflow-hidden border-4 border-slate-100 shadow-sm shrink-0 bg-slate-50 relative p-3">
                  <img
                    src={getSafeImageUrl(selectedProduct?.image_url) || "https://via.placeholder.com/400"}
                    className="w-full h-full object-contain mix-blend-multiply"
                    alt={selectedProduct?.name}
                    onError={(e) => (e.target.src = "https://via.placeholder.com/400?text=No+Img")}
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <div className="flex justify-center sm:justify-start">
                    <span className="inline-flex items-center gap-2 text-sm md:text-base font-bold bg-indigo-50 text-indigo-700 px-4 py-2 rounded-xl mb-4 border border-indigo-200 shadow-sm">
                      <Layers size={20} />{" "}
                      {selectedProduct?.category || "ไม่มีหมวดหมู่"}
                    </span>
                  </div>
                  <h2 className="text-3xl md:text-5xl font-black text-slate-800 leading-tight mb-4">
                    {selectedProduct?.name || "ไม่มีชื่อ"}
                  </h2>
                  <p className="text-base md:text-xl font-bold text-slate-500 font-mono bg-slate-100 px-4 py-2 rounded-xl w-fit mx-auto sm:mx-0 border border-slate-200">
                    รหัส (SKU): {String(selectedProduct?.id || 0).padStart(6, "0")}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 md:gap-8 mb-10">
                <div className="p-6 md:p-8 bg-indigo-50 border-2 border-indigo-100 rounded-3xl text-center shadow-sm">
                  <p className="text-base md:text-lg font-black text-indigo-500 mb-2 uppercase tracking-wider">
                    ราคาขายต่อหน่วย
                  </p>
                  <p className="text-4xl md:text-6xl font-black text-indigo-700 truncate">
                    ฿{Number(selectedProduct?.price || 0).toLocaleString()}
                  </p>
                </div>

                {(() => {
                  const mainStatus = getStockStatus(selectedProduct?.stock || 0);
                  return (
                    <div
                      className={`p-6 md:p-8 rounded-3xl text-center border-2 shadow-sm ${mainStatus.label === "ใกล้หมด" ? "bg-amber-50 border-amber-300" : mainStatus.label === "หมดแล้ว" ? "bg-rose-50 border-rose-300" : "bg-emerald-50 border-emerald-300"}`}
                    >
                      <p
                        className={`text-base md:text-lg font-black mb-2 uppercase tracking-wider ${mainStatus.label === "มีของ" ? "text-emerald-600" : mainStatus.text}`}
                      >
                        สต็อกคงเหลือ {mainStatus.label === "ใกล้หมด" && "(ต้องเติมด่วน)"}
                      </p>
                      <p className={`text-4xl md:text-6xl font-black truncate ${mainStatus.text}`}>
                        {selectedProduct?.stock || 0}{" "}
                        <span className="text-xl md:text-3xl font-bold opacity-60">
                          {selectedProduct?.unit || "ชิ้น"}
                        </span>
                      </p>
                    </div>
                  );
                })()}
              </div>

              {selectedProduct?.variants?.length > 0 && (
                <div>
                  <h3 className="font-black text-slate-800 flex items-center gap-3 mb-6 text-xl md:text-2xl">
                    <div className="p-2 bg-slate-100 rounded-xl"><Layers size={28} className="text-slate-500" /></div>
                    สต็อกแยกตามขนาด (Variants)
                  </h3>

                  <div className="space-y-4">
                    {selectedProduct.variants.map((v, i) => {
                      const vStatus = getStockStatus(v?.stock || 0);
                      return (
                        <div
                          key={i}
                          className="flex flex-col sm:flex-row sm:justify-between sm:items-center p-5 md:p-6 bg-white border-2 border-slate-200 rounded-2xl shadow-sm gap-4 hover:border-indigo-300 transition-colors"
                        >
                          <span className="font-black text-slate-800 text-xl md:text-2xl">
                            {v?.name || "ไม่ระบุขนาด"}
                          </span>
                          <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 w-full sm:w-auto">
                            <span className="text-base md:text-lg font-black text-slate-600 bg-slate-100 px-4 py-2 rounded-xl border border-slate-200">
                              ราคา: ฿{Number(v?.price || 0).toLocaleString()}
                            </span>
                            <span className={`text-xl md:text-2xl font-black px-5 py-2 rounded-xl border-2 ${vStatus.lightBg} ${vStatus.text} border-current/20`}>
                              เหลือ {v?.stock || 0} ชิ้น
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

            </div>

            <div className="p-5 md:p-8 bg-white border-t-2 border-slate-100 pb-safe">
              <button 
                onClick={() => setSelectedId(null)}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white py-5 md:py-6 rounded-2xl font-black text-xl md:text-2xl flex items-center justify-center gap-3 active:scale-95 transition-all shadow-xl shadow-slate-300"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}