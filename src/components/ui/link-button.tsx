import Link from "next/link";
import { cn } from "@/lib/utils";

type Props = {
  href: string;
  children: React.ReactNode;
  size?: "sm" | "default" | "lg";
  variant?: "solid" | "outline";
  className?: string;
};

const sizes = { sm: "h-8 px-3 text-sm", default: "h-9 px-4 text-sm", lg: "h-11 px-6 text-base" };

// A link that looks like a button. Works without Radix Slot / asChild.
export default function LinkButton({ href, children, size = "default", variant = "solid", className }: Props) {
  const cls = cn(
    "inline-flex shrink-0 items-center justify-center rounded-md font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brixta-accent focus-visible:ring-offset-2",
    sizes[size],
    variant === "outline" && "border",
    className,
  );
  const external = /^(https?:|tel:|mailto:)/.test(href);
  return external ? (
    <a href={href} className={cls}>{children}</a>
  ) : (
    <Link href={href} className={cls}>{children}</Link>
  );
}