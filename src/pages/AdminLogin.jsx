import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CarFront,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  UserRound,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { callAppsScript } from "../services/appsScript";

/* Theme: pine + sea-glass + taxi-plate yellow
   pine #0F3D3A · deep #0A2B29 · glass #E8F1EE · plate #F6D54A · ink #13211F · coral #E4572E */

const FONTS = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&family=Barlow+Condensed:wght@600;700&display=swap');
.ac-display{font-family:'Bricolage Grotesque',ui-sans-serif,system-ui,sans-serif}
.ac-plate{font-family:'Barlow Condensed','Arial Narrow',sans-serif}
@keyframes ac-road{to{background-position-x:-40px}}
@keyframes ac-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
@keyframes ac-wheel{to{transform:rotate(360deg)}}
@keyframes ac-drive{0%{transform:translateX(-30px)}100%{transform:translateX(30px)}}
@keyframes ac-plate-in{0%{transform:perspective(600px) rotateX(-70deg);opacity:0}100%{transform:perspective(600px) rotateX(0);opacity:1}}
@media (prefers-reduced-motion: reduce){.ac-anim,.ac-anim *{animation:none!important}}
`;

function LoadingOverlay({ text }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#E8F1EE]/90 backdrop-blur-md"
    >
      <div className="relative h-24 w-72 overflow-hidden">
        <div
          className="ac-anim absolute inset-x-0 bottom-4 flex justify-center"
          style={{ animation: "ac-drive 1.4s ease-in-out infinite alternate" }}
        >
          <svg
            viewBox="0 0 100 40"
            className="ac-anim w-28 overflow-visible"
            style={{ animation: "ac-bob .5s ease-in-out infinite" }}
            aria-hidden="true"
          >
            <path
              d="M4 28V21Q4 18 8 17L24 14Q30 6 42 6H62Q72 7 78 14L92 17Q97 18 97 22V28Q97 30 95 30H6Q4 30 4 28Z"
              fill="#F6D54A"
            />
            <path d="M28 14Q33 9 42 9H49V14ZM53 9H62Q68 10 72 14H53Z" fill="#0F3D3A" />
            <rect x="4" y="19" width="4" height="4" rx="1" fill="#E4572E" />
            <rect x="91" y="19" width="6" height="4" rx="1" fill="#fff" />
            {[24, 76].map((cx) => (
              <g key={cx}>
                <circle cx={cx} cy="30" r="7.5" fill="#13211F" />
                <g
                  style={{
                    transformBox: "fill-box",
                    transformOrigin: "center",
                    animation: "ac-wheel .4s linear infinite",
                  }}
                >
                  <circle cx={cx} cy="30" r="4.5" fill="#E8F1EE" />
                  <path
                    d={`M${cx} 26V34M${cx - 4} 30H${cx + 4}`}
                    stroke="#13211F"
                    strokeWidth="1.2"
                  />
                </g>
              </g>
            ))}
          </svg>
        </div>
        <div className="absolute inset-x-0 bottom-3 h-[3px] rounded bg-[#0F3D3A]/20" />
        <div
          className="ac-anim absolute inset-x-0 bottom-0 h-[3px]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg,#0F3D3A 0 20px,transparent 20px 40px)",
            animation: "ac-road .5s linear infinite",
          }}
        />
      </div>
      <p className="ac-display mt-6 text-xl font-semibold text-[#0F3D3A]">{text}</p>
      <p className="mt-1 text-sm text-[#13211F]/60">This only takes a moment.</p>
    </div>
  );
}

function InputField({ label, icon: Icon, right, ...props }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold text-[#13211F]">
        {label}
      </label>
      <div className="relative">
        <Icon
          size={18}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#0F3D3A]/60"
        />
        <input
          {...props}
          className="w-full rounded-2xl border-2 border-transparent bg-[#E8F1EE] py-3.5 pl-11 pr-11 text-[#13211F] placeholder:text-[#13211F]/40 outline-none transition focus:border-[#0F3D3A] focus:bg-white"
        />
        {right}
      </div>
    </div>
  );
}

function NumberPlate() {
  return (
    <div
      className="ac-anim ac-plate inline-flex items-stretch overflow-hidden rounded-xl border-[3px] border-[#13211F] bg-[#F6D54A] text-[#13211F] shadow-[0_18px_0_-8px_rgba(0,0,0,.25)]"
      style={{ animation: "ac-plate-in .9s cubic-bezier(.2,.8,.2,1) both" }}
      aria-hidden="true"
    >
      <div className="flex w-10 flex-col items-center justify-center gap-1 bg-[#0F3D3A] text-[10px] font-bold text-white">
        <span className="h-4 w-4 rounded-full border-2 border-white/80" />
        IND
      </div>
      <div className="px-5 py-2 text-5xl font-bold leading-none tracking-[.12em]">
        MH 05
        <div className="mt-1 text-xl tracking-[.3em]">ADMIN</div>
      </div>
    </div>
  );
}

export default function AdminLogin() {
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (isRegister && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      if (isRegister) {
        const result = await callAppsScript("register", {
          name,
          email,
          password,
        });

        if (!result.success) {
          setError(result.message || "Registration failed.");
          setLoading(false);
          return;
        }

        setSuccess(result.message || "Registration successful! Please log in.");

        setIsRegister(false);
        setName("");
        setPassword("");
        setConfirmPassword("");
        setLoading(false);
      } else {
        const result = await callAppsScript("login", {
          email,
          password,
        });

        if (!result.success) {
          setError(result.message || "Invalid email or password.");
          setLoading(false);
          return;
        }

        // Authentication and role verification must be enforced
        // server-side before this dashboard is used in production.
        sessionStorage.setItem("adminUser", JSON.stringify(result.user));
        // The loader stays on screen until the dashboard replaces this page.
        navigate("/admin/dashboard", {
          state: { user: result.user },
        });
      }
    } catch (err) {
      console.error("Registration/Login Error:", err);
      console.error("Error stack:", err.stack);

      setError(err?.message || "Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  function switchMode() {
    setIsRegister((previous) => !previous);
    setName("");
    setPassword("");
    setConfirmPassword("");
    setError("");
    setSuccess("");
  }

  const eyeButton = (
    <button
      type="button"
      onClick={() => setShowPassword((v) => !v)}
      aria-label={showPassword ? "Hide password" : "Show password"}
      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#0F3D3A]/60 transition hover:text-[#0F3D3A] focus-visible:outline-2 focus-visible:outline-[#0F3D3A]"
    >
      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
  );

  return (
    <div className="ac-display relative flex min-h-screen items-center justify-center bg-[#E8F1EE] px-4 py-10 text-[#13211F]">
      <style>{FONTS}</style>

      {loading && (
        <LoadingOverlay
          text={isRegister ? "Creating your account..." : "Signing you in..."}
        />
      )}

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[2.25rem] bg-white shadow-[0_30px_80px_-20px_rgba(15,61,58,.45)] lg:grid-cols-[1.05fr_1fr]">
        {/* Brand panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-[#0F3D3A] p-10 text-white lg:flex">
          {/* road lines */}
          <div
            className="ac-anim pointer-events-none absolute inset-x-0 bottom-24 h-1 opacity-40"
            style={{
              backgroundImage:
                "repeating-linear-gradient(90deg,#F6D54A 0 24px,transparent 24px 48px)",
              animation: "ac-road 1.2s linear infinite",
            }}
          />
          <div className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-[#0A2B29]" />

          <div className="relative flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F6D54A] text-[#13211F]">
              <CarFront size={22} />
            </div>
            <p className="text-lg font-semibold">Swamiccha Car Rental</p>
          </div>

          <div className="relative">
            <NumberPlate />
            <h2 className="mt-10 text-4xl font-extrabold leading-[1.1] tracking-tight">
              Every booking, payment and ID proof, in one place.
            </h2>
            <p className="mt-4 max-w-sm text-white/70">
              Check today's trips, confirm payments and review customer
              documents from your admin panel.
            </p>
          </div>

          <div className="relative flex items-center gap-2 text-sm text-white/70">
            <ShieldCheck size={18} className="text-[#F6D54A]" />
            Admin access only
          </div>
        </div>

        {/* Form panel */}
        <div className="p-6 sm:p-12">
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-[#0F3D3A] text-[#F6D54A] lg:hidden">
            <CarFront size={26} />
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-[#0F3D3A]">
            {isRegister ? "Create account" : "Welcome back"}
          </h1>
          <p className="mt-2 text-sm text-[#13211F]/60">
            {isRegister
              ? "Register to start managing bookings."
              : "Sign in to open your admin dashboard."}
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {isRegister && (
              <InputField
                label="Full name"
                icon={UserRound}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                autoComplete="name"
                required
              />
            )}

            <InputField
              label="Email address"
              icon={Mail}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />

            <InputField
              label="Password"
              icon={Lock}
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              autoComplete={isRegister ? "new-password" : "current-password"}
              minLength={8}
              required
              right={eyeButton}
            />

            {isRegister && (
              <InputField
                label="Confirm password"
                icon={Lock}
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                autoComplete="new-password"
                minLength={8}
                required
              />
            )}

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
              disabled={loading}
              className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0F3D3A] py-4 font-bold text-white shadow-[0_6px_0_0_#0A2B29] transition active:translate-y-1 active:shadow-[0_2px_0_0_#0A2B29] hover:bg-[#145049] focus-visible:outline-4 focus-visible:outline-[#F6D54A] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && <Loader2 size={18} className="animate-spin" />}
              {loading ? "Please wait..." : isRegister ? "Create account" : "Sign in"}
            </button>
          </form>

          {/* Register link hidden. Uncomment to re-enable registration.
          <p className="mt-6 text-center text-sm text-[#13211F]/60">
            {isRegister ? "Already have an account? " : "Don't have an account? "}
            <button
              type="button"
              onClick={switchMode}
              className="font-bold text-[#0F3D3A] underline underline-offset-4"
            >
              {isRegister ? "Sign in" : "Register"}
            </button>
          </p>
          */}

          <button
            type="button"
            onClick={() => navigate("/")}
            className="mx-auto mt-6 flex items-center gap-2 text-sm font-medium text-[#13211F]/60 transition hover:text-[#0F3D3A]"
          >
            <ArrowLeft size={16} />
            Back to website
          </button>
        </div>
      </div>
    </div>
  );
}