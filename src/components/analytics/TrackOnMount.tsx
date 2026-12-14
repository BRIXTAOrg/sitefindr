"use client";

import { useEffect, useRef } from "react";
import { track, type TrackTags } from "@/lib/analytics/track";

export default function TrackOnMount({
  event,
  tags,
}: {
  event: string;
  tags?: TrackTags;
}) {
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    track(event, tags);
  }, [event, tags]);

  return null;
}