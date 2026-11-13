import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  CalendarDays,
  Calendar,
  ChevronLeft,
  ChevronRight,
  List,
  CarFront,
  IndianRupee,
  LogOut,
  Plus,
  ArrowUpRight,
  Search,
  Phone,
  Sparkles,
  Loader2,
  Wallet,
  RefreshCw,
  AlertCircle,
  Pencil,
} from "lucide-react";
import { callAppsScript } from "../services/appsScript";

/* Theme (matches the login): pine + sea-glass + taxi-plate yellow
   pine #0F3D3A · deep #0A2B29 · glass #E8F1EE · plate #F6D54A · ink #13211F · coral #E4572E */

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&family=Barlow+Condensed:wght@600;700&display=swap');
.ad-font{font-family:'Bricolage Grotesque',ui-sans-serif,system-ui,sans-serif}
.ad-plate{font-family:'Barlow Condensed','Arial Narrow',sans-serif}
@keyframes ad-road{to{background-position-x:-40px}}
@media (prefers-reduced-motion: reduce){.ad-anim{animation:none!important}}
`;

const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");

const statusStyle = {
  Paid: "bg-[#0F3D3A]/10 text-[#0F3D3A] ring-[#0F3D3A]/25",
  Pending: "bg-[#E4572E]/10 text-[#9C3418] ring-[#E4572E]/30",
};

const card = "rounded-3xl bg-white shadow-[0_10px_30px_-12px_rgba(15,61,58,.25)]";

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className={`${card} p-6 transition hover:-translate-y-1`}>
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0F3D3A] text-[#F6D54A]">
        <Icon size={22} />
      </div>
      <p className="mt-5 text-sm font-medium text-[#13211F]/60">{label}</p>
      <p className="mt-1 text-4xl font-extrabold tracking-tight text-[#0F3D3A]">{value}</p>
      <p className="mt-2 text-xs text-[#13211F]/50">{hint}</p>
    </div>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const storedAdminUser = sessionStorage.getItem("adminUser");
  let username = "Admin";

  try {
    const adminUser = JSON.parse(storedAdminUser || "null");
    username = adminUser?.name || adminUser?.username || "Admin";
  } catch {
    username = storedAdminUser || "Admin";
  }

  const [bookings, setBookings] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState("table");
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [editBooking, setEditBooking] = useState(null);
  const [payAmount, setPayAmount] = useState("");
  const [depositReturned, setDepositReturned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [showFinance, setShowFinance] = useState(false);

  async function loadBookings() {
    setLoading(true);
    setError("");
    try {
      const result = await callAppsScript("getBookings");
      if (!result.success) {
        throw new Error(result.message || "Unable to load bookings.");
      }
      setBookings(result.bookings || []);
      setSummary(result.summary || null);
    } catch (err) {
      console.error("Load bookings error:", err);
      setError(err.message || "Unable to load bookings.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBookings();
  }, []);

  function openEdit(b) {
    setEditBooking(b);
    setPayAmount("");
    setDepositReturned(false);
    setSaveError("");
  }

  async function saveEdit() {
    const add = Number(payAmount || 0);
    if (add < 0 || add > Number(editBooking.pending || 0)) {
      setSaveError("Amount must be between 0 and " + inr(editBooking.pending));
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      const result = await callAppsScript("updateBooking", {
        id: editBooking.id,
        addReceived: add,
        depositReturned,
      });
      if (!result.success) throw new Error(result.message || "Update failed.");
      setEditBooking(null);
      await loadBookings();
    } catch (err) {
      setSaveError(err.message || "Update failed.");
    } finally {
      setSaving(false);
    }
  }

  const totalBookings = loading ? "…" : summary ? summary.totalBookings : 0;
  const totalAmount = loading ? "…" : inr(summary?.totalAmount);

  const financeByUser = useMemo(() => {
    const accounts = new Map();

    bookings.forEach((booking) => {
      const name = String(
        booking.createdBy || booking.bookingFrom || "Unassigned"
      ).trim();

      const account = accounts.get(name) || {
        name,
        total: 0,
        received: 0,
        pending: 0,
        bookings: 0,
      };

      account.total += Number(booking.total) || 0;
      account.received += Number(booking.received) || 0;
      account.pending += Number(booking.pending) || 0;
      account.bookings += 1;

      accounts.set(name, account);
    });

    return [...accounts.values()].sort((a, b) => b.total - a.total);
  }, [bookings]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return bookings;
    return bookings.filter((b) =>
      [b.customer, b.location, b.bookingFrom, b.id, b.createdBy]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [bookings, query]);

  const calendarYear = currentMonth.getFullYear();
  const calendarMonth = currentMonth.getMonth();
  const firstDay = new Date(calendarYear, calendarMonth, 1).getDay();
  const totalDays = new Date(calendarYear, calendarMonth + 1, 0).getDate();
  const monthName = currentMonth.toLocaleString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const parseBookingDate = (value) => {
    if (!value) return null;

    const str = String(value).trim();

    let date;

    if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
      const [y, m, d] = str.substring(0, 10).split("-").map(Number);
      date = new Date(y, m - 1, d);
    } else if (/^\d{2}\/\d{2}\/\d{4}$/.test(str)) {
      const [d, m, y] = str.split("/").map(Number);
      date = new Date(y, m - 1, d);
    } else {
      date = new Date(str);
    }

    return Number.isNaN(date.getTime())
      ? null
      : new Date(date.getFullYear(), date.getMonth(), date.getDate());
  };

  const calendarBookings = (day) => {
    const date = new Date(calendarYear, calendarMonth, day);

    return visible.filter((b) => {
      const pickup = parseBookingDate(b.pickup);
      const returnDate = parseBookingDate(b.returnDate);

      return pickup && returnDate && date >= pickup && date <= returnDate;
    });
  };

  const tabBtn = (active) =>
    `flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
      active
        ? "bg-[#0F3D3A] text-white"
        : "bg-[#E8F1EE] text-[#0F3D3A] hover:bg-[#d6e6e1]"
    }`;

  return (
    <div className="ad-font min-h-screen bg-[#E8F1EE] text-[#13211F]">
      <style>{CSS}</style>

      <div className="mx-auto max-w-7xl px-5 py-6 md:px-10 md:py-10">
        {/* Header */}
        <header className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-[2rem] bg-[#0F3D3A] px-6 py-5 text-white">
          <div
            className="ad-anim pointer-events-none absolute inset-x-0 bottom-0 h-1 opacity-50"
            style={{
              backgroundImage:
                "repeating-linear-gradient(90deg,#F6D54A 0 24px,transparent 24px 48px)",
              animation: "ad-road 1.4s linear infinite",
            }}
          />
          <div className="relative flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F6D54A] text-[#13211F]">
              <CarFront size={24} />
            </div>
            <div>
              <p className="text-xs font-medium text-white/70">Swamiccha Car Rental</p>
              <h1 className="text-xl font-extrabold tracking-tight md:text-2xl">
                Admin dashboard
              </h1>
            </div>
          </div>

          <div className="relative flex items-center gap-3">
            <span className="ad-plate hidden rounded-md border-2 border-[#13211F] bg-[#F6D54A] px-3 py-0.5 text-lg font-bold tracking-[.15em] text-[#13211F] sm:block">
              MH 05 ADMIN
            </span>
            <button
              onClick={() => {
                sessionStorage.removeItem("adminUser");
                navigate("/admin/login");
              }}
              className="flex items-center gap-2 rounded-full border border-white/30 px-4 py-2 text-sm font-medium transition hover:bg-white hover:text-[#0F3D3A]"
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </header>

        {/* Welcome */}
        <section className="mt-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-[#0F3D3A] md:text-4xl">
              Welcome back, {username}
            </h2>
            <p className="mt-2 text-[#13211F]/60">
              Track bookings and rental income in one place.
            </p>
          </div>
          <button
            onClick={() => navigate("/admin/booking")}
            className="flex items-center gap-2 rounded-2xl bg-[#0F3D3A] px-6 py-3.5 font-bold text-white shadow-[0_6px_0_0_#0A2B29] transition hover:bg-[#145049] active:translate-y-1 active:shadow-[0_2px_0_0_#0A2B29]"
          >
            <Plus size={18} />
            Create booking
          </button>
        </section>

        {/* Stats */}
        <section className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={CalendarDays}
            label="Total bookings"
            value={totalBookings}
            hint="All bookings recorded"
          />
          <StatCard
            icon={IndianRupee}
            label="Total rental amount"
            value={totalAmount}
            hint="Income from all bookings"
          />

          {/* New booking card */}
          <div className="relative overflow-hidden rounded-3xl bg-[#0F3D3A] p-6 text-white shadow-[0_10px_30px_-12px_rgba(15,61,58,.5)]">
            <Sparkles className="absolute right-5 top-5 text-[#F6D54A]/70" size={22} />
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F6D54A] text-[#13211F]">
              <CarFront size={22} />
            </div>
            <p className="mt-5 text-sm text-white/70">New booking</p>
            <p className="mt-1 text-xl font-bold">Add a customer trip</p>
            <button
              onClick={() => navigate("/admin/booking")}
              className="mt-4 inline-flex items-center gap-1 rounded-full bg-[#F6D54A] px-5 py-2 text-sm font-bold text-[#13211F] transition hover:brightness-95"
            >
              Create booking
              <ArrowUpRight size={16} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate("/admin/finance")}
            className="group relative overflow-hidden rounded-3xl border border-[#0F3D3A]/10 bg-white p-6 text-left shadow-[0_10px_30px_-12px_rgba(15,61,58,.25)] transition hover:-translate-y-1 hover:shadow-[0_16px_35px_-12px_rgba(15,61,58,.3)]"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0F3D3A] text-[#F6D54A]">
              <Wallet size={22} />
            </div>
            <p className="mt-5 text-sm text-[#13211F]/60">Team earnings</p>
            <p className="mt-1 text-xl font-extrabold text-[#0F3D3A]">
              Manage finance
            </p>
            <p className="mt-1 text-sm text-[#13211F]/55">
              View rental totals by user
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#0F3D3A]">
              {showFinance ? "Close finance" : "Open finance"}
              <ArrowUpRight size={16} />
            </span>
          </button>
        </section>

        {/* Payment report */}
        <section className="mt-5 grid gap-5 md:grid-cols-3">
          <StatCard
            icon={Wallet}
            label="Received amount"
            value={loading ? "…" : inr(summary?.receivedAmount)}
            hint="Collected from customers"
          />
          <StatCard
            icon={AlertCircle}
            label="Pending amount"
            value={loading ? "…" : inr(summary?.pendingAmount)}
            hint="Still to be collected"
          />
          <StatCard
            icon={IndianRupee}
            label="Security deposits"
            value={loading ? "…" : inr(summary?.securityDeposit)}
            hint="Held across all bookings"
          />
        </section>

        {showFinance && (
          <section className={`${card} mt-8 p-5 md:p-7`}>
            <div className="mb-5">
              <h3 className="text-xl font-extrabold text-[#0F3D3A]">
                Finance by user
              </h3>
              <p className="mt-1 text-sm text-[#13211F]/60">
                Rental totals grouped by the user who created each booking.
              </p>
            </div>

            {financeByUser.length === 0 ? (
              <p className="rounded-2xl bg-[#E8F1EE] p-4 text-sm text-[#13211F]/60">
                No booking finance to show yet.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {financeByUser.map((account) => (
                  <div
                    key={account.name}
                    className="rounded-2xl border border-[#0F3D3A]/10 bg-white p-5"
                  >
                    <p className="font-bold text-[#0F3D3A]">{account.name}</p>
                    <p className="mt-3 text-xs text-[#13211F]/55">
                      Total rent · {account.bookings} booking
                      {account.bookings === 1 ? "" : "s"}
                    </p>
                    <p className="mt-1 text-3xl font-extrabold text-[#0F3D3A]">
                      {inr(account.total)}
                    </p>
                    <div className="mt-4 space-y-2 border-t border-[#0F3D3A]/10 pt-3 text-sm">
                      <div className="flex justify-between">
                        <span className="text-[#13211F]/60">Received</span>
                        <span className="font-semibold">{inr(account.received)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#13211F]/60">Pending</span>
                        <span className="font-semibold text-[#9C3418]">
                          {inr(account.pending)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Recent bookings */}
        <section className={`${card} mt-8 p-5 md:p-7`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="text-xl font-extrabold text-[#0F3D3A]">Recent bookings</h3>
              <div className="flex gap-2">
                <button onClick={() => setViewMode("table")} className={tabBtn(viewMode === "table")}>
                  <List size={16} />
                  Table
                </button>
                <button onClick={() => setViewMode("calendar")} className={tabBtn(viewMode === "calendar")}>
                  <Calendar size={16} />
                  Calendar
                </button>
              </div>
              <button
                type="button"
                onClick={loadBookings}
                disabled={loading}
                aria-label="Refresh bookings"
                className="rounded-full bg-[#E8F1EE] p-2.5 text-[#0F3D3A] transition hover:bg-[#d6e6e1] disabled:opacity-50"
              >
                <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              </button>
            </div>
            <div className="flex items-center gap-2 rounded-full bg-[#E8F1EE] px-4 py-2.5 text-sm text-[#0F3D3A] focus-within:ring-2 focus-within:ring-[#0F3D3A]">
              <Search size={16} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, location or ID"
                className="w-44 bg-transparent text-[#13211F] outline-none placeholder:text-[#13211F]/45 md:w-60"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Loader2 className="animate-spin text-[#0F3D3A]" size={32} />
              <p className="mt-3 text-sm text-[#13211F]/60">
                Loading bookings from Google Sheets...
              </p>
            </div>
          ) : error ? (
            <p
              role="alert"
              className="mt-6 flex items-start gap-2 rounded-2xl border border-[#E4572E]/30 bg-[#E4572E]/10 p-3 text-sm text-[#9C3418]"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              {error}
            </p>
          ) : viewMode === "calendar" ? (
            <div className="mt-6">
              {/* Calendar header */}
              <div className="mb-6 flex items-center justify-between">
                <h3 className="text-xl font-extrabold text-[#0F3D3A]">{monthName}</h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentMonth(new Date(calendarYear, calendarMonth - 1, 1))}
                    aria-label="Previous month"
                    className="rounded-full bg-[#E8F1EE] p-2.5 text-[#0F3D3A] hover:bg-[#d6e6e1]"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    onClick={() => setCurrentMonth(new Date())}
                    className="rounded-full bg-[#E8F1EE] px-4 text-sm font-semibold text-[#0F3D3A] hover:bg-[#d6e6e1]"
                  >
                    Today
                  </button>
                  <button
                    onClick={() => setCurrentMonth(new Date(calendarYear, calendarMonth + 1, 1))}
                    aria-label="Next month"
                    className="rounded-full bg-[#E8F1EE] p-2.5 text-[#0F3D3A] hover:bg-[#d6e6e1]"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>

              {/* Weekdays + days */}
              <div className="overflow-x-auto">
                <div className="grid min-w-[640px] grid-cols-7 gap-2">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                    <div key={day} className="py-2 text-center text-sm font-semibold text-[#13211F]/55">
                      {day}
                    </div>
                  ))}

                  {Array.from({ length: firstDay }).map((_, i) => (
                    <div key={`empty-${i}`} />
                  ))}

                  {Array.from({ length: totalDays }, (_, i) => {
                    const day = i + 1;
                    const dayBookings = calendarBookings(day);
                    const isToday =
                      new Date().toDateString() ===
                      new Date(calendarYear, calendarMonth, day).toDateString();

                    return (
                      <div
                        key={day}
                        className={`min-h-28 rounded-2xl p-2 ${
                          dayBookings.length
                            ? "bg-[#F6D54A]/35"
                            : "bg-[#E8F1EE]/60"
                        } ${isToday ? "ring-2 ring-[#0F3D3A]" : ""}`}
                      >
                        <div
                          className={`mb-2 flex h-7 w-7 items-center justify-center rounded-full text-sm ${
                            isToday
                              ? "bg-[#0F3D3A] font-bold text-white"
                              : dayBookings.length
                                ? "bg-[#F6D54A] font-bold text-[#13211F]"
                                : "text-[#13211F]/70"
                          }`}
                        >
                          {day}
                        </div>

                        {dayBookings.slice(0, 3).map((b) => (
                          <button
                            key={b.id}
                            onClick={() => setSelectedBooking(b)}
                            className="mb-1 w-full truncate rounded-md bg-[#0F3D3A] px-1.5 py-1 text-left text-[10px] font-medium text-white hover:bg-[#145049]"
                          >
                            {b.customer}
                          </button>
                        ))}

                        {dayBookings.length > 3 && (
                          <p className="text-[10px] font-medium text-[#13211F]/60">
                            +{dayBookings.length - 3} more
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Booking details */}
              {selectedBooking && (
                <div className="mt-6 rounded-2xl bg-[#E8F1EE] p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-[#0F3D3A]">Booking details</h3>
                    <button
                      onClick={() => setSelectedBooking(null)}
                      className="rounded-full bg-white px-3 py-1 text-sm font-medium text-[#0F3D3A]"
                    >
                      Close
                    </button>
                  </div>

                  <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                    <p>Booking ID: <b>{selectedBooking.id}</b></p>
                    <p>Customer: <b>{selectedBooking.customer}</b></p>
                    <p>Pickup: <b>{selectedBooking.pickup}</b></p>
                    <p>Return: <b>{selectedBooking.returnDate}</b></p>
                    <p>Location: <b>{selectedBooking.location}</b></p>
                    <p>Total: <b>{inr(selectedBooking.total)}</b></p>
                  </div>
                </div>
              )}
            </div>
          ) : visible.length === 0 ? (
            <div className="mt-6">
              {/* skeleton rows */}
              <div className="space-y-3">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="flex animate-pulse items-center gap-4 rounded-2xl bg-[#E8F1EE]/70 p-4"
                    style={{ opacity: 1 - i * 0.28 }}
                  >
                    <div className="h-10 w-10 rounded-full bg-[#0F3D3A]/15" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-1/3 rounded bg-[#0F3D3A]/15" />
                      <div className="h-3 w-1/4 rounded bg-[#0F3D3A]/10" />
                    </div>
                    <div className="h-6 w-20 rounded-full bg-[#0F3D3A]/15" />
                  </div>
                ))}
              </div>
              <p className="mt-6 text-center text-sm text-[#13211F]/60">No bookings found.</p>
            </div>
          ) : (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[1500px] text-left text-sm">
                <thead className="text-[#0F3D3A]">
                  <tr className="bg-[#E8F1EE]">
                    {["Action", "Booking ID", "Customer", "Pickup", "Return", "Days", "Going to", "Booking from", "Rent/day", "Total", "Received", "Pending", "ID proof", "Created by", "Created at", "Status"].map((h, i, arr) => (
                      <th
                        key={h}
                        className={`px-3 py-3 font-bold ${i === 0 ? "rounded-l-xl" : ""} ${i === arr.length - 1 ? "rounded-r-xl" : ""}`}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((b) => (
                    <tr
                      key={b.id}
                      className="border-b border-[#0F3D3A]/10 transition hover:bg-[#E8F1EE]/60"
                    >
                      <td className="px-3 py-4">
                        <button
                          onClick={() => openEdit(b)}
                          className="flex items-center gap-1 rounded-full bg-[#F6D54A] px-3 py-1 text-xs font-bold text-[#13211F] transition hover:brightness-95"
                        >
                          <Pencil size={12} /> Edit
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 font-mono text-xs font-bold text-[#0F3D3A]">{b.id}</td>
                      <td className="whitespace-nowrap px-3 py-4 font-semibold">{b.customer}</td>
                      <td className="whitespace-nowrap px-3 py-4 text-[#13211F]/75">{b.pickup}</td>
                      <td className="whitespace-nowrap px-3 py-4 text-[#13211F]/75">{b.returnDate}</td>
                      <td className="px-3 py-4 text-[#13211F]/75">{b.days}</td>
                      <td className="whitespace-nowrap px-3 py-4 text-[#13211F]/75">{b.location}</td>
                      <td className="whitespace-nowrap px-3 py-4 text-[#13211F]/75">{b.bookingFrom}</td>
                      <td className="whitespace-nowrap px-3 py-4 text-[#13211F]/75">{inr(b.rentPerDay)}</td>
                      <td className="whitespace-nowrap px-3 py-4 font-bold text-[#0F3D3A]">{inr(b.total)}</td>
                      <td className="whitespace-nowrap px-3 py-4 font-medium text-emerald-700">{inr(b.received)}</td>
                      <td className={`whitespace-nowrap px-3 py-4 font-medium ${b.pending > 0 ? "text-[#E4572E]" : "text-[#13211F]/45"}`}>{inr(b.pending)}</td>
                      <td className="px-3 py-4">
                        {b.idProof ? (
                          <a href={b.idProof} target="_blank" rel="noopener noreferrer" className="font-medium text-[#0F3D3A] underline underline-offset-2 hover:text-[#145049]">View</a>
                        ) : (
                          <span className="text-[#13211F]/30">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-[#13211F]/75">{b.createdBy || "—"}</td>
                      <td className="whitespace-nowrap px-3 py-4 text-[#13211F]/55">{b.createdAt}</td>
                      <td className="px-3 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${
                            b.pending > 0 ? statusStyle.Pending : statusStyle.Paid
                          }`}
                        >
                          {b.pending > 0 ? "Pending" : "Paid"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Update payment modal */}
        {editBooking && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A2B29]/60 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-[2rem] bg-white p-7 shadow-2xl">
              <h3 className="text-xl font-extrabold text-[#0F3D3A]">Update payment</h3>
              <p className="mt-1 text-sm text-[#13211F]/60">
                {editBooking.id} · {editBooking.customer}
              </p>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-2xl bg-[#E8F1EE] p-3">
                  Total<br /><b className="text-sm text-[#0F3D3A]">{inr(editBooking.total)}</b>
                </div>
                <div className="rounded-2xl bg-[#E8F1EE] p-3 text-emerald-700">
                  Received<br /><b className="text-sm">{inr(editBooking.received)}</b>
                </div>
                <div className="rounded-2xl bg-[#E8F1EE] p-3 text-[#E4572E]">
                  Pending<br /><b className="text-sm">{inr(editBooking.pending)}</b>
                </div>
              </div>

              <label className="mt-5 block text-sm font-semibold text-[#13211F]">
                Amount received now
              </label>
              <input
                type="number"
                min="0"
                max={editBooking.pending}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                placeholder="e.g. 3000"
                className="mt-1.5 w-full rounded-2xl border-2 border-transparent bg-[#E8F1EE] px-4 py-3 outline-none transition focus:border-[#0F3D3A] focus:bg-white"
              />

              <label className="mt-4 flex items-center gap-2 text-sm text-[#13211F]">
                <input
                  type="checkbox"
                  checked={depositReturned}
                  onChange={(e) => setDepositReturned(e.target.checked)}
                  className="h-4 w-4 accent-[#0F3D3A]"
                />
                Security deposit returned
              </label>

              {saveError && (
                <p role="alert" className="mt-3 text-sm font-medium text-[#9C3418]">{saveError}</p>
              )}

              <div className="mt-6 flex justify-end gap-2">
                <button
                  onClick={() => setEditBooking(null)}
                  className="rounded-full bg-[#E8F1EE] px-5 py-2.5 text-sm font-semibold text-[#0F3D3A] hover:bg-[#d6e6e1]"
                >
                  Cancel
                </button>
                <button
                  onClick={saveEdit}
                  disabled={saving}
                  className="rounded-full bg-[#0F3D3A] px-6 py-2.5 text-sm font-bold text-white shadow-[0_4px_0_0_#0A2B29] transition hover:bg-[#145049] active:translate-y-0.5 active:shadow-none disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
          </div>
        )}

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 text-xs text-[#13211F]/55">
          <span>© 2026 Swamiccha Car Rental</span>
          <span className="flex items-center gap-1">
            <Phone size={12} /> +91 9768887212
          </span>
        </footer>
      </div>
    </div>
  );
}