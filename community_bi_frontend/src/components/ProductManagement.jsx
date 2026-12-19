import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  Filter,
  Plus,
  Edit3,
  Trash2,
  Package,
  AlertTriangle,
  CheckCircle2,
  X,
  Loader2,
  Tag,
  Layers,
  Box,
  AlertCircle,
  Info,
  Upload 
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
} from "recharts";
import { apiUrl, uploadUrl } from "../config";

const getSafeImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith("http") || path.startsWith("blob:") || path.startsWith("data:")) {
    return path;
  }
  return uploadUrl(path); 
};

export default function ProductManagement({ onCreate }) {
  // --- State ---
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [userRole, setUserRole] = useState("User");
  const [currentOrgId, setCurrentOrgId] = useState(null);

  // State สำหรับแก้ไขสินค้า
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState({
    id: "",
    name: "",
    category: "",
    category_id: "",
    price: "",
    cost: "",
    stock: "",
    unit: "",
    image_url: "",
  });

  // State & Ref สำหรับจัดการไฟล์รูปภาพตอนแก้ไข
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [editPreviewUrl, setEditPreviewUrl] = useState("");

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

  const showConfirm = (title, text, type = "warning", confirmText = "ตกลง", onConfirmCallback) => {
    setCustomModal({
      isOpen: true,
      title,
      text,
      type,
      showCancel: true,
      confirmText,
      cancelText: "ยกเลิก",
      onConfirm: onConfirmCallback,
    });
  };

  const closeAlert = () => {
    setCustomModal((prev) => ({ ...prev, isOpen: false }));
  };

  // 1. โหลดข้อมูล User & Products
  useEffect(() => {
    let orgId = "";
    try {
      const userStr = localStorage.getItem("otop_user");
      if (userStr) {
        const user = JSON.parse(userStr);
        orgId = user.organization_id;
        setCurrentOrgId(user.organization_id);
        setUserRole(user.role || "User");
      }
    } catch (e) {
      console.error(e);
    }

    if (!orgId) {
      setLoading(false);
      return;
    }

    loadProducts(orgId);
  }, []);

  const loadProducts = (orgId) => {
    setLoading(true);
    fetch(apiUrl(`/products?org_id=${orgId}`))
      .then((res) => res.json())
      .then((data) => {
        const processedData = data.map((p) => {
          let costStructure = {};
          try {
            costStructure =
              typeof p.cost_breakdown === "string"
                ? JSON.parse(p.cost_breakdown)
                : p.cost_breakdown || {};
          } catch (e) { }

          let variantsList = [];
          try {
            variantsList =
              typeof p.variants === "string"
                ? JSON.parse(p.variants)
                : p.variants || [];
          } catch (e) { }

          const totalStock =
            variantsList.length > 0
              ? variantsList.reduce((sum, v) => sum + (Number(v.stock) || 0), 0)
              : Number(p.stock) || 0;

          return {
            ...p,
            price: Number(p.price) || 0,
            cost: Number(p.cost) || 0,
            stock: totalStock,
            cost_structure: costStructure,
            variants: variantsList,
          };
        });
        setProducts(processedData);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error:", err);
        setLoading(false);
      });
  };

  const handleEditFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setEditPreviewUrl(URL.createObjectURL(file));
    }
  };

  // 2. เปิด Modal แก้ไข
  const openEditModal = (product) => {
    setEditFormData({
      id: product.id,
      name: product.name,
      category: product.category || "",
      category_id: product.category_id,
      price: product.price,
      cost: product.cost,
      stock: product.stock,
      unit: product.unit || "ชิ้น",
      image_url: product.image_url,
    });
    
    setSelectedFile(null);
    setEditPreviewUrl(""); 
    
    setIsEditing(true);
    setSelectedProduct(null);
  };

  // 3. บันทึกการแก้ไข
  const handleUpdateProduct = async () => {
    if (!currentOrgId)
      return showAlert("แจ้งเตือน", "กรุณา Login ใหม่", "warning");

    const data = new FormData();
    data.append("org_id", currentOrgId);
    data.append("name", editFormData.name);
    data.append("category_id", editFormData.category_id);
    data.append("price", editFormData.price);
    data.append("cost", editFormData.cost);
    data.append("stock", editFormData.stock);
    data.append("unit", editFormData.unit);

    if (selectedFile) {
      data.append("image", selectedFile);
    } else {
      data.append("image_url", editFormData.image_url);
    }

    try {
      const res = await fetch(
        apiUrl(`/products/${editFormData.id}`),
        {
          method: "PUT",
          body: data,
        }
      );

      if (res.ok) {
        setIsEditing(false);
        setSelectedFile(null);
        setEditPreviewUrl("");
        showAlert("บันทึกสำเร็จ!", "แก้ไขข้อมูลสินค้าเรียบร้อยแล้ว", "success");
        loadProducts(currentOrgId);
      } else {
        showAlert("เกิดข้อผิดพลาด", "บันทึกไม่สำเร็จ", "error");
      }
    } catch (error) {
      showAlert("Error", "เกิดข้อผิดพลาดในการเชื่อมต่อ", "error");
    }
  };

  // 4. ลบสินค้า
  const handleDeleteProduct = (id) => {
    showConfirm(
      "ยืนยันการลบ?",
      "คุณจะไม่สามารถกู้คืนสินค้านี้ได้!",
      "warning",
      "ลบเลย!",
      async () => {
        closeAlert();
        if (!currentOrgId) return;

        try {
          const res = await fetch(
            apiUrl(`/products/${id}?org_id=${currentOrgId}`),
            {
              method: "DELETE",
            }
          );

          if (res.ok) {
            showAlert("ลบเรียบร้อย!", "สินค้าถูกลบออกจากระบบแล้ว", "success");
            loadProducts(currentOrgId);
            setSelectedProduct(null);
          } else {
            showAlert("ลบไม่สำเร็จ", "กรุณาลองใหม่อีกครั้ง", "error");
          }
        } catch (error) {
          showAlert("Error", "เกิดข้อผิดพลาด", "error");
        }
      }
    );
  };

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.category &&
        p.category.toLowerCase().includes(searchTerm.toLowerCase())) ||
      String(p.id).includes(searchTerm),
  );

  const getCostChartData = (costStructure) =>
    [
      {
        name: "วัตถุดิบ",
        value: Number(costStructure?.material || 0),
        color: "#6366f1",
      },
      {
        name: "ค่าแรง",
        value: Number(costStructure?.labor || 0),
        color: "#f97316",
      },
      {
        name: "บรรจุภัณฑ์",
        value: Number(costStructure?.packaging || 0),
        color: "#3b82f6",
      },
      {
        name: "น้ำ/ไฟ",
        value: Number(costStructure?.utilities || 0),
        color: "#eab308",
      },
      {
        name: "อื่นๆ",
        value: Number(costStructure?.others || 0),
        color: "#ec4899",
      },
    ].filter((d) => d.value > 0);

  if (loading)
    return (
      <div className="h-full w-full flex flex-col items-center justify-center text-slate-400 gap-4">
        <Loader2 className="animate-spin text-emerald-500" size={60} />
        <span className="text-xl font-bold animate-pulse">
          กำลังโหลดข้อมูลสินค้า...
        </span>
      </div>
    );

  return (
    <div className="w-full h-full flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 font-sans relative pb-20 md:pb-10">

      {/* 1. Dashboard Stats (Senior Friendly) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-3xl p-6 md:p-8 text-white flex flex-col justify-between shadow-xl shadow-slate-200 group relative overflow-hidden min-h-[200px]">
          <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none"></div>
          <div className="relative z-10">
            <h1 className="text-3xl md:text-4xl font-black tracking-tight">
              จัดการสินค้า
            </h1>
            <p className="text-slate-400 text-sm md:text-base mt-2 font-medium">
              เพิ่ม ลด และแก้ไขรายการสินค้าของคุณ
            </p>
          </div>
          <button
            onClick={onCreate}
            className="mt-6 md:mt-8 w-full py-4 bg-emerald-500 hover:bg-emerald-400 text-white rounded-2xl font-black flex items-center justify-center gap-3 transition-all shadow-lg shadow-emerald-500/20 active:scale-95 text-lg"
          >
            <Plus size={24} strokeWidth={3} /> เพิ่มสินค้าใหม่
          </button>
        </div>

        <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex items-center justify-between group min-h-[200px]">
          <div>
            <p className="text-slate-500 font-bold text-sm md:text-base uppercase tracking-widest">
              สินค้าทั้งหมดในคลัง
            </p>
            <h2 className="text-5xl md:text-6xl font-black mt-3 text-blue-600">
              {products.length}
            </h2>
            <span className="text-base md:text-lg text-slate-400 font-bold mt-1 inline-block">
              รายการ
            </span>
          </div>
          <div className="w-20 h-20 md:w-24 md:h-24 bg-blue-50 text-blue-600 rounded-[2rem] flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
            <Package size={40} />
          </div>
        </div>
      </div>

      {/* 2. Toolbar (ขยายขนาด) */}
      <div className="bg-white p-3 rounded-2xl md:rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3 items-center">
        <div className="relative flex-1 group w-full">
          <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
            <Search
              className="text-slate-400 group-focus-within:text-emerald-500 transition-colors"
              size={24}
            />
          </div>
          <input
            type="text"
            placeholder="ค้นหาชื่อสินค้า..."
            className="w-full pl-14 pr-4 h-14 bg-slate-50 border border-slate-200 rounded-xl md:rounded-2xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-slate-800 placeholder:text-slate-400 font-bold text-base md:text-lg outline-none transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="hidden md:block h-10 w-[2px] bg-slate-100 mx-2"></div>
        <button className="w-full md:w-auto h-14 px-6 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl md:rounded-2xl font-black text-base flex items-center justify-center gap-3 transition-colors border border-slate-200 shadow-sm active:scale-95">
          <Filter size={20} /> ตัวกรอง
        </button>
      </div>

      {/* 3. รายการสินค้า (แยกการแสดงผล Desktop ตาราง / Mobile การ์ด) */}
      <div className="flex-1 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col relative min-h-[400px]">
        
        {/* === แบบการ์ด สำหรับ Mobile (อ่านง่าย ไม่ต้องเลื่อนขวา) === */}
        <div className="md:hidden flex flex-col gap-4 p-4 overflow-y-auto bg-slate-50/50 custom-scrollbar">
          {filteredProducts.length > 0 ? (
            filteredProducts.map((p) => (
              <div 
                key={p.id} 
                onClick={() => setSelectedProduct(p)}
                className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-4 active:scale-95 transition-transform"
              >
                <div className="flex gap-4 items-center">
                  <div className="w-20 h-20 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
                    <img
                      src={getSafeImageUrl(p.image_url) || "https://via.placeholder.com/150?text=No+Img"}
                      className="w-full h-full object-cover"
                      alt={p.name}
                      onError={(e) => { e.target.src = "https://via.placeholder.com/150"; }}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-black text-slate-800 text-lg line-clamp-2 leading-tight">
                      {p.name}
                    </p>
                    <span className="inline-block px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 font-bold text-xs mt-2 border border-slate-200">
                      {p.category || "ไม่มีหมวดหมู่"}
                    </span>
                  </div>
                </div>

                <div className="flex justify-between items-end bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div>
                    <p className="text-xs text-slate-500 font-bold mb-1">ราคาขาย</p>
                    <p className="text-xl font-black text-slate-800">{p.price.toLocaleString()} ฿</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500 font-bold mb-1">สต็อกคงเหลือ</p>
                    <p className={`text-xl font-black ${p.stock < 20 ? "text-red-500" : "text-emerald-600"}`}>
                      {p.stock} <span className="text-sm font-medium">{p.unit}</span>
                    </p>
                  </div>
                </div>

                {/* ปุ่มจัดการ Mobile (ไม่ซ่อน เห็นชัดๆ) */}
                <div className="flex gap-2">
                  <button
                    onClick={(e) => { e.stopPropagation(); openEditModal(p); }}
                    className="flex-1 py-3 bg-blue-50 text-blue-600 rounded-xl font-bold flex items-center justify-center gap-2"
                  >
                    <Edit3 size={18} /> แก้ไข
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeleteProduct(p.id); }}
                    className="flex-1 py-3 bg-red-50 text-red-600 rounded-xl font-bold flex items-center justify-center gap-2"
                  >
                    <Trash2 size={18} /> ลบ
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="py-20 text-center text-slate-400">
              <Package size={48} className="mx-auto text-slate-300 mb-4" />
              <p className="font-bold text-lg">ไม่พบสินค้าในระบบ</p>
            </div>
          )}
        </div>

        {/* === แบบตาราง สำหรับ Desktop (จอใหญ่) === */}
        <div className="hidden md:block overflow-x-auto flex-1 custom-scrollbar">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead className="bg-slate-50/80 backdrop-blur sticky top-0 z-10 text-slate-500 text-sm font-black uppercase tracking-wider">
              <tr className="border-b border-slate-200">
                <th className="py-5 pl-8 w-[35%]">รายละเอียดสินค้า</th>
                <th className="py-5 px-4">หมวดหมู่</th>
                <th className="py-5 px-4">ราคาขาย</th>
                <th className="py-5 px-4">คงเหลือ</th>
                <th className="py-5 px-4 text-center">สถานะ</th>
                <th className="py-5 px-4 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.length > 0 ? (
                filteredProducts.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => setSelectedProduct(p)}
                    className="hover:bg-slate-50 cursor-pointer group transition-all duration-200"
                  >
                    <td className="py-5 pl-8">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden shrink-0 group-hover:shadow-md transition-shadow">
                          <img
                            src={getSafeImageUrl(p.image_url) || "https://via.placeholder.com/150?text=No+Img"}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            alt=""
                            onError={(e) => { e.target.src = "https://via.placeholder.com/150"; }}
                          />
                        </div>
                        <div>
                          <p className="font-black text-slate-800 text-lg mb-1 group-hover:text-emerald-600 transition-colors line-clamp-1">
                            {p.name}
                          </p>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded-md">
                              ID: {p.id}
                            </span>
                            {p.variants?.length > 0 && (
                              <span className="text-xs font-bold text-purple-700 bg-purple-100 px-2.5 py-1 rounded-full flex items-center gap-1">
                                <Layers size={12} /> {p.variants.length} ขนาด
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-5 px-4">
                      <span className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-sm shadow-sm whitespace-nowrap">
                        {p.category || "ไม่มีหมวดหมู่"}
                      </span>
                    </td>
                    <td className="py-5 px-4">
                      <span className="font-black text-slate-800 text-lg">
                        {p.price.toLocaleString()} ฿
                      </span>
                    </td>
                    <td className="py-5 px-4">
                      <div className="w-32">
                        <div className="flex justify-between text-sm mb-2 font-black text-slate-600">
                          <span>{p.stock} {p.unit}</span>
                        </div>
                        <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            style={{ width: `${Math.min(p.stock, 100)}%` }}
                            className={`h-full rounded-full ${p.stock < 20 ? "bg-red-500 shadow-red-200" : "bg-emerald-500 shadow-emerald-200"} shadow-[0_0_10px_rgba(0,0,0,0.1)]`}
                          ></div>
                        </div>
                      </div>
                    </td>
                    <td className="py-5 px-4 text-center">
                      {p.stock > 20 ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/30 whitespace-nowrap">
                          <CheckCircle2 size={16} /> พร้อมขาย
                        </span>
                      ) : p.stock > 0 ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/30 whitespace-nowrap">
                          <AlertTriangle size={16} /> ใกล้หมด
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/20 whitespace-nowrap">
                          <X size={16} /> หมด
                        </span>
                      )}
                    </td>
                    <td className="py-5 px-4 text-center">
                      {/* ✅ ปรับให้เห็นปุ่มชัดเจนตลอดเวลา ไม่ต้อง hover */}
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={(e) => { e.stopPropagation(); openEditModal(p); }}
                          className="p-2.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl transition-colors font-bold shadow-sm"
                          title="แก้ไข"
                        >
                          <Edit3 size={20} />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDeleteProduct(p.id); }}
                          className="p-2.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-xl transition-colors font-bold shadow-sm"
                          title="ลบ"
                        >
                          <Trash2 size={20} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="py-32 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-5">
                      <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center">
                        <Package size={48} className="text-slate-300" />
                      </div>
                      <p className="font-bold text-xl">ไม่พบสินค้าในระบบ</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ✅ Modal แก้ไขสินค้า (ขยายขนาด ใหญ่ อ่านง่าย) */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-xl rounded-[2rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 my-auto">
            <div className="px-8 py-5 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
              <h3 className="font-black text-xl text-slate-800 flex items-center gap-3">
                <div className="p-2 bg-blue-100 text-blue-600 rounded-xl"><Edit3 size={24} /></div>
                แก้ไขข้อมูลสินค้า
              </h3>
              <button
                onClick={() => setIsEditing(false)}
                className="p-2 text-slate-400 hover:bg-red-50 hover:text-red-500 rounded-full transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            
            <div className="p-8 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
              
              <div>
                <label className="block text-sm font-bold text-slate-600 mb-2">รูปภาพสินค้า</label>
                <div 
                  onClick={() => fileInputRef.current.click()} 
                  className="w-full h-52 bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl flex items-center justify-center cursor-pointer hover:border-blue-500 overflow-hidden relative group transition-all"
                >
                  {editPreviewUrl || editFormData.image_url ? (
                    <img 
                      src={editPreviewUrl || getSafeImageUrl(editFormData.image_url)} 
                      className="w-full h-full object-cover" 
                      alt="Preview"
                      onError={(e) => { e.target.src = "https://via.placeholder.com/400?text=Error" }}
                    />
                  ) : (
                    <div className="text-center text-slate-400 group-hover:text-blue-600 transition-colors">
                      <Upload size={48} className="mx-auto mb-3 opacity-50"/> 
                      <span className="text-base font-bold">คลิกเพื่ออัปโหลดรูปใหม่</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                     <span className="text-white font-bold text-base bg-black/50 px-4 py-2 rounded-xl backdrop-blur-sm">เปลี่ยนรูปภาพ</span>
                  </div>
                </div>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  onChange={handleEditFileChange} 
                  accept="image/*" 
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-600 mb-2">
                  ชื่อสินค้า
                </label>
                <input
                  type="text"
                  className="w-full h-14 px-4 bg-slate-50 border border-slate-200 rounded-xl text-lg font-bold text-slate-800 focus:bg-white transition-colors outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  value={editFormData.name}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, name: e.target.value })
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-4 md:gap-6">
                <div>
                  <label className="block text-sm font-bold text-slate-600 mb-2">
                    หมวดหมู่
                  </label>
                  <input
                    type="text"
                    disabled
                    className="w-full h-14 px-4 bg-slate-100 border border-slate-200 rounded-xl text-base font-bold text-slate-500 cursor-not-allowed outline-none"
                    value={editFormData.category}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-600 mb-2">
                    หน่วยนับ
                  </label>
                  <input
                    type="text"
                    className="w-full h-14 px-4 bg-slate-50 border border-slate-200 rounded-xl text-base font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    value={editFormData.unit}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, unit: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="p-5 bg-blue-50 rounded-2xl border border-blue-100">
                <div className="w-full">
                  <label className="block text-sm font-black text-blue-700 mb-2 uppercase tracking-wider">
                    ราคาขาย (บาท)
                  </label>
                  <input
                    type="number"
                    className="w-full h-14 px-4 bg-white border border-blue-200 rounded-xl text-xl font-black text-blue-800 outline-none focus:ring-4 focus:ring-blue-500/20"
                    value={editFormData.price}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        price: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
            </div>

            <div className="px-8 py-5 border-t border-slate-100 flex gap-4 bg-slate-50">
              <button
                onClick={() => setIsEditing(false)}
                className="flex-1 py-4 bg-white border-2 border-slate-200 rounded-xl text-lg font-bold text-slate-600 hover:bg-slate-100 active:scale-95 transition-all"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleUpdateProduct}
                className="flex-[2] py-4 bg-blue-600 text-white rounded-xl text-lg font-black hover:bg-blue-700 shadow-xl shadow-blue-600/20 active:scale-95 transition-all"
              >
                บันทึกการแก้ไข
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ✅ Modal Detail (ขยาย ใหญ่ อ่านง่าย) */}
      {selectedProduct && !isEditing && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4">
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300"
            onClick={() => setSelectedProduct(null)}
          ></div>
          <div className="bg-white w-full md:max-w-5xl h-[90vh] md:max-h-[85vh] rounded-t-[2rem] md:rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col md:flex-row relative z-10 animate-in slide-in-from-bottom-10 md:zoom-in-95 duration-300">
            <button
              onClick={() => setSelectedProduct(null)}
              className="absolute top-4 right-4 p-3 bg-black/20 hover:bg-black/40 text-white rounded-full z-20 backdrop-blur-md transition-all active:scale-95"
            >
              <X size={24} />
            </button>

            {/* Left: Visual & Info */}
            <div className="w-full md:w-5/12 bg-slate-50 flex flex-col border-r border-slate-100 overflow-y-auto shrink-0 custom-scrollbar">
              {/* Image & Title */}
              <div className="relative h-72 md:h-96 shrink-0 group">
                <img
                  src={getSafeImageUrl(selectedProduct.image_url) || "https://via.placeholder.com/400?text=No+Image"}
                  className="w-full h-full object-cover"
                  alt=""
                  onError={(e) => {
                    e.target.src = "https://via.placeholder.com/400?text=Error";
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent opacity-90"></div>
                <div className="absolute bottom-0 left-0 p-8 w-full">
                  <span className="text-xs font-bold bg-white/20 text-white px-3 py-1.5 rounded-lg backdrop-blur-md border border-white/10 uppercase tracking-wider mb-3 inline-block">
                    {selectedProduct.category || "ไม่ระบุ"}
                  </span>
                  <h2 className="text-3xl md:text-4xl font-black text-white leading-tight drop-shadow-lg">
                    {selectedProduct.name}
                  </h2>
                </div>
              </div>

              {/* Stats & Charts */}
              <div className="p-8 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <p className="text-sm text-slate-500 font-bold uppercase mb-1">
                      ราคาขาย
                    </p>
                    <p className="text-2xl md:text-3xl font-black text-slate-800">
                      {selectedProduct.price.toLocaleString()} <span className="text-lg">฿</span>
                    </p>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <p className="text-sm text-slate-500 font-bold uppercase mb-1">
                      คงเหลือ
                    </p>
                    <p
                      className={`text-2xl md:text-3xl font-black ${selectedProduct.stock < 20 ? "text-red-500" : "text-emerald-600"}`}
                    >
                      {selectedProduct.stock}{" "}
                      <span className="text-base font-bold text-slate-400">
                        {selectedProduct.unit}
                      </span>
                    </p>
                  </div>
                </div>
                
                {/* Chart */}
                {selectedProduct.cost > 0 && (
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <h3 className="font-black text-slate-800 mb-6 flex items-center gap-2 text-base uppercase tracking-wider">
                      <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg"><Tag size={20} /></div>
                      โครงสร้างต้นทุน
                    </h3>
                    <div className="flex items-center h-36">
                      <ResponsiveContainer width="45%" height="100%">
                        <PieChart>
                          <Pie
                            data={getCostChartData(
                              selectedProduct.cost_structure,
                            )}
                            innerRadius={30}
                            outerRadius={55}
                            dataKey="value"
                            stroke="none"
                          >
                            <Cell fill="#6366f1" /> <Cell fill="#f97316" />{" "}
                            <Cell fill="#3b82f6" /> <Cell fill="#eab308" />{" "}
                            <Cell fill="#ec4899" />
                          </Pie>
                          <RechartsTooltip />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="flex-1 pl-2 text-sm space-y-2.5">
                        {getCostChartData(selectedProduct.cost_structure).map(
                          (i) => (
                            <div
                              key={i.name}
                              className="flex justify-between text-slate-600 font-bold"
                            >
                              <span className="flex items-center gap-2">
                                <span
                                  className="w-3 h-3 rounded-full inline-block"
                                  style={{ backgroundColor: i.color }}
                                ></span>
                                {i.name}
                              </span>
                              <span className="font-black text-slate-800">
                                {i.value} ฿
                              </span>
                            </div>
                          ),
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Variants List */}
            <div className="flex-1 bg-white flex flex-col h-full overflow-hidden">
              <div className="p-8 pb-6 flex items-center justify-between border-b border-slate-100 bg-white z-10 sticky top-0">
                <h3 className="text-2xl font-black flex items-center gap-3 text-slate-800">
                  <div className="p-2.5 bg-purple-100 text-purple-600 rounded-xl"><Layers size={24} /></div> 
                  รายการขนาดสินค้า
                </h3>
              </div>

              <div className="flex-1 overflow-y-auto p-8 pt-6 custom-scrollbar">
                {selectedProduct.variants &&
                  selectedProduct.variants.length > 0 ? (
                  <div className="space-y-4">
                    {selectedProduct.variants.map((v, i) => (
                      <div
                        key={i}
                        className="bg-slate-50 p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 hover:border-purple-300 transition-colors"
                      >
                        <div>
                          <p className="font-black text-xl text-slate-800">{v.name}</p>
                          <div className="flex items-center gap-4 mt-2">
                            <p className="text-sm text-emerald-600 font-bold bg-emerald-50 px-3 py-1 rounded-lg">
                              ขาย: ฿{Number(v.price).toLocaleString()}
                            </p>
                            <p className="text-sm text-slate-500 font-bold bg-slate-200 px-3 py-1 rounded-lg">
                              ทุน: ฿{Number(v.cost).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        <div className="sm:text-right">
                          <span
                            className={`inline-block px-4 py-2 rounded-xl text-base font-black ${Number(v.stock) > 0 ? "bg-emerald-100 text-emerald-700 border border-emerald-200" : "bg-red-100 text-red-700 border border-red-200"}`}
                          >
                            สต็อก: {v.stock}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="h-64 flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-[2rem] bg-slate-50">
                    <Box size={64} className="text-slate-300 mb-4" />
                    <p className="text-slate-500 font-bold text-xl">
                      สินค้านี้ไม่มีหลายขนาด (Standard)
                    </p>
                  </div>
                )}
              </div>

              <div className="p-6 md:p-8 border-t border-slate-100 flex gap-4 bg-white pb-safe">
                <button
                  onClick={() => openEditModal(selectedProduct)}
                  className="flex-1 py-4 rounded-2xl bg-blue-600 text-white font-black hover:bg-blue-700 transition-all shadow-xl shadow-blue-600/20 flex items-center justify-center gap-3 text-lg active:scale-95"
                >
                  <Edit3 size={24} /> แก้ไขข้อมูล
                </button>
                <button
                  onClick={() => setSelectedProduct(null)}
                  className="flex-1 py-4 rounded-2xl border-2 border-slate-200 font-black text-slate-600 hover:bg-slate-100 transition-all text-lg active:scale-95"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- Custom Alert Modal (Senior-Friendly) --- */}
      {customModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-[100] flex items-center justify-center p-4 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-sm md:max-w-md p-8 animate-in zoom-in-95 duration-200 text-center">

            <div className="flex justify-center mb-6">
              {customModal.type === 'success' && <CheckCircle2 size={70} className="text-emerald-500" />}
              {customModal.type === 'error' && <AlertCircle size={70} className="text-red-500" />}
              {customModal.type === 'warning' && <AlertCircle size={70} className="text-amber-500" />}
              {customModal.type === 'info' && <Info size={70} className="text-indigo-500" />}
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
                  if (customModal.onConfirm) {
                    customModal.onConfirm();
                  } else {
                    closeAlert();
                  }
                }}
                className={`px-6 py-4 text-lg font-black text-white rounded-2xl transition-all shadow-lg w-full active:scale-95 ${customModal.type === 'error' || customModal.type === 'warning'
                    ? 'bg-red-500 hover:bg-red-600 shadow-red-500/30'
                    : customModal.type === 'info'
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
    </div>
  );
}