/**
 * The illustrated room on the landing page. To use a photo instead, return
 * <img src="/hero.jpg" alt="" className={`${className} object-cover`} /> with the file in public/.
 */
export function HeroScene({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" className={className}>
      <defs>
        <linearGradient id="wall" x1="0" x2="1">
          <stop offset="0" stopColor="#6d6233" />
          <stop offset=".45" stopColor="#b9a968" />
          <stop offset="1" stopColor="#7d713f" />
        </linearGradient>
        <pattern id="weave" width="14" height="900" patternUnits="userSpaceOnUse">
          <path d="M3 0v900" stroke="#fff3c0" strokeOpacity=".1" strokeWidth="2" />
          <path d="M9 0v900" stroke="#3b3414" strokeOpacity=".1" />
        </pattern>
        <radialGradient id="glow">
          <stop offset="0" stopColor="#ffe9a8" stopOpacity=".75" />
          <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="shade" y1="0" y2="1" x2="0">
          <stop offset="0" stopColor="#a8563a" />
          <stop offset="1" stopColor="#f0a766" />
        </linearGradient>
        <linearGradient id="sea" y1="0" y2="1" x2="0">
          <stop offset="0" stopColor="#3d6a78" />
          <stop offset="1" stopColor="#0e2733" />
        </linearGradient>
        <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f0cf78" />
          <stop offset=".5" stopColor="#a5741f" />
          <stop offset="1" stopColor="#e2b955" />
        </linearGradient>
        <linearGradient id="wood" y1="0" y2="1" x2="0">
          <stop offset="0" stopColor="#8a4424" />
          <stop offset="1" stopColor="#4d2111" />
        </linearGradient>
      </defs>

      <path fill="url(#wall)" d="M0 0h1600v900H0z" />
      <path fill="url(#weave)" d="M0 0h1600v900H0z" />
      <path fill="#d9cfa9" d="M0 742h1600v62H0z" />
      <path fill="#a89c70" d="M0 742h1600v5H0zM0 796h1600v8H0z" />
      <path fill="#8b7c63" d="M0 804h1600v96H0z" />

      {/* Shark painting */}
      <path fill="#2c2610" opacity=".35" d="M545 132h560v340H545z" />
      <path fill="url(#gold)" d="M520 110h560v340H520z" />
      <path fill="#5d3f10" d="M542 132h516v296H542z" />
      <path fill="url(#sea)" d="M550 140h500v280H550z" />
      <path fill="#fff" opacity=".07" d="M640 140h60l-90 280h-60zM800 140h90l-60 280h-90z" />
      <path
        fill="#c3d0d2"
        d="M622 292c70-52 158-62 236-38l26-56c8 20 12 44 10 66 32 12 58 26 84 32l44-42c-6 26-8 44-4 60 4 14 10 26 20 38-24-4-46-12-64-28-50 22-118 34-178 30l-44 44c-4-16-4-32 0-48-52-8-98-28-130-58z"
      />
      <path fill="#f1ede2" d="M626 296c60 20 130 32 190 30 60-2 110-10 150-18-50 20-116 32-172 28-64-4-124-18-168-40z" />
      <circle cx="678" cy="278" r="6" fill="#171512" />
      <path stroke="#4c6167" strokeWidth="4" fill="none" d="M742 272c-8 14-8 28 0 42M758 268c-8 16-8 32 0 48M774 266c-8 16-8 34 0 50" />

      {/* Floor lamp */}
      <circle cx="285" cy="360" r="330" fill="url(#glow)" />
      <path fill="#2c2610" opacity=".3" d="M200 250h200l44 184H170z" />
      <path fill="url(#shade)" d="M190 230h190l44 190H146z" />
      <path fill="#6b4a1c" d="M188 226h194v9H188zM144 414h282v10H144z" />
      <path fill="url(#gold)" d="M279 424h12v410h-12z" />
      <path fill="#4f3510" d="M222 850c0-14 28-22 63-22s63 8 63 22z" />

      {/* Desk */}
      <path fill="url(#wood)" d="M940 590h530v22H940zM958 612h494v60H958z" />
      <path fill="#3a180b" d="M966 672h22l-8 190h-10zM1422 672h22l-4 190h-10z" />
      <path fill="none" stroke="#2f1308" strokeWidth="3" d="M975 620h225v44H975zM1210 620h225v44h-225z" />
      <circle cx="1087" cy="642" r="6" fill="#e2b955" />
      <circle cx="1322" cy="642" r="6" fill="#e2b955" />

      {/* Books with headphones */}
      <path fill="#a8281c" d="M985 560h210v30H985z" />
      <path fill="#f4ecd6" d="M1000 534h186v26h-186z" />
      <path fill="#1e3f3a" d="M992 506h196v28H992z" />
      <path fill="#e2b955" d="M1010 516h60v4h-60zM1010 572h80v4h-80z" />
      <path fill="none" stroke="#171512" strokeWidth="13" strokeLinecap="round" d="M1030 480c0-96 120-96 120 0" />
      <rect x="1012" y="454" width="32" height="54" rx="14" fill="#171512" />
      <rect x="1136" y="454" width="32" height="54" rx="14" fill="#171512" />

      {/* Table lamp */}
      <circle cx="1355" cy="430" r="190" fill="url(#glow)" />
      <path fill="#f3e3b8" d="M1290 345h130v120h-130z" />
      <path fill="#8a7a4c" d="M1330 465h50v112h-50z" />
      <path fill="#5c4f2b" d="M1342 465h5v112h-5zM1362 465h5v112h-5zM1312 577h86v13h-86z" />

      {/* Pencils */}
      <path fill="#d0432f" d="M1236 500l9-2 10 60-9 2z" />
      <path fill="#e2b955" d="M1258 494h9v66h-9z" />
      <path fill="#2b3f2c" d="M1228 538h50v52h-50z" />
    </svg>
  )
}
