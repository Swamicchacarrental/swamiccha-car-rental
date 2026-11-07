import { motion } from "framer-motion";

function Loader() {
  return (
    <motion.div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1 }}
    >
      <motion.h1
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1 }}
        className="text-5xl font-bold tracking-[8px] text-white"
      >
        SWAMICCHA
      </motion.h1>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: .5 }}
        className="mt-4 text-yellow-400 tracking-[4px]"
      >
        CAR RENTAL
      </motion.p>

      <div className="relative mt-12 h-14 w-72">
        {/* Car drives left to right */}
        <motion.svg
          viewBox="0 0 100 40"
          className="absolute bottom-2 left-0 w-14"
          initial={{ x: 0 }}
          animate={{ x: 232 }}
          transition={{ duration: 2, ease: "easeInOut" }}
        >
          <path
            d="M4 28V21Q4 18 8 17L24 14Q30 6 42 6H62Q72 7 78 14L92 17Q97 18 97 22V28Q97 30 95 30H6Q4 30 4 28Z"
            fill="#d5d8e0"
          />
          <path d="M28 14Q33 9 42 9H49V14ZM53 9H62Q68 10 72 14H53Z" fill="#1c2233" />
          <rect x="91" y="19" width="6" height="4" rx="1" fill="#facc15" />
          {[24, 76].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="30" r="7.5" fill="#0b0b0b" />
              <motion.g
                style={{ transformBox: "fill-box", transformOrigin: "center" }}
                animate={{ rotate: 360 }}
                transition={{ duration: 0.4, ease: "linear", repeat: Infinity }}
              >
                <circle cx={cx} cy="30" r="4.5" fill="#9aa0ad" />
                <path d={`M${cx} 26V34M${cx - 4} 30H${cx + 4}`} stroke="#0b0b0b" strokeWidth="1.2" />
              </motion.g>
            </g>
          ))}
        </motion.svg>

        {/* Road with moving lane dashes */}
        <div className="absolute bottom-0 left-0 h-1 w-full rounded bg-white/10" />
        <motion.div
          className="absolute bottom-[-8px] left-0 h-[2px] w-full opacity-70"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg,#eab308 0 14px,transparent 14px 28px)",
          }}
          animate={{ backgroundPositionX: ["0px", "-28px"] }}
          transition={{ duration: 0.35, ease: "linear", repeat: Infinity }}
        />
      </div>
    </motion.div>
  );
}

export default Loader;