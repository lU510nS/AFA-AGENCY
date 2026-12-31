import React, { useId } from "react";
// Replaceable local vector placeholders. No remote assets.
export function Art({ variant = 0, hero = false }) {
  const id = "art" + useId().replace(/[^A-Za-z0-9]/g, "");
  const [sky, light, back, mid, front] = [
    ["#e9ac61", "#ffedbf", "#db9358", "#995f43", "#184a3e"],
    ["#8eb4a5", "#f9e5b2", "#9fa888", "#567d70", "#16473b"],
    ["#8e989f", "#f7d7ad", "#bd9070", "#886b66", "#273d46"],
  ][variant % 3];
  const url = (s) => "url(#" + id + s + ")";
  const tower = (x, y, k) => (
    <g
      transform={"translate(" + x + " " + y + ") scale(" + k + ")"}
      fill="#fff1cd"
    >
      <path d="M-12 280V110L-17 99H-10V65L-14 56H-7V33L0 4L7 33V56H14L10 65V99H17L12 110V280" />
      <path
        fill="#bf8a53"
        d="M0 4L7 33V56H14L10 65V99H17L12 110V280H3V109L6 100H3V65L6 56H2Z"
      />
      <path
        stroke="#704f38"
        strokeWidth="3"
        d="M-17 99H17M-14 56H14M0 4V-6M-4 76V86"
      />
      <circle cy="-7" r="3" fill="#e6b15c" />
    </g>
  );
  return (
    <svg
      aria-hidden="true"
      className={hero ? "heroArt" : "scenery"}
      viewBox={hero ? "0 0 640 490" : "75 143 490 250"}
      preserveAspectRatio={hero ? "xMidYMax meet" : "xMidYMid slice"}
    >
      <defs>
        <linearGradient id={id + "sky"} x2="0" y2="1">
          <stop stopColor={sky} />
          <stop offset=".64" stopColor={light} />
        </linearGradient>
        <clipPath id={id + "arch"}>
          <path
            d={
              hero
                ? "M95 490V261Q95 125 245 76Q300 56 320 30Q340 56 395 76Q545 125 545 261V490Z"
                : "M0 0H640V490H0Z"
            }
          />
        </clipPath>
        <pattern
          id={id + "arc"}
          width="32"
          height="58"
          patternUnits="userSpaceOnUse"
        >
          <path fill="#ffe5b1" d="M0 0H32V58H29V21Q16 -3 3 21V58H0Z" />
          <path
            stroke="#a97c52"
            strokeWidth="2"
            fill="none"
            d="M4 58V22Q16 1 28 22V58"
          />
        </pattern>
        <pattern
          id={id + "trim"}
          width="16"
          height="12"
          patternUnits="userSpaceOnUse"
        >
          <path stroke="#896437" fill="none" d="M1 6L8 1L15 6L8 11Z" />
        </pattern>
        <filter id={id + "grain"}>
          <feTurbulence
            baseFrequency=".6"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      {hero && (
        <g stroke="#d7b878" fill="none">
          <path d="M80 490V260Q80 115 240 62Q300 40 320 10Q340 40 400 62Q560 115 560 260V490" />
          {[
            [-2, 1],
            [2, 1],
          ].map(([s], i) => (
            <g
              key={i}
              transform={
                "translate(" + (320 + s * 127) + " " + (105 + 115 * i) + ")"
              }
            >
              <path
                fill="#ffe4a2"
                d="M0 -16Q1 0 11 0Q1 0 0 16Q-1 0 -11 0Q-1 0 0 -16"
              />
            </g>
          ))}
        </g>
      )}
      <g clipPath={url("arch")}>
        <path fill={url("sky")} d="M0 0H640V490H0Z" />
        <circle cx="374" cy="187" r="75" fill="#fff4cd" />
        {[92, 111, 132].map((r) => (
          <circle
            key={r}
            cx="374"
            cy="187"
            r={r}
            fill="none"
            stroke="#fff5d7"
            opacity=".55"
          />
        ))}
        <path
          fill={back}
          opacity=".58"
          d="M0 235L107 189L158 217L188 207L240 247L294 224L389 259L458 206L495 221L551 175L640 217V490H0Z"
        />
        <path
          fill={mid}
          d="M0 242L120 227L235 273L324 255L389 274L464 248L543 224L640 263V490H0Z"
        />
        {[0, 1, 2].map((n) => (
          <path
            key={n}
            transform={
              "translate(" +
              (220 + n * 24) +
              " " +
              (140 - n * 14) +
              ") scale(" +
              (1 - n * 0.15) +
              ")"
            }
            d="M-11 -4Q-4 -4 0 2Q4 -6 13 -7"
            fill="none"
            stroke="#594232"
            strokeWidth="2"
          />
        ))}
        {tower(169, 139, 0.84)}
        {tower(462, 112, 0.92)}
        {tower(505, 182, 0.65)}
        {Array.from({ length: 17 }, (_, i) => (
          <g key={i} fill="#fee4ad" transform={"translate(" + i * 40 + " 283)"}>
            <path d="M0 0Q0 -13 18 -22Q36 -13 36 0" />
            <path stroke="#865335" d="M18 -20V-27" />
          </g>
        ))}
        <path fill="#855535" d="M0 282H640V490H0Z" />
        <path fill={url("arc")} d="M0 290H640V406H0Z" />
        <path fill="#fce1b1" d="M0 331H640V348H0ZM0 393H640V490H0Z" />
        <path fill={mid} opacity=".5" d="M320 398L80 440L0 405L265 375Z" />
        {variant % 3 === 1 ? (
          <g>
            <path fill={front} d="M220 336Q211 263 317 201Q424 263 414 336Z" />
            {[235, 260, 287, 316, 345, 374, 400].map((x) => (
              <path
                key={x}
                d={"M317 201 Q" + x + " 260 " + x + " 335"}
                stroke="#62977b"
                strokeWidth="3"
                fill="none"
              />
            ))}
            <path
              stroke="#90632e"
              strokeWidth="5"
              d="M317 201V166M215 335H420"
            />
            <circle cx="317" cy="185" r="7" fill="#dbab59" />
            <path fill="#ffdfa2" d="M226 339H408V405H226Z" />
            <path fill={url("arc")} d="M226 348H408V405H226Z" />
          </g>
        ) : (
          <g>
            {[
              ["translate(332 181) skewY(15) scale(-1 1)", "#172422", 149],
              ["translate(332 181) skewY( -15 )", "#293b37", 104],
            ].map(([tr, c, w], i) => (
              <g
                key={i}
                transform={tr
                  .replace("skewY(15)", "skewY(-15)")
                  .replace("skewY( -15 )", "skewY(15)")}
              >
                <path fill={c} d={"M0 0H" + w + "V170L0 235Z"} />
                <rect y="25" width={w} height="18" fill="#eabc6a" />
                <rect y="28" width={w} height="12" fill={url("trim")} />
                <path
                  stroke="#eabc6a"
                  strokeWidth="2"
                  d={"M0 21H" + w + "M0 47H" + w}
                />
                {[10, 40, 70, 92].map((x) => (
                  <path
                    key={x}
                    fill="#e5b55e"
                    d={"M" + x + " 54l4 6 -4 6 -4 -6Z"}
                  />
                ))}
                {!i && (
                  <g fill="#d8a657">
                    <rect x="22" y="77" width="38" height="87" />
                    <rect
                      x="26"
                      y="81"
                      width="30"
                      height="79"
                      stroke="#77512c"
                      fill="none"
                    />
                    <path stroke="#815625" d="M41 80V160M26 117H56" />
                    <circle cx="41" cy="118" r="8" />
                  </g>
                )}
              </g>
            ))}
          </g>
        )}
        <rect width="640" height="490" filter={url("grain")} opacity=".14" />
      </g>
      {hero &&
        [0, 1].map((i) => (
          <g
            key={i}
            transform={i ? "translate(640 30) scale(-1 .95)" : ""}
            fill="#0a3025"
          >
            {Array.from({ length: 9 }, (_, j) => (
              <path
                key={j}
                transform={"rotate(" + (j * 14 - 70) + " 90 465)"}
                d="M90 468Q42 360 108 287Q96 332 100 366L87 352L99 380Q90 420 90 468"
              />
            ))}
          </g>
        ))}
    </svg>
  );
}
