import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  CarFront,
  CheckCircle2,
  IndianRupee,
  AlertCircle,
  Upload,
  UserRound,
  Phone,
  Loader2,
  Copy,
  Check,
  X,
} from "lucide-react";
import { callAppsScript } from "../services/appsScript";

/* Theme (matches login + dashboard): pine + sea-glass + taxi-plate yellow
   pine #0F3D3A · deep #0A2B29 · glass #E8F1EE · plate #F6D54A · ink #13211F · coral #E4572E */

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&display=swap');
.bf-font{font-family:'Bricolage Grotesque',ui-sans-serif,system-ui,sans-serif}
@keyframes bf-road{to{background-position-x:-40px}}
@keyframes bf-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
@keyframes bf-wheel{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion: reduce){.bf-anim,.bf-anim *{animation:none!important}}
`;

const SECURITY_DEPOSIT = 3000;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

function calculateBookingDays(pickupDate, returnDate) {
  if (!pickupDate || !returnDate) return 0;

  const pickup = new Date(pickupDate).getTime();
  const returned = new Date(returnDate).getTime();

  if (!Number.isFinite(pickup) || !Number.isFinite(returned)) return 0;
  if (returned <= pickup) return 0;

  return Math.ceil((returned - pickup) / (24 * 60 * 60 * 1000));
}

function formatINR(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

function Section({ icon: Icon, title, subtitle, children }) {
  return (
    <section className="rounded-3xl bg-white p-5 shadow-[0_10px_30px_-12px_rgba(15,61,58,.25)] md:p-7">
      <div className="mb-6 flex items-center gap-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0F3D3A] text-[#F6D54A]">
          <Icon size={20} />
        </div>
        <div>
          <h2 className="text-lg font-extrabold text-[#0F3D3A]">{title}</h2>
          <p className="text-xs text-[#13211F]/55">{subtitle}</p>
        </div>
      </div>
      <div className="grid gap-5 md:grid-cols-2">{children}</div>
    </section>
  );
}

function Field({ label, htmlFor, hint, full, children }) {
  return (
    <div className={full ? "md:col-span-2" : ""}>
      <label className="text-sm font-semibold text-[#13211F]" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && <p className="mt-2 text-xs text-[#13211F]/55">{hint}</p>}
    </div>
  );
}

function SummaryRow({ label, value, valueClass = "text-white" }) {
  return (
    <div className="flex items-center justify-between py-3 text-sm">
      <span className="text-white/65">{label}</span>
      <span className={`font-semibold ${valueClass}`}>{value}</span>
    </div>
  );
}

function getAdminUser() {
  try {
    return JSON.parse(sessionStorage.getItem("adminUser") || "null");
  } catch {
    return null;
  }
}

function formatDateTime(value) {
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? String(value || "")
    : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function bookingRows(d) {
  return [
    ["Booking ID", d.bookingId],
    ["Customer name", d.customerName],
    ["Mobile number", d.customerMobile],
    ["Pickup", formatDateTime(d.pickupDate)],
    ["Return", formatDateTime(d.returnDate)],
    ["Booking days", String(d.bookingDays)],
    ["Going location", d.goingLocation],
    ["Booking from", d.bookingFrom],
    ["Rent per day", formatINR(d.rentPerDay)],
    ["Total amount", formatINR(d.totalAmount)],
    ["Received amount", formatINR(d.receivedAmount)],
    ["Pending amount", formatINR(d.pendingAmount)],
    ["Security deposit", formatINR(d.securityDeposit)],
    ["Created by", d.createdBy],
  ].filter(([, v]) => v !== "" && v != null);
}

function SuccessModal({ data, onClose }) {
  const [copied, setCopied] = useState("");
  const rows = bookingRows(data);
  const message =
    "*Swamiccha Car Rental – Booking Confirmed*\n\n" +
    rows.map(([k, v]) => `${k}: ${v}`).join("\n");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function copy(text, key) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const t = document.createElement("textarea");
      t.value = text;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setCopied(key);
    setTimeout(() => setCopied(""), 1500);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A2B29]/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Booking saved"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[2rem] bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0F3D3A] text-[#F6D54A]">
              <CheckCircle2 size={26} />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-[#0F3D3A]">Booking saved</h2>
              <p className="text-xs text-[#13211F]/55">
                Copy the details and paste them into WhatsApp.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-2 text-[#13211F]/60 hover:bg-[#E8F1EE] hover:text-[#0F3D3A]"
          >
            <X size={18} />
          </button>
        </div>

        <ul className="mt-5 divide-y divide-[#0F3D3A]/10 rounded-2xl bg-[#E8F1EE]/60">
          {rows.map(([label, value]) => (
            <li key={label} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="text-xs text-[#13211F]/55">{label}</p>
                <p className="break-words text-sm font-semibold text-[#13211F]">{value}</p>
              </div>
              <button
                type="button"
                onClick={() => copy(`${label}: ${value}`, label)}
                aria-label={`Copy ${label}`}
                className="shrink-0 rounded-full bg-white p-2 text-[#0F3D3A] transition hover:bg-[#F6D54A]"
              >
                {copied === label ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => copy(message, "all")}
            className="flex items-center justify-center gap-2 rounded-2xl bg-[#F6D54A] py-3 font-bold text-[#13211F] transition hover:brightness-95"
          >
            {copied === "all" ? <Check size={18} /> : <Copy size={18} />}
            {copied === "all" ? "Copied!" : "Copy all"}
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-2xl bg-[#0F3D3A] py-3 font-bold text-white shadow-[0_4px_0_0_#0A2B29] transition hover:bg-[#145049] active:translate-y-0.5 active:shadow-none"
          >
            Send on WhatsApp
          </a>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full rounded-2xl bg-[#E8F1EE] py-3 font-semibold text-[#0F3D3A] hover:bg-[#d6e6e1]"
        >
          Close
        </button>
      </div>
    </div>
  );
}

function LoadingOverlay({ text }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#E8F1EE]/90 backdrop-blur-md"
    >
      <div className="relative h-24 w-72 overflow-hidden">
        <div className="absolute inset-x-0 bottom-4 flex justify-center">
          <svg
            viewBox="0 0 100 40"
            className="bf-anim w-28 overflow-visible"
            style={{ animation: "bf-bob .5s ease-in-out infinite" }}
            aria-hidden="true"
          >
            <path
              d="M4 28V21Q4 18 8 17L24 14Q30 6 42 6H62Q72 7 78 14L92 17Q97 18 97 22V28Q97 30 95 30H6Q4 30 4 28Z"
              fill="#F6D54A"
            />
            <path d="M28 14Q33 9 42 9H49V14ZM53 9H62Q68 10 72 14H53Z" fill="#0F3D3A" />
            {[24, 76].map((cx) => (
              <g key={cx}>
                <circle cx={cx} cy="30" r="7.5" fill="#13211F" />
                <g
                  style={{
                    transformBox: "fill-box",
                    transformOrigin: "center",
                    animation: "bf-wheel .4s linear infinite",
                  }}
                >
                  <circle cx={cx} cy="30" r="4.5" fill="#E8F1EE" />
                  <path d={`M${cx} 26V34M${cx - 4} 30H${cx + 4}`} stroke="#13211F" strokeWidth="1.2" />
                </g>
              </g>
            ))}
          </svg>
        </div>
        <div className="absolute inset-x-0 bottom-3 h-[3px] rounded bg-[#0F3D3A]/20" />
        <div
          className="bf-anim absolute inset-x-0 bottom-0 h-[3px]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg,#0F3D3A 0 20px,transparent 20px 40px)",
            animation: "bf-road .5s linear infinite",
          }}
        />
      </div>
      <p className="mt-6 text-xl font-semibold text-[#0F3D3A]">{text}</p>
      <p className="mt-1 text-sm text-[#13211F]/60">Please wait a moment...</p>
    </div>
  );
}

/* Customer name input with live suggestions. Typing a name that is not in the
   list simply keeps what you typed (new customer). */
function CustomerCombo({ value, onChange, onPick, customers, inputClass }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const wrapRef = useRef(null);

  const matches = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return [];
    return customers
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, 6);
  }, [value, customers]);

  const isNew =
    value.trim() &&
    !customers.some((c) => c.name.toLowerCase() === value.trim().toLowerCase());

  useEffect(() => {
    const close = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function pick(c) {
    onPick(c);
    setOpen(false);
    setActive(-1);
  }

  function onKeyDown(e) {
    if (!open || matches.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % matches.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? matches.length - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      pick(matches[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={wrapRef} className="relative">
      <input
        id="customerName"
        name="customerName"
        type="text"
        value={value}
        onChange={(e) => {
          onChange(e);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder="Type customer name"
        autoComplete="off"
        role="combobox"
        aria-expanded={open && matches.length > 0}
        aria-controls="customer-suggestions"
        aria-autocomplete="list"
        required
        className={inputClass}
      />
      {open && matches.length > 0 && (
        <ul
          id="customer-suggestions"
          role="listbox"
          className="absolute z-20 mt-2 max-h-64 w-full overflow-auto rounded-2xl border border-[#0F3D3A]/10 bg-white p-1 shadow-xl"
        >
          {matches.map((c, i) => (
            <li
              key={c.name}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(c);
              }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm ${
                i === active ? "bg-[#F6D54A]/40" : "hover:bg-[#E8F1EE]"
              }`}
            >
              <span className="flex items-center gap-2 font-semibold text-[#13211F]">
                <UserRound size={14} className="text-[#0F3D3A]" />
                {c.name}
              </span>
              <span className="text-right text-xs text-[#13211F]/55">
                {c.mobile || "No number"}
                {c.rent ? ` · ₹${Number(c.rent).toLocaleString("en-IN")}/day` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
      {isNew && (
        <p className="mt-2 text-xs text-[#13211F]/55">
          New customer. Enter the full name and mobile number below.
        </p>
      )}
    </div>
  );
}

export default function BookingForm() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    pickupDate: "",
    returnDate: "",
    location: "",
    customerName: "",
    customerMobile: "",
    bookingFrom: "",
    rentPerDay: "",
    receivedAmount: "",
  });

  const [users, setUsers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [mobileFromList, setMobileFromList] = useState(false);
  const [rentFromList, setRentFromList] = useState(false);
  const [idProof, setIdProof] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [saving, setSaving] = useState(false);
  const [booked, setBooked] = useState(null);

  const bookingDays = useMemo(
    () => calculateBookingDays(form.pickupDate, form.returnDate),
    [form.pickupDate, form.returnDate]
  );

  const rentPerDay = form.rentPerDay === "" ? 0 : Number(form.rentPerDay);
  const totalAmount = bookingDays * rentPerDay;
  const receivedAmount =
    form.receivedAmount === "" ? 0 : Number(form.receivedAmount);

  const pendingAmount = totalAmount - receivedAmount;

  useEffect(() => {
    let active = true;

    async function loadUsers() {
      try {
        const result = await callAppsScript("getBookingUsers");

        if (!result.success) {
          throw new Error(result.message || "Unable to load users.");
        }

        if (active) {
          setUsers(result.users || []);
        }
      } catch (err) {
        if (active) {
          setError(
            "Unable to load Booking From users. Check your Apps Script connection."
          );
        }
        console.error("Load booking users error:", err);
      } finally {
        if (active) setLoadingUsers(false);
      }
    }

    // Past customers for name suggestions (optional: a failure just disables suggestions).
    async function loadCustomers() {
      try {
        const result = await callAppsScript("getBookings");
        if (!result.success || !active) return;
        const map = new Map();
        (result.bookings || []).forEach((b) => {
          const name = String(b.customer || "").trim();
          if (!name) return;
          const mobile = String(
            b.customerMobile || b.mobile || b.phone || ""
          ).trim();
          const rent = Number(b.rentPerDay) > 0 ? String(Number(b.rentPerDay)) : "";
          const t = new Date(b.createdAt || b.pickup || "").getTime();
          const when = Number.isFinite(t) ? t : 0;
          const key = name.toLowerCase();
          const prev = map.get(key);
          if (!prev) {
            map.set(key, { name, mobile, rent, when });
          } else {
            // Keep the rent from the most recent booking; keep any known mobile.
            const newer = when >= prev.when;
            map.set(key, {
              name,
              mobile: mobile || prev.mobile,
              rent: newer && rent ? rent : prev.rent || rent,
              when: Math.max(when, prev.when),
            });
          }
        });
        setCustomers([...map.values()].sort((a, b) => a.name.localeCompare(b.name)));
      } catch (err) {
        console.error("Load customers error:", err);
      }
    }

    loadUsers();
    loadCustomers();

    return () => {
      active = false;
    };
  }, []);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  }

  // Typing a name: if the mobile was auto-filled for a previous pick, clear it.
  function handleNameChange(event) {
    const value = event.target.value;
    setForm((previous) => ({
      ...previous,
      customerName: value,
      customerMobile: mobileFromList ? "" : previous.customerMobile,
      rentPerDay: rentFromList ? "" : previous.rentPerDay,
    }));
    if (mobileFromList) setMobileFromList(false);
    if (rentFromList) setRentFromList(false);
    setError("");
    setSuccess("");
  }

  function pickCustomer(c) {
    setForm((previous) => ({
      ...previous,
      customerName: c.name,
      customerMobile: c.mobile || previous.customerMobile,
      rentPerDay: c.rent || previous.rentPerDay,
    }));
    setMobileFromList(Boolean(c.mobile));
    setRentFromList(Boolean(c.rent));
    setError("");
  }

  function handleMobileChange(event) {
    const digits = event.target.value.replace(/\D/g, "").slice(0, 10);
    setForm((previous) => ({ ...previous, customerMobile: digits }));
    setMobileFromList(false);
    setError("");
    setSuccess("");
  }

  function handleRentChange(event) {
    setForm((previous) => ({ ...previous, rentPerDay: event.target.value }));
    setRentFromList(false);
    setError("");
    setSuccess("");
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];

    setError("");
    setIdProof(null);

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];

    if (!allowedTypes.includes(file.type)) {
      setError("Upload an ID proof in JPG, PNG, or PDF format.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("ID proof must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    setIdProof(file);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.pickupDate || !form.returnDate) {
      setError("Please select pickup and return date/time.");
      return;
    }

    if (bookingDays <= 0) {
      setError("Return date and time must be after pickup.");
      return;
    }

    if (!form.location.trim() || !form.customerName.trim()) {
      setError("Location and customer name are required.");
      return;
    }

    if (!/^\d{10}$/.test(form.customerMobile)) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }

    if (!form.bookingFrom) {
      setError("Please select Booking From.");
      return;
    }

    if (!Number.isFinite(rentPerDay) || rentPerDay <= 0) {
      setError("Enter the rent per day.");
      return;
    }

    if (
      form.receivedAmount === "" ||
      !Number.isFinite(receivedAmount) ||
      receivedAmount < 0 ||
      receivedAmount > totalAmount
    ) {
      setError("Received amount must be between ₹0 and the total rent.");
      return;
    }

    setSaving(true);

    try {
      let proofPayload = null;

      if (idProof) {
        const base64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();

          reader.onload = () => {
            const result = String(reader.result || "");
            resolve(result.split(",")[1] || "");
          };

          reader.onerror = () =>
            reject(new Error("Unable to read ID proof."));
          reader.readAsDataURL(idProof);
        });

        proofPayload = {
          name: idProof.name,
          mimeType: idProof.type,
          data: base64,
        };
      }

      const result = await callAppsScript("saveBooking", {
        booking: {
          pickupDate: form.pickupDate,
          returnDate: form.returnDate,
          goingLocation: form.location.trim(),
          customerName: form.customerName.trim(),
          customerMobile: form.customerMobile,
          bookingFrom: form.bookingFrom,
          rentPerDay,
          createdById: getAdminUser()?.id || "",
          receivedAmount,
          idProof: proofPayload
            ? {
                name: proofPayload.name,
                type: proofPayload.mimeType,
                data: proofPayload.data,
              }
            : null,
        },
      });

      if (!result.success) {
        throw new Error(result.message || "Unable to save booking.");
      }

      setSuccess(`Booking saved successfully! Booking ID: ${result.bookingId}`);
      setBooked({
        bookingId: result.bookingId,
        customerName: form.customerName.trim(),
        customerMobile: form.customerMobile,
        pickupDate: form.pickupDate,
        returnDate: form.returnDate,
        bookingDays: result.bookingDays ?? bookingDays,
        goingLocation: form.location.trim(),
        bookingFrom:
          users.find((u) => u.id === form.bookingFrom)?.name ||
          result.bookingFromName ||
          "",
        rentPerDay,
        totalAmount: result.totalAmount ?? totalAmount,
        receivedAmount: result.receivedAmount ?? receivedAmount,
        securityDeposit: result.securityDeposit ?? SECURITY_DEPOSIT,
        pendingAmount: result.pendingAmount ?? pendingAmount,
        createdBy: result.createdBy || getAdminUser()?.name || "",
      });

      // Remember this customer for the next suggestion list.
      setCustomers((prev) => {
        const name = form.customerName.trim();
        const rest = prev.filter((c) => c.name.toLowerCase() !== name.toLowerCase());
        return [
          ...rest,
          { name, mobile: form.customerMobile, rent: String(rentPerDay), when: Date.now() },
        ].sort((a, b) =>
          a.name.localeCompare(b.name)
        );
      });

      window.scrollTo({ top: 0, behavior: "smooth" });

      setForm({
        pickupDate: "",
        returnDate: "",
        location: "",
        customerName: "",
        customerMobile: "",
        bookingFrom: "",
        rentPerDay: "",
        receivedAmount: "",
      });

      setMobileFromList(false);
      setRentFromList(false);
      setIdProof(null);

      const fileInput = document.getElementById("idProof");
      if (fileInput) fileInput.value = "";
    } catch (err) {
      console.error("Save booking error:", err);
      setError(err.message || "Unable to save booking.");
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-2xl border-2 border-transparent bg-[#E8F1EE] px-4 py-3.5 text-[#13211F] placeholder:text-[#13211F]/40 outline-none transition focus:border-[#0F3D3A] focus:bg-white";
  const readOnlyClass = `${inputClass} cursor-not-allowed opacity-80`;

  return (
    <div className="bf-font min-h-screen bg-[#E8F1EE] text-[#13211F]">
      <style>{CSS}</style>

      {booked && <SuccessModal data={booked} onClose={() => setBooked(null)} />}
      {saving && (
        <LoadingOverlay
          text={
            idProof
              ? "Uploading ID proof and saving booking..."
              : "Saving booking..."
          }
        />
      )}

      <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-10">
        {/* Header */}
        <header className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-[2rem] bg-[#0F3D3A] px-6 py-5 text-white">
          <div
            className="bf-anim pointer-events-none absolute inset-x-0 bottom-0 h-1 opacity-50"
            style={{
              backgroundImage:
                "repeating-linear-gradient(90deg,#F6D54A 0 24px,transparent 24px 48px)",
              animation: "bf-road 1.4s linear infinite",
            }}
          />
          <div className="relative flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F6D54A] text-[#13211F]">
              <CarFront size={24} />
            </div>
            <div>
              <p className="text-xs font-medium text-white/70">Swamiccha Car Rental</p>
              <h1 className="text-xl font-extrabold tracking-tight md:text-2xl">New booking</h1>
              <p className="text-xs text-white/60">Enter customer and rental details.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate("/admin/dashboard")}
            className="relative flex items-center gap-2 rounded-full border border-white/30 px-4 py-2 text-sm font-medium transition hover:bg-white hover:text-[#0F3D3A]"
          >
            <ArrowLeft size={16} />
            Dashboard
          </button>
        </header>

        <form
          onSubmit={handleSubmit}
          className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_340px]"
        >
          {/* Left: form sections */}
          <div className="space-y-6">
            <Section
              icon={CalendarDays}
              title="Rental schedule"
              subtitle="When and where the car goes"
            >
              <Field label="Pickup date and time *" htmlFor="pickupDate">
                <input
                  id="pickupDate"
                  name="pickupDate"
                  type="datetime-local"
                  value={form.pickupDate}
                  onChange={updateField}
                  required
                  className={inputClass}
                />
              </Field>

              <Field label="Return date and time *" htmlFor="returnDate">
                <input
                  id="returnDate"
                  name="returnDate"
                  type="datetime-local"
                  value={form.returnDate}
                  min={form.pickupDate || undefined}
                  onChange={updateField}
                  required
                  className={inputClass}
                />
              </Field>

              <Field
                label="Booking days (auto-calculated)"
                htmlFor="bookingDays"
                hint="Any partial rental day is counted as one full day."
              >
                <input
                  id="bookingDays"
                  value={bookingDays}
                  readOnly
                  className={`${readOnlyClass} font-bold text-[#0F3D3A]`}
                />
              </Field>

              <Field label="Going location *" htmlFor="location">
                <input
                  id="location"
                  name="location"
                  type="text"
                  value={form.location}
                  onChange={updateField}
                  placeholder="e.g. Mumbai to Satara"
                  required
                  className={inputClass}
                />
              </Field>
            </Section>

            <Section
              icon={UserRound}
              title="Customer details"
              subtitle="Who is renting the car"
            >
              <Field label="Customer name *" htmlFor="customerName">
                <CustomerCombo
                  value={form.customerName}
                  onChange={handleNameChange}
                  onPick={pickCustomer}
                  customers={customers}
                  inputClass={inputClass}
                />
              </Field>

              <Field
                label="Mobile number *"
                htmlFor="customerMobile"
                hint={
                  mobileFromList
                    ? "Filled from the saved customer. You can edit it."
                    : "10-digit number. Filled automatically for saved customers."
                }
              >
                <div className="relative">
                  <Phone
                    size={16}
                    className="pointer-events-none absolute left-4 top-1/2 mt-1 -translate-y-1/2 text-[#0F3D3A]/60"
                  />
                  <input
                    id="customerMobile"
                    name="customerMobile"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    value={form.customerMobile}
                    onChange={handleMobileChange}
                    placeholder="e.g. 9876543210"
                    maxLength={10}
                    required
                    className={`${inputClass} pl-11`}
                  />
                </div>
              </Field>

              <Field label="Booking from *" htmlFor="bookingFrom">
                <select
                  id="bookingFrom"
                  name="bookingFrom"
                  value={form.bookingFrom}
                  onChange={updateField}
                  required
                  disabled={loadingUsers}
                  className={inputClass}
                >
                  <option value="">
                    {loadingUsers ? "Loading users..." : "Select user"}
                  </option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name}
                    </option>
                  ))}
                </select>
              </Field>

              <Field
                label="Upload ID proof (optional – JPG, PNG, PDF)"
                htmlFor="idProof"
              >
                <label
                  htmlFor="idProof"
                  className="mt-2 flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed border-[#0F3D3A]/30 bg-[#E8F1EE]/60 px-4 py-3 transition hover:border-[#0F3D3A] hover:bg-[#F6D54A]/20"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0F3D3A] text-[#F6D54A]">
                    <Upload size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {idProof ? idProof.name : "Choose ID proof file"}
                    </p>
                    <p className="text-xs text-[#13211F]/55">Maximum file size: 5 MB</p>
                  </div>
                </label>
                <input
                  id="idProof"
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </Field>
            </Section>

            <Section
              icon={IndianRupee}
              title="Rental charges"
              subtitle="Rate and payment received"
            >
              <Field
                label="Rent per day (₹) *"
                htmlFor="rentPerDay"
                hint={
                  rentFromList
                    ? "Filled from this customer's last booking. You can change it."
                    : undefined
                }
              >
                <input
                  id="rentPerDay"
                  name="rentPerDay"
                  type="number"
                  min="1"
                  step="any"
                  inputMode="decimal"
                  value={form.rentPerDay}
                  onChange={handleRentChange}
                  placeholder="e.g. 2000"
                  required
                  className={inputClass}
                />
              </Field>

              <Field label="Received amount (₹) *" htmlFor="receivedAmount">
                <input
                  id="receivedAmount"
                  name="receivedAmount"
                  type="number"
                  min="0"
                  max={totalAmount}
                  step="0.01"
                  value={form.receivedAmount}
                  onChange={updateField}
                  placeholder="Enter received amount"
                  required
                  className={inputClass}
                />
              </Field>
            </Section>
          </div>

          {/* Right: live summary */}
          <aside className="space-y-4 lg:sticky lg:top-6">
            <div className="rounded-3xl bg-[#0F3D3A] p-6 text-white shadow-[0_10px_30px_-12px_rgba(15,61,58,.5)]">
              <p className="text-sm text-white/70">Booking summary</p>
              <p className="mt-1 text-4xl font-extrabold tracking-tight text-[#F6D54A]">
                {formatINR(totalAmount)}
              </p>
              <p className="text-xs text-white/55">Total rent</p>

              <div className="mt-5 divide-y divide-white/10 border-t border-white/10">
                <SummaryRow label="Booking days" value={bookingDays} valueClass="text-[#F6D54A]" />
                <SummaryRow label="Rate per day" value={formatINR(rentPerDay)} />
                <SummaryRow label="Received" value={formatINR(receivedAmount)} />
                <SummaryRow
                  label="Pending"
                  value={formatINR(pendingAmount)}
                  valueClass={pendingAmount > 0 ? "text-[#FF8A66]" : "text-emerald-300"}
                />
                <SummaryRow
                  label="Security deposit"
                  value={formatINR(SECURITY_DEPOSIT)}
                  valueClass="text-white/80"
                />
              </div>

              <p className="mt-3 text-xs text-white/55">
                Pending = total rent − received amount. The security deposit is
                recorded separately.
              </p>
            </div>

            {error && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-[#E4572E]/30 bg-[#E4572E]/10 p-3 text-sm text-[#9C3418]"
              >
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                {error}
              </p>
            )}

            {success && (
              <p
                role="status"
                className="flex items-start gap-2 rounded-2xl border border-[#0F3D3A]/30 bg-[#0F3D3A]/10 p-3 text-sm text-[#0F3D3A]"
              >
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                {success}
              </p>
            )}

            <button
              type="submit"
              disabled={saving || loadingUsers}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#F6D54A] px-8 py-4 font-extrabold text-[#13211F] shadow-[0_6px_0_0_#B89B1F] transition hover:brightness-95 active:translate-y-1 active:shadow-[0_2px_0_0_#B89B1F] focus-visible:outline-4 focus-visible:outline-[#0F3D3A] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <IndianRupee size={18} />
              )}
              {saving ? "Saving booking..." : "Save booking"}
            </button>

            <button
              type="button"
              onClick={() => navigate("/admin/dashboard")}
              className="w-full rounded-2xl bg-white px-8 py-3 font-semibold text-[#0F3D3A] transition hover:bg-[#d6e6e1]"
            >
              Cancel
            </button>
          </aside>
        </form>
      </div>
    </div>
  );
}