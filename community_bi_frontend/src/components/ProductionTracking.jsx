import React, { useState, useEffect, useCallback } from "react";
import {
  Factory,
  PlusCircle,
  CheckCircle2,
  Clock,
  Trash2,
  RefreshCw,
  Package,
  Layers,
} from "lucide-react";
import Swal from "sweetalert2";
import { apiUrl } from "../config";

const formatDateTime = (dt) => {
  if (!dt) return "-";
  const d = new Date(dt);
  if (Number.isNaN(d.getTime())) return dt;
  return d.toLocaleString("th-TH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function ProductionTracking() {
  const [batches, setBatches] = useState([]);
  const [summary, setSummary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const getOrgId = () => {
    try {
      const userStr = localStorage.getItem("otop_user");
      if (!userStr) return null;
      const user = JSON.parse(userStr);
      return user.organization_id || user.org_id || null;
    } catch {
      return null;
    }
  };

  const fetchData = useCallback(async () => {
    const orgId = getOrgId();
    if (!orgId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(apiUrl(`/api/production-batches?org_id=${orgId}`));
      if (!res.ok) throw new Error("โหลดข้อมูลไม่สำเร็จ");
      const data = await res.json();
      setBatches(Array.isArray(data.batches) ? data.batches : []);
      setSummary(Array.isArray(data.summary) ? data.summary : []);
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: "error",
        title: "เกิดข้อผิดพลาด",
        text: "ไม่สามารถโหลดข้อมูลการผลิตได้",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAddBatch = async (e) => {
    e.preventDefault();
    const orgId = getOrgId();
    const qty = parseInt(quantity, 10);

    if (!orgId || !productId || !Number.isInteger(qty) || qty <= 0) {
      Swal.fire({
        icon: "warning",
        title: "ข้อมูลไม่ครบถ้วน",
        text: "กรุณาเลือกสินค้าและระบุจำนวนที่ผลิตมากกว่า 0",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(apiUrl("/api/production-batches"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          org_id: orgId,
          product_id: Number(productId),
          quantity: qty,
          note: note.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "บันทึกไม่สำเร็จ");

      setProductId("");
      setQuantity("");
      setNote("");
      await fetchData();
      Swal.fire({
        icon: "success",
        title: "บันทึกสำเร็จ",
        text: "เพิ่มรายการสินค้าที่อยู่ระหว่างการผลิตเรียบร้อยแล้ว",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "ไม่สามารถบันทึกได้",
        text: err.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteBatch = async (batch) => {
    const result = await Swal.fire({
      title: "ยืนยันการผลิตเสร็จสิ้น?",
      html: `สินค้า <b>${batch.product_name}</b> จำนวน <b>${batch.quantity} ${batch.unit || "ชิ้น"}</b><br/>จะถูกบวกเข้าสต็อกคงเหลือโดยอัตโนมัติ`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#059669",
      confirmButtonText: "ยืนยัน ผลิตเสร็จสิ้น",
      cancelButtonText: "ยกเลิก",
    });
    if (!result.isConfirmed) return;

    try {
      const res = await fetch(apiUrl(`/api/production-batches/${batch.id}/complete`), {
        method: "PATCH",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "อัปเดตไม่สำเร็จ");
      await fetchData();
      Swal.fire({
        icon: "success",
        title: "เสร็จสิ้นแล้ว!",
        text: `เพิ่มสต็อก ${batch.product_name} +${batch.quantity} ${batch.unit || "ชิ้น"} เรียบร้อย`,
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({ icon: "error", title: "เกิดข้อผิดพลาด", text: err.message });
    }
  };

  const handleDeleteBatch = async (batch) => {
    const result = await Swal.fire({
      title: "ยกเลิกรายการผลิตนี้?",
      text: `${batch.product_name} จำนวน ${batch.quantity} ${batch.unit || "ชิ้น"}`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      confirmButtonText: "ใช่, ยกเลิกรายการ",
      cancelButtonText: "ไม่ยกเลิก",
    });
    if (!result.isConfirmed) return;

    try {
      const res = await fetch(apiUrl(`/api/production-batches/${batch.id}`), {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "ลบไม่สำเร็จ");
      await fetchData();
    } catch (err) {
      Swal.fire({ icon: "error", title: "เกิดข้อผิดพลาด", text: err.message });
    }
  };

  const inProgressBatches = batches.filter((b) => b.status === "in_progress");
  const completedBatches = batches.filter((b) => b.status === "completed");
  const totalInProgressQty = inProgressBatches.reduce(
    (sum, b) => sum + Number(b.quantity || 0),
    0
  );

  const filteredBatches =
    statusFilter === "all"
      ? batches
      : batches.filter((b) => b.status === statusFilter);

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-amber-100 text-amber-700">
            <Clock size={28} />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-500">ล็อตที่กำลังผลิต</p>
            <p className="text-2xl font-black text-slate-800">
              {inProgressBatches.length} <span className="text-sm font-bold text-slate-500">รายการ</span>
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-indigo-100 text-indigo-700">
            <Factory size={28} />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-500">จำนวนกำลังผลิตรวม</p>
            <p className="text-2xl font-black text-indigo-700">
              {totalInProgressQty.toLocaleString()} <span className="text-sm font-bold text-slate-500">หน่วย</span>
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 size={28} />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-500">ผลิตเสร็จสิ้นแล้ว</p>
            <p className="text-2xl font-black text-emerald-700">
              {completedBatches.length} <span className="text-sm font-bold text-slate-500">รายการ</span>
            </p>
          </div>
        </div>
      </div>

      {/* Add New Production Batch Form */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
            <PlusCircle size={22} className="text-emerald-600" />
            บันทึกรายการสั่งผลิตใหม่ (สถานะ: กำลังผลิต)
          </h3>
          <button
            type="button"
            onClick={fetchData}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            รีเฟรช
          </button>
        </div>

        <form onSubmit={handleAddBatch} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5">
            <label className="block text-sm font-bold text-slate-700 mb-1.5">
              เลือกสินค้า
            </label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border-2 border-slate-200 focus:border-emerald-500 focus:outline-none text-base font-bold text-slate-800 bg-white"
              required
            >
              <option value="">-- เลือกสินค้าที่จะผลิต --</option>
              {summary.map((item) => (
                <option key={item.product_id} value={item.product_id}>
                  {item.product_name} (คงเหลือ {item.current_stock} {item.unit || "ชิ้น"})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-bold text-slate-700 mb-1.5">
              จำนวนที่ผลิต
            </label>
            <input
              type="number"
              min="1"
              step="1"
              placeholder="เช่น 50"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border-2 border-slate-200 focus:border-emerald-500 focus:outline-none text-base font-bold text-slate-800"
              required
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-sm font-bold text-slate-700 mb-1.5">
              หมายเหตุ (ถ้ามี)
            </label>
            <input
              type="text"
              placeholder="เช่น ล็อตรอบสัปดาห์นี้"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border-2 border-slate-200 focus:border-emerald-500 focus:outline-none text-base text-slate-800"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-black text-base transition-colors shadow-sm"
            >
              {submitting ? "กำลังบันทึก..." : "+ เริ่มผลิต"}
            </button>
          </div>
        </form>
      </div>

      {/* Per-Product Summary Table */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
        <h3 className="text-lg font-black text-slate-800 flex items-center gap-2 mb-4">
          <Layers size={22} className="text-indigo-600" />
          สรุปสต็อกคงเหลือ + สินค้าที่อยู่ระหว่างการผลิต (รายสินค้า)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-100 text-sm font-black text-slate-500">
                <th className="py-3 px-4">สินค้า</th>
                <th className="py-3 px-4 text-right">สต็อกคงเหลือ</th>
                <th className="py-3 px-4 text-right">กำลังผลิต</th>
                <th className="py-3 px-4 text-right">รวม (สต็อก + กำลังผลิต)</th>
                <th className="py-3 px-4 text-center">หน่วย</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-base">
              {summary.map((row) => {
                const stock = Number(row.current_stock || 0);
                const inProg = Number(row.in_progress_qty || 0);
                return (
                  <tr key={row.product_id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4 font-bold text-slate-800 flex items-center gap-2">
                      <Package size={18} className="text-slate-400 shrink-0" />
                      {row.product_name}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-slate-700">
                      {stock.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right font-black text-amber-600">
                      {inProg > 0 ? `+${inProg.toLocaleString()}` : "0"}
                    </td>
                    <td className="py-3.5 px-4 text-right font-black text-emerald-700">
                      {(stock + inProg).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-center text-sm font-bold text-slate-500">
                      {row.unit || "ชิ้น"}
                    </td>
                  </tr>
                );
              })}
              {!loading && summary.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400 font-bold">
                    ยังไม่มีรายการสินค้าในกลุ่มนี้
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Production Batches List */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
            <Factory size={22} className="text-amber-600" />
            รายการบันทึกการผลิตทั้งหมด
          </h3>
          <div className="flex items-center gap-2">
            {[
              { id: "all", label: `ทั้งหมด (${batches.length})` },
              { id: "in_progress", label: `กำลังผลิต (${inProgressBatches.length})` },
              { id: "completed", label: `เสร็จสิ้น (${completedBatches.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-sm font-bold transition-colors ${
                  statusFilter === tab.id
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-100 text-sm font-black text-slate-500">
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">สินค้า</th>
                <th className="py-3 px-4 text-right">จำนวน</th>
                <th className="py-3 px-4 text-center">สถานะ</th>
                <th className="py-3 px-4">หมายเหตุ</th>
                <th className="py-3 px-4">เริ่มผลิต</th>
                <th className="py-3 px-4">เสร็จสิ้น</th>
                <th className="py-3 px-4 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm md:text-base">
              {filteredBatches.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4 font-bold text-slate-400">#{b.id}</td>
                  <td className="py-3.5 px-4 font-bold text-slate-800">{b.product_name}</td>
                  <td className="py-3.5 px-4 text-right font-black text-slate-800">
                    {Number(b.quantity).toLocaleString()} {b.unit || "ชิ้น"}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    {b.status === "in_progress" ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-800">
                        <Clock size={14} /> กำลังผลิต
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800">
                        <CheckCircle2 size={14} /> เสร็จสิ้น
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">{b.note || "-"}</td>
                  <td className="py-3.5 px-4 text-slate-500 text-sm">
                    {formatDateTime(b.started_at)}
                  </td>
                  <td className="py-3.5 px-4 text-slate-500 text-sm">
                    {formatDateTime(b.finished_at)}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    {b.status === "in_progress" ? (
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => handleCompleteBatch(b)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition-colors"
                        >
                          <CheckCircle2 size={14} /> เสร็จสิ้น
                        </button>
                        <button
                          onClick={() => handleDeleteBatch(b)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-black transition-colors"
                          title="ยกเลิกรายการ"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs font-bold text-slate-400">บันทึกเข้าสต็อกแล้ว</span>
                    )}
                  </td>
                </tr>
              ))}
              {!loading && filteredBatches.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400 font-bold">
                    ยังไม่มีรายการบันทึกการผลิต ลองเพิ่มรายการด้านบนได้เลยครับ
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
