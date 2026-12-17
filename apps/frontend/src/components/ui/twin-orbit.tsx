/** Two interlocking ribbons drawn from a shared set of elliptical contours. */
export function TwinOrbit() {
  return (
    <svg className="twin-orbit" aria-hidden="true" viewBox="0 0 540 470" fill="none">
      <defs>
        <linearGradient id="orbit-ink" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#92f5ff" />
          <stop offset=".32" stopColor="#448cff" />
          <stop offset=".66" stopColor="#7669ff" />
          <stop offset="1" stopColor="#eb99ff" />
        </linearGradient>
        <radialGradient id="orbit-halo">
          <stop stopColor="#5363ff" stopOpacity=".32" />
          <stop offset="1" stopColor="#4339bd" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="270" cy="235" rx="270" ry="230" fill="url(#orbit-halo)" />
      <g transform="translate(270 235)">
        <circle r="211" stroke="currentColor" strokeOpacity=".22" strokeDasharray="1 7" />
        <ellipse rx="254" ry="107" transform="rotate(-27)" stroke="#849fff" strokeOpacity=".36" />
        <g stroke="url(#orbit-ink)" strokeWidth="1.25">
          {Array.from({ length: 88 }, (_, i) => {
            const t = i / 87;
            return (
              <ellipse
                key={i}
                rx={171 + 20 * Math.sin(t * Math.PI)}
                ry={70 + 37 * t}
                cx={38 - 76 * t}
                transform={'rotate(' + (t * 191 - 38) + ')'}
                opacity={0.42 + 0.45 * t}
              />
            );
          })}
        </g>
        {[
          [212, -144],
          [-227, 107],
          [35, 208],
          [-128, -168],
          [224, 43],
        ].map(([x, y], i) => (
          <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
            <circle r="10" fill="#6187ff" opacity=".16" />
            <circle r="3.5" fill={i % 2 ? '#c4a8ff' : '#79eaff'} />
          </g>
        ))}
        <path d="M0 -20Q2 -2 19 0Q2 2 0 20Q-2 2 -19 0Q-2 -2 0 -20" fill="currentColor" />
      </g>
    </svg>
  );
}
