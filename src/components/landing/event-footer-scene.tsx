import { useId } from "react";
import styles from "./landing.module.css";

const ink = "#60765c";

function Palm({ x, flip = false }: { x: number; flip?: boolean }) {
  return <g transform={`translate(${x} 0) scale(${flip ? -1 : 1} 1)`}>
    <path d="M0 338 Q18 262 6 165" fill="none" stroke="#a19370" strokeWidth="9" />
    <g data-footer-frond fill="#879b72" stroke="none">
      <path d="M7 166 Q-61 121 -91 182 Q-45 155 7 166Z" /><path d="M7 166 Q-44 94 -64 117 Q-19 129 7 166Z" />
      <path d="M7 166 Q20 90 51 98 Q21 129 7 166Z" /><path d="M7 166 Q80 111 99 157 Q55 143 7 166Z" />
      <path d="M7 166 Q74 155 83 212 Q46 174 7 166Z" /><path d="M7 166 Q-34 160 -53 211 Q-48 167 7 166Z" />
    </g>
    <path d="M-26 340 Q-7 307 8 338 Q23 310 39 340" fill="#a8b695" stroke="none" />
  </g>;
}

function Flowers({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path d="M0 38V-11M0 21Q-29 9 -24 -5Q-2 -1 0 21M0 28Q25 11 25 0Q4 2 0 28" fill="#8c9e76" stroke="#8c9e76" strokeWidth="2" />
    {[[0,-15],[-14,-9],[13,-6],[-8,4],[9,9]].map(([cx,cy],i)=><g key={i}><circle cx={cx} cy={cy} r="8" fill={i%2 ? "#f7f2dc" : "#d4b473"} stroke="none" /><circle cx={cx} cy={cy} r="2" fill="#b19c6a" stroke="none" /></g>)}
  </g>;
}

function Table({ x }: { x: number }) {
  return <g transform={`translate(${x} 0)`}>
    {[-85,85].map(side=><g key={side}><path d={`M${side-13} 295v-26q13-15 26 0v26M${side-13} 302v32M${side+13} 302v32`} fill="none" stroke="#a39870" strokeWidth="3" /><rect x={side-17} y="294" width="34" height="8" rx="4" fill="#cbb985" stroke="none" /></g>)}
    <path d="M-66 283H66L59 327Q0 336 -59 327Z" fill="#f7f4e5" stroke="#bfbea2" />
    <ellipse cy="282" rx="68" ry="17" fill="#fcf9ed" stroke="#bfbea2" />
    {[-43,43].map(cx=><ellipse key={cx} cx={cx} cy="282" rx="13" ry="5" fill="#e8e7d3" stroke="#c6c6ab" />)}
    <path d="M-27 267v-12m0 0h7m-7 0h-7M28 267v-12m0 0h7m-7 0h-7" stroke="#b4a77f" strokeWidth="2" />
    <path d="M-9 280L-6 256H6L9 280Z" fill="#ba9e64" stroke="none" /><Flowers x={0} y={241} scale={.58} />
  </g>;
}

export function EventFooterScene() {
  const glowId = useId();
  const lights = [[40,58],[145,72],[250,84],[355,94],[460,102],[565,108],[670,111],[775,111],[880,108],[985,102],[1090,94],[1195,84],[1300,72],[1405,58]];
  return <div className={styles.footerScene} data-footer-scene aria-hidden="true">
    <svg viewBox="0 0 1440 380" fill="none" focusable="false" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id={glowId}>
          <stop offset="0%" stopColor="#ffd78b" stopOpacity=".9" />
          <stop offset="40%" stopColor="#ffbd56" stopOpacity=".48" />
          <stop offset="100%" stopColor="#ffbd56" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g stroke={ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <g data-footer-ground>
          <ellipse cx="720" cy="344" rx="535" ry="18" fill="#dbe1ce" stroke="none" />
          <path d="M0 345H1440" stroke="#bac7ac" />
        </g>
        <g data-scene-layer="garden"><Palm x={138} /><Palm x={1305} flip /><path d="M25 345q35-35 64 0m1240 0q38-38 82 0" fill="#c0cbae" stroke="none" /></g>
        <g data-scene-layer="tent">
          <path d="M377 188V329M1063 188V329" stroke="#9fa886" strokeWidth="5" />
          <path d="M404 185H1036V326H404Z" fill="#e1e5d2" stroke="none" />
          <path d="M365 190L720 65L1075 190Z" fill="#f5f1dc" stroke="#b6b48d" />
          <path d="M365 190L720 65L550 190M720 65L890 190L1075 190" fill="#e4d9b6" stroke="#b6b48d" />
          <path d="M550 190L720 65L890 190Z" fill="#f7f3df" stroke="#b6b48d" />
          <path d="M365 190H1075V204Q1040 224 1005 204Q970 224 935 204Q900 224 865 204Q830 224 795 204Q760 224 725 204Q690 224 655 204Q620 224 585 204Q550 224 515 204Q480 224 445 204Q410 224 375 204L365 204Z" fill="#eee6cc" stroke="#b6b48d" />
          <path d="M390 204H450L425 270L453 328H390Z" fill="#f0e9d1" stroke="#c8c5a6" /><path d="M1050 204H990L1015 270L987 328H1050Z" fill="#f0e9d1" stroke="#c8c5a6" />
          <path d="M425 269h-30m620 0h30" stroke="#b7a166" strokeWidth="5" />
          <path d="M645 321V255a75 75 0 0 1 150 0v66" fill="#f0efdf" stroke="#b7c1a2" strokeWidth="3" />
          <path d="M660 321V256a60 60 0 0 1 120 0v65" stroke="#d0d6bc" />
          <Flowers x={644} y={254} scale={.82} /><Flowers x={792} y={254} scale={.82} /><Flowers x={675} y={199} scale={.75} /><Flowers x={765} y={199} scale={.75} />
          <path d="M720 54v11m-7-11h14" stroke="#a79565" strokeWidth="2" />
          <g fill="#d0bd8c" stroke="none"><path d="M710 238h20l7 13h-34Z" /><circle cx="720" cy="256" r="3" /><path d="M720 219v19" stroke="#ad9e79" /></g>
          <Table x={523} /><Table x={917} />
          <path d="M669 334H771L780 340H660Z" fill="#c6cbb3" stroke="none" />
          <g data-scene-people>
            <circle cx="701" cy="251" r="9" fill="#976e53" stroke="none" /><path d="M691 249q0-15 11-13q10 2 8 16" fill="#3c4c3d" stroke="none" />
            <path d="M691 264H710L724 326Q701 333 678 326Z" fill="#faf6e8" stroke="#c9cbb3" /><path d="M694 269l-7 30m20-30 8 25" stroke="#ad8463" strokeWidth="4" />
            <circle cx="741" cy="249" r="9" fill="#976e53" stroke="none" /><path d="M732 242q9-10 18 0v5h-18Z" fill="#516b51" stroke="none" />
            <path d="M726 263L740 258L757 264L764 305L750 308L748 328H734L731 307L719 303Z" fill="#7e9470" stroke="none" /><path d="M739 273v24m-5-24v23" stroke="#c5d0ac" /><path d="M731 328v6m16-6v6" stroke="#485d46" strokeWidth="5" />
          </g>
        </g>
        <g data-scene-layer="guests">
          <path d="M271 320v-45m-22 0h44" stroke="#859272" strokeWidth="3" /><ellipse cx="271" cy="274" rx="31" ry="8" fill="#ecebd8" /><Flowers x={271} y={253} scale={.45} />
          <circle cx="221" cy="251" r="10" fill="#a27859" stroke="none" /><path d="M209 250q-3-17 11-18q16-1 14 19" fill="#49634b" stroke="none" />
          <path d="M209 266L230 265L246 327Q222 334 197 327Z" fill="#bc8d75" stroke="none" /><path d="M210 272l-15 18-10-15m42-2 14 14 15-12" stroke="#a27859" strokeWidth="5" /><path d="M215 329v10m14-10v10" stroke="#7e7257" strokeWidth="4" />
          <circle cx="1195" cy="250" r="10" fill="#8b664e" stroke="none" /><path d="M1185 244q10-12 20 0v4h-20Z" fill="#ac9a69" stroke="none" /><path d="M1180 266L1195 261L1212 267L1220 307L1204 310L1203 335H1189L1186 309L1170 304Z" fill="#59765d" stroke="none" /><path d="M1193 275v23m5-23v23" stroke="#b5c3a1" /><path d="M1179 274l-13 12-10-9" stroke="#8b664e" strokeWidth="5" />
          <path d="M1125 319v-42m-22 0h44" stroke="#859272" strokeWidth="3" /><ellipse cx="1125" cy="275" rx="31" ry="8" fill="#ecebd8" /><Flowers x={1125} y={254} scale={.45} />
          <path d="M322 337V255h24v82m748 0v-82h24v82" fill="#75856b" stroke="none" /><circle cx="334" cy="272" r="6" stroke="#c0caad" /><circle cx="1106" cy="272" r="6" stroke="#c0caad" />
          <Flowers x={374} y={316} scale={.75} /><Flowers x={1066} y={316} scale={.75} />
        </g>
        <path data-footer-wire d="M-20 48Q720 176 1460 48" stroke="#8d9e7c" strokeWidth="1.2" />
        {lights.map(([x, y]) => <g key={x} data-footer-bulb>
          <g data-footer-glow>
            <circle cx={x} cy={y + 15} r="26" fill={`url(#${glowId})`} stroke="none" />
          </g>
          <path d={`M${x} ${y}v9`} stroke="#8d9e7c" strokeWidth="1.2" />
          <path d={`M${x - 4} ${y + 9}q-3 11 4 12q7-1 4-12Z`} fill="#fff1b6" stroke="#e6ad55" strokeWidth="1" />
          <path d={`M${x - 1.5} ${y + 12}l1.5 4 1.5-4`} stroke="#fffdf0" strokeWidth="1.4" />
        </g>)}
      </g>
    </svg>
  </div>;
}
