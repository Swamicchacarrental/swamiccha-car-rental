import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  ArrowUpDown,
  AlertCircle,
  BellRing,
  Check,
  CheckCircle2,
  Clock3,
  History,
  Landmark,
  Loader2,
  RefreshCw,
  Wallet,
  X,
} from "lucide-react";
import { callAppsScript } from "../services/appsScript";

/* Theme (matches login, dashboard, booking): pine + sea-glass + taxi-plate yellow
   pine #0F3D3A · deep #0A2B29 · glass #E8F1EE · plate #F6D54A · ink #13211F · coral #E4572E */

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&family=Barlow+Condensed:wght@600;700&display=swap');
.fd-font{font-family:'Bricolage Grotesque',ui-sans-serif,system-ui,sans-serif}
.fd-plate{font-family:'Barlow Condensed','Arial Narrow',sans-serif}
@keyframes fd-road{to{background-position-x:-40px}}
@keyframes fd-grow{from{width:0}}
@media (prefers-reduced-motion: reduce){.fd-anim{animation:none!important}}
`;

const inr = (amount) => "₹" + Number(amount || 0).toLocaleString("en-IN");

function getCurrentFinanceUser() {
  try {
    return JSON.parse(sessionStorage.getItem("adminUser") || "null");
  } catch {
    return null;
  }
}

const card = "rounded-3xl bg-white shadow-[0_10px_30px_-12px_rgba(15,61,58,.25)]";
const fieldClass =
  "mt-2 w-full rounded-2xl border-2 border-transparent bg-[#E8F1EE] px-4 py-3 text-[#13211F] placeholder:text-[#13211F]/40 outline-none transition focus:border-[#0F3D3A] focus:bg-white";

const pillStyle = {
  PENDING: "bg-[#F6D54A]/50 text-[#5c4a00] ring-[#F6D54A]",
  ACCEPTED: "bg-[#0F3D3A]/10 text-[#0F3D3A] ring-[#0F3D3A]/25",
  REJECTED: "bg-[#E4572E]/10 text-[#9C3418] ring-[#E4572E]/30",
};

function Pill({ status }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-bold ring-1 ${
        pillStyle[status] || "bg-[#E8F1EE] text-[#13211F] ring-transparent"
      }`}
    >
      {status}
    </span>
  );
}

function TotalTile({ label, value, tone = "light" }) {
  const dark = tone === "dark";
  return (
    <div
      className={`rounded-3xl p-5 ${
        dark
          ? "bg-[#0F3D3A] text-white"
          : "bg-white text-[#13211F] shadow-[0_10px_30px_-12px_rgba(15,61,58,.25)]"
      }`}
    >
      <p className={`text-xs font-semibold ${dark ? "text-white/65" : "text-[#13211F]/55"}`}>
        {label}
      </p>
      <p
        className={`mt-1 text-2xl font-extrabold tracking-tight md:text-3xl ${
          dark ? "text-[#F6D54A]" : "text-[#0F3D3A]"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function BucketCard({ bucket, isMe }) {
  const total = bucket.received + bucket.pending;
  const collected = total > 0 ? Math.round((bucket.received / total) * 100) : 0;

  return (
    <article className={`${card} relative overflow-hidden p-5`}>
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0F3D3A] text-lg font-extrabold uppercase text-[#F6D54A]">
          {String(bucket.name || "?").charAt(0)}
        </div>
        <div className="min-w-0">
          <p className="truncate font-extrabold text-[#0F3D3A]">{bucket.name}</p>
          <p className="text-xs text-[#13211F]/55">
            {bucket.bookings} booking{bucket.bookings === 1 ? "" : "s"}
          </p>
        </div>
        {isMe && (
          <span className="fd-plate ml-auto rounded-md border-2 border-[#13211F] bg-[#F6D54A] px-2 text-sm font-bold tracking-widest text-[#13211F]">
            YOU
          </span>
        )}
      </div>

      <p className="mt-5 text-xs font-semibold text-[#13211F]/55">Current bucket</p>
      <p className="text-3xl font-extrabold tracking-tight text-[#0F3D3A]">
        {inr(bucket.balance)}
      </p>
      {bucket.pendingOutgoing > 0 && (
        <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-[#8a6d00]">
          <Clock3 size={12} />
          {inr(bucket.pendingOutgoing)} reserved for pending requests
        </p>
      )}

      <div className="mt-5">
        <div className="mb-1.5 flex justify-between text-xs font-semibold text-[#13211F]/60">
          <span>Collected from bookings</span>
          <span>{collected}%</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-[#E8F1EE]">
          <div
            className="fd-anim h-full rounded-full bg-[#0F3D3A]"
            style={{ width: `${collected}%`, animation: "fd-grow .8s ease-out" }}
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-2xl bg-[#E8F1EE] p-3">
          <p className="text-xs text-[#13211F]/55">Received</p>
          <p className="font-bold text-[#0F3D3A]">{inr(bucket.received)}</p>
        </div>
        <div className="rounded-2xl bg-[#E4572E]/10 p-3">
          <p className="text-xs text-[#13211F]/55">Pending</p>
          <p className="font-bold text-[#9C3418]">{inr(bucket.pending)}</p>
        </div>
      </div>
    </article>
  );
}

export default function FinanceDashboard() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [users, setUsers] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [transferMessage, setTransferMessage] = useState("");
  const [financeNotice, setFinanceNotice] = useState("");
  const [fromUserId, setFromUserId] = useState("");
  const [toUserId, setToUserId] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferNote, setTransferNote] = useState("");
  const [transferring, setTransferring] = useState(false);
  const [historyFilter, setHistoryFilter] = useState("ALL");
  const statusSnapshot = useRef(new Map());

  async function loadFinanceData(showLoading = true) {
    if (showLoading) setLoading(true);
    setError("");

    try {
      const [usersResult, bookingsResult, transfersResult] = await Promise.all([
        callAppsScript("getBookingUsers"),
        callAppsScript("getBookings"),
        callAppsScript("getFinanceTransfers"),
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
      users.map((user) => [
        String(user.name).trim().toLowerCase(),
        String(user.id),
      ])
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

      bucket.startingBalance += Number(booking.total) || 0;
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

    byId.forEach((bucket) => {
      bucket.availableToTransfer =
        bucket.balance - bucket.pendingOutgoing;
    });

    return [...byId.values()].sort((a, b) => b.balance - a.balance);
  }, [users, bookings, transfers]);

  const currentUser = getCurrentFinanceUser();

  const totals = useMemo(
    () => ({
      held: buckets.reduce((s, b) => s + b.balance, 0),
      received: buckets.reduce((s, b) => s + b.received, 0),
      pending: buckets.reduce((s, b) => s + b.pending, 0),
    }),
    [buckets]
  );

  const awaitingMe = useMemo(
    () =>
      transfers.filter(
        (t) => t.status === "PENDING" && t.toUserId === currentUser?.id
      ),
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

  function swapUsers() {
    setFromUserId(toUserId);
    setToUserId(fromUserId);
  }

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

      setTransferMessage(
        result.message || "Transfer request sent for recipient approval."
      );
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
        decision === "ACCEPTED"
          ? "acceptFinanceTransfer"
          : "rejectFinanceTransfer",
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

  const filterBtn = (key, label) => (
    <button
      key={key}
      type="button"
      onClick={() => setHistoryFilter(key)}
      className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
        historyFilter === key
          ? "bg-[#0F3D3A] text-white"
          : "bg-[#E8F1EE] text-[#0F3D3A] hover:bg-[#d6e6e1]"
      }`}
    >
      {label}
    </button>
  );

  return (
    <main className="fd-font relative min-h-screen bg-[#E8F1EE] px-4 py-6 text-[#13211F] md:px-8 md:py-10">
      <style>{CSS}</style>

      {transferring && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0A2B29]/70 text-white backdrop-blur-sm"
        >
          <Loader2 size={42} className="animate-spin text-[#F6D54A]" />
          <p className="mt-4 font-semibold">Processing transfer...</p>
          <p className="mt-1 text-sm text-white/70">
            Recording the request or updating the accepted transfer
          </p>
        </div>
      )}

      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <header className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-[2rem] bg-[#0F3D3A] px-6 py-5 text-white">
          <div
            className="fd-anim pointer-events-none absolute inset-x-0 bottom-0 h-1 opacity-50"
            style={{
              backgroundImage:
                "repeating-linear-gradient(90deg,#F6D54A 0 24px,transparent 24px 48px)",
              animation: "fd-road 1.4s linear infinite",
            }}
          />
          <div className="relative flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F6D54A] text-[#13211F]">
              <Wallet size={23} />
            </div>
            <div>
              <p className="text-xs font-medium text-white/70">Swamiccha Car Rental</p>
              <h1 className="text-xl font-extrabold tracking-tight md:text-2xl">
                Finance buckets
              </h1>
            </div>
          </div>

          <div className="relative flex flex-wrap items-center gap-2">
            <span className="fd-plate hidden rounded-md border-2 border-[#13211F] bg-[#F6D54A] px-3 py-0.5 text-lg font-bold tracking-[.15em] text-[#13211F] sm:block">
              MH 05 FINANCE
            </span>
            <button
              type="button"
              onClick={() => loadFinanceData()}
              disabled={loading}
              className="flex items-center gap-2 rounded-full border border-white/30 px-4 py-2 text-sm font-medium transition hover:bg-white hover:text-[#0F3D3A] disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => navigate("/admin/dashboard")}
              className="flex items-center gap-2 rounded-full bg-[#F6D54A] px-4 py-2 text-sm font-bold text-[#13211F] transition hover:brightness-95"
            >
              <ArrowLeft size={16} />
              Dashboard
            </button>
          </div>
        </header>

        {/* Alerts */}
        <div className="mt-6 space-y-3 empty:hidden">
          {error && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-[#E4572E]/30 bg-[#E4572E]/10 p-4 text-sm font-medium text-[#9C3418]"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              {error}
            </p>
          )}
          {transferMessage && (
            <p
              role="status"
              className="flex items-start gap-2 rounded-2xl border border-[#0F3D3A]/25 bg-[#0F3D3A]/10 p-4 text-sm font-medium text-[#0F3D3A]"
            >
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
              {transferMessage}
            </p>
          )}
          {financeNotice && (
            <div
              role="status"
              className="flex items-center justify-between gap-4 rounded-2xl bg-[#F6D54A]/60 p-4 text-sm font-medium text-[#3d3200]"
            >
              <span className="flex items-start gap-2">
                <BellRing size={18} className="mt-0.5 shrink-0" />
                {financeNotice}
              </span>
              <button
                type="button"
                onClick={() => setFinanceNotice("")}
                className="rounded-full p-1 hover:bg-black/10"
                aria-label="Dismiss notification"
              >
                <X size={16} />
              </button>
            </div>
          )}
        </div>

        {/* Totals */}
        <section className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <TotalTile
            tone="dark"
            label="Total held in buckets"
            value={loading ? "…" : inr(totals.held)}
          />
          <TotalTile label="Booking received" value={loading ? "…" : inr(totals.received)} />
          <TotalTile label="Booking pending" value={loading ? "…" : inr(totals.pending)} />
          <TotalTile
            label="Awaiting your approval"
            value={loading ? "…" : awaitingMe.length}
          />
        </section>

        {/* Approvals for me */}
        {awaitingMe.length > 0 && (
          <section className="mt-6 rounded-3xl border-2 border-[#F6D54A] bg-[#F6D54A]/25 p-5">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#0F3D3A]">
              <BellRing size={18} />
              Waiting for your approval
            </h2>
            <ul className="mt-3 space-y-3">
              {awaitingMe.map((t) => (
                <li
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4"
                >
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-bold">
                      {t.fromUser}
                      <ArrowRight size={14} className="text-[#0F3D3A]" />
                      You
                      <span className="rounded-full bg-[#0F3D3A] px-3 py-0.5 text-sm text-[#F6D54A]">
                        {inr(t.amount)}
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-[#13211F]/55">
                      {t.transferredAt}
                      {t.note ? ` · ${t.note}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={transferring}
                      onClick={() => handleTransferDecision(t.id, "ACCEPTED")}
                      className="flex items-center gap-1 rounded-full bg-[#0F3D3A] px-4 py-2 text-sm font-bold text-white shadow-[0_3px_0_0_#0A2B29] transition hover:bg-[#145049] active:translate-y-0.5 active:shadow-none disabled:opacity-50"
                    >
                      <Check size={15} /> Accept
                    </button>
                    <button
                      type="button"
                      disabled={transferring}
                      onClick={() => handleTransferDecision(t.id, "REJECTED")}
                      className="flex items-center gap-1 rounded-full border-2 border-[#E4572E]/50 px-4 py-2 text-sm font-bold text-[#9C3418] transition hover:bg-[#E4572E]/10 disabled:opacity-50"
                    >
                      <X size={15} /> Reject
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Buckets + transfer form */}
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_360px]">
          <section>
            <h2 className="text-xl font-extrabold text-[#0F3D3A]">
              Amount held by each user
            </h2>
            <p className="mt-1 text-sm text-[#13211F]/60">
              Every registered user is listed, including zero balances. A transfer
              updates the recipient’s bucket only after acceptance.
            </p>

            {loading ? (
              <div className={`${card} mt-5 flex items-center gap-3 p-6 text-sm text-[#13211F]/60`}>
                <Loader2 size={18} className="animate-spin text-[#0F3D3A]" />
                Loading finance...
              </div>
            ) : (
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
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

          <aside className="lg:sticky lg:top-6">
            <form onSubmit={handleTransfer} className={`${card} p-6`}>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0F3D3A] text-[#F6D54A]">
                  <Landmark size={18} />
                </div>
                <div>
                  <h2 className="font-extrabold text-[#0F3D3A]">Transfer between buckets</h2>
                  <p className="text-xs text-[#13211F]/55">Recipient must approve</p>
                </div>
              </div>

              <label className="mt-5 block text-sm font-semibold">
                From
                <select
                  value={fromUserId}
                  onChange={(event) => setFromUserId(event.target.value)}
                  required
                  className={fieldClass}
                >
                  <option value="">Select sender</option>
                  {buckets.map((bucket) => (
                    <option key={bucket.id} value={bucket.id}>
                      {bucket.name} · {inr(bucket.availableToTransfer)} available
                    </option>
                  ))}
                </select>
              </label>

              <div className="my-2 flex justify-center">
                <button
                  type="button"
                  onClick={swapUsers}
                  aria-label="Swap sender and recipient"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F6D54A] text-[#13211F] transition hover:rotate-180 hover:brightness-95"
                >
                  <ArrowUpDown size={16} />
                </button>
              </div>

              <label className="block text-sm font-semibold">
                To
                <select
                  value={toUserId}
                  onChange={(event) => setToUserId(event.target.value)}
                  required
                  className={fieldClass}
                >
                  <option value="">Select recipient</option>
                  {buckets.map((bucket) => (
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
                <p className="mt-2 text-xs text-[#13211F]/55">
                  {sender.name} can send up to{" "}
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
                disabled={transferring || loading}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0F3D3A] px-5 py-3.5 font-bold text-white shadow-[0_6px_0_0_#0A2B29] transition hover:bg-[#145049] active:translate-y-1 active:shadow-[0_2px_0_0_#0A2B29] disabled:opacity-50"
              >
                <ArrowRightLeft size={17} />
                {transferring ? "Sending request..." : "Request bucket transfer"}
              </button>
            </form>
          </aside>
        </div>

        {/* History */}
        <section className={`${card} mt-10 p-5 md:p-7`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-[#0F3D3A]">
              <History size={20} />
              Transfer history
            </h2>
            <div className="flex flex-wrap gap-2">
              {filterBtn("ALL", "All")}
              {filterBtn("PENDING", "Pending")}
              {filterBtn("ACCEPTED", "Accepted")}
              {filterBtn("REJECTED", "Rejected")}
            </div>
          </div>

          {filteredTransfers.length === 0 ? (
            <p className="mt-5 rounded-2xl bg-[#E8F1EE] p-5 text-center text-sm text-[#13211F]/60">
              {transfers.length === 0
                ? "No transfers recorded yet."
                : "No transfers match this filter."}
            </p>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="text-[#0F3D3A]">
                  <tr className="bg-[#E8F1EE]">
                    {["Date", "From", "To", "Amount", "Transferred by", "Note", "Status"].map(
                      (h, i, arr) => (
                        <th
                          key={h}
                          className={`px-3 py-3 font-bold ${i === 0 ? "rounded-l-xl" : ""} ${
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
                      className="border-b border-[#0F3D3A]/10 transition hover:bg-[#E8F1EE]/60"
                    >
                      <td className="whitespace-nowrap px-3 py-3.5 text-[#13211F]/65">
                        {transfer.transferredAt}
                      </td>
                      <td className="px-3 py-3.5 font-semibold">{transfer.fromUser}</td>
                      <td className="px-3 py-3.5 font-semibold">{transfer.toUser}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 font-extrabold text-[#0F3D3A]">
                        {inr(transfer.amount)}
                      </td>
                      <td className="px-3 py-3.5">{transfer.transferredBy || "—"}</td>
                      <td className="px-3 py-3.5">{transfer.note || "—"}</td>
                      <td className="px-3 py-3.5">
                        <Pill status={transfer.status} />
                        {transfer.status === "PENDING" &&
                          transfer.toUserId === currentUser?.id && (
                            <span className="ml-2 text-xs font-semibold text-[#8a6d00]">
                              Needs your approval
                            </span>
                          )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}