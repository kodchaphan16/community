import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Search,
  PackageSearch,
  ArrowRightLeft,
  Calendar,
  FileText,
  Layers,
  Loader2,
  PackageX,
  ArrowDownCircle,
  ArrowUpCircle,
  Filter,
  ChevronDown,
  Check,
  XCircle,
  CheckSquare,
  Tag,
  Lock,
  Package,
  Gift
} from "lucide-react";
import { apiUrl, uploadUrl } from "../config";

const getSafeImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith("http") || path.startsWith("blob:") || path.startsWith("data:")) {
    return path;
  }
  return uploadUrl(path); 
};

// --- ✨ Sub-Component: Smart & Compact Dropdown (ขยายให้กดง่ายขึ้น) ---
const MultiSelectFilter = ({ title, options, selected, onChange, icon: Icon, subLabels = {}, disabled = false, align = "left" }) => {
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

  const filteredOptions = options.filter(opt => 
    opt.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`h-12 md:h-14 flex items-center gap-2 md:gap-3 px-4 md:px-5 rounded-xl text-sm md:text-base font-bold transition-all border shadow-sm select-none whitespace-nowrap active:scale-95 ${
          disabled 
            ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed"
            : selected.length > 0
                ? "bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100"
                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300"
        }`}
      >
        {disabled ? <Lock size={18}/> : (Icon && <Icon size={20} />)}
        <span>{title}</span>
        
        {!disabled && selected.length > 0 && (
          <span className="flex items-center justify-center bg-indigo-600 text-white text-xs h-5 min-w-[20px] px-1.5 rounded-full">
            {selected.length}
          </span>
        )}
        
        {!disabled && <ChevronDown size={16} className={`ml-1 opacity-50 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />}
      </button>

      {isOpen && !disabled && (
        <div 
            className={`absolute top-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-2xl z-[100] overflow-hidden animate-in fade-in zoom-in-95 duration-200 min-w-[260px] max-w-[320px]
            ${align === "right" ? "right-0 origin-top-right" : "left-0 origin-top-left"}
            `}
        >
          <div className="p-3 bg-slate-50 border-b border-slate-100 space-y-3">
             <div className="relative">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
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
                    <CheckSquare size={16}/> {selected.length === options.length ? 'ล้าง' : 'เลือกทั้งหมด'}
                </button>
                
                {selected.length > 0 && (
                    <button 
                        onClick={() => onChange([])} 
                        className="text-xs md:text-sm font-bold text-slate-500 hover:text-red-500 flex items-center gap-1.5 transition-colors px-3 py-2 rounded-lg hover:bg-red-50 active:scale-95"
                    >
                        <XCircle size={16}/> รีเซ็ต
                    </button>
                )}
             </div>
          </div>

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
                  <div className={`w-5 h-5 mt-0.5 rounded-md border-2 flex items-center justify-center transition-all shadow-sm shrink-0 ${
                      selected.includes(option) 
                      ? "bg-indigo-600 border-indigo-600 scale-100" 
                      : "border-slate-300 bg-white group-hover:border-indigo-300"
                  }`}>
                    {selected.includes(option) && <Check size={14} className="text-white" />}
                  </div>
                  
                  <div className="flex flex-col min-w-0">
                    <span className={`text-sm md:text-base truncate ${selected.includes(option) ? "font-black" : "font-bold"}`}>
                        {option}
                    </span>
                    {subLabels[option] && (
                        <span className="text-[10px] md:text-xs text-slate-400 font-bold flex items-center gap-1 mt-1">
                            <Tag size={12} className="opacity-50"/> {subLabels[option]}
                        </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-slate-400 flex flex-col items-center gap-2 opacity-70">
                  <PackageX size={24}/>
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

export default function StockMovement({ onNavigate }) {
  const [movements, setMovements] = useState([]);
  const [products, setProducts] = useState([]); 
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);

  const isIncoming = (type) => {
      return type === 'IN' || type === 'RESTOCK' || type === ''; 
  };

  useEffect(() => {
    let orgId = "";
    try {
      const userStr = localStorage.getItem("otop_user");
      if (userStr) orgId = JSON.parse(userStr).organization_id;
    } catch (e) { console.error(e); }

    if(!orgId) { setLoading(false); return; }

    Promise.all([
        fetch(apiUrl(`/stock-logs?org_id=${orgId}`)),
        fetch(apiUrl(`/products?org_id=${orgId}`))
    ])
      .then(async ([logsRes, prodsRes]) => {
        const logsData = await logsRes.json();
        const prodsData = await prodsRes.json();
        setMovements(logsData);
        setProducts(prodsData);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    setSelectedProducts([]);
  }, [selectedCategories]);

  const uniqueCategories = useMemo(() => {
    return [...new Set(movements.map(m => m.category_name).filter(Boolean))].sort();
  }, [movements]);

  const availableProducts = useMemo(() => {
    if (selectedCategories.length === 0) return []; 
    const filteredByCat = movements.filter(m => selectedCategories.includes(m.category_name));
    return [...new Set(filteredByCat.map(m => m.product_name).filter(Boolean))].sort();
  }, [movements, selectedCategories]);

  const productCategoryMap = useMemo(() => {
      const map = {};
      movements.forEach(m => {
          if(m.product_name) map[m.product_name] = m.category_name || "ไม่ระบุ";
      });
      return map;
  }, [movements]);

  const filteredData = useMemo(() => {
    return movements.filter((item) => {
        const matchesSearch = 
            item.product_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.variant_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.note?.toLowerCase().includes(searchTerm.toLowerCase()); 
        
        let matchesType = true;
        if (filterType === 'IN') matchesType = isIncoming(item.type);
        else if (filterType === 'OUT') matchesType = !isIncoming(item.type); 

        const matchesCategory = selectedCategories.length === 0 || selectedCategories.includes(item.category_name);
        const matchesProduct = selectedProducts.length === 0 || selectedProducts.includes(item.product_name);

        return matchesSearch && matchesType && matchesCategory && matchesProduct;
    });
  }, [movements, searchTerm, filterType, selectedCategories, selectedProducts]);

  const stats = useMemo(() => {
    const totalInventory = movements.reduce((acc, item) => {
      const matchCat = selectedCategories.length === 0 || selectedCategories.includes(item.category_name);
      const matchName = selectedProducts.length === 0 || selectedProducts.includes(item.product_name);
      
      if (matchCat && matchName) {
        const qty = Number(item.quantity) || 0;
        if (isIncoming(item.type)) {
          acc.currentStock += qty; 
        } else {
          acc.currentStock -= qty; 
        }
      }
      return acc;
    }, { currentStock: 0 });

    const filteredStats = filteredData.reduce((acc, item) => {
      const qty = Number(item.quantity) || 0;
      if (isIncoming(item.type)) acc.totalIn += qty;
      else acc.totalOut += qty;
      return acc;
    }, { totalIn: 0, totalOut: 0 });

    return {
      currentStock: totalInventory.currentStock,
      totalIn: filteredStats.totalIn,
      totalOut: filteredStats.totalOut
    };
  }, [movements, filteredData, selectedCategories, selectedProducts]);

  const currentStockFromDB = stats.currentStock;

  return (
    <div className="w-full h-full flex flex-col gap-5 md:gap-8 animate-in fade-in slide-in-from-bottom-2 duration-300 font-sans pb-24 lg:pb-10">
      
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-5">
        <div>
          <h1 className="text-3xl md:text-4xl font-black text-slate-800 flex items-center gap-4">
            <div className="p-3 bg-indigo-100 text-indigo-700 rounded-2xl shadow-sm">
              <ArrowRightLeft size={32} />
            </div>
            ความเคลื่อนไหว
          </h1>
          <p className="text-slate-500 mt-2 pl-1 text-base font-medium">
            ตรวจสอบประวัติการไหลเวียนของสินค้าในคลัง
          </p>
        </div>
        <button
            onClick={() => onNavigate("stock-view")}
            className="w-full lg:w-auto flex items-center justify-center gap-3 px-8 py-4 bg-white border-2 border-slate-200 text-slate-700 rounded-2xl font-black text-lg hover:bg-slate-50 hover:border-indigo-300 hover:text-indigo-700 transition-all shadow-sm active:scale-95"
        >
            <PackageSearch size={24} /> ดูสต็อกคงเหลือ
        </button>
      </div>

      {/* KPI Cards (ปรับ Font ให้ใหญ่ขึ้น) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        <div className="bg-indigo-50 p-6 md:p-8 rounded-[2rem] border border-indigo-100 flex items-center justify-between transition-all duration-300 order-first lg:order-none shadow-sm hover:shadow-md cursor-default">
            <div>
                <p className="text-indigo-600 text-sm font-bold uppercase mb-2">ยอดคงเหลือ (ในคลัง)</p>
                <h3 className="text-4xl md:text-5xl font-black text-indigo-700">{currentStockFromDB.toLocaleString()}</h3>
            </div>
            <div className="p-4 bg-white rounded-2xl shadow-sm text-indigo-500">
                <Package size={36} />
            </div>
        </div>

        <div className="bg-emerald-50 p-6 md:p-8 rounded-[2rem] border border-emerald-100 flex items-center justify-between transition-all duration-300 shadow-sm hover:shadow-md cursor-default">
            <div>
                <p className="text-emerald-600 text-sm font-bold uppercase mb-2">ยอดรับเข้าสะสม</p>
                <h3 className="text-4xl md:text-5xl font-black text-emerald-700">+{stats.totalIn.toLocaleString()}</h3>
            </div>
            <div className="p-4 bg-white rounded-2xl shadow-sm text-emerald-500">
                <ArrowDownCircle size={36} />
            </div>
        </div>

        <div className="bg-rose-50 p-6 md:p-8 rounded-[2rem] border border-rose-100 flex items-center justify-between transition-all duration-300 shadow-sm hover:shadow-md cursor-default">
            <div>
                <p className="text-rose-600 text-sm font-bold uppercase mb-2">ยอดเบิกออก (ช่วงนี้)</p>
                <h3 className="text-4xl md:text-5xl font-black text-rose-700">-{stats.totalOut.toLocaleString()}</h3>
            </div>
            <div className="p-4 bg-white rounded-2xl shadow-sm text-rose-500">
                <ArrowUpCircle size={36} />
            </div>
        </div>
      </div>

      {/* Filter Bar (ขยายขนาดช่องกรอกให้สัมผัสง่ายขึ้น) */}
      <div className="bg-white p-3 md:p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-col gap-4 z-20 relative">
        <div className="flex flex-col xl:flex-row gap-4">
            <div className="relative flex-1">
                <input
                    type="text"
                    placeholder="ค้นหาสินค้า, ตัวเลือก, หรือหมายเหตุ..."
                    className="w-full pl-12 pr-4 h-12 md:h-14 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 font-bold text-base transition-all"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={24} />
            </div>
            
            <div className="flex gap-2 sm:gap-3 flex-wrap">
                <MultiSelectFilter 
                    title="หมวดหมู่" 
                    icon={Layers}
                    options={uniqueCategories} 
                    selected={selectedCategories} 
                    onChange={setSelectedCategories} 
                />

                <MultiSelectFilter 
                    title={selectedCategories.length === 0 ? "เลือกหมวดหมู่ก่อน" : "เลือกสินค้า"} 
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

        <div className="flex bg-slate-100 p-1.5 rounded-2xl">
            {['ALL', 'IN', 'OUT'].map(type => (
                <button 
                    key={type}
                    onClick={() => setFilterType(type)}
                    className={`flex-1 h-12 md:h-14 rounded-xl text-sm md:text-base font-black transition-all flex items-center justify-center gap-2 md:gap-3 active:scale-[0.98] ${filterType === type ? 'bg-white shadow-md text-slate-800 border border-slate-200/50' : 'text-slate-400 hover:bg-slate-200 hover:text-slate-600'}`}
                >
                    {type === 'ALL' && <Filter size={20}/>}
                    {type === 'IN' && <ArrowDownCircle size={20}/>}
                    {type === 'OUT' && <ArrowUpCircle size={20}/>}
                    {type === 'ALL' ? 'แสดงทั้งหมด' : type === 'IN' ? 'เฉพาะรับเข้า' : 'เฉพาะเบิกออก'}
                </button>
            ))}
        </div>
      </div>

      {/* Content Area */}
      <div className="bg-transparent lg:bg-white lg:rounded-[2.5rem] lg:border lg:border-slate-200 lg:shadow-sm lg:overflow-hidden flex-1 flex flex-col z-10 relative">
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 gap-4 py-24">
            <Loader2 className="animate-spin text-indigo-500" size={60} /> 
            <span className="font-bold text-lg">กำลังโหลดประวัติ...</span>
          </div>
        ) : (
          <>
            {/* 💻 Desktop Table (ซ่อนบน Tablet/Mobile) เปลี่ยนจุดตัดจาก md เป็น lg */}
            <div className="hidden lg:block overflow-x-auto min-h-[400px]">
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 text-sm font-black uppercase tracking-wider">
                    <th className="py-5 pl-8 w-[200px]">วัน-เวลา</th>
                    <th className="py-5 px-4">สินค้า</th>
                    <th className="py-5 px-4">หมวดหมู่</th>
                    <th className="py-5 px-4 text-center">รายการ</th>
                    <th className="py-5 px-4 text-right">จำนวน</th>
                    <th className="py-5 px-4">หมายเหตุ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-base">
                  {filteredData.length > 0 ? (
                    filteredData.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors group">
                        <td className="py-5 pl-8 text-slate-500">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-700 flex items-center gap-2">
                              <Calendar size={18} className="text-slate-400" />
                              {new Date(item.transaction_date).toLocaleDateString("th-TH")}
                            </span>
                            <span className="text-sm pl-7 opacity-70 font-medium mt-0.5">
                              {new Date(item.transaction_date).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })} น.
                            </span>
                          </div>
                        </td>
                        <td className="py-5 px-4">
                          <div className="flex items-center gap-4">
                            <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 shadow-sm">
                              <img
                                src={getSafeImageUrl(item.image_url) || "https://via.placeholder.com/150?text=IMG"}
                                className="w-full h-full object-cover"
                                onError={(e) => (e.target.src = "https://via.placeholder.com/150?text=Error")}
                                alt=""
                              />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-black text-lg text-slate-800">{item.product_name}</p>
                                
                                {(item.is_trial || item.type === 'TRIAL' || (item.note && item.note.includes('ทดลอง'))) && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-amber-50 text-amber-600 border border-amber-200">
                                    <Gift size={12} /> สินค้าทดลอง
                                  </span>
                                )}
                              </div>
                              
                              {item.variant_name && (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200 mt-1.5">
                                  <Layers size={14} /> {item.variant_name}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-5 px-4">
                            <span className="px-3 py-1.5 bg-white text-slate-600 rounded-xl text-sm font-bold border border-slate-200 shadow-sm">
                                {item.category_name || "ไม่ระบุ"}
                            </span>
                        </td>
                        <td className="py-5 px-4 text-center">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-bold border ${
                              isIncoming(item.type) 
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 shadow-sm" 
                                : "bg-rose-50 text-rose-700 border-rose-200 shadow-sm"
                          }`}>
                            {isIncoming(item.type) ? <ArrowDownCircle size={18} /> : <ArrowUpCircle size={18} />}
                            {isIncoming(item.type) ? "รับเข้า" : "เบิกออก"}
                          </span>
                        </td>
                        <td className="py-5 px-4 text-right">
                          <span className={`text-2xl font-black ${isIncoming(item.type) ? "text-emerald-600" : "text-rose-600"}`}>
                            {isIncoming(item.type) ? "+" : "-"}{Number(item.quantity).toLocaleString()}
                          </span>
                        </td>
                        <td className="py-5 px-4">
                          <div className="flex flex-col gap-1 max-w-[200px]">
                            {item.note && (
                              <span className="flex items-start gap-2 font-bold text-sm text-slate-600 bg-slate-50 p-2 rounded-xl">
                                <FileText size={16} className="text-slate-400 shrink-0 mt-0.5" /> 
                                <span className="break-words line-clamp-2">{item.note}</span>
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr key="empty">
                        <td colSpan={6} className="p-0 border-none">
                            <EmptyState />
                        </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* 📱 Mobile & Tablet Card List (แสดงเมื่อจอเล็กกว่า lg) */}
            <div className="lg:hidden flex flex-col gap-4">
                {filteredData.length > 0 ? (
                    filteredData.map((item) => (
                        <div key={item.id} className="bg-white p-5 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col gap-4">
                            <div className="flex justify-between items-center pb-3 border-b border-slate-50">
                                <div className="text-sm font-bold text-slate-500 flex items-center gap-2">
                                    <Calendar size={18} className="text-slate-400"/>
                                    {new Date(item.transaction_date).toLocaleDateString("th-TH")} 
                                </div>
                                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border ${isIncoming(item.type) ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-rose-50 text-rose-700 border-rose-200"}`}>
                                    {isIncoming(item.type) ? "รับเข้า" : "เบิกออก"}
                                </span>
                            </div>

                            <div className="flex items-start justify-between gap-4">
                                <div className="flex items-center gap-4 overflow-hidden">
                                    <div className="w-20 h-20 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 shadow-sm">
                                        <img
                                            src={getSafeImageUrl(item.image_url) || "https://via.placeholder.com/150?text=IMG"}
                                            className="w-full h-full object-cover"
                                            onError={(e) => (e.target.src = "https://via.placeholder.com/150?text=Error")}
                                            alt=""
                                        />
                                    </div>
                                    <div className="min-w-0 flex flex-col items-start gap-1">
                                        <div className="flex items-center gap-2 max-w-full flex-wrap">
                                            <p className="font-black text-slate-800 text-lg md:text-xl line-clamp-1">{item.product_name}</p>
                                            
                                            {(item.is_trial || item.type === 'TRIAL' || (item.note && item.note.includes('ทดลอง'))) && (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-50 text-amber-600 border border-amber-200 shrink-0">
                                                    <Gift size={12} /> ทดลอง
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-sm font-bold text-slate-500 flex items-center gap-1.5 bg-slate-50 px-2 py-0.5 rounded-lg">
                                            <Layers size={14} className="text-slate-400" /> {item.category_name || "ไม่ระบุ"}
                                        </p>
                                    </div>
                                </div>
                                <div className={`text-2xl md:text-3xl font-black shrink-0 ${isIncoming(item.type) ? "text-emerald-600" : "text-rose-600"}`}>
                                    {isIncoming(item.type) ? "+" : "-"}{Number(item.quantity).toLocaleString()}
                                </div>
                            </div>

                            {(item.note) && (
                                <div className="bg-slate-50 p-3 rounded-xl text-sm font-bold text-slate-600 flex items-start gap-2 border border-slate-100">
                                    <FileText size={16} className="mt-0.5 text-slate-400 shrink-0" />
                                    <span className="break-words leading-relaxed">{item.note}</span>
                                </div>
                            )}
                        </div>
                    ))
                ) : (
                    <div className="bg-white rounded-[2rem] border border-slate-200 p-12">
                        <EmptyState />
                    </div>
                )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="w-full flex flex-col items-center justify-center py-10 md:py-24 text-slate-400 gap-4">
      <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center border-2 border-dashed border-slate-200">
        <PackageX size={48} className="opacity-40" />
      </div>
      <p className="font-bold text-xl text-slate-500">ไม่พบข้อมูลตามเงื่อนไขที่ค้นหา</p>
    </div>
  );
}