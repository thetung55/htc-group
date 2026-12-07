import Link from "next/link";
import { brandAssets, company } from "@/lib/site-config";

/** Site logo; a text mark is shown until the logo file is provided (see brandAssets.logo). */
export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const height = size === "lg" ? 96 : 56;
  return (
    <Link href="/" aria-label={company.name} className="inline-flex items-center shrink-0">
      {brandAssets.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={brandAssets.logo} alt={company.shortName} style={{ height }} className="w-auto" />
      ) : (
        <span className="flex flex-col leading-none" style={{ height, justifyContent: "center" }}>
          <span className={`font-bold tracking-wide text-site-accent ${size === "lg" ? "text-4xl" : "text-2xl"}`}>
            HTC GROUP
          </span>
          <span className="text-[10px] tracking-[0.3em] text-site-muted mt-1">LIGHTING &amp; DESIGN</span>
        </span>
      )}
    </Link>
  );
}
