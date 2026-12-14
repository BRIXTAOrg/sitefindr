"use client";

import Link, { type LinkProps } from "next/link";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { track, type TrackTags } from "@/lib/analytics/track";

type TrackLinkProps = LinkProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> & {
    event: string;
    tags?: TrackTags;
    children: ReactNode;
  };

export default function TrackLink({
  event,
  tags,
  onClick,
  children,
  ...rest
}: TrackLinkProps) {
  return (
    <Link
      {...rest}
      onClick={(e) => {
        track(event, tags);
        onClick?.(e);
      }}
    >
      {children}
    </Link>
  );
}