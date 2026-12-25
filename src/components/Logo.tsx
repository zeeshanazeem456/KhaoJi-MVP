type Tone = "red" | "white";
const INK: Record<Tone, string> = { red: "text-red", white: "text-white" };
/** Colour of the parts cut out of the mark, so it also works on red. */
const CUT: Record<Tone, string> = { red: "#fff", white: "#D90A1E" };

const WORD =
  "M19.74 0.01V71.1H5.97V0.01ZM59.76 0.01 33.28 35.11 17.99 52.59 15.51 38.73 25.84 23.69 42.87 0.01ZM44.11 71.1 24.42 38.24 34.61 29.16 60.4 71.1ZM74.58 -3.9V71.1H61.37V-3.9ZM72.7 42.83H69.08Q69.12 37.31 70.45 32.65Q71.79 27.98 74.26 24.54Q76.74 21.1 80.21 19.2Q83.67 17.29 87.9 17.29Q91.57 17.29 94.57 18.39Q97.58 19.49 99.76 21.91Q101.94 24.32 103.13 28.23Q104.33 32.14 104.33 37.7V71.1H91.02V37.6Q91.02 34.09 90.08 32.06Q89.13 30.04 87.37 29.18Q85.6 28.33 83.03 28.33Q80.18 28.33 78.19 29.45Q76.19 30.57 75 32.55Q73.8 34.53 73.25 37.16Q72.7 39.8 72.7 42.83ZM138.38 59.19V35.65Q138.38 33.11 137.6 31.28Q136.82 29.45 135.19 28.42Q133.56 27.4 130.99 27.4Q128.79 27.4 127.18 28.2Q125.58 29.01 124.71 30.5Q123.83 31.99 123.83 33.99H110.62Q110.62 30.62 112.08 27.59Q113.55 24.57 116.35 22.25Q119.15 19.93 123.03 18.61Q126.91 17.29 131.73 17.29Q137.51 17.29 142.01 19.34Q146.51 21.39 149.1 25.49Q151.69 29.6 151.69 35.75V58.36Q151.69 62.7 152.2 65.46Q152.7 68.22 153.67 70.27V71.1H140.31Q139.35 68.95 138.87 65.7Q138.38 62.46 138.38 59.19ZM140.13 38.92 140.22 46.88H132.83Q130.21 46.88 128.29 47.52Q126.36 48.15 125.12 49.3Q123.88 50.45 123.31 51.96Q122.73 53.47 122.73 55.28Q122.73 57.09 123.51 58.53Q124.29 59.97 125.76 60.77Q127.23 61.58 129.2 61.58Q132.19 61.58 134.39 60.31Q136.59 59.04 137.81 57.18Q139.03 55.33 139.07 53.67L142.56 59.63Q141.83 61.63 140.56 63.78Q139.3 65.92 137.37 67.8Q135.45 69.68 132.74 70.88Q130.03 72.08 126.31 72.08Q121.58 72.08 117.75 70.05Q113.92 68.02 111.69 64.43Q109.47 60.85 109.47 56.26Q109.47 52.11 110.94 48.88Q112.41 45.66 115.27 43.44Q118.14 41.22 122.46 40.07Q126.77 38.92 132.46 38.92ZM156.93 45.22V44.2Q156.93 38.39 158.49 33.48Q160.05 28.57 163.03 24.96Q166.01 21.34 170.38 19.32Q174.74 17.29 180.38 17.29Q186.03 17.29 190.43 19.32Q194.84 21.34 197.85 24.96Q200.85 28.57 202.41 33.48Q203.97 38.39 203.97 44.2V45.22Q203.97 50.98 202.41 55.89Q200.85 60.8 197.85 64.43Q194.84 68.07 190.48 70.07Q186.12 72.08 180.47 72.08Q174.83 72.08 170.44 70.07Q166.06 68.07 163.05 64.43Q160.05 60.8 158.49 55.89Q156.93 50.98 156.93 45.22ZM170.15 44.2V45.22Q170.15 48.54 170.7 51.42Q171.25 54.3 172.46 56.48Q173.68 58.65 175.65 59.87Q177.63 61.09 180.47 61.09Q183.23 61.09 185.2 59.87Q187.17 58.65 188.37 56.48Q189.56 54.3 190.13 51.42Q190.71 48.54 190.71 45.22V44.2Q190.71 40.97 190.13 38.12Q189.56 35.26 188.34 33.04Q187.13 30.82 185.15 29.55Q183.18 28.28 180.38 28.28Q177.58 28.28 175.63 29.55Q173.68 30.82 172.46 33.04Q171.25 35.26 170.7 38.12Q170.15 40.97 170.15 44.2ZM234.54 49.27V0.01H248.26V49.27Q248.26 56.4 245.33 61.51Q242.39 66.61 237.32 69.34Q232.25 72.08 225.91 72.08Q219.35 72.08 214.3 69.73Q209.25 67.39 206.36 62.53Q203.47 57.67 203.47 50.2H217.28Q217.28 54.11 218.32 56.4Q219.35 58.7 221.28 59.67Q223.2 60.65 225.91 60.65Q228.53 60.65 230.46 59.33Q232.38 58.01 233.46 55.47Q234.54 52.94 234.54 49.27ZM270.3 18.27V71.1H257.03V18.27ZM256.21 4.5Q256.21 1.42 258.22 -0.58Q260.24 -2.58 263.64 -2.58Q266.99 -2.58 269.03 -0.58Q271.08 1.42 271.08 4.5Q271.08 7.57 269.03 9.58Q266.99 11.58 263.64 11.58Q260.24 11.58 258.22 9.58Q256.21 7.57 256.21 4.5Z";

/** "KhaoJi" lettering as an outline, so it looks the same on every phone. */
function Wordmark({ height, className = "" }: { height: number; className?: string }) {
  return (
    <svg viewBox="4 -4 270 78" height={height} width={(height * 270) / 78} aria-hidden className={className}>
      <path d={WORD} fill="currentColor" />
    </svg>
  );
}

/** Small round mark: a cloche with the Islamabad skyline inside, moving fast. */
export function LogoMark({ size = 32, tone = "red", className = "" }: { size?: number; tone?: Tone; className?: string }) {
  const cut = CUT[tone];
  return (
    <svg viewBox="0 0 78 72" height={size} width={(size * 78) / 72} aria-hidden className={`${INK[tone]} ${className}`}>
      <g stroke="currentColor" strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M11 32h9M2 41.5h15M9 50.5h9" />
        <path d="M50 3v14" strokeWidth="3.4" />
        <path d="M41 11.5c5.6-4.6 12.4-4.6 18 0" />
      </g>
      <circle cx="50" cy="43" r="27" fill="currentColor" />
      <g stroke={cut} strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M29.5 38c3.6-7.4 9.6-10.6 15.5-9.6" />
        <path d="M70.5 38c-2-4.6-5.4-7.8-9.6-9.2" />
      </g>
      <g fill={cut}>
        <path d="M50 37.4 62.5 52v5h-7.6v-3.6a4.9 4.9 0 0 0-9.8 0V57h-7.6v-5z" />
        <path d="M32.6 57V44.6l1.3-3.4 1.3 3.4V57zM64.8 57V44.6l1.3-3.4 1.3 3.4V57z" />
      </g>
    </svg>
  );
}

/** Cloche with steam-like handle and speed lines, used above the big wordmark. */
function Cloche({ width, tone }: { width: number; tone: Tone }) {
  const cut = CUT[tone];
  return (
    <svg viewBox="-2 -2 160 106" width={width} aria-hidden>
      <g stroke="currentColor" strokeLinecap="round" fill="none">
        <path d="M18 50h23M2 61h30M18 72.5h20" strokeWidth="4" />
        <path d="M97 2v22" strokeWidth="6" />
        <path d="M71 17c17-9 35-9 51 1" strokeWidth="4.5" />
      </g>
      <path d="M42 77c0-31 22-55 55-55s55 27 55 59c-36-8-74-9.5-110-4z" fill="currentColor" />
      <path d="M43 80c37-6 73-3 107 11" stroke="currentColor" strokeWidth="11" strokeLinecap="round" fill="none" />
      <path d="M44.5 80.5c36-5.5 71-2.5 104 10.5" stroke={cut} strokeWidth="4" strokeLinecap="round" fill="none" />
      <g stroke={cut} strokeWidth="4.5" strokeLinecap="round" fill="none">
        <path d="M56 66c1.6-13 8.5-23.5 19.5-30" />
        <path d="M119 36c12 7.5 19.5 19 22 33" />
      </g>
    </svg>
  );
}

/** Header logo: mark + wordmark. */
export function Logo({ size = 32, tone = "red", className = "" }: { size?: number; tone?: Tone; className?: string }) {
  return (
    <span role="img" aria-label="KhaoJi" className={`inline-flex items-center gap-1 ${INK[tone]} ${className}`}>
      <LogoMark size={size} tone={tone} />
      <Wordmark height={size * 0.72} className="mt-[4%]" />
    </span>
  );
}

/** Tall logo with the slogan, for the splash and login screens. */
export function LogoStacked({ width = 190, tone = "red", className = "" }: { width?: number; tone?: Tone; className?: string }) {
  return (
    <span role="img" aria-label="KhaoJi. Mangwao Te Khao!" className={`inline-flex flex-col items-center ${INK[tone]} ${className}`}>
      <Cloche width={width * 0.62} tone={tone} />
      <Wordmark height={(width * 78) / 270} className="-mt-[1%]" />
      <span aria-hidden className={`mt-[4%] font-medium leading-none ${tone === "red" ? "text-ink" : "text-white"}`} style={{ fontSize: width * 0.118 }}>
        Mangwao Te Khao!
      </span>
    </span>
  );
}
