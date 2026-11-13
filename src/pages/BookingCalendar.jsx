import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
} from "lucide-react";

export default function BookingCalendar({ bookings }) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const [selectedBooking, setSelectedBooking] = useState(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();

  const months = [
    "January", "February", "March", "April",
    "May", "June", "July", "August",
    "September", "October", "November", "December"
  ];

  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const getDateKey = (date) => {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  };

  const parseDate = (value) => {
    if (!value) return null;

    // Supports YYYY-MM-DD and DD/MM/YYYY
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

    return Number.isNaN(date.getTime()) ? null : date;
  };

  const calendarDays = useMemo(() => {
    return Array.from({ length: totalDays }, (_, i) => {
      const date = new Date(year, month, i + 1);
      const dateKey = getDateKey(date);

      const dayBookings = bookings.filter((booking) => {
        const pickup = parseDate(booking.pickup);
        const returnDate = parseDate(booking.returnDate);

        if (!pickup || !returnDate) return false;

        return date >= new Date(
          pickup.getFullYear(),
          pickup.getMonth(),
          pickup.getDate()
        ) && date <= new Date(
          returnDate.getFullYear(),
          returnDate.getMonth(),
          returnDate.getDate()
        );
      });

      return {
        date,
        dateKey,
        bookings: dayBookings,
      };
    });
  }, [bookings, year, month, totalDays]);

  const previousMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  return (
    <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-4 sm:p-6">

      {/* Calendar Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

        <div>
          <h3 className="flex items-center gap-2 text-2xl font-bold">
            <CalendarDays className="text-amber-300" size={22} />
            {months[month]} {year}
          </h3>
          <p className="mt-1 text-sm text-zinc-400">
            View your vehicle booking schedule
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={previousMonth}
            className="rounded-xl border border-white/10 p-3 hover:bg-white/10"
          >
            <ChevronLeft size={20} />
          </button>

          <button
            onClick={() => setCurrentDate(new Date())}
            className="rounded-xl border border-white/10 px-4 text-sm hover:bg-white/10"
          >
            Today
          </button>

          <button
            onClick={nextMonth}
            className="rounded-xl border border-white/10 p-3 hover:bg-white/10"
          >
            <ChevronRight size={20} />
          </button>
        </div>

      </div>

      {/* Legend */}
      <div className="mb-5 flex flex-wrap gap-5 text-sm">

        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-amber-400" />
          <span className="text-zinc-400">Booked</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-emerald-400" />
          <span className="text-zinc-400">Today</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-white/10" />
          <span className="text-zinc-400">Available</span>
        </div>

      </div>

      {/* Weekdays */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">

        {weekdays.map((day) => (
          <div
            key={day}
            className="py-3 text-center text-sm font-semibold text-zinc-400"
          >
            {day}
          </div>
        ))}

        {/* Empty spaces */}
        {Array.from({ length: firstDay }).map((_, i) => (
          <div key={`empty-${i}`} />
        ))}

        {/* Calendar dates */}
        {calendarDays.map((day) => {
          const isToday =
            getDateKey(new Date()) === day.dateKey;

          const isBooked = day.bookings.length > 0;

          return (
            <div
              key={day.dateKey}
              className={`min-h-20 overflow-hidden rounded-xl border p-1.5 transition hover:border-amber-300/40 sm:min-h-28 sm:p-2 ${
                isBooked
                  ? "border-amber-400/40 bg-amber-400/10"
                  : "border-white/10 bg-white/[0.03]"
              } ${
                isToday ? "ring-2 ring-emerald-400" : ""
              }`}
            >

              <div className={`mb-2 flex h-7 w-7 items-center justify-center rounded-lg text-sm font-semibold ${
                isBooked
                  ? "bg-amber-400 text-black"
                  : isToday
                    ? "bg-emerald-400 text-black"
                    : "text-zinc-300"
              }`}>
                {day.date.getDate()}
              </div>

              <div className="space-y-1">

                {day.bookings.slice(0, 2).map((booking, index) => (
                  <button
                    key={`${booking.id}-${index}`}
                    onClick={() => setSelectedBooking(booking)}
                    title={`${booking.customer} - ${booking.location || ""}`}
                    className="w-full truncate rounded-md bg-amber-400/20 px-1.5 py-1 text-left text-[10px] font-semibold text-amber-200 hover:bg-amber-400/40"
                  >
                    {booking.customer}
                  </button>
                ))}

                {day.bookings.length > 2 && (
                  <p className="text-[10px] text-zinc-400">
                    +{day.bookings.length - 2} more
                  </p>
                )}

              </div>

            </div>
          );
        })}

      </div>

      {/* Booking Details */}
      {selectedBooking && (
        <div className="mt-6 rounded-2xl border border-amber-400/30 bg-amber-400/5 p-5">

          <div className="flex items-center justify-between">
            <h4 className="text-lg font-semibold text-amber-300">
              Booking Details
            </h4>

            <button
              onClick={() => setSelectedBooking(null)}
              className="text-sm text-zinc-400 hover:text-white"
            >
              Close
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 md:grid-cols-3">

            <div>
              <p className="text-xs text-zinc-500">Booking ID</p>
              <p className="mt-1">{selectedBooking.id}</p>
            </div>

            <div>
              <p className="text-xs text-zinc-500">Customer</p>
              <p className="mt-1">{selectedBooking.customer}</p>
            </div>

            <div>
              <p className="text-xs text-zinc-500">Pickup</p>
              <p className="mt-1">{selectedBooking.pickup}</p>
            </div>

            <div>
              <p className="text-xs text-zinc-500">Return</p>
              <p className="mt-1">{selectedBooking.returnDate}</p>
            </div>

            <div>
              <p className="text-xs text-zinc-500">Location</p>
              <p className="mt-1">{selectedBooking.location}</p>
            </div>

            <div>
              <p className="text-xs text-zinc-500">Total Amount</p>
              <p className="mt-1 text-amber-300">
                ₹{Number(selectedBooking.total || 0).toLocaleString("en-IN")}
              </p>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}