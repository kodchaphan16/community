import React, { useState, useRef, useEffect } from "react";
import Swal from "sweetalert2";
import {
  ArrowLeft,
  Save,
  Package,
  Layers,
  Box,
  Upload,
  Hammer,
  Zap,
  Sparkles,
  Calculator,
  ShoppingBag,
  Plus,
  Trash2,
  Scale,
  Percent,
  Link as LinkIcon,
  ChevronDown,
  Search,
  X,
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

// ✅ map สีแบบ static class เต็ม
const COST_ITEMS = [
  {
    label: "วัตถุดิบ",
    name: "material",
    icon: <ShoppingBag size={22} />,
    ring: "group-focus-within:text-indigo-600 group-focus-within:border-indigo-500",
    border: "focus:border-indigo-500",
  },
  {
    label: "ค่าแรง",
    name: "labor",
    icon: <Hammer size={22} />,
    ring: "group-focus-within:text-orange-600",
    border: "focus:border-orange-500",
  },
  {
    label: "บรรจุภัณฑ์",
    name: "packaging",
    icon: <Box size={22} />,
    ring: "group-focus-within:text-blue-600",
    border: "focus:border-blue-500",
  },
  {
    label: "น้ำ ไฟ แก๊ส",
    name: "utilities",
    icon: <Zap size={22} />,
    ring: "group-focus-within:text-yellow-600",
    border: "focus:border-yellow-500",
  },
  {
    label: "อื่นๆ",
    name: "others",
    icon: <Sparkles size={22} />,
    ring: "group-focus-within:text-pink-600",
    border: "focus:border-pink-500",
  },
];

export default function AddProduct({ onBack }) {
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [orgId, setOrgId] = useState(null);
  const [userRole, setUserRole] = useState("User");

  const [variantOptions, setVariantOptions] = useState([]);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [existingProducts, setExistingProducts] = useState([]);

  const [formData, setFormData] = useState({
    name: "",
    category_id: "",
    stock: "",
    unit: "ขวด",
    image_url: "",
    price: 0,
    cost: 0,
  });

  const hasVariants = true;
  const [variants, setVariants] = useState([{ name: "", stock: 0 }]);

  const [costs, setCosts] = useState({
    material: "",
    labor: "",
    packaging: "",
    utilities: "",
    others: "",
  });

  const [producedQty, setProducedQty] = useState(1);
  const [margin, setMargin] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    try {
      const userStr = localStorage.getItem("otop_user");
      if (userStr) {
        const user = JSON.parse(userStr);
        setOrgId(user.organization_id);
        setUserRole(user.role || "User");
        fetchVariantOptions(user.organization_id);
        fetchCategories(user.organization_id);
        fetchProducts(user.organization_id);
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const fetchVariantOptions = async (oid) => {
    try {
      const res = await fetch(apiUrl(`/variant-options?org_id=${oid}`));
      const data = await res.json();
      if (Array.isArray(data)) setVariantOptions(data);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchCategories = async (oid) => {
    try {
      const res = await fetch(apiUrl(`/categories?org_id=${oid}`));
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setCategoryOptions(data);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const fetchProducts = async (oid) => {
    try {
      const res = await fetch(apiUrl(`/products?org_id=${oid}`));
      const data = await res.json();
      if (Array.isArray(data)) setExistingProducts(data);
    } catch (error) {
      console.error(error);
    }
  };

  const handleSelectExistingProduct = (e) => {
    const productId = e.target.value;
    if (!productId) return;

    const product = existingProducts.find((p) => p.id === Number(productId));
    if (product) {
      setFormData({
        name: product.name || "",
        category_id: product.category_id || "",
        stock: 0,
        unit: product.unit || "ชิ้น",
        image_url: product.image_url || "",
        price: Number(product.price) || 0,
        cost: Number(product.cost) || 0,
      }); 
      
      if (product.image_url) {
            // ✅ ใช้ getSafeImageUrl เพื่อป้องกันภาพพัง
            setPreviewUrl(getSafeImageUrl(product.image_url));
        } else {
            setPreviewUrl("");
        }

      if (product.cost_breakdown) {
        let breakdown = product.cost_breakdown;
        if (typeof breakdown === "string") {
          try {
            breakdown = JSON.parse(breakdown);
          } catch (err) {}
        }
        setCosts({
          material: breakdown.material || "",
          labor: breakdown.labor || "",
          packaging: breakdown.packaging || "",
          utilities: breakdown.utilities || "",
          others: breakdown.others || "",
        });
      } else {
        setCosts({
          material: "",
          labor: "",
          packaging: "",
          utilities: "",
          others: "",
        });
      }

      if (product.variants && product.variants.length > 0) {
        setVariants(product.variants.map((v) => ({ name: v.name, stock: 0 })));
      } else {
        setVariants([{ name: "", stock: 0 }]);
      }

      setSelectedFile(null);
    }
  };

  const handleAddCategory = async () => {
    const { value: newCatName } = await Swal.fire({
      title: "เพิ่มหมวดหมู่ใหม่",
      input: "text",
      inputPlaceholder: "ระบุชื่อหมวดหมู่...",
      showCancelButton: true,
      confirmButtonText: "บันทึก",
      confirmButtonColor: "#10b981",
    });

    if (newCatName && newCatName.trim() !== "") {
      try {
        const res = await fetch(apiUrl("/categories"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ org_id: orgId, name: newCatName.trim() }),
        });

        if (res.ok) {
          const newCat = await res.json();
          Swal.fire("สำเร็จ", "เพิ่มหมวดหมู่เรียบร้อย", "success");
          fetchCategories(orgId);
          setFormData((prev) => ({ ...prev, category_id: newCat.id }));
        }
      } catch (e) {
        Swal.fire("Error", "เชื่อมต่อ Server ไม่ได้", "error");
      }
    }
  };

  const handleAddVariantOption = async (index) => {
    const { value: newName } = await Swal.fire({
      title: "เพิ่มชื่อขนาดใหม่",
      input: "text",
      inputPlaceholder: "ระบุชื่อขนาด...",
      showCancelButton: true,
      confirmButtonText: "บันทึก",
      confirmButtonColor: "#10b981",
    });

    if (newName && newName.trim() !== "") {
      try {
        const res = await fetch(apiUrl("/variant-options"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ org_id: orgId, name: newName.trim() }),
        });
        if (res.ok) {
          const newOpt = await res.json();
          Swal.fire({
            icon: "success",
            title: "สำเร็จ",
            text: "เพิ่มชื่อขนาดเรียบร้อย",
            timer: 1500,
            showConfirmButton: false,
          });
          fetchVariantOptions(orgId);
          setVariants((prev) => {
            const newVariants = [...prev];
            newVariants[index].name = newOpt.name;
            return newVariants;
          });
        }
      } catch (error) {
        Swal.fire({
          icon: "error",
          title: "ผิดพลาด",
          text: "เชื่อมต่อ Server ไม่ได้",
        });
      }
    }
  };

  useEffect(() => {
    const totalStock = variants.reduce(
      (sum, v) => sum + (parseFloat(v.stock) || 0),
      0,
    );
    if (totalStock > 0) setProducedQty(totalStock);
  }, [variants]);

  useEffect(() => {
    const totalBatchCost =
      (parseFloat(costs.material) || 0) +
      (parseFloat(costs.labor) || 0) +
      (parseFloat(costs.packaging) || 0) +
      (parseFloat(costs.utilities) || 0) +
      (parseFloat(costs.others) || 0);

    const qty = parseFloat(producedQty) || 1;
    const costPerUnit = totalBatchCost / qty;

    setFormData((prev) => ({ ...prev, cost: costPerUnit }));
  }, [costs, producedQty]);

  useEffect(() => {
    if (formData.cost > 0 && formData.price >= 0) {
      const profit = formData.price - formData.cost;
      setMargin((profit / formData.cost) * 100);
    } else {
      setMargin(0);
    }
  }, [formData.price, formData.cost]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "category_id" && value === "add-new") {
      handleAddCategory();
      return;
    }
    setFormData({ ...formData, [name]: value });
  };

  const handleCostChange = (e) =>
    setCosts({ ...costs, [e.target.name]: e.target.value });

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setFormData({ ...formData, image_url: "" });
    }
  };

  const clearImage = () => {
    setSelectedFile(null);
    setPreviewUrl("");
    setFormData({ ...formData, image_url: "" });
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const addVariant = () => setVariants([...variants, { name: "", stock: 0 }]);

  const removeVariant = (index) => {
    if (variants.length > 1)
      setVariants(variants.filter((_, i) => i !== index));
  };

  const handleVariantChange = (index, field, value) => {
    if (field === "name" && value === "add-new") {
      handleAddVariantOption(index);
      return;
    }
    const newVariants = [...variants];
    newVariants[index][field] = value;
    setVariants(newVariants);
  };

  const saveProduct = async () => {
    if (isSaving) return;
    setIsSaving(true);

    const data = new FormData();
    data.append("org_id", orgId);
    data.append("name", formData.name);
    data.append("category_id", formData.category_id);
    data.append("unit", formData.unit);
    data.append("cost_breakdown", JSON.stringify(costs));
    data.append("price", formData.price);
    data.append("cost", formData.cost);

    if (selectedFile) data.append("image", selectedFile);
    else data.append("image_url", formData.image_url);

    const finalStock = variants.reduce((sum, v) => sum + Number(v.stock), 0);
    const variantsData = variants.map((v) => ({
      name: v.name,
      stock: v.stock,
      price: formData.price,
      cost: formData.cost,
    }));
    data.append("variants", JSON.stringify(variantsData));
    data.append("stock", finalStock);

    try {
      const res = await fetch(apiUrl("/products"), {
        method: "POST",
        body: data,
      });

      const result = await res.json();
      if (res.ok) {
        const msg =
          result.message === "Updated"
            ? "อัปเดตข้อมูล, รูปภาพ และเติมสต็อกเรียบร้อย!"
            : "เพิ่มสินค้าใหม่เรียบร้อยแล้ว!";

        Swal.fire({
          icon: "success",
          title: "สำเร็จ!",
          text: msg,
          confirmButtonColor: "#10b981",
        }).then(() => {
          if (typeof onBack === "function") onBack();
          else window.location.reload();
        });
      } else {
        Swal.fire({
          icon: "error",
          title: "บันทึกไม่สำเร็จ",
          text: result.message,
        });
      }
    } catch (error) {
      console.error(error);
      Swal.fire({
        icon: "error",
        title: "Connection Error",
        text: "เชื่อมต่อ Server ไม่ได้",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const hasEmptyVariant = variants.some(
      (v) => !v.name || v.name.trim() === "",
    );
    if (hasEmptyVariant) {
      Swal.fire({
        icon: "warning",
        title: "กรอกข้อมูลไม่ครบ",
        text: "กรุณาเลือกชื่อขนาดสินค้าให้ครบทุกรายการ",
      });
      return;
    }

    const exactMatch = existingProducts.find(
      (p) =>
        p.name === formData.name &&
        Number(p.category_id) === Number(formData.category_id) &&
        p.variants?.some((v) => v.name === variants[0].name),
    );

    if (exactMatch) {
      const res = await Swal.fire({
        title: "เพิ่มสต็อกสินค้าเดิม",
        text: "ข้อมูลตรงกับรายการที่มีอยู่แล้ว ระบบจะบวกสต็อกเพิ่มให้",
        icon: "info",
        showCancelButton: true,
        confirmButtonText: "ตกลง",
      });
      if (res.isConfirmed) saveProduct();
    } else {
      const res = await Swal.fire({
        title: "สร้างรายการใหม่",
        text: "เงื่อนไขบางอย่างต่างจากเดิม ระบบจะแยกเป็นสินค้าตัวใหม่",
        icon: "success",
        showCancelButton: true,
        confirmButtonText: "สร้างใหม่",
      });
      if (res.isConfirmed) saveProduct();
    }
  };

  const isPriceInvalid = Number(formData.price) < Number(formData.cost);

  return (
    <div className="w-full h-full flex flex-col font-sans animate-in fade-in slide-in-from-bottom-2 duration-300">
      {/* Header */}
      <div className="flex items-center gap-3 sm:gap-4 mb-4 md:mb-6 px-1">
        <button
          onClick={onBack}
          type="button"
          className="p-3 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 active:scale-95 text-slate-500 shadow-sm transition-all shrink-0"
        >
          <ArrowLeft size={24} />
        </button>
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-800 flex items-center gap-3 truncate">
            <Package className="text-emerald-600 shrink-0" size={28} />
            <span className="truncate">เพิ่มสินค้าใหม่ (ผลิต)</span>
          </h1>
          <p className="text-slate-500 text-sm md:text-base font-medium truncate mt-1">
            กรอกข้อมูลสินค้าและคำนวณต้นทุนการผลิต
          </p>
        </div>
      </div>

      <div className="flex-1 bg-white rounded-2xl md:rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden flex flex-col lg:flex-row">
        {/* LEFT */}
        <div className="w-full lg:w-5/12 xl:w-4/12 bg-slate-50 p-4 sm:p-6 md:p-8 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col gap-5 sm:gap-6 overflow-y-auto custom-scrollbar">
          
          {/* เลือกสินค้าเดิม */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <label className="block text-base font-bold text-slate-700 mb-3">
              เลือกสินค้าเดิมในคลัง (ตัวเลือก)
            </label>
            <div className="relative">
              <Search
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                size={20}
              />
              <select
                className="w-full h-14 pl-12 pr-10 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 font-medium cursor-pointer appearance-none text-slate-600 text-base transition-all"
                onChange={handleSelectExistingProduct}
                defaultValue=""
              >
                <option value="" disabled>
                  -- ค้นหาสินค้าเพื่อผลิตเพิ่ม --
                </option>
                {existingProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.category ? `(${p.category})` : ""}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                size={20}
              />
            </div>
          </div>

          {/* Upload Image */}
          <div className="flex flex-col items-center">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept="image/*"
            />
            <div
              onClick={() => fileInputRef.current.click()}
              className="w-full aspect-video bg-white border-2 border-dashed border-slate-300 hover:border-emerald-500 hover:bg-emerald-50/50 cursor-pointer rounded-2xl sm:rounded-3xl flex items-center justify-center overflow-hidden shadow-sm relative group transition-all"
            >
              {previewUrl || formData.image_url ? (
                <>
                  <img
                    src={
                      previewUrl ||
                      (formData.image_url ? getSafeImageUrl(formData.image_url) : "")
                    }
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearImage();
                    }}
                    className="absolute top-3 right-3 p-2 bg-slate-900/70 hover:bg-red-500 text-white rounded-full transition-colors"
                  >
                    <X size={18} />
                  </button>
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <span className="text-white text-sm font-bold flex items-center gap-2">
                      <Upload size={18} /> เปลี่ยนรูป
                    </span>
                  </div>
                </>
              ) : (
                <div className="text-center text-slate-400 group-hover:text-emerald-600 transition-colors px-4">
                  <Upload size={48} className="mx-auto mb-3 opacity-50" />
                  <span className="text-sm font-bold">คลิกอัปโหลดรูป</span>
                </div>
              )}
            </div>
          </div>

          <hr className="border-slate-200" />

          <div className="space-y-5">
            <div>
              <label className="block text-base font-bold text-slate-700 mb-2">
                ชื่อสินค้า <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                required
                className="w-full h-14 px-4 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 text-base font-medium transition-all"
                value={formData.name}
                onChange={handleChange}
                placeholder="เช่น น้ำพริก..."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-base font-bold text-slate-700 mb-2">
                  หมวดหมู่
                </label>
                <div className="relative">
                  <Layers
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    size={20}
                  />
                  <select
                    name="category_id"
                    className="w-full h-14 pl-12 pr-10 rounded-xl border border-slate-200 bg-white cursor-pointer appearance-none focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 text-base transition-all"
                    value={formData.category_id}
                    onChange={handleChange}
                  >
                    <option value="" disabled>
                      -- เลือกหมวดหมู่ --
                    </option>
                    {categoryOptions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                    <option
                      value="add-new"
                      className="font-bold text-emerald-600 bg-emerald-50"
                    >
                      + เพิ่มหมวดหมู่ใหม่...
                    </option>
                  </select>
                  <ChevronDown
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    size={20}
                  />
                </div>
              </div>

              <div>
                <label className="block text-base font-bold text-slate-700 mb-2">
                  หน่วยนับ
                </label>
                <div className="relative">
                  <Box
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    size={20}
                  />
                  <input
                    type="text"
                    name="unit"
                    placeholder="ชิ้น"
                    className="w-full h-14 pl-12 pr-4 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 text-base transition-all"
                    value={formData.unit}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            {/* Variants Section */}
            <div>
              <div className="flex items-center gap-2 mb-3 mt-4">
                <Layers size={22} className="text-emerald-600" />
                <label className="text-base font-black text-slate-700">
                  ขนาดและสต็อกของสินค้า
                </label>
              </div>

              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-emerald-100 shadow-sm">
                <div className="space-y-4">
                  {variants.map((variant, index) => (
                    <div
                      key={index}
                      className="flex flex-col sm:flex-row gap-3 sm:items-end bg-slate-50 sm:bg-transparent p-4 sm:p-0 rounded-xl sm:rounded-none border sm:border-none border-slate-100"
                    >
                      <div className="flex-1 space-y-2 min-w-0">
                        <label className="text-sm text-slate-500 font-bold">
                          ชื่อขนาด
                        </label>
                        <div className="relative">
                          <select
                            className="w-full h-12 pl-4 pr-10 rounded-xl border border-slate-200 text-base focus:border-emerald-500 outline-none bg-white cursor-pointer appearance-none"
                            value={variant.name}
                            onChange={(e) =>
                              handleVariantChange(index, "name", e.target.value)
                            }
                          >
                            <option value="" disabled>
                              เลือกขนาด...
                            </option>
                            {variantOptions.map((opt) => (
                              <option key={opt.id} value={opt.name}>
                                {opt.name}
                              </option>
                            ))}
                            <option
                              value="add-new"
                              className="font-bold text-emerald-600 bg-emerald-50"
                            >
                              + เพิ่มขนาดใหม่...
                            </option>
                          </select>
                          <ChevronDown
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                            size={18}
                          />
                        </div>
                      </div>
                      <div className="w-full sm:w-28 space-y-2 shrink-0">
                        <label className="text-sm text-slate-500 font-bold">
                          จำนวนสต็อก
                        </label>
                        <input
                          type="number"
                          className="w-full h-12 px-3 text-center rounded-xl border border-slate-200 text-base font-bold focus:border-emerald-500 outline-none"
                          value={variant.stock}
                          onChange={(e) =>
                            handleVariantChange(index, "stock", e.target.value)
                          }
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeVariant(index)}
                        className="h-12 w-full sm:w-12 flex items-center justify-center text-white bg-red-500 sm:text-slate-400 sm:bg-slate-100 hover:text-white hover:bg-red-500 rounded-xl transition-colors shrink-0"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  ))}
                </div>
                
                {/* ✅ ปุ่มเพิ่มขนาดสินค้า (เพิ่มให้แล้ว!) */}
                <button
                  type="button"
                  onClick={addVariant}
                  className="w-full mt-4 py-3 border-2 border-dashed border-emerald-300 text-emerald-600 font-bold text-sm md:text-base rounded-xl hover:bg-emerald-50 active:scale-95 transition-all flex items-center justify-center gap-2"
                >
                  <Plus size={20} /> เพิ่มขนาดสินค้าอีก
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT */}
        <div className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto custom-scrollbar flex flex-col bg-white min-w-0">
          <form onSubmit={handleSubmit} className="h-full flex flex-col">
            <div className="mb-6 md:mb-8 flex items-center gap-4 text-emerald-900 bg-emerald-50 p-4 sm:p-5 rounded-2xl border border-emerald-100 shadow-sm">
              <div className="p-3 bg-white rounded-xl shadow-sm text-emerald-600 shrink-0">
                <Calculator size={26} />
              </div>
              <div className="min-w-0">
                <h3 className="font-black text-lg sm:text-xl">
                  คำนวณต้นทุนการผลิต
                </h3>
                <p className="text-sm font-medium text-emerald-700/80 truncate">
                  กรอกค่าใช้จ่ายรวมทั้งหมด ระบบจะช่วยหารเฉลี่ยให้
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-x-10 gap-y-8">
              {/* ค่าใช้จ่าย */}
              <div className="space-y-4">
                <label className="text-sm font-black text-slate-400 uppercase tracking-widest block mb-4">
                  รายละเอียดค่าใช้จ่าย (ต้นทุนรวม)
                </label>
                {COST_ITEMS.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center gap-4 group"
                  >
                    <div
                      className={`w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-500 shrink-0 transition-colors ${item.ring}`}
                    >
                      {item.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-700 mb-1">
                        {item.label}
                      </p>
                      <input
                        type="number"
                        name={item.name}
                        value={costs[item.name]}
                        onChange={handleCostChange}
                        className={`w-full bg-slate-50 border-b-2 border-slate-200 outline-none py-2 text-base font-bold transition-colors ${item.border}`}
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* การผลิต + สรุปราคา */}
              <div className="flex flex-col gap-6 sm:gap-8">
                <div className="bg-slate-50 p-6 sm:p-8 rounded-[2rem] border border-slate-200">
                  <h4 className="font-black text-slate-800 mb-5 flex items-center gap-3 text-lg">
                    <Scale size={24} className="text-slate-400" />
                    ตั้งค่าการผลิต
                  </h4>
                  <div className="space-y-6">
                    <div>
                      <div className="flex flex-col xs:flex-row sm:justify-between sm:items-center mb-2 gap-2">
                        <label className="block text-base font-bold text-slate-600">
                          จำนวนที่ผลิตได้ (ชิ้น)
                        </label>
                        <span className="flex items-center gap-1.5 text-xs text-emerald-600 font-bold bg-emerald-100 px-3 py-1 rounded-full w-fit">
                          <LinkIcon size={12} /> Auto-Sync จากสต็อก
                        </span>
                      </div>
                      <input
                        type="number"
                        min="1"
                        value={producedQty}
                        onChange={(e) => setProducedQty(Number(e.target.value))}
                        className="w-full h-14 px-4 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 font-black text-xl text-center transition-all shadow-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-base font-bold text-slate-600 mb-2">
                        กำไรโดยประมาณ (%)
                      </label>
                      <div className="relative">
                        <Percent
                          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                          size={20}
                        />
                        <input
                          type="number"
                          readOnly
                          value={margin.toFixed(2)}
                          className="w-full h-14 pl-12 pr-4 bg-slate-100 border border-slate-200 rounded-xl font-black text-xl text-slate-500 cursor-not-allowed"
                        />
                      </div>
                      <p className="text-xs text-slate-400 font-medium mt-2">
                        *ระบบคำนวณอัตโนมัติจากราคาขาย
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900 text-white rounded-[2rem] p-6 sm:p-8 flex flex-col justify-between shadow-2xl relative overflow-hidden flex-1 min-h-[220px]">
                  <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-500/20 blur-3xl rounded-full -translate-y-1/2 translate-x-1/2" />
                  <div className="relative z-10 flex flex-col h-full justify-between gap-6">
                    <div className="flex justify-between items-start border-b border-white/10 pb-6">
                      <div className="min-w-0">
                        <p className="text-slate-400 text-sm font-bold uppercase tracking-wider mb-2">
                          ต้นทุนต่อชิ้น (Unit Cost)
                        </p>
                        <p className="text-3xl sm:text-4xl md:text-5xl font-black text-emerald-300 truncate">
                          {formData.cost.toLocaleString(undefined, {
                            maximumFractionDigits: 2,
                          })}{" "}
                          บาท
                        </p>
                        <p className="text-xs sm:text-sm font-medium text-slate-500 mt-2">
                          จากต้นทุนรวม{" "}
                          {(formData.cost * producedQty || 0).toLocaleString()}{" "}
                          บาท / {producedQty} ชิ้น
                        </p>
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-sm font-bold uppercase tracking-wider block mb-3">
                        ระบุราคาขาย (ต่อชิ้น)
                      </span>

                      <div className="relative">
                        <input
                          type="number"
                          name="price"
                          value={formData.price}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              price: Number(e.target.value),
                            })
                          }
                          className={`w-full bg-white/10 border-2 rounded-2xl px-5 py-3 text-3xl sm:text-4xl md:text-5xl font-black text-white focus:outline-none transition-colors ${
                            isPriceInvalid
                              ? "border-red-500 text-red-400"
                              : "border-transparent focus:border-emerald-500"
                          }`}
                        />
                        <span className="absolute right-5 top-1/2 -translate-y-1/2 text-xl sm:text-2xl text-slate-400 font-bold pointer-events-none">
                          บาท
                        </span>
                      </div>

                      {isPriceInvalid ? (
                        <p className="text-sm text-red-400 mt-3 font-bold bg-red-400/10 inline-block px-3 py-1.5 rounded-lg animate-pulse">
                          ⚠️ ราคาต่ำกว่าทุน (ขาดทุน{" "}
                          {(formData.cost - formData.price).toFixed(2)} บาท)
                        </p>
                      ) : (
                        <p className="text-sm text-emerald-400 mt-3 font-bold bg-emerald-400/10 inline-block px-3 py-1.5 rounded-lg">
                          กำไรต่อชิ้น +
                          {(formData.price - formData.cost).toLocaleString(
                            undefined,
                            {
                              maximumFractionDigits: 2,
                            },
                          )}{" "}
                          บาท
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Action bar */}
            <div className="mt-8 pt-6 sticky bottom-0 lg:static bg-white/95 backdrop-blur-sm lg:bg-transparent -mx-4 sm:-mx-6 md:-mx-8 lg:mx-0 px-4 sm:px-6 md:px-8 lg:px-0 pb-4 lg:pb-0 border-t lg:border-t-0 border-slate-100 flex flex-col sm:flex-row gap-3 sm:gap-4">
              <button
                type="button"
                onClick={onBack}
                className="w-full sm:w-1/3 py-4 rounded-2xl border-2 border-slate-200 text-slate-600 font-black text-lg hover:bg-slate-50 active:scale-[0.98] transition-all"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={isSaving || isPriceInvalid}
                className={`w-full sm:w-2/3 py-4 rounded-2xl text-white font-black text-lg shadow-xl flex items-center justify-center gap-3 transition-all active:scale-[0.98] ${
                  isSaving || isPriceInvalid
                    ? "bg-slate-400 cursor-not-allowed shadow-none"
                    : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/30"
                }`}
              >
                {isSaving ? (
                  <span className="flex items-center gap-3">
                    <span className="w-6 h-6 border-4 border-white/40 border-t-white rounded-full animate-spin" />
                    กำลังบันทึก...
                  </span>
                ) : (
                  <>
                    <Save size={26} />
                    <span>บันทึกสินค้าใหม่</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}