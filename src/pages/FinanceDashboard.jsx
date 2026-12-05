import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  BellRing,
  Check,
  CheckCircle2,
  Clock3,
  History,
  Loader2,
  Receipt,
  RefreshCw,
  TrendingDown,
  Wallet,
  X,
} from "lucide-react";
import { callAppsScript } from "../services/appsScript";

/* Design tokens
   ink    #0B1F1D  deep green-black (text, hero)
   pine   #0F3D3A  brand
   mint   #D9F2E6  soft positive surface
   lime   #D7F25C  primary accent (action / "you")
   sand   #F2F4F1  page background
   coral  #F0603A  spending / reject
   amber  #F6D54A  pending                                  */

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Sora:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
.fd-root{font-family:'Plus Jakarta Sans',ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.fd-num{font-family:'Sora',ui-sans-serif,system-ui,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.fd-hero{background:
  radial-gradient(120% 140% at 100% 0%, rgba(215,242,92,.22) 0%, transparent 46%),
  linear-gradient(160deg,#0F3D3A 0%,#0B1F1D 100%)}
.fd-grid-lines{background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:28px 28px;mask-image:linear-gradient(180deg,#000,transparent 85%)}
@keyframes fd-rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.fd-rise{animation:fd-rise .5s ease-out both}
.fd-scroll::-webkit-scrollbar{height:6px;width:6px}
.fd-scroll::-webkit-scrollbar-thumb{background:#0F3D3A22;border-radius:99px}
@media (prefers-reduced-motion: reduce){.fd-rise{animation:none}}
`;

const inr = (amount) => "₹" + Number(amount || 0).toLocaleString("en-IN");

function getCurrentFinanceUser() {
  try {
    return JSON.parse(sessionStorage.getItem("adminUser") || "null");
  } catch {
    return null;
  }
}

const surface =
  "rounded-[1.75rem] bg-white ring-1 ring-[#0F3D3A]/8 shadow-[0_1px_2px_rgba(11,31,29,.04),0_12px_32px_-16px_rgba(11,31,29,.18)]";
const fieldClass =
  "mt-1.5 w-full rounded-xl border border-[#0F3D3A]/12 bg-[#F2F4F1] px-3.5 py-3 text-[15px] text-[#0B1F1D] placeholder:text-[#0B1F1D]/35 outline-none transition focus:border-[#0F3D3A] focus:bg-white focus:ring-4 focus:ring-[#D7F25C]/60";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#D7F25C]/70";

const pillStyle = {
  PENDING: "bg-[#F6D54A]/35 text-[#6b5500]",
  ACCEPTED: "bg-[#D9F2E6] text-[#0F3D3A]",
  REJECTED: "bg-[#F0603A]/12 text-[#a53a1a]",
};

function Pill({ status }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
        pillStyle[status] || "bg-[#F2F4F1] text-[#0B1F1D]"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}

function Avatar({ name, size = 40, tone = "pine" }) {
  const tones = {
    pine: "bg-[#0F3D3A] text-[#D7F25C]",
    lime: "bg-[#D7F25C] text-[#0B1F1D]",
  };
  return (
    <div
      style={{ width: size, height: size }}
      className={`fd-num flex shrink-0 items-center justify-center rounded-2xl text-sm font-bold uppercase ${tones[tone]}`}
    >
      {String(name || "?").charAt(0)}
    </div>
  );
}

function Ring({ value, size = 56 }) {
  return (
    <div
      aria-label={`${value}% collected`}
      role="img"
      style={{
        width: size,
        height: size,
        background: `conic-gradient(#0F3D3A ${value * 3.6}deg, #E3EAE6 0)`,
      }}
      className="relative shrink-0 rounded-full"
    >
      <div className="absolute inset-[5px] flex items-center justify-center rounded-full bg-white">
        <span className="fd-num text-[11px] font-bold text-[#0F3D3A]">{value}%</span>
      </div>
    </div>
  );
}

function BucketCard({ bucket, isMe }) {
  const total = bucket.received + bucket.pending;
  const collected = total > 0 ? Math.round((bucket.received / total) * 100) : 0;

  return (
    <article
      className={`${surface} relative p-5 transition hover:-translate-y-0.5 ${
        isMe ? "ring-2 ring-[#D7F25C]" : ""
      }`}
    >
      <div className="flex items-center gap-3">
        <Avatar name={bucket.name} tone={isMe ? "lime" : "pine"} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold text-[#0B1F1D]">{bucket.name}</p>
          <p className="text-xs text-[#0B1F1D]/55">
            {bucket.bookings} booking{bucket.bookings === 1 ? "" : "s"}
          </p>
        </div>
        {isMe && (
          <span className="rounded-full bg-[#D7F25C] px-2.5 py-1 text-[11px] font-bold text-[#0B1F1D]">
            You
          </span>
        )}
      </div>

      <div className="mt-5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#0B1F1D]/55">Current balance</p>
          <p className="fd-num truncate text-[1.7rem] font-bold leading-tight text-[#0F3D3A]">
            {inr(bucket.balance)}
          </p>
        </div>
        <Ring value={collected} />
      </div>

      {bucket.pendingOutgoing > 0 && (
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#F6D54A]/35 px-2.5 py-1 text-xs font-semibold text-[#6b5500]">
          <Clock3 size={12} />
          {inr(bucket.pendingOutgoing)} reserved
        </p>
      )}

      <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-xl bg-[#F2F4F1] p-3">
          <dt className="text-xs text-[#0B1F1D]/55">Available</dt>
          <dd className="fd-num font-bold text-[#0B1F1D]">{inr(bucket.availableToTransfer)}</dd>
        </div>
        <div className="rounded-xl bg-[#F0603A]/8 p-3">
          <dt className="text-xs text-[#0B1F1D]/55">Spent</dt>
          <dd className="fd-num font-bold text-[#a53a1a]">{inr(bucket.spent)}</dd>
        </div>
        <div className="rounded-xl bg-[#D9F2E6]/70 p-3">
          <dt className="text-xs text-[#0B1F1D]/55">Received</dt>
          <dd className="fd-num font-bold text-[#0F3D3A]">{inr(bucket.received)}</dd>
        </div>
        <div className="rounded-xl bg-[#F6D54A]/22 p-3">
          <dt className="text-xs text-[#0B1F1D]/55">Pending</dt>
          <dd className="fd-num font-bold text-[#6b5500]">{inr(bucket.pending)}</dd>
        </div>
      </dl>
    </article>
  );
}

function StatRow({ label, value, dot }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <span className="flex items-center gap-2.5 text-sm font-medium text-[#0B1F1D]/65">
        <span className={`h-2.5 w-2.5 rounded-full ${dot}`} />
        {label}
      </span>
      <span className="fd-num text-base font-bold text-[#0B1F1D]">{value}</span>
    </div>
  );
}

export default function FinanceDashboard() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [users, setUsers] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseCategory, setExpenseCategory] = useState("EMI");
  const [expenseNote, setExpenseNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [transferMessage, setTransferMessage] = useState("");
  const [financeNotice, setFinanceNotice] = useState("");

  const [toUserId, setToUserId] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferNote, setTransferNote] = useState("");
  const [transferring, setTransferring] = useState(false);
  const [historyFilter, setHistoryFilter] = useState("ALL");
  const [actionTab, setActionTab] = useState("transfer");
  const [historyTab, setHistoryTab] = useState("transfers");
  const statusSnapshot = useRef(new Map());

  async function loadFinanceData(showLoading = true) {
    if (showLoading) setLoading(true);
    setError("");

    try {
      const [usersResult, bookingsResult, transfersResult, expensesResult] = await Promise.all([
        callAppsScript("getBookingUsers"),
        callAppsScript("getBookings"),
        callAppsScript("getFinanceTransfers"),
        callAppsScript("getFinanceExpenses"),
      ]);

      if (!usersResult.success) {
        throw new Error(usersResult.message || "Unable to load users.");
      }
      if (!bookingsResult.success) {
        throw new Error(bookingsResult.message || "Unable to load bookings.");
      }
      if (!transfersResult.success) {
        throw new Error(transfersResult.message || "Unable to load transfers.");
      }

      if (!expensesResult.success) throw new Error(expensesResult.message || "Unable to load expenses.");
      setExpenses(expensesResult.expenses || []);
      const nextTransfers = transfersResult.transfers || [];
      const currentUser = getCurrentFinanceUser();
      const previousStatuses = statusSnapshot.current;

      const acceptedTransfer = nextTransfers.find(
        (transfer) =>
          transfer.fromUserId === currentUser?.id &&
          previousStatuses.get(transfer.id) === "PENDING" &&
          transfer.status === "ACCEPTED"
      );

      const incomingRequest = nextTransfers.find(
        (transfer) =>
          transfer.toUserId === currentUser?.id &&
          transfer.status === "PENDING" &&
          !previousStatuses.has(transfer.id)
      );

      if (acceptedTransfer) {
        setFinanceNotice(
          `${acceptedTransfer.toUser} accepted your ${inr(
            acceptedTransfer.amount
          )} transfer. Your bucket has been updated.`
        );
      } else if (incomingRequest) {
        setFinanceNotice(
          `${incomingRequest.fromUser} requested to transfer ${inr(
            incomingRequest.amount
          )} to your bucket.`
        );
      }

      statusSnapshot.current = new Map(
        nextTransfers.map((transfer) => [transfer.id, transfer.status])
      );

      setUsers(usersResult.users || []);
      setBookings(bookingsResult.bookings || []);
      setTransfers(nextTransfers);
    } catch (err) {
      setError(err.message || "Unable to load finance data.");
    } finally {
      if (showLoading) setLoading(false);
    }
  }

  useEffect(() => {
    loadFinanceData();

    const intervalId = window.setInterval(() => {
      loadFinanceData(false);
    }, 15000);

    return () => window.clearInterval(intervalId);
  }, []);

  const buckets = useMemo(() => {
    const byId = new Map(
      users.map((user) => [
        String(user.id),
        {
          id: String(user.id),
          name: user.name,
          startingBalance: 0,
          spent: 0,
          balance: 0,
          availableToTransfer: 0,
          pendingOutgoing: 0,
          received: 0,
          pending: 0,
          bookings: 0,
        },
      ])
    );

    const userByName = new Map(
      users.map((user) => [String(user.name).trim().toLowerCase(), String(user.id)])
    );

    bookings.forEach((booking) => {
      const creator = String(booking.createdBy || "").trim();
      const ownerName =
        creator && creator.toLowerCase() !== "unknown"
          ? creator
          : String(booking.bookingFrom || "").trim();

      const ownerId = userByName.get(ownerName.toLowerCase());
      const bucket = byId.get(ownerId);

      if (!bucket) return;

      bucket.startingBalance += Number(booking.received) || 0;
      bucket.received += Number(booking.received) || 0;
      bucket.pending += Number(booking.pending) || 0;
      bucket.bookings += 1;
    });

    byId.forEach((bucket) => {
      bucket.balance = bucket.startingBalance;
    });

    transfers.forEach((transfer) => {
      const amount = Number(transfer.amount) || 0;
      const from = byId.get(String(transfer.fromUserId));
      const to = byId.get(String(transfer.toUserId));

      if (transfer.status === "ACCEPTED") {
        if (from) from.balance -= amount;
        if (to) to.balance += amount;
      } else if (transfer.status === "PENDING" && from) {
        from.pendingOutgoing += amount;
      }
    });

    expenses.forEach((expense) => {
      const bucket = byId.get(String(expense.userId));
      if (bucket) {
        bucket.balance -= Number(expense.amount) || 0;
        bucket.spent += Number(expense.amount) || 0;
      }
    });
    byId.forEach((bucket) => {
      bucket.availableToTransfer = bucket.balance - bucket.pendingOutgoing;
    });

    return [...byId.values()].sort((a, b) => b.balance - a.balance);
  }, [users, bookings, transfers, expenses]);

  const currentUser = getCurrentFinanceUser();
  const fromUserId = String(currentUser?.id || "");
  const expenseUserId = String(currentUser?.id || "");
  const expenseBucket = buckets.find((b) => b.id === expenseUserId);

  const totals = useMemo(
    () => ({
      held: buckets.reduce((s, b) => s + b.balance, 0),
      received: buckets.reduce((s, b) => s + b.received, 0),
      pending: buckets.reduce((s, b) => s + b.pending, 0),
    }),
    [buckets]
  );

  const totalExpenses = useMemo(
    () => expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0),
    [expenses]
  );

  const awaitingMe = useMemo(
    () => transfers.filter((t) => t.status === "PENDING" && t.toUserId === currentUser?.id),
    [transfers, currentUser?.id]
  );

  const filteredTransfers = useMemo(
    () =>
      historyFilter === "ALL"
        ? transfers
        : transfers.filter((t) => t.status === historyFilter),
    [transfers, historyFilter]
  );

  const sender = buckets.find((b) => b.id === fromUserId);

  async function handleTransfer(event) {
    event.preventDefault();
    setError("");
    setTransferMessage("");

    const amount = Number(transferAmount);
    const senderBucket = buckets.find((bucket) => bucket.id === fromUserId);

    if (!fromUserId || !toUserId || fromUserId === toUserId) {
      setError("Choose two different users.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a transfer amount greater than zero.");
      return;
    }

    if (!senderBucket || amount > senderBucket.availableToTransfer) {
      setError("The amount exceeds the sender’s available balance.");
      return;
    }

    setTransferring(true);

    try {
      const result = await callAppsScript("transferFinance", {
        fromUserId,
        toUserId,
        amount,
        note: transferNote.trim(),
        transferredById: currentUser?.id || "",
      });

      if (!result.success) {
        throw new Error(result.message || "Unable to send transfer request.");
      }

      setTransferMessage(result.message || "Transfer request sent for recipient approval.");
      setTransferAmount("");
      setTransferNote("");
      await loadFinanceData();
    } catch (err) {
      setError(err.message || "Unable to send transfer request.");
    } finally {
      setTransferring(false);
    }
  }

  async function handleTransferDecision(transferId, decision) {
    setError("");
    setTransferMessage("");
    setTransferring(true);

    try {
      const result = await callAppsScript(
        decision === "ACCEPTED" ? "acceptFinanceTransfer" : "rejectFinanceTransfer",
        {
          transferId,
          actionById: currentUser?.id || "",
        }
      );

      if (!result.success) {
        throw new Error(result.message || "Unable to update transfer.");
      }

      setTransferMessage(result.message || "Transfer request updated.");
      await loadFinanceData();
    } catch (err) {
      setError(err.message || "Unable to update transfer.");
    } finally {
      setTransferring(false);
    }
  }

  async function handleExpense(event) {
    event.preventDefault();
    setError("");
    setTransferMessage("");
    const amount = Math.round(Number(expenseAmount) * 100) / 100;
    const bucket = buckets.find((b) => b.id === expenseUserId);
    if (
      !currentUser?.id ||
      !bucket ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      amount > bucket.availableToTransfer ||
      !expenseNote.trim()
    ) {
      setError("Please log in and enter a valid amount within your available balance and a description.");
      return;
    }
    setTransferring(true);
    try {
      const result = await callAppsScript("recordFinanceExpense", {
        userId: expenseUserId,
        amount,
        category: expenseCategory,
        description: expenseNote.trim(),
        createdById: expenseUserId,
      });
      if (!result.success) throw new Error(result.message || "Unable to record expense.");
      setTransferMessage("Expense recorded successfully.");
      setExpenseAmount("");
      setExpenseNote("");
      await loadFinanceData();
    } catch (err) {
      setError(err.message);
    } finally {
      setTransferring(false);
    }
  }

  const segBtn = (active) =>
    `flex-1 rounded-xl px-3 py-2 text-sm font-bold transition ${focusRing} ${
      active ? "bg-white text-[#0B1F1D] shadow-sm" : "text-[#0B1F1D]/55 hover:text-[#0B1F1D]"
    }`;

  const filterBtn = (key, label) => (
    <button
      key={key}
      type="button"
      onClick={() => setHistoryFilter(key)}
      className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${focusRing} ${
        historyFilter === key
          ? "bg-[#0B1F1D] text-white"
          : "bg-[#F2F4F1] text-[#0B1F1D]/70 hover:bg-[#E3EAE6]"
      }`}
    >
      {label}
    </button>
  );

  const primaryBtn =
    "flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 font-bold transition active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-45 " +
    focusRing;

  return (
    <main className="fd-root relative min-h-screen bg-[#F2F4F1] text-[#0B1F1D]">
      <style>{CSS}</style>

      {transferring && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B1F1D]/70 px-6 text-center text-white backdrop-blur-sm"
        >
          <Loader2 size={40} className="animate-spin text-[#D7F25C]" />
          <p className="mt-4 font-bold">Processing transaction…</p>
          <p className="mt-1 text-sm text-white/70">Updating finance records</p>
        </div>
      )}

      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-[#0F3D3A]/8 bg-[#F2F4F1]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#0F3D3A] text-[#D7F25C]">
              <Wallet size={20} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-[#0B1F1D]/55">Swamiccha Car Rental</p>
              <h1 className="fd-num truncate text-lg font-bold leading-tight">Finance buckets</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadFinanceData()}
              disabled={loading}
              aria-label="Refresh"
              className={`flex h-10 items-center gap-2 rounded-full bg-white px-3.5 text-sm font-semibold ring-1 ring-[#0F3D3A]/12 transition hover:bg-[#E3EAE6] disabled:opacity-50 ${focusRing}`}
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/admin/dashboard")}
              aria-label="Back to dashboard"
              className={`flex h-10 items-center gap-2 rounded-full bg-[#0B1F1D] px-3.5 text-sm font-semibold text-white transition hover:bg-[#0F3D3A] ${focusRing}`}
            >
              <ArrowLeft size={16} />
              <span className="hidden sm:inline">Dashboard</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pb-16 pt-5 md:px-8 md:pt-8">
        {/* Alerts */}
        <div className="space-y-3 empty:hidden">
          {error && (
            <p
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl bg-[#F0603A]/10 p-4 text-sm font-medium text-[#a53a1a] ring-1 ring-[#F0603A]/25"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              {error}
            </p>
          )}
          {transferMessage && (
            <p
              role="status"
              className="flex items-start gap-2.5 rounded-2xl bg-[#D9F2E6] p-4 text-sm font-medium text-[#0F3D3A] ring-1 ring-[#0F3D3A]/15"
            >
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
              {transferMessage}
            </p>
          )}
          {financeNotice && (
            <div
              role="status"
              className="flex items-start justify-between gap-3 rounded-2xl bg-[#F6D54A]/45 p-4 text-sm font-medium text-[#3d3200]"
            >
              <span className="flex items-start gap-2.5">
                <BellRing size={18} className="mt-0.5 shrink-0" />
                {financeNotice}
              </span>
              <button
                type="button"
                onClick={() => setFinanceNotice("")}
                className={`rounded-full p-1 hover:bg-black/10 ${focusRing}`}
                aria-label="Dismiss notification"
              >
                <X size={16} />
              </button>
            </div>
          )}
        </div>

        {/* Hero */}
        <section className="fd-rise mt-5 grid gap-4 lg:grid-cols-[1.45fr_1fr]">
          <div className="fd-hero relative overflow-hidden rounded-[2rem] p-6 text-white md:p-8">
            <div className="fd-grid-lines pointer-events-none absolute inset-0" />
            <div className="relative">
              <div className="flex items-center gap-3">
                <Avatar name={currentUser?.name} size={36} tone="lime" />
                <p className="min-w-0 truncate text-sm font-medium text-white/75">
                  {currentUser?.name ? `${currentUser.name}’s bucket` : "Please log in"}
                </p>
              </div>

              <p className="fd-num mt-6 break-words text-[2.5rem] font-extrabold leading-none text-white sm:text-5xl md:text-6xl">
                {loading ? "…" : inr(sender?.balance)}
              </p>
              <p className="mt-2 text-sm text-white/60">Current balance</p>

              <div className="mt-7 grid grid-cols-3 gap-2 sm:gap-3">
                {[
                  ["Available", sender?.availableToTransfer],
                  ["Reserved", sender?.pendingOutgoing],
                  ["Spent", sender?.spent],
                ].map(([label, val]) => (
                  <div key={label} className="rounded-2xl bg-white/8 p-3 ring-1 ring-white/10 sm:p-4">
                    <p className="text-[11px] font-medium text-white/60 sm:text-xs">{label}</p>
                    <p className="fd-num mt-0.5 truncate text-sm font-bold text-[#D7F25C] sm:text-lg">
                      {loading ? "…" : inr(val)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={`${surface} p-5 md:p-6`}>
            <h2 className="fd-num text-base font-bold">All buckets combined</h2>
            <div className="mt-2 divide-y divide-[#0F3D3A]/8">
              <StatRow label="Held in buckets" value={loading ? "…" : inr(totals.held)} dot="bg-[#0F3D3A]" />
              <StatRow label="Booking received" value={loading ? "…" : inr(totals.received)} dot="bg-[#7CC9A0]" />
              <StatRow label="Booking pending" value={loading ? "…" : inr(totals.pending)} dot="bg-[#F6D54A]" />
              <StatRow label="Total expenses" value={loading ? "…" : inr(totalExpenses)} dot="bg-[#F0603A]" />
              <StatRow label="Awaiting your approval" value={loading ? "…" : awaitingMe.length} dot="bg-[#D7F25C]" />
            </div>
          </div>
        </section>

        {/* Approvals */}
        {awaitingMe.length > 0 && (
          <section className="mt-5 rounded-[1.75rem] bg-[#F6D54A]/30 p-4 ring-1 ring-[#F6D54A] md:p-6">
            <h2 className="fd-num flex items-center gap-2 text-base font-bold">
              <BellRing size={18} />
              Waiting for your approval
            </h2>
            <ul className="mt-3 grid gap-3 md:grid-cols-2">
              {awaitingMe.map((t) => (
                <li key={t.id} className="flex flex-col gap-3 rounded-2xl bg-white p-4">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                      {t.fromUser}
                      <ArrowRight size={14} className="text-[#0F3D3A]" />
                      You
                    </p>
                    <p className="fd-num mt-1 text-2xl font-bold text-[#0F3D3A]">{inr(t.amount)}</p>
                    <p className="mt-1 text-xs text-[#0B1F1D]/55">
                      {t.transferredAt}
                      {t.note ? ` · ${t.note}` : ""}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={transferring}
                      onClick={() => handleTransferDecision(t.id, "ACCEPTED")}
                      className={`flex items-center justify-center gap-1.5 rounded-xl bg-[#0F3D3A] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#145049] disabled:opacity-50 ${focusRing}`}
                    >
                      <Check size={15} /> Accept
                    </button>
                    <button
                      type="button"
                      disabled={transferring}
                      onClick={() => handleTransferDecision(t.id, "REJECTED")}
                      className={`flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold text-[#a53a1a] ring-1 ring-[#F0603A]/40 transition hover:bg-[#F0603A]/10 disabled:opacity-50 ${focusRing}`}
                    >
                      <X size={15} /> Reject
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Buckets + actions */}
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_380px]">
          {/* On mobile the action panel comes first so it is easy to reach */}
          <aside className="order-first lg:sticky lg:top-24 lg:order-last">
            <div className={`${surface} p-4 sm:p-5`}>
              <div role="tablist" className="flex gap-1 rounded-2xl bg-[#E3EAE6] p-1">
                <button
                  role="tab"
                  aria-selected={actionTab === "transfer"}
                  type="button"
                  onClick={() => setActionTab("transfer")}
                  className={segBtn(actionTab === "transfer")}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <ArrowRightLeft size={15} /> Transfer
                  </span>
                </button>
                <button
                  role="tab"
                  aria-selected={actionTab === "expense"}
                  type="button"
                  onClick={() => setActionTab("expense")}
                  className={segBtn(actionTab === "expense")}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Receipt size={15} /> Expense
                  </span>
                </button>
              </div>

              {actionTab === "transfer" ? (
                <form onSubmit={handleTransfer} className="mt-5">
                  <p className="text-sm text-[#0B1F1D]/60">
                    Move money to another bucket. The recipient must approve it.
                  </p>

                  <p className="mt-4 text-sm font-semibold">From</p>
                  <div className="mt-1.5 flex items-center gap-3 rounded-xl bg-[#F2F4F1] px-3.5 py-3">
                    <Avatar name={currentUser?.name || "U"} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{currentUser?.name || "Please log in"}</p>
                      <p className="text-xs text-[#0B1F1D]/60">
                        {loading
                          ? "Loading balance…"
                          : sender
                          ? `${inr(sender.availableToTransfer)} available`
                          : "Bucket unavailable"}
                      </p>
                    </div>
                    {fromUserId && (
                      <span className="rounded-full bg-[#D7F25C] px-2.5 py-1 text-[11px] font-bold">You</span>
                    )}
                  </div>

                  <label className="mt-4 block text-sm font-semibold">
                    To
                    <select
                      value={toUserId}
                      onChange={(event) => setToUserId(event.target.value)}
                      required
                      className={fieldClass}
                    >
                      <option value="">Select recipient</option>
                      {buckets
                        .filter((bucket) => bucket.id !== fromUserId)
                        .map((bucket) => (
                          <option key={bucket.id} value={bucket.id}>
                            {bucket.name} · {inr(bucket.balance)}
                          </option>
                        ))}
                    </select>
                  </label>

                  <label className="mt-4 block text-sm font-semibold">
                    Amount (₹)
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0.01"
                      step="0.01"
                      value={transferAmount}
                      onChange={(event) => setTransferAmount(event.target.value)}
                      required
                      className={fieldClass}
                      placeholder="Enter amount"
                    />
                  </label>
                  {sender && (
                    <p className="mt-2 text-xs text-[#0B1F1D]/55">
                      You can send up to{" "}
                      <b className="text-[#0F3D3A]">{inr(sender.availableToTransfer)}</b>
                    </p>
                  )}

                  <label className="mt-4 block text-sm font-semibold">
                    Note (optional)
                    <input
                      value={transferNote}
                      onChange={(event) => setTransferNote(event.target.value)}
                      className={fieldClass}
                      placeholder="Reason for transfer"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={
                      transferring ||
                      loading ||
                      !fromUserId ||
                      !sender ||
                      sender.availableToTransfer <= 0 ||
                      !toUserId ||
                      toUserId === fromUserId
                    }
                    className={`${primaryBtn} mt-6 bg-[#0F3D3A] text-white hover:bg-[#145049]`}
                  >
                    <ArrowRightLeft size={17} />
                    {transferring ? "Sending request…" : "Request transfer"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleExpense} className="mt-5">
                  <p className="text-sm text-[#0B1F1D]/60">
                    Log a cost. It is deducted from your bucket right away.
                  </p>

                  <p className="mt-4 text-sm font-semibold">Paid by</p>
                  <div className="mt-1.5 flex items-center gap-3 rounded-xl bg-[#F2F4F1] px-3.5 py-3">
                    <Avatar name={currentUser?.name || "U"} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{currentUser?.name || "Please log in"}</p>
                      <p className="text-xs text-[#0B1F1D]/60">
                        {loading
                          ? "Loading balance…"
                          : expenseBucket
                          ? `${inr(expenseBucket.availableToTransfer)} available`
                          : "Bucket unavailable"}
                      </p>
                    </div>
                    {expenseUserId && (
                      <span className="rounded-full bg-[#D7F25C] px-2.5 py-1 text-[11px] font-bold">You</span>
                    )}
                  </div>

                  <label className="mt-4 block text-sm font-semibold">
                    Category
                    <select
                      className={fieldClass}
                      value={expenseCategory}
                      onChange={(e) => setExpenseCategory(e.target.value)}
                    >
                      {["EMI", "Repair", "Servicing", "Insurance", "Fuel", "Car Wash", "Toll", "Other"].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>

                  <label className="mt-4 block text-sm font-semibold">
                    Amount (₹)
                    <input
                      required
                      type="number"
                      inputMode="decimal"
                      min="0.01"
                      step="0.01"
                      className={fieldClass}
                      value={expenseAmount}
                      onChange={(e) => setExpenseAmount(e.target.value)}
                      placeholder="Enter amount"
                    />
                  </label>

                  <label className="mt-4 block text-sm font-semibold">
                    Description
                    <textarea
                      required
                      rows={3}
                      maxLength={500}
                      className={`${fieldClass} resize-none`}
                      value={expenseNote}
                      onChange={(e) => setExpenseNote(e.target.value)}
                      placeholder="What was this for?"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={loading || transferring || !expenseBucket || expenseBucket.availableToTransfer <= 0}
                    className={`${primaryBtn} mt-6 bg-[#F0603A] text-white hover:bg-[#dc5430]`}
                  >
                    <TrendingDown size={17} />
                    Record expense &amp; deduct
                  </button>
                </form>
              )}
            </div>
          </aside>

          <section>
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2 className="fd-num text-xl font-bold">Amount held by each user</h2>
                <p className="mt-1 max-w-xl text-sm text-[#0B1F1D]/60">
                  Everyone is listed, including zero balances. A transfer reaches the recipient’s bucket
                  only after they accept it.
                </p>
              </div>
            </div>

            {loading ? (
              <div className={`${surface} mt-5 flex items-center gap-3 p-6 text-sm text-[#0B1F1D]/60`}>
                <Loader2 size={18} className="animate-spin text-[#0F3D3A]" />
                Loading finance…
              </div>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-2">
                {buckets.map((bucket) => (
                  <BucketCard
                    key={bucket.id}
                    bucket={bucket}
                    isMe={bucket.id === String(currentUser?.id)}
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        {/* History */}
        <section className={`${surface} mt-10 p-4 md:p-7`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="fd-num flex items-center gap-2 text-xl font-bold">
              <History size={20} />
              History
            </h2>
            <div role="tablist" className="flex w-full gap-1 rounded-2xl bg-[#E3EAE6] p-1 sm:w-64">
              <button
                role="tab"
                aria-selected={historyTab === "transfers"}
                type="button"
                onClick={() => setHistoryTab("transfers")}
                className={segBtn(historyTab === "transfers")}
              >
                Transfers
              </button>
              <button
                role="tab"
                aria-selected={historyTab === "expenses"}
                type="button"
                onClick={() => setHistoryTab("expenses")}
                className={segBtn(historyTab === "expenses")}
              >
                Expenses
              </button>
            </div>
          </div>

          {historyTab === "transfers" ? (
            <>
              <div className="fd-scroll -mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1">
                {filterBtn("ALL", "All")}
                {filterBtn("PENDING", "Pending")}
                {filterBtn("ACCEPTED", "Accepted")}
                {filterBtn("REJECTED", "Rejected")}
              </div>

              {filteredTransfers.length === 0 ? (
                <p className="mt-5 rounded-2xl bg-[#F2F4F1] p-6 text-center text-sm text-[#0B1F1D]/60">
                  {transfers.length === 0
                    ? "No transfers yet. Send one from the Transfer tab."
                    : "No transfers match this filter."}
                </p>
              ) : (
                <>
                  {/* Mobile cards */}
                  <ul className="mt-4 space-y-3 md:hidden">
                    {filteredTransfers.map((transfer) => (
                      <li key={transfer.id} className="rounded-2xl bg-[#F2F4F1] p-4">
                        <div className="flex items-start justify-between gap-3">
                          <p className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm font-bold">
                            <span className="truncate">{transfer.fromUser}</span>
                            <ArrowRight size={13} className="shrink-0 text-[#0F3D3A]" />
                            <span className="truncate">{transfer.toUser}</span>
                          </p>
                          <Pill status={transfer.status} />
                        </div>
                        <p className="fd-num mt-2 text-xl font-bold text-[#0F3D3A]">{inr(transfer.amount)}</p>
                        <p className="mt-1 text-xs text-[#0B1F1D]/55">
                          {transfer.transferredAt}
                          {transfer.transferredBy ? ` · by ${transfer.transferredBy}` : ""}
                        </p>
                        {transfer.note && <p className="mt-1 text-sm text-[#0B1F1D]/75">{transfer.note}</p>}
                        {transfer.status === "PENDING" && transfer.toUserId === currentUser?.id && (
                          <p className="mt-2 text-xs font-bold text-[#6b5500]">Needs your approval</p>
                        )}
                      </li>
                    ))}
                  </ul>

                  {/* Desktop table */}
                  <div className="fd-scroll mt-4 hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[820px] text-left text-sm">
                      <thead>
                        <tr className="bg-[#F2F4F1] text-[#0B1F1D]/60">
                          {["Date", "From", "To", "Amount", "Transferred by", "Note", "Status"].map(
                            (h, i, arr) => (
                              <th
                                key={h}
                                className={`px-3 py-3 text-xs font-bold ${i === 0 ? "rounded-l-xl" : ""} ${
                                  i === arr.length - 1 ? "rounded-r-xl" : ""
                                }`}
                              >
                                {h}
                              </th>
                            )
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredTransfers.map((transfer) => (
                          <tr
                            key={transfer.id}
                            className="border-b border-[#0F3D3A]/8 transition hover:bg-[#F2F4F1]/70"
                          >
                            <td className="whitespace-nowrap px-3 py-3.5 text-[#0B1F1D]/65">
                              {transfer.transferredAt}
                            </td>
                            <td className="px-3 py-3.5 font-semibold">{transfer.fromUser}</td>
                            <td className="px-3 py-3.5 font-semibold">{transfer.toUser}</td>
                            <td className="fd-num whitespace-nowrap px-3 py-3.5 font-bold text-[#0F3D3A]">
                              {inr(transfer.amount)}
                            </td>
                            <td className="px-3 py-3.5">{transfer.transferredBy || "—"}</td>
                            <td className="px-3 py-3.5">{transfer.note || "—"}</td>
                            <td className="whitespace-nowrap px-3 py-3.5">
                              <Pill status={transfer.status} />
                              {transfer.status === "PENDING" && transfer.toUserId === currentUser?.id && (
                                <span className="ml-2 text-xs font-semibold text-[#6b5500]">
                                  Needs your approval
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </>
          ) : expenses.length === 0 ? (
            <p className="mt-5 rounded-2xl bg-[#F2F4F1] p-6 text-center text-sm text-[#0B1F1D]/60">
              No expenses yet. Add one from the Expense tab.
            </p>
          ) : (
            <>
              {/* Mobile cards */}
              <ul className="mt-4 space-y-3 md:hidden">
                {expenses.map((e) => (
                  <li key={e.id} className="rounded-2xl bg-[#F2F4F1] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold">{e.category}</p>
                        <p className="text-xs text-[#0B1F1D]/55">
                          {e.expenseDate} · {e.userName}
                        </p>
                      </div>
                      <p className="fd-num shrink-0 font-bold text-[#a53a1a]">−{inr(e.amount)}</p>
                    </div>
                    {e.description && <p className="mt-2 text-sm text-[#0B1F1D]/75">{e.description}</p>}
                    {e.createdBy && (
                      <p className="mt-1 text-xs text-[#0B1F1D]/50">Recorded by {e.createdBy}</p>
                    )}
                  </li>
                ))}
              </ul>

              {/* Desktop table */}
              <div className="fd-scroll mt-4 hidden overflow-x-auto md:block">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead>
                    <tr className="bg-[#F2F4F1] text-[#0B1F1D]/60">
                      {["Date", "Paid by", "Category", "Description", "Amount", "Recorded by"].map(
                        (h, i, arr) => (
                          <th
                            key={h}
                            className={`px-3 py-3 text-xs font-bold ${i === 0 ? "rounded-l-xl" : ""} ${
                              i === arr.length - 1 ? "rounded-r-xl" : ""
                            }`}
                          >
                            {h}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {expenses.map((e) => (
                      <tr
                        key={e.id}
                        className="border-b border-[#0F3D3A]/8 transition hover:bg-[#F2F4F1]/70"
                      >
                        <td className="whitespace-nowrap px-3 py-3.5 text-[#0B1F1D]/65">{e.expenseDate}</td>
                        <td className="px-3 py-3.5 font-semibold">{e.userName}</td>
                        <td className="px-3 py-3.5">{e.category}</td>
                        <td className="px-3 py-3.5">{e.description}</td>
                        <td className="fd-num whitespace-nowrap px-3 py-3.5 font-bold text-[#a53a1a]">
                          −{inr(e.amount)}
                        </td>
                        <td className="px-3 py-3.5">{e.createdBy}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}