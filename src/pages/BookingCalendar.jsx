import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pencil,
  ShieldCheck,
  X,
} from "lucide-react";

/* Light theme, matches AdminDashboard / FinanceDashboard.
   Uses the .ad-num font class that AdminDashboard defines. */

const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");

const focusRing =
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#D7F25C]/70";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const parseDate = (value) => {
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

const dateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;

function Info({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-[#0B1F1D]/50">{label}</dt>
      <dd className="truncate text-sm font-semibold">{children}</dd>
    </div>
  );
}

export default function BookingCalendar({ bookings = [], onEdit }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedBooking, setSelectedBooking] = useState(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const monthName = currentDate.toLocaleString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const calendarDays = useMemo(() => {
    const list = Array.isArray(bookings) ? bookings : [];
    return Array.from({ length: totalDays }, (_, i) => {
      const date = new Date(year, month, i + 1);
      const dayBookings = list.filter((b) => {
        const pickup = parseDate(b.pickup);
        const returnDate = parseDate(b.returnDate);
        return pickup && returnDate && date >= pickup && date <= returnDate;
      });
      return { date, key: dateKey(date), bookings: dayBookings };
    });
  }, [bookings, year, month, totalDays]);

  const todayKey = dateKey(new Date());
  const sel = selectedBooking;
  const selCompleted = sel && Number(sel.pending) === 0 && sel.depositReturned;

  return (
    <div className="mt-6">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="ad-num text-lg font-bold sm:text-xl">{monthName}</h3>
        <div className="flex gap-2">
          <button
            onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
            aria-label="Previous month"
            className={`rounded-full bg-[#F2F4F1] p-2.5 text-[#0F3D3A] hover:bg-[#E3EAE6] ${focusRing}`}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={() => setCurrentDate(new Date())}
            className={`rounded-full bg-[#F2F4F1] px-4 text-sm font-semibold text-[#0F3D3A] hover:bg-[#E3EAE6] ${focusRing}`}
          >
            Today
          </button>
          <button
            onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
            aria-label="Next month"
            className={`rounded-full bg-[#F2F4F1] p-2.5 text-[#0F3D3A] hover:bg-[#E3EAE6] ${focusRing}`}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="mb-4 flex flex-wrap gap-4 text-xs font-medium text-[#0B1F1D]/60">
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-[#D9F2E6] ring-1 ring-[#0F3D3A]/15" /> Booked
        </span>
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-[#0F3D3A]" /> Today
        </span>
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-[#F2F4F1] ring-1 ring-[#0F3D3A]/15" /> Available
        </span>
      </div>

      {/* Grid */}
      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <div className="grid min-w-[560px] grid-cols-7 gap-1.5 sm:gap-2">
          {WEEKDAYS.map((d) => (
            <div key={d} className="py-2 text-center text-xs font-bold text-[#0B1F1D]/50">
              {d}
            </div>
          ))}

          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`empty-${i}`} />
          ))}

          {calendarDays.map((day) => {
            const isToday = day.key === todayKey;
            const isBooked = day.bookings.length > 0;

            return (
              <div
                key={day.key}
                className={`min-h-24 overflow-hidden rounded-2xl p-1.5 sm:min-h-28 sm:p-2 ${
                  isBooked ? "bg-[#D9F2E6]" : "bg-[#F2F4F1]"
                } ${isToday ? "ring-2 ring-[#0F3D3A]" : ""}`}
              >
                <div
                  className={`ad-num mb-1.5 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                    isToday
                      ? "bg-[#0F3D3A] text-white"
                      : isBooked
                      ? "bg-[#D7F25C] text-[#0B1F1D]"
                      : "text-[#0B1F1D]/60"
                  }`}
                >
                  {day.date.getDate()}
                </div>

                <div className="space-y-1">
                  {day.bookings.slice(0, 2).map((b, index) => (
                    <button
                      key={`${b.id}-${index}`}
                      type="button"
                      onClick={() => setSelectedBooking(b)}
                      title={`${b.customer} - ${b.location || ""}`}
                      className={`w-full truncate rounded-md px-1.5 py-1 text-left text-[10px] font-semibold text-white transition ${
                        sel?.id === b.id ? "bg-[#0B1F1D]" : "bg-[#0F3D3A] hover:bg-[#145049]"
                      }`}
                    >
                      {b.customer}
                    </button>
                  ))}

                  {day.bookings.length > 2 && (
                    <p className="text-[10px] font-semibold text-[#0B1F1D]/60">
                      +{day.bookings.length - 2} more
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Details */}
      {sel && (
        <div className="mt-5 rounded-3xl bg-[#F2F4F1] p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="ad-num flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0F3D3A] text-base font-bold uppercase text-[#D7F25C]">
                {String(sel.customer || "?").charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="truncate font-bold">{sel.customer}</p>
                <p className="truncate font-mono text-xs text-[#0F3D3A]/70">{sel.id}</p>
              </div>
            </div>
            <button
              onClick={() => setSelectedBooking(null)}
              aria-label="Close details"
              className={`rounded-full bg-white p-1.5 text-[#0F3D3A] ${focusRing}`}
            >
              <X size={16} />
            </button>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Info label="Pickup">{sel.pickup}</Info>
            <Info label="Return">{sel.returnDate}</Info>
            <Info label="Location">
              <span className="inline-flex items-center gap-1">
                <MapPin size={12} className="shrink-0" /> {sel.location || "—"}
              </span>
            </Info>
            <Info label="Total">{inr(sel.total)}</Info>
            <Info label="Received">{inr(sel.received)}</Info>
            <Info label="Pending">{inr(sel.pending)}</Info>
          </dl>

          {onEdit && (
            <div className="mt-4">
              {selCompleted ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#D9F2E6] px-3 py-1.5 text-xs font-bold text-[#0F3D3A]">
                  <ShieldCheck size={13} /> Completed
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onEdit(sel)}
                  className={`inline-flex items-center gap-1.5 rounded-full bg-[#0F3D3A] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#145049] ${focusRing}`}
                >
                  <Pencil size={14} /> Update payment
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}