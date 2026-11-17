import type { SVGProps } from "react";

const paths = {
  timer: "M9 2h6M12 6a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 4v5l3 2M18 5l2-2",
  play: "m9 5 11 7-11 7Z",
  pause: "M8 5v14M16 5v14",
  reset: "M3 10a9 9 0 1 1 1 8M3 4v6h6",
  skip: "m5 5 11 7-11 7ZM20 5v14",
  expand: "M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5",
  close: "m6 6 12 12M18 6 6 18",
  plus: "M12 5v14M5 12h14",
  check: "m5 12 4 4L19 6",
  chart: "M4 19V9M12 19V4M20 19v-7",
  leaf: "M20 3C7 2 2 7 5 15s16 5 15-12ZM5 20l10-10",
  sound: "M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4",
  settings:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2",
  target:
    "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z",
  flame:
    "M13 2c1 6-5 7-4 11-3-1-3-3-3-3-5 10 10 16 13 6 2-6-3-9-3-9s1 5-3 6c2-5 0-11 0-11Z",
  arrow: "M5 12h14m-5-5 5 5-5 5",
  edit: "m15 4 5 5M4 20l5-1L21 7l-5-5L4 14Z",
  volume: "M3 9v6h4l5 4V5L7 9ZM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14",
} as const;

export function Icon({
  name,
  ...props
}: SVGProps<SVGSVGElement> & { name: keyof typeof paths }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d={paths[name]} />
    </svg>
  );
}
