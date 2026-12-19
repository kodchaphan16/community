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
  AlertTriangle,
} from "lucide-react";
import { apiUrl, uploadUrl } from "../config";

// --- Helper: จัดการ URL รูปภาพ ---
const getSafeImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith("http") || path.startsWith("blob:") || path.startsWith("data:")) {
    return path;
  }
  return uploadUrl(path); 
};

// --- ✨ Sub-Component: Smart & Compact Dropdown (Senior-Friendly) ---
const MultiSelectFilter = ({
  title,
  options,
  selected,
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
    opt.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`h-12 md:h-14 flex items-center gap-2 md:gap-3 px-4 md:px-5 rounded-xl md:rounded-2xl text-sm md:text-base font-bold transition-all border shadow-sm select-none whitespace-nowrap active:scale-95 ${
          disabled
            ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed"
            : selected.length > 0
              ? "bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100"
              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300"
        }`}
      >
        {disabled ? <Lock size={20} /> : Icon && <Icon size={20} />}
        <span>{title}</span>

        {!disabled && selected.length > 0 && (
          <span className="flex items-center justify-center bg-indigo-600 text-white text-xs h-6 min-w-[24px] px-2 rounded-full shadow-sm">
            {selected.length}
          </span>
        )}

        {!disabled && (
          <ChevronDown
            size={18}
            className={`ml-1 opacity-50 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
          />
        )}
      </button>

      {/* Dropdown Content */}
      {isOpen && !disabled && (
        <div
          className={`absolute top-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-2xl z-[100] overflow-hidden animate-in fade-in zoom-in-95 duration-200 min-w-[260px] max-w-[320px]
            ${align === "right" ? "right-0 origin-top-right" : "left-0 origin-top-left"}
            `}
        >
          {/* Header */}
          <div className="p-3 bg-slate-50 border-b border-slate-100 space-y-3">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="ค้นหา..."
                className="w-full pl-10 pr-3 py-2.5 text-sm md:text-base rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 bg-white outline-none transition-all"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
              />
            </div>

            <div className="flex justify-between items-center px-1">
              <button
                onClick={selectAll}
                className="text-xs md:text-sm font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1.5 transition-colors bg-indigo-50/80 px-3 py-2 rounded-lg hover:bg-indigo-100 active:scale-95"
              >
                <CheckSquare size={16} />{" "}
                {selected.length === options.length ? "ล้าง" : "เลือกทั้งหมด"}
              </button>

              {selected.length > 0 && (
                <button
                  onClick={() => onChange([])}
                  className="text-xs md:text-sm font-bold text-slate-500 hover:text-red-500 flex items-center gap-1.5 transition-colors px-3 py-2 rounded-lg hover:bg-red-50 active:scale-95"
                >
                  <XCircle size={16} /> รีเซ็ต
                </button>
              )}
            </div>
          </div>

          {/* List Options */}
          <div className="max-h-64 overflow-y-auto custom-scrollbar p-2">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <div
                  key={option}
                  onClick={() => toggleOption(option)}
                  className={`flex items-start gap-3 px-3 py-3 rounded-xl cursor-pointer transition-all mb-1 group ${
                    selected.includes(option)
                      ? "bg-indigo-50 text-indigo-900"
                      : "hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <div
                    className={`w-5 h-5 mt-0.5 rounded-md border-2 flex items-center justify-center transition-all shadow-sm shrink-0 ${
                      selected.includes(option)
                        ? "bg-indigo-600 border-indigo-600 scale-100"
                        : "border-slate-300 bg-white group-hover:border-indigo-300"
                    }`}
                  >
                    {selected.includes(option) && (
                      <Check size={14} className="text-white" />
                    )}
                  </div>

                  <div className="flex flex-col min-w-0">
                    <span
                      className={`text-sm md:text-base truncate ${selected.includes(option) ? "font-black" : "font-bold"}`}
                    >
                      {option}
                    </span>
                    {subLabels[option] && (
                      <span className="text-[10px] md:text-xs text-slate-400 font-bold flex items-center gap-1 mt-1">
                        <Tag size={12} className="opacity-50" />{" "}
                        {subLabels[option]}
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-slate-400 flex flex-col items-center gap-2 opacity-70">
                <PackageX size={24} />
                <span className="font-bold text-sm">ไม่พบข้อมูล</span>
              </div>
            )}
          </div>

          <div className="bg-slate-50 p-3 text-xs text-center text-slate-500 border-t border-slate-100 font-bold">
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

  useEffect(() => {
    let currentOrgId = "";
    try {
      const userStr = localStorage.getItem("otop_user");
      if (userStr) currentOrgId = JSON.parse(userStr).organization_id;
    } catch (e) {}

    fetch(apiUrl(`/products?org_id=${currentOrgId}`))
      .then((res) => res.json())
      .then((data) => {
        setProducts(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const uniqueCategories = useMemo(() => {
    return [...new Set(products.map((p) => p.category).filter(Boolean))].sort();
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(p.id).includes(searchTerm);
      const matchesCategory =
        selectedCategories.length === 0 ||
        selectedCategories.includes(p.category);
      return matchesSearch && matchesCategory;
    });
  }, [products, searchTerm, selectedCategories]);

  const selectedProduct = products.find((p) => p.id === selectedId);

  const getStockStatus = (stock) => {
    if (stock <= 0)
      return {
        label: "หมดแล้ว",
        bg: "bg-rose-500",
        text: "text-rose-600",
        lightBg: "bg-rose-100",
      };
    if (stock < 20)
      return {
        label: "ใกล้หมด",
        bg: "bg-amber-500",
        text: "text-amber-600",
        lightBg: "bg-amber-100",
      };
    return {
      label: "มีของ",
      bg: "bg-emerald-500",
      text: "text-emerald-600",
      lightBg: "bg-emerald-100",
    };
  };

  /* -------------------- LOADING -------------------- */
  if (loading) {
    return (
      <div className="w-full h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
        <Loader2 className="animate-spin text-indigo-500" size={60} />
        <span className="text-xl font-bold text-slate-500">
          กำลังโหลดข้อมูลสต็อก...
        </span>
      </div>
    );
  }

  return (
    <div className="w-full h-screen bg-slate-50/50 flex flex-col overflow-hidden">
      
      {/* -------------------- HEADER -------------------- */}
      <div className="bg-white px-4 md:px-8 pt-5 pb-4 shadow-sm z-10 flex flex-col gap-4 border-b border-slate-200">
        
        {/* Row 1: Title & Stats */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="p-3 md:p-4 rounded-xl md:rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 transition text-slate-600 shadow-sm"
            >
              <ArrowLeft size={24} />
            </button>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight">ตรวจสอบสต็อกสินค้า</h1>
              <p className="text-sm md:text-base font-bold text-slate-400 mt-1">อัปเดตจำนวนสินค้าคงเหลือแบบ Real-time</p>
            </div>
          </div>
          <span className="hidden md:inline-flex items-center justify-center text-sm font-black bg-indigo-100 text-indigo-700 px-4 py-2 rounded-xl shadow-sm">
            ทั้งหมด {filteredProducts.length} รายการ
          </span>
        </div>

        {/* Row 2: Search & Filter */}
        <div className="flex flex-col md:flex-row gap-3 md:gap-4 mt-2">
          <div className="relative flex-1">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              size={24}
            />
            <input
              className="w-full pl-12 pr-4 h-12 md:h-14 rounded-xl md:rounded-2xl bg-slate-100 border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition-all text-base md:text-lg font-bold outline-none text-slate-800 placeholder:text-slate-400"
              placeholder="ค้นหาชื่อสินค้า หรือ รหัส..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <MultiSelectFilter
            title="หมวดหมู่"
            icon={Layers}
            options={uniqueCategories}
            selected={selectedCategories}
            onChange={setSelectedCategories}
            align="right"
          />
        </div>
      </div>

      {/* -------------------- PRODUCT GRID -------------------- */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 pb-24 custom-scrollbar">
        {filteredProducts.length ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
            {filteredProducts.map((p) => {
              const status = getStockStatus(p.stock);

              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className="bg-white rounded-3xl shadow-sm border border-slate-200 active:scale-95 transition-transform overflow-hidden cursor-pointer group hover:shadow-lg flex flex-col"
                >
                  <div className="relative aspect-square bg-slate-50 flex items-center justify-center p-2 border-b border-slate-100">
                    {p.image_url ? (
                      <img
                        src={getSafeImageUrl(p.image_url)}
                        className="w-full h-full object-contain mix-blend-multiply transition-transform group-hover:scale-105 duration-500"
                        alt={p.name}
                        onError={(e) =>
                          (e.target.src = "https://via.placeholder.com/400?text=No+Img")
                        }
                      />
                    ) : (
                      <ShoppingBag className="text-slate-200" size={60} />
                    )}

                    {/* ป้ายกำกับสถานะสต็อก (ใหญ่ขึ้น) */}
                    <span
                      className={`absolute top-3 right-3 text-xs md:text-sm px-3 py-1.5 rounded-lg font-black text-white shadow-md flex items-center gap-1.5 ${status.bg}`}
                    >
                      {status.label === "ใกล้หมด" && (
                        <AlertTriangle size={14} />
                      )}
                      {status.label}
                    </span>
                  </div>

                  <div className="p-4 md:p-5 flex-1 flex flex-col">
                    <div className="mb-2">
                      <span className="text-[10px] md:text-xs text-slate-500 font-bold bg-slate-100 px-2.5 py-1 rounded-md flex items-center gap-1.5 w-fit">
                        <Tag size={12} /> {p.category || "ไม่มีหมวดหมู่"}
                      </span>
                    </div>
                    <h3 className="text-base md:text-lg font-black text-slate-800 line-clamp-2 mb-3 group-hover:text-indigo-600 transition-colors flex-1 leading-snug">
                      {p.name}
                    </h3>
                    
                    <div className="flex items-end justify-between border-t border-slate-100 pt-3 mt-auto">
                      <div>
                         <p className="text-[10px] md:text-xs text-slate-400 font-bold mb-0.5">ราคาขาย</p>
                         <span className="text-indigo-600 font-black text-xl md:text-2xl">
                           ฿{Number(p.price).toLocaleString()}
                         </span>
                      </div>
                      <div className="text-right">
                         <p className="text-[10px] md:text-xs text-slate-400 font-bold mb-0.5">คงเหลือ</p>
                         <span
                           className={`text-sm md:text-base font-black px-2.5 py-1 rounded-lg inline-block ${status.lightBg} ${status.text}`}
                         >
                           {p.stock} <span className="text-xs font-bold opacity-70">{p.unit}</span>
                         </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 pb-20 gap-4">
            <div className="w-24 h-24 bg-slate-100 border-2 border-dashed border-slate-200 rounded-full flex items-center justify-center mb-2">
              <ShoppingBag size={48} className="text-slate-300 opacity-70" />
            </div>
            <p className="font-black text-2xl text-slate-500">ไม่พบสินค้าในระบบ</p>
            <p className="text-base font-bold text-slate-400">
              ลองเปลี่ยนคำค้นหา หรือเคลียร์ตัวกรองดูนะครับ
            </p>
          </div>
        )}
      </div>

      {/* -------------------- RESPONSIVE MODAL DETAIL -------------------- */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-6 pointer-events-none">
          
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300 pointer-events-auto"
            onClick={() => setSelectedId(null)}
          />

          {/* Modal / Bottom Sheet */}
          <div className="w-full md:max-w-3xl bg-white rounded-t-[2.5rem] md:rounded-[2.5rem] max-h-[85vh] flex flex-col pointer-events-auto relative z-10 animate-in slide-in-from-bottom-10 md:zoom-in-95 duration-300 shadow-2xl">
            
            {/* Drag Handle (Mobile Only) */}
            <div
              className="flex md:hidden justify-center pt-4 pb-2"
              onClick={() => setSelectedId(null)}
            >
              <div className="w-16 h-1.5 bg-slate-200 rounded-full cursor-pointer" />
            </div>

            {/* Header */}
            <div className="flex justify-between items-center px-6 md:px-8 py-4 border-b border-slate-100">
              <span className="text-sm md:text-base font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Box size={20}/> ข้อมูลสต็อกเชิงลึก
              </span>
              <button
                onClick={() => setSelectedId(null)}
                className="p-2.5 bg-slate-100 hover:bg-red-50 hover:text-red-500 rounded-full text-slate-500 transition-colors active:scale-95"
              >
                <X size={24} />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 md:px-8 pb-8 pt-4 custom-scrollbar">
              
              {/* Product Info Header */}
              <div className="flex flex-col sm:flex-row gap-6 mb-8 items-center sm:items-start text-center sm:text-left">
                <div className="w-32 h-32 md:w-40 md:h-40 rounded-3xl overflow-hidden border-2 border-slate-100 shadow-sm shrink-0 bg-slate-50 relative p-2">
                  <img
                    src={getSafeImageUrl(selectedProduct.image_url) || "https://via.placeholder.com/400"}
                    className="w-full h-full object-contain mix-blend-multiply"
                    alt=""
                    onError={(e) => (e.target.src = "https://via.placeholder.com/400?text=No+Img")}
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <div className="flex justify-center sm:justify-start">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-lg mb-3 border border-indigo-100">
                      <Layers size={14} />{" "}
                      {selectedProduct.category || "ไม่มีหมวดหมู่"}
                    </span>
                  </div>
                  <h2 className="text-2xl md:text-4xl font-black text-slate-800 leading-tight mb-2">
                    {selectedProduct.name}
                  </h2>
                  <p className="text-sm md:text-base font-bold text-slate-400 font-mono bg-slate-50 px-3 py-1 rounded-lg w-fit mx-auto sm:mx-0">
                    SKU: {selectedProduct.id.toString().padStart(6, "0")}
                  </p>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-4 md:gap-6 mb-8">
                <div className="p-5 md:p-6 bg-indigo-50 border-2 border-indigo-100 rounded-3xl text-center shadow-sm">
                  <p className="text-sm md:text-base font-black text-indigo-400 mb-2 uppercase tracking-wider">
                    ราคาขายต่อหน่วย
                  </p>
                  <p className="text-3xl md:text-5xl font-black text-indigo-700 truncate">
                    ฿{Number(selectedProduct.price).toLocaleString()}
                  </p>
                </div>

                {(() => {
                  const mainStatus = getStockStatus(selectedProduct.stock);
                  return (
                    <div
                      className={`p-5 md:p-6 rounded-3xl text-center border-2 shadow-sm ${mainStatus.label === "ใกล้หมด" ? "bg-amber-50 border-amber-200" : mainStatus.label === "หมดแล้ว" ? "bg-rose-50 border-rose-200" : "bg-emerald-50 border-emerald-200"}`}
                    >
                      <p
                        className={`text-sm md:text-base font-black mb-2 uppercase tracking-wider ${mainStatus.label === "มีของ" ? "text-emerald-500" : mainStatus.text}`}
                      >
                        สต็อกคงเหลือ {mainStatus.label === "ใกล้หมด" && "(ต้องเติมด่วน)"}
                      </p>
                      <p className={`text-3xl md:text-5xl font-black truncate ${mainStatus.text}`}>
                        {selectedProduct.stock}{" "}
                        <span className="text-lg md:text-2xl font-bold opacity-60">
                          {selectedProduct.unit}
                        </span>
                      </p>
                    </div>
                  );
                })()}
              </div>

              {/* Variants Section */}
              {selectedProduct.variants?.length > 0 && (
                <div>
                  <h3 className="font-black text-slate-800 flex items-center gap-2 mb-4 text-base md:text-lg">
                    <Layers size={20} className="text-slate-400" /> สต็อกแยกตามขนาด (Variants)
                  </h3>

                  <div className="space-y-3">
                    {selectedProduct.variants.map((v, i) => {
                      const vStatus = getStockStatus(v.stock);
                      return (
                        <div
                          key={i}
                          className="flex flex-col sm:flex-row sm:justify-between sm:items-center p-4 md:p-5 bg-white border-2 border-slate-100 rounded-2xl shadow-sm gap-3"
                        >
                          <span className="font-black text-slate-700 text-lg md:text-xl">
                            {v.name}
                          </span>
                          <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto">
                            <span className="text-sm md:text-base font-bold text-slate-500 bg-slate-50 px-3 py-1 rounded-lg">
                              ฿{Number(v.price).toLocaleString()}
                            </span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-lg md:text-xl font-black px-3 py-1 rounded-xl border ${vStatus.lightBg} ${vStatus.text} border-current/20`}
                              >
                                {v.stock} {selectedProduct.unit}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

            </div>

            {/* Action Bar (Close Button) */}
            <div className="p-4 md:p-6 bg-white border-t border-slate-100 pb-safe">
              <button 
                onClick={() => setSelectedId(null)}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white py-4 md:py-5 rounded-2xl font-black text-lg md:text-xl flex items-center justify-center gap-2 active:scale-95 transition-all shadow-xl shadow-slate-200"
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