import React, { useState, useEffect, useMemo } from "react";
import ReactECharts from "echarts-for-react";
import * as echarts from "echarts";
import {
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  BarChart3,
  Loader2,
  PieChart as PieIcon,
  Calendar,
  DollarSign,
  Wallet,
  ShoppingBag,
  Zap,
  ArrowRight,
  ArrowUpRight,
  Filter,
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

// --- Component: KPI Card (ปรับเพื่อผู้สูงอายุ) ---
function KPICard({
  title,
  value,
  unit,
  icon,
  color,
  trendLabel,
  trendValue,
  onClick,
}) {
  const bgClass = color
    .replace("text-", "bg-")
    .replace("600", "50")
    .replace("500", "50");

  return (
    <div
      onClick={onClick}
      className="relative overflow-hidden rounded-3xl sm:rounded-[2rem] bg-white p-6 sm:p-8 shadow-sm border border-slate-200 
                 transition-all duration-300 ease-out hover:shadow-lg active:scale-[0.98] cursor-pointer group h-full"
    >
      <div
        className={`absolute -right-6 -top-6 h-32 w-32 rounded-full opacity-20 blur-3xl transition-opacity group-hover:opacity-40 ${color.replace("text-", "bg-")}`}
      ></div>
      <div className="relative z-10 flex flex-col h-full">
        <div className="flex justify-between items-start mb-4 sm:mb-6">
          <div
            className={`p-4 rounded-2xl ${bgClass} ${color} shadow-sm group-hover:scale-110 transition-transform duration-300`}
          >
            {icon}
          </div>
          {(trendLabel || trendValue) && (
            <div className="flex flex-col items-end">
              <span
                className={`text-sm sm:text-base font-bold px-3 py-1.5 rounded-full ${bgClass} ${color} flex items-center gap-1`}
              >
                {trendValue}
              </span>
            </div>
          )}
        </div>
        <div className="space-y-2 mt-auto">
          {/* ขยาย Font Title */}
          <p className="text-slate-600 text-base sm:text-lg font-bold">{title}</p>
          <div className="flex items-baseline gap-2 flex-wrap">
            {/* ขยาย Font ตัวเลขให้ใหญ่ที่สุด */}
            <h3
              className={`text-4xl sm:text-5xl font-black tracking-tight text-slate-800 break-all`}
            >
              {value}
            </h3>
            {unit && (
              <span className="text-sm sm:text-base text-slate-500 font-bold whitespace-nowrap">{unit}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardHome() {
  const [transactions, setTransactions] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [orgName, setOrgName] = useState("");
  const [dateRange, setDateRange] = useState("all");

  const currentDate = new Date().toLocaleDateString("th-TH", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  useEffect(() => {
    const fetchData = async () => {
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

      try {
        const [transRes, prodRes] = await Promise.all([
          fetch(apiUrl(`/transactions?org_id=${orgId}`)),
          fetch(apiUrl(`/products?org_id=${orgId}`)),
        ]);

        const transData = transRes.ok ? await transRes.json() : [];
        const processedTrans = Array.isArray(transData)
          ? transData.map((item) => ({
              ...item,
              dateObj: new Date(item.transaction_date),
              year: new Date(item.transaction_date).getFullYear(),
              month: new Date(item.transaction_date).getMonth(),
              sales: Number(item.price) * Number(item.quantity),
              cost: Number(item.cost) * Number(item.quantity),
              profit:
                (Number(item.price) - Number(item.cost)) *
                Number(item.quantity),
            }))
          : [];

        setTransactions(processedTrans);
        setProducts(prodRes.ok ? await prodRes.json() : []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredTransactions = useMemo(() => {
    const now = new Date();
    return transactions.filter((t) => {
      if (dateRange === "all") return true;
      if (dateRange === "today")
        return t.dateObj.toDateString() === now.toDateString();
      if (dateRange === "7days") {
        const date7 = new Date(now);
        date7.setDate(now.getDate() - 7);
        return t.dateObj >= date7;
      }
      if (dateRange === "this_month")
        return (
          t.dateObj.getMonth() === now.getMonth() &&
          t.dateObj.getFullYear() === now.getFullYear()
        );
      return true;
    });
  }, [transactions, dateRange]);

  const dashboardData = useMemo(() => {
    const totalSales = filteredTransactions.reduce((sum, t) => sum + t.sales, 0);
    const totalProfit = filteredTransactions.reduce((sum, t) => sum + t.profit, 0);
    const totalOrders = new Set(filteredTransactions.map((t) => t.id)).size;

    return { totalSales, totalProfit, totalOrders };
  }, [filteredTransactions, transactions]);

  // --- Charts Configuration (ปรับ Font Size ในกราฟให้อ่านง่ายขึ้น) ---
  const revenueAreaChart = useMemo(() => {
    if (!filteredTransactions.length) return null;
    const grouped = filteredTransactions.reduce((acc, t) => {
      const date = t.dateObj.toLocaleDateString("th-TH", {
        day: "numeric",
        month: "short",
      });
      acc[date] = (acc[date] || 0) + t.sales;
      return acc;
    }, {});
    const keys = Object.keys(grouped);
    const values = Object.values(grouped);

    return {
      tooltip: {
        trigger: "axis",
        formatter: "{b}<br/>ยอดขาย: <b style='font-size:16px;'>{c} บาท</b>",
        backgroundColor: "rgba(255, 255, 255, 0.95)",
        borderRadius: 8,
        textStyle: { fontSize: 14 },
      },
      grid: {
        left: "2%",
        right: "4%",
        bottom: "5%",
        top: "12%",
        containLabel: true,
      },
      xAxis: {
        type: "category",
        data: keys,
        boundaryGap: false,
        axisLine: { show: true, lineStyle: { color: "#e2e8f0" } },
        axisTick: { show: false },
        axisLabel: { color: "#475569", fontSize: 12, margin: 12, fontWeight: "bold" },
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { type: "dashed", color: "#f1f5f9" } },
        axisLabel: { color: "#475569", fontSize: 12, fontWeight: "bold" },
      },
      series: [
        {
          data: values,
          type: "line",
          smooth: true,
          showSymbol: true,
          symbolSize: 8,
          lineStyle: { width: 4, color: "#8b5cf6" },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "rgba(139, 92, 246, 0.5)" },
              { offset: 1, color: "rgba(139, 92, 246, 0.0)" },
            ]),
          },
        },
      ],
    };
  }, [filteredTransactions]);

  const categoryDonutChart = useMemo(() => {
    if (!filteredTransactions.length) return null;
    const grouped = filteredTransactions.reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.sales;
      return acc;
    }, {});
    const data = Object.entries(grouped).map(([name, value]) => ({
      name,
      value,
    }));

    return {
      tooltip: { trigger: "item", formatter: "<div style='font-size:14px'>{b}: <b style='font-size:16px'>{c} บาท</b> ({d}%)</div>" },
      legend: {
        type: 'scroll', // ✅ เพิ่มระบบ Scroll ป้องกัน Legend ทับกราฟบนจอมือถือ/Tablet
        bottom: "0%",
        left: "center",
        icon: "circle",
        itemWidth: 12,
        itemHeight: 12,
        textStyle: { fontSize: 14, color: "#475569", fontWeight: "bold" },
      },
      color: ["#6366f1", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#06b6d4", "#f43f5e"],
      series: [
        {
          type: "pie",
          radius: ["40%", "65%"], // ลดขนาดรัศมีลงนิดหน่อยให้มีพื้นที่แสดง Legend
          center: ["50%", "42%"],
          itemStyle: { borderRadius: 8, borderColor: "#fff", borderWidth: 3 },
          data: data,
          label: { show: false },
          emphasis: {
            label: {
              show: true,
              fontSize: "16",
              fontWeight: "bold",
              color: "#334155",
            },
          },
        },
      ],
    };
  }, [filteredTransactions]);

  const topProductsChart = useMemo(() => {
    if (!filteredTransactions.length) return null;
    const grouped = filteredTransactions.reduce((acc, t) => {
      acc[t.product] = (acc[t.product] || 0) + t.sales;
      return acc;
    }, {});
    const sorted = Object.entries(grouped)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return {
      tooltip: { trigger: "axis", formatter: "{b}<br/>ยอดขาย: <b style='font-size:16px'>{c} บาท</b>", textStyle: { fontSize: 14 } },
      grid: {
        left: "2%",
        right: "12%",
        bottom: "5%",
        top: "0%",
        containLabel: true,
      },
      xAxis: { type: "value", show: false },
      yAxis: {
        type: "category",
        data: sorted.map((i) => i[0]),
        inverse: true,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: "#475569",
          width: 100,
          overflow: "truncate",
          fontSize: 13,
          fontWeight: "bold"
        },
      },
      series: [
        {
          type: "bar",
          data: sorted.map((i) => i[1]),
          barWidth: 20,
          itemStyle: {
            borderRadius: [0, 8, 8, 0],
            color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
              { offset: 0, color: "#3b82f6" },
              { offset: 1, color: "#2563eb" },
            ]),
          },
          label: {
            show: true,
            position: "right",
            formatter: "฿{c}",
            fontSize: 13,
            fontWeight: "bold",
            color: "#475569",
          },
        },
      ],
    };
  }, [filteredTransactions]);

  const criticalStock = useMemo(
    () =>
      products
        .filter((p) => (Number(p.stock) || 0) <= 20)
        .sort((a, b) => a.stock - b.stock)
        .slice(0, 5),
    [products],
  );

  if (loading)
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
        <Loader2 className="animate-spin text-indigo-600" size={48} />
        <span className="text-xl font-bold text-slate-500">กำลังโหลดข้อมูล...</span>
      </div>
    );

  return (
    <div className="p-4 sm:p-6 md:p-8 lg:p-12 bg-slate-50/50 min-h-screen font-sans pb-24 space-y-6 sm:space-y-8 lg:space-y-10">
      
      {/* Header */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-6 animate-in slide-in-from-top-5 duration-500">
        <div className="w-full xl:w-auto">
          <div className="flex items-center gap-3 mb-3">
            <span className="px-3 py-1.5 bg-indigo-100 text-indigo-700 rounded-full text-sm font-bold animate-pulse shadow-sm">
              Live Dashboard
            </span>
            <span className="text-slate-500 text-sm font-bold flex items-center gap-1.5">
              <Calendar size={16} /> {currentDate}
            </span>
          </div>
          {/* ✅ แก้ไข 1: ใช้ flex wrap เพื่อป้องกันคำว่า 'กลุ่มวิสาหกิจB' หักครึ่งบรรทัด */}
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-800 tracking-tight leading-tight flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>ภาพรวมธุรกิจ</span>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">
              กลุ่ม{orgName}
            </span>
          </h1>
        </div>

        {/* Date Filter Pills */}
        <div className="w-full xl:w-auto">
          <div className="flex flex-wrap gap-2 sm:gap-3 bg-white p-2 sm:p-3 rounded-2xl shadow-sm border border-slate-200 w-full sm:w-auto">
            {[
              { id: "today", label: "วันนี้" },
              { id: "7days", label: "7 วัน" },
              { id: "this_month", label: "เดือนนี้" },
              { id: "all", label: "ทั้งหมด" },
            ].map((Range) => (
              <button
                key={Range.id}
                onClick={() => setDateRange(Range.id)}
                className={`flex-1 sm:flex-none px-3 py-2.5 sm:px-6 sm:py-3 text-sm sm:text-lg font-black rounded-xl transition-all duration-200 active:scale-95 whitespace-nowrap ${
                  dateRange === Range.id 
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200" 
                  : "text-slate-600 bg-slate-50 border border-slate-100 hover:bg-slate-100"
                }`}
              >
                {Range.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ✅ แก้ไข 2: KPI Cards Grid - เพิ่ม md:col-span-2 xl:col-span-1 ป้องกันการ์ดเหลือเศษในหน้าจอ Tablet */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
        <div className="w-full">
          <KPICard
            title="ยอดขายรวม"
            value={dashboardData.totalSales.toLocaleString()}
            unit="บาท"
            icon={<DollarSign className="w-8 h-8 text-white" />}
            color="text-indigo-600"
            trendValue="รายได้"
          />
        </div>
        <div className="w-full">
          <KPICard
            title="กำไรสุทธิ"
            value={dashboardData.totalProfit.toLocaleString()}
            unit="บาท"
            icon={<Wallet className="w-8 h-8 text-white" />}
            color="text-emerald-600"
            trendValue="Net"
          />
        </div>
        <div className="w-full md:col-span-2 xl:col-span-1">
          <KPICard
            title="สถานะระบบ"
            value="ปกติ"
            icon={<Zap className="w-8 h-8 text-white" />}
            color="text-blue-500"
            trendValue="System"
          />
        </div>
      </div>

      {/* Charts Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        
        {/* Revenue Trend */}
        <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-[2rem] shadow-sm border border-slate-200 hover:shadow-md transition-shadow duration-300">
          <div className="flex justify-between items-center mb-6 sm:mb-8">
            <h3 className="text-xl sm:text-2xl font-black text-slate-800 flex items-center gap-3">
              <div className="p-3 bg-indigo-50 rounded-2xl text-indigo-600">
                <ArrowUpRight className="w-6 h-6" />
              </div>
              แนวโน้มรายได้
            </h3>
          </div>
          <div className="h-[250px] sm:h-[350px] w-full">
            {revenueAreaChart ? (
              <ReactECharts option={revenueAreaChart} style={{ height: "100%", width: "100%" }} />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 font-bold text-lg gap-2">
                <BarChart3 size={40} className="opacity-20" />
                ยังไม่มีข้อมูลการขาย
              </div>
            )}
          </div>
        </div>

        {/* Category Mix */}
        <div className="bg-white p-6 sm:p-8 rounded-[2rem] shadow-sm border border-slate-200 hover:shadow-md transition-shadow duration-300">
          <h3 className="text-xl sm:text-2xl font-black text-slate-800 mb-6 sm:mb-8 flex items-center gap-3">
            <div className="p-3 bg-pink-50 rounded-2xl text-pink-500">
              <PieIcon className="w-6 h-6" />
            </div>
            สัดส่วนยอดขาย
          </h3>
          <div className="h-[250px] sm:h-[350px] w-full">
            {categoryDonutChart ? (
              <ReactECharts option={categoryDonutChart} style={{ height: "100%", width: "100%" }} />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 font-bold text-lg gap-2">
                <PieIcon size={40} className="opacity-20" />
                ไม่มีข้อมูลสินค้า
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        
        {/* Top Products */}
        <div className="bg-white p-6 sm:p-8 rounded-[2rem] shadow-sm border border-slate-200 hover:shadow-md transition-shadow duration-300">
          <h3 className="text-xl sm:text-2xl font-black text-slate-800 mb-6 sm:mb-8 flex items-center gap-3">
            <div className="p-3 bg-blue-50 rounded-2xl text-blue-500">
              <BarChart3 className="w-6 h-6" />
            </div>
            5 สินค้าทำเงินสูงสุด
          </h3>
          <div className="h-[280px] sm:h-[320px] w-full">
            {topProductsChart ? (
              <ReactECharts option={topProductsChart} style={{ height: "100%", width: "100%" }} />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 font-bold text-lg gap-2">
                <ShoppingBag size={40} className="opacity-20" />
                ไม่มีข้อมูลสินค้า
              </div>
            )}
          </div>
        </div>

        {/* Low Stock Alert */}
        <div className="bg-white p-6 sm:p-8 rounded-[2rem] shadow-sm border border-slate-200 flex flex-col hover:shadow-md transition-shadow duration-300">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 sm:mb-8 gap-4">
            <h3 className="text-xl sm:text-2xl font-black text-slate-800 flex items-center gap-3">
              <div className="p-3 bg-amber-50 rounded-2xl text-amber-500">
                <AlertTriangle className="w-6 h-6" />
              </div>
              สินค้าใกล้หมด
            </h3>
            <span className="bg-amber-100 text-amber-700 px-4 py-2 rounded-full text-sm font-black shadow-sm">
              {criticalStock.length} รายการ
            </span>
          </div>
          
          <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 max-h-[350px]">
            <div className="space-y-3">
              {criticalStock.map((p) => (
                <div
                  key={p.id}
                  className="group hover:bg-slate-50 transition-colors rounded-2xl flex items-center p-3 sm:p-4 cursor-pointer active:scale-95 duration-200 border-2 border-slate-100 hover:border-indigo-200 shadow-sm"
                >
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-slate-100 overflow-hidden shrink-0 border-2 border-slate-200 group-hover:border-indigo-200 transition-colors mr-4">
                    <img
                      src={getSafeImageUrl(p.image_url) || "https://via.placeholder.com/100"}
                      alt={p.name}
                      className="w-full h-full object-cover"
                      onError={(e) => { e.target.src = "https://via.placeholder.com/100?text=No+Img"; }}
                    />
                  </div>
                  
                  <div className="flex-1 min-w-0 pr-4">
                    <p className="font-black text-slate-800 truncate group-hover:text-indigo-600 transition-colors text-lg sm:text-xl">
                      {p.name}
                    </p>
                    <p className="text-sm font-bold text-slate-400 truncate mt-1">
                      {p.category || "ไม่มีหมวดหมู่"}
                    </p>
                  </div>
                  
                  <div className="text-right whitespace-nowrap bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <p className={`font-black text-2xl sm:text-3xl leading-none mb-1 ${p.stock === 0 ? "text-red-600" : "text-amber-500"}`}>
                      {p.stock}
                    </p>
                    <span className={`text-xs font-black ${p.stock === 0 ? "text-red-500" : "text-amber-500"}`}>
                      {p.stock === 0 ? "หมดแล้ว!" : "ต้องเติม"}
                    </span>
                  </div>
                </div>
              ))}
              
              {criticalStock.length === 0 && (
                <div className="py-12 w-full text-center text-slate-400 flex flex-col items-center gap-4">
                  <div className="p-6 bg-emerald-50 rounded-full text-emerald-400">
                    <CheckCircle2 className="w-16 h-16" />
                  </div>
                  <p className="text-xl font-black text-emerald-600">
                    สต็อกสินค้าเพียงพอทุกรายการ
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
        
      </div>
    </div>
  );
}