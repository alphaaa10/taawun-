"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getActiveDataSource } from "@/data";
import { getSupabaseBrowserClient } from "@/data/supabase/client";
import { useUiStore } from "@/store/ui-store";

export function useRealtimeAnnouncements() {
  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  useEffect(() => {
    // 60-second polling fallback works in every mode
    const pollId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        qc.invalidateQueries({ queryKey: ["announcements"] });
        qc.invalidateQueries({ queryKey: ["urgentAnnouncements"] });
      }
    }, 60_000);

    if (getActiveDataSource() !== "supabase") {
      return () => window.clearInterval(pollId);
    }

    const sb = getSupabaseBrowserClient();
    const channel = sb
      .channel("taawun-announcements-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "announcements" },
        (payload) => {
          qc.invalidateQueries({ queryKey: ["announcements"] });
          qc.invalidateQueries({ queryKey: ["urgentAnnouncements"] });
          if (
            payload.eventType === "INSERT" &&
            payload.new &&
            typeof payload.new === "object" &&
            (payload.new as { type?: string }).type === "janaza"
          ) {
            pushToast("Inna lillahi wa inna ilayhi raji’un — New janaza notice", "info");
          }
        },
      )
      .subscribe();

    return () => {
      window.clearInterval(pollId);
      sb.removeChannel(channel);
    };
  }, [qc, pushToast]);
}
