import React, { useState, useEffect, useMemo } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Legend,
} from "recharts";
import {
  Loader2,
  AlertTriangle,
  TrendingUp,
  PackageCheck,
  FlaskConical,
  Filter,
  Boxes,
  RotateCcw,
} from "lucide-react";
import { apiUrl } from "../config";

export default function ForecastDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [horizon, setHorizon] = useState(7);
  const [selectedProductId, setSelectedProductId] = useState("all");

  useEffect(() => {
    const load = async () => {
      try {
        const user = JSON.parse(localStorage.getItem("otop_user") || "{}");
        const orgId = user.organization_id || user.org_id;
        const res = await fetch(apiUrl(`/forecast/recommendations?org_id=${orgId}`));
        if (!res.ok) throw new Error("โหลดข้อมูลไม่สำเร็จ");
        setData(await res.json());
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const selectedProduct = useMemo(() => {
    if (!data || selectedProductId === "all") return null;
    return data.products.find((p) => String(p.product_id) === String(selectedProductId)) || null;
  }, [data, selectedProductId]);

  const chartData = useMemo(() => {
    if (!data) return [];
    const rawHistory = selectedProduct ? selectedProduct.history || [] : data.history || [];
    const rawForecast = selectedProduct ? selectedProduct.forecast || [] : data.forecast || [];
    const slicedForecast = rawForecast.slice(0, horizon);

    const hist = rawHistory.map((h) => ({ date: h.date.slice(5), actual: h.qty }));
    const fc = slicedForecast.map((f) => ({ date: f.date.slice(5), forecast: f.qty }));
    // เชื่อมเส้นสุดท้ายของ actual กับจุดเริ่มของ forecast ให้ต่อกันเนียนๆ
    if (hist.length > 0 && fc.length > 0) {
      hist[hist.length - 1] = { ...hist[hist.length - 1], forecast: hist[hist.length - 1].actual };
    }
    return [...hist, ...fc];
  }, [data, selectedProduct, horizon]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500 gap-3">
        <Loader2 className="animate-spin" /> กำลังโหลดข้อมูลพยากรณ์...
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-slate-600">
        <AlertTriangle className="mx-auto text-amber-500 mb-2" />
        {error || "ไม่พบข้อมูล"}
      </div>
    );
  }
  if (data.products.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-slate-600">
        ยังไม่มีประวัติยอดขายของกลุ่มนี้สำหรับการพยากรณ์
      </div>
    );
  }

  const key = horizon === 7 ? "7" : "30";
  const unitLabel = selectedProduct ? selectedProduct.unit || "หน่วย" : "หน่วย";

  const totalForecast = selectedProduct
    ? selectedProduct[`forecast_${key}`]
    : data.products.reduce((s, p) => s + p[`forecast_${key}`], 0);

  const totalRecommend = selectedProduct
    ? selectedProduct[`recommend_${key}`]
    : data.products.reduce((s, p) => s + p[`recommend_${key}`], 0);

  const totalAvailable = selectedProduct
    ? selectedProduct.stock + selectedProduct.in_progress
    : data.products.reduce((s, p) => s + p.stock + p.in_progress, 0);

  const needCount = data.products.filter((p) => p[`recommend_${key}`] > 0).length;
  const lastHistDate =
    (selectedProduct ? selectedProduct.history : data.history)?.slice(-1)[0]?.date?.slice(5) || "";

  return (
    <div className="space-y-6">
      {data.is_mock && (
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-4 text-sm">
          <FlaskConical size={20} className="shrink-0 mt-0.5" />
          <div>
            <b>ข้อมูลตัวอย่าง (Mock)</b> — ผลพยากรณ์ตอนนี้คำนวณจากค่าเฉลี่ยตามวันในสัปดาห์
            ของยอดขายจำลอง และค่า MAE/RMSE เป็นค่าตัวอย่าง จะเปลี่ยนเป็นผลจากโมเดล XGBoost
            จริงเมื่อเชื่อมต่อเสร็จ
          </div>
        </div>
      )}

      {/* Control Bar: ระยะเวลาพยากรณ์ + เลือกรวมทุกสินค้าหรือแยกตามสินค้า */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {[7, 30].map((h) => (
            <button
              key={h}
              onClick={() => setHorizon(h)}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                horizon === h
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              พยากรณ์ล่วงหน้า {h} วัน
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
            <Filter size={16} className="text-indigo-600" />
            <span>มุมมอง:</span>
          </div>
          <select
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="h-10 px-3.5 rounded-xl border-2 border-slate-200 focus:border-indigo-500 focus:outline-none text-sm font-semibold text-slate-800 bg-white min-w-[230px]"
          >
            <option value="all">รวมทุกสินค้า ({data.products.length} รายการ)</option>
            {data.products.map((p) => (
              <option key={p.product_id} value={String(p.product_id)}>
                {p.name}
              </option>
            ))}
          </select>

          {selectedProduct && (
            <button
              onClick={() => setSelectedProductId("all")}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
            >
              <RotateCcw size={14} /> ดูรวมทั้งหมด
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-indigo-100 text-indigo-700">
            <TrendingUp size={26} />
          </div>
          <div>
            <p className="text-sm text-slate-500">
              {selectedProduct
                ? `ยอดคาดการณ์ (${selectedProduct.name})`
                : `ยอดขายที่คาดการณ์รวม (${horizon} วัน)`}
            </p>
            <p className="text-2xl font-bold text-slate-900">
              {totalForecast.toLocaleString()}{" "}
              <span className="text-sm font-medium text-slate-500">{unitLabel}</span>
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-100 text-emerald-700">
            <PackageCheck size={26} />
          </div>
          <div>
            <p className="text-sm text-slate-500">
              {selectedProduct ? "แนะนำให้ผลิตเพิ่ม" : "ปริมาณที่แนะนำให้ผลิตเพิ่มรวม"}
            </p>
            <p className="text-2xl font-bold text-slate-900">
              {totalRecommend.toLocaleString()}{" "}
              <span className="text-sm font-medium text-slate-500">{unitLabel}</span>
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-100 text-amber-700">
            {selectedProduct ? <Boxes size={26} /> : <AlertTriangle size={26} />}
          </div>
          <div>
            {selectedProduct ? (
              <>
                <p className="text-sm text-slate-500">
                  สต็อก {selectedProduct.stock.toLocaleString()} + กำลังผลิต{" "}
                  {selectedProduct.in_progress.toLocaleString()}
                </p>
                <p className="text-2xl font-bold text-slate-900">
                  {totalAvailable.toLocaleString()}{" "}
                  <span className="text-sm font-medium text-slate-500">{unitLabel}</span>
                </p>
              </>
            ) : (
              <>
                <p className="text-sm text-slate-500">สินค้าที่ควรผลิตเพิ่ม ({horizon} วัน)</p>
                <p className="text-2xl font-bold text-slate-900">
                  {needCount}{" "}
                  <span className="text-sm font-medium text-slate-500">
                    จาก {data.products.length} รายการ
                  </span>
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-bold text-slate-800">
              {selectedProduct
                ? `แนวโน้มยอดขายรายวัน: ${selectedProduct.name} (ย้อนหลัง 60 วัน + พยากรณ์ ${horizon} วัน)`
                : `ยอดขายรวมรายวันทุกสินค้า: ย้อนหลัง 60 วัน + พยากรณ์ ${horizon} วัน`}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              ข้อมูลล่าสุด: {data.last_data_date} • หน่วย: {unitLabel}
            </p>
          </div>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 16, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} interval={6} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              {lastHistDate && (
                <ReferenceLine x={lastHistDate} stroke="#94a3b8" strokeDasharray="4 4" />
              )}
              <Line
                type="monotone"
                dataKey="actual"
                name="ยอดขายจริง"
                stroke="#475569"
                strokeWidth={2}
                dot={false}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="forecast"
                name={`พยากรณ์ (${horizon} วัน)`}
                stroke="#4f46e5"
                strokeWidth={2.5}
                strokeDasharray="5 4"
                dot={false}
                connectNulls={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recommendation Table */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-bold text-slate-800">
              ตารางแนะนำการผลิต ({horizon} วัน)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              ผลิตเพิ่ม = ยอดพยากรณ์ − (สต็อกคงเหลือ + กำลังผลิต) และไม่ติดลบ • คลิกแถวสินค้าเพื่อดูกราฟเฉพาะตัวนั้นได้
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b-2 border-slate-100 text-slate-500">
                <th className="py-3 px-3">สินค้า</th>
                <th className="py-3 px-3 text-right">ยอดพยากรณ์</th>
                <th className="py-3 px-3 text-right">สต็อกคงเหลือ</th>
                <th className="py-3 px-3 text-right">กำลังผลิต</th>
                <th className="py-3 px-3 text-right">ควรผลิตเพิ่ม</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.products.map((p) => {
                const rec = p[`recommend_${key}`];
                const isSelected = String(selectedProductId) === String(p.product_id);
                return (
                  <tr
                    key={p.product_id}
                    onClick={() =>
                      setSelectedProductId(isSelected ? "all" : String(p.product_id))
                    }
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-indigo-50/90 ring-1 ring-inset ring-indigo-200"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <td className="py-3 px-3 font-semibold text-slate-800 flex items-center gap-2">
                      {isSelected && (
                        <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />
                      )}
                      {p.name}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {p[`forecast_${key}`].toLocaleString()} {p.unit}
                    </td>
                    <td className="py-3 px-3 text-right">{p.stock.toLocaleString()}</td>
                    <td className="py-3 px-3 text-right text-amber-600">
                      {p.in_progress.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {rec > 0 ? (
                        <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                          +{rec.toLocaleString()} {p.unit}
                        </span>
                      ) : (
                        <span className="text-slate-400">เพียงพอ</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Model Metrics Table */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200">
        <h3 className="font-bold text-slate-800 mb-4">
          ประสิทธิภาพแบบจำลอง (MAE / RMSE){" "}
          <span className="text-xs font-medium text-amber-600">ค่าตัวอย่าง</span>
        </h3>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b-2 border-slate-100 text-slate-500">
              <th className="py-3 px-3">แบบจำลอง</th>
              <th className="py-3 px-3 text-right">MAE</th>
              <th className="py-3 px-3 text-right">RMSE</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.metrics.map((m) => (
              <tr key={m.model}>
                <td className="py-3 px-3 font-semibold text-slate-800">{m.model}</td>
                <td className="py-3 px-3 text-right">{m.mae.toFixed(2)}</td>
                <td className="py-3 px-3 text-right">{m.rmse.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
