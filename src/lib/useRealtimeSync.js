import { useEffect } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";

/**
 * Refreshes data automatically when the tab/window regains focus or when
 * Supabase Postgres emits insert/update/delete changes on any watched table.
 */
export function useRealtimeSync(tables, onSync, enabled = true) {
  const tableKey = Array.isArray(tables) ? tables.join(",") : String(tables || "");

  useEffect(() => {
    if (!enabled || typeof onSync !== "function") return undefined;

    const handleFocus = () => {
      onSync();
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        onSync();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    let channel = null;
    if (isSupabaseConfigured && supabase && tableKey) {
      const tableList = tableKey.split(",").filter(Boolean);
      channel = supabase.channel(`sync-${tableList.join("-")}-${Math.random().toString(36).slice(2, 7)}`);
      for (const table of tableList) {
        channel = channel.on(
          "postgres_changes",
          { event: "*", schema: "public", table },
          () => {
            onSync();
          }
        );
      }
      channel.subscribe();
    }

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (channel && supabase) {
        supabase.removeChannel(channel).catch(() => {});
      }
    };
  }, [tableKey, onSync, enabled]);
}
