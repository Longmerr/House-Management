import catImage from "../assets/orgrane cat.png";

export function HouseIllustration() {
  return (
    <svg className="villa-art" viewBox="0 0 1000 570" role="img" aria-label="Illustration of a modern two-story house on a landscaped garden platform">
      <defs>
        <linearGradient id="orbit" x1="0" x2="1"><stop stopColor="#ddd" stopOpacity=".16" /><stop offset=".48" stopColor="#666" /><stop offset="1" stopColor="#ddd" stopOpacity=".18" /></linearGradient>
        <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" /><stop offset="1" stopColor="#cbd2e0" /></linearGradient>
        <linearGradient id="side" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#9da8bc" /><stop offset="1" stopColor="#69768d" /></linearGradient>
        <linearGradient id="roof" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#3c4964" /><stop offset="1" stopColor="#20283b" /></linearGradient>
        <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffe7ba" /><stop offset="1" stopColor="#9ea8b8" /></linearGradient>
        <linearGradient id="platform" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#eef0f8" /><stop offset="1" stopColor="#d1d4e5" /></linearGradient>
        <filter id="soft-shadow" x="-30%" y="-30%" width="160%" height="180%"><feGaussianBlur stdDeviation="13" /></filter>
      </defs>
      <ellipse cx="500" cy="281" rx="322" ry="94" fill="none" stroke="url(#orbit)" strokeWidth="5" transform="rotate(-8 500 281)" />
      <ellipse cx="500" cy="473" rx="250" ry="42" fill="#888" opacity=".18" filter="url(#soft-shadow)" />
      <g className="house-model">
        <g className="garden">
          <ellipse cx="500" cy="429" rx="272" ry="54" fill="url(#platform)" />
          <path d="M228 429c20 27 123 48 272 48s250-21 272-48v19c-28 33-128 55-272 55s-245-22-272-55Z" fill="#c5c9db" />
          <ellipse cx="500" cy="428" rx="257" ry="42" fill="#77956f" />
          <path d="M261 433c52-25 173-36 239-34 90 2 176 16 237 42-76 21-173 29-249 29-101 0-179-12-227-37Z" fill="#8fa782" />
          <path d="M327 448c90-12 153-12 260-2" stroke="#deded6" strokeWidth="22" strokeLinecap="round" />
          <path d="M327 448c90-12 153-12 260-2" stroke="#c9c7bc" strokeWidth="2" strokeDasharray="3 11" />
          <path d="M314 411h41v28h-41zM650 408h39v31h-39z" fill="#d0d5df" />
          <path d="M315 411h42M651 408h39" stroke="#a8b1c2" strokeWidth="3" />
          {[[274, 404], [307, 421], [706, 412], [678, 430], [377, 459], [627, 460]].map(([x, y], i) => <g key={i}><ellipse cx={x} cy={y} rx="13" ry="5" fill={i % 2 ? "#526d50" : "#c09282"} /><ellipse cx={x + 5} cy={y - 4} rx="9" ry="5" fill={i % 2 ? "#7f9d70" : "#e4c08a"} /></g>)}
        </g>
        <g className="trees">
          {[{ x: 295, y: 310 }, { x: 697, y: 315 }].map((tree, i) => <g key={i}>
            <path d={`M${tree.x} ${tree.y + 79}l-1-79`} stroke="#705944" strokeWidth="8" />
            <path d={`M${tree.x - 25} ${tree.y + 35}l25-31 20 31M${tree.x - 34} ${tree.y + 19}l34-43 31 43M${tree.x - 25} ${tree.y - 2}l25-39 24 39`} fill={i ? "#839c79" : "#829b72"} stroke="#718a69" strokeWidth="2" />
            <circle cx={tree.x - 23} cy={tree.y + 16} r="17" fill="#91a984" /><circle cx={tree.x + 18} cy={tree.y + 5} r="19" fill="#91a984" />
          </g>)}
        </g>
        <g className="villa">
          <path d="M373 279 512 198l164 83v139H373Z" fill="url(#wall)" stroke="#aab3c1" strokeWidth="2" />
          <path d="m676 281 55 27v112l-55 0Z" fill="url(#side)" />
          <path d="M346 282 511 181l186 105-23 13-162-89-144 87Z" fill="url(#roof)" />
          <path d="m511 181 186 105-23 13-163-90Z" fill="#303a50" />
          <path d="m361 278 153-91 166 94" fill="none" stroke="#59657c" strokeWidth="5" />
          <path d="M405 305h89v72h-89zM518 254h105v81H518zM521 350h113v74H521z" fill="url(#glass)" stroke="#59667b" strokeWidth="5" />
          <path d="M450 305v72m-45-36h87M571 254v81m-53-41h105m-48 102v74m-56-38h113" stroke="#5c687d" strokeWidth="4" />
          <path d="M378 355h20v68h-20z" fill="#4a5368" />
          <path d="M398 353h9v70h-9z" fill="#d6b47f" opacity=".75" />
          <path d="M396 283h235v12H396z" fill="#657187" />
          <path d="M393 298v32m235-32v32m-235-16h235" stroke="#aeb6c4" strokeWidth="2" />
          <path d="M344 414h337v17H344z" fill="#9ea9bb" />
          <path d="M437 429h131l19 17H420z" fill="#ced2dc" />
          <path d="M446 446h112l18 13H428z" fill="#e1e2e8" />
          <path d="M457 316h24v30h-24zM538 263h25v28h-25zM590 263h20v28h-20zM538 360h35v35h-35zM584 360h31v35h-31z" fill="#fff0d4" opacity=".38" />
          <path d="M627 319h40v99h-40z" fill="#293249" />
          <circle cx="659" cy="370" r="2" fill="#f3d9a1" />
          <path d="M348 283h41v13h-41zM663 281l55 29v12l-55-27Z" fill="#8490a2" />
        </g>
      </g>
    </svg>
  );
}

export function CatNapIllustration() {
  return <img className="sidebar-cat-art" src={catImage} alt="An orange cat lying on the manager profile card" />;
}
