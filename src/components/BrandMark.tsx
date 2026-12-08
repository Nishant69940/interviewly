import Link from "next/link";

export function BrandMark({
  href = "/",
  badge,
  size = "md",
}: {
  href?: string;
  badge?: string;
  size?: "md" | "lg";
}) {
  const iconPx = size === "lg" ? 28 : 24;

  return (
    <Link href={href} className="inline-flex items-center gap-2.5 group">
      <svg
        width={iconPx}
        height={iconPx}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0 transition-transform duration-200 group-hover:scale-[1.03]"
      >
        <rect x="1.5" y="1.5" width="29" height="29" rx="7" fill="#113D2E" />
        {/* Architectural 3-bar acoustic & calibration mark */}
        <rect x="8.5" y="13" width="2.8" height="8.5" rx="1.4" fill="#B6D3C7" />
        <rect x="14.6" y="8" width="2.8" height="16" rx="1.4" fill="#F5F3EE" />
        <rect x="20.7" y="14" width="2.8" height="7.5" rx="1.4" fill="#B6D3C7" />
        <circle cx="22.1" cy="9.6" r="1.7" fill="#C27A34" />
      </svg>

      <span
        className={`font-editorial font-medium tracking-[-0.025em] text-[#141916] leading-none ${
          size === "lg" ? "text-[24px]" : "text-[21px]"
        }`}
      >
        Interviewly
      </span>

      {badge ? (
        <span className="font-mono px-2 py-0.5 rounded bg-[#141916] text-[#F5F3EE] text-[10px] font-medium tracking-wider uppercase">
          {badge}
        </span>
      ) : null}
    </Link>
  );
}
