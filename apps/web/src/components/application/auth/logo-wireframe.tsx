import "./logo-wireframe.css";

/**
 * Animated wireframe of the Averra mark behind the sign-in quote.
 * The outline is the exact vector from the Figma brand panel ("Testimonial card with shader bg",
 * layer "Vector 4"), drawn 1:1 at 480 × 460 in black at 25% opacity (stroke widths in logo-wireframe.css).
 *
 * Motion (logo-wireframe.css), modelled on Attio's `AttioWireframe`:
 *   - dashed guide lines along the vector's main edges and the corner dots stay still throughout
 *   - the outline draws itself in, then a faint hatch fades in, forming the mark
 *   - it then plays in reverse back to just the dots, and forward again (no reset)
 * With reduced motion, the formed mark is shown, still.
 */
const FIGMA_PATH =
    "M149.364 246.65H74.2093L0.152145 355.013L74.2093 460.125H184.472L239.878 379.395M149.364 246.65L239.878 379.395M149.364 246.65L140.452 233.105M140.452 233.105H81.8893L28.1293 154L57.7522 107.404L130.712 0.125H241.524L480.152 355.013L407.192 460.125H295.284L239.878 379.395M81.8893 233.105L111.935 189.76L140.452 233.105M84.6321 272.116L140.586 355.013L84.6321 436.827L27.0321 355.013L84.6321 272.116ZM81.8893 107.404L137.295 23.423L363.306 355.013L305.706 436.827L113.548 154L81.8893 198.429L50.6207 154L81.8893 107.404Z";

/*
 * The vector is 7 separate runs of line (each starts with M). Browsers restart the dash pattern at
 * every run, so drawing the whole path as one makes each run pop in rather than grow. Each run is
 * therefore its own <path> with pathLength 1.
 */
const OUTLINE_RUNS = FIGMA_PATH.split(/(?=M)/).map((run) => run.trim());

/** Every distinct point the Figma path passes through (its corners), for the dots. */
const VERTICES: [number, number][] = (() => {
    const tokens = FIGMA_PATH.match(/[MLHZ]|-?\d*\.?\d+/g) ?? [];
    const seen = new Set<string>();
    const out: [number, number][] = [];
    let cmd = "";
    let x = 0;
    let y = 0;
    const add = () => {
        const k = `${x.toFixed(1)},${y.toFixed(1)}`;
        if (seen.has(k)) return;
        seen.add(k);
        out.push([x, y]);
    };
    for (let i = 0; i < tokens.length;) {
        const t = tokens[i];
        if (/[MLHZ]/.test(t)) {
            cmd = t;
            i++;
            continue;
        }
        if (cmd === "H") {
            x = parseFloat(tokens[i++]);
        } else {
            x = parseFloat(tokens[i++]);
            y = parseFloat(tokens[i++]);
        }
        add();
    }
    return out;
})();

/*
 * Closed regions of the long "A" stroke for the hatch: Logo II's polygons (32-unit grid),
 * mapped onto the Figma vector by x' = (x − 4) × 20, y' = (y − 5) × 20.
 */
const HATCH_REGION = (() => {
    const outer = [
        [11.4606, 17.3263],
        [15.9863, 23.9635],
        [18.7566, 28],
        [24.352, 28],
        [28, 22.7444],
        [16.0686, 5],
        [10.528, 5],
        [6.88, 10.3639],
        [5.39886, 12.6937],
        [8.08686, 16.649],
        [9.58913, 14.4817],
        [11.015, 16.649],
    ];
    const hole = [
        [10.8571, 6.16489],
        [8.08686, 10.3639],
        [6.52343, 12.6937],
        [8.08686, 14.9152],
        [9.66977, 12.6937],
        [19.2777, 26.8351],
        [22.1577, 22.7444],
    ];
    const ring = (pts: number[][]) => pts.map(([px, py], i) => `${i ? "L" : "M"}${((px - 4) * 20).toFixed(2)} ${((py - 5) * 20).toFixed(2)}`).join(" ") + " Z";
    return `${ring(outer)} ${ring(hole)}`;
})();

const DOT = 2;

/*
 * Dashed guide lines, like Attio's: 8 of the vector's own edges (2 horizontals, 6 diagonals),
 * each given by two of the Figma path's exact corner points and extended across the panel.
 */
type Seg = readonly [x1: number, y1: number, x2: number, y2: number];
const GUIDE_EDGES: Seg[] = [
    [130.712, 0.125, 241.524, 0.125], // top edge
    [74.2093, 460.125, 184.472, 460.125], // bottom edge
    [241.524, 0.125, 480.152, 355.013], // long outer edge of the "A"
    [57.7522, 107.404, 130.712, 0.125], // upper-left outer edge
    [149.364, 246.65, 239.878, 379.395], // inner edge where the two pieces meet
    [74.2093, 246.65, 0.152145, 355.013], // lower-left piece, upper edge
    [0.152145, 355.013, 74.2093, 460.125], // lower-left piece, lower edge
    [480.152, 355.013, 407.192, 460.125], // lower-right outer edge
];
const extend = ([x1, y1, x2, y2]: Seg, by = 1500) => {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const ux = (x2 - x1) / len;
    const uy = (y2 - y1) / len;
    return { x1: x1 - ux * by, y1: y1 - uy * by, x2: x2 + ux * by, y2: y2 + uy * by };
};

export const LogoWireframe = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 480.304 460.25" width={480} height={460} overflow="visible" aria-hidden className={className}>
        <defs>
            {/* a hairline every 8px */}
            <pattern id="logo-wireframe-hatch" width="8" height="8" patternUnits="userSpaceOnUse">
                <line x1="0" y1="0.5" x2="8" y2="0.5" className="lw-hatch-line" />
            </pattern>
        </defs>

        {/* extended far past the panel; the panel clips them */}
        <g className="lw-guides">
            {GUIDE_EDGES.map((edge, i) => (
                <line key={i} {...extend(edge)} />
            ))}
        </g>

        <path d={HATCH_REGION} fillRule="evenodd" fill="url(#logo-wireframe-hatch)" className="lw-hatch" />
        {/* One path per run so each line grows on its own; together they draw at once, as in Attio */}
        <g className="lw-outline">
            {OUTLINE_RUNS.map((d, i) => (
                <path key={i} d={d} pathLength={1} />
            ))}
        </g>

        <g className="lw-dots">
            {VERTICES.map(([x, y], i) => (
                <rect key={i} x={x - DOT / 2} y={y - DOT / 2} width={DOT} height={DOT} />
            ))}
        </g>
    </svg>
);
