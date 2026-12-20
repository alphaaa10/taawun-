"use client";

import React, { useEffect, useState } from "react";
import { getSupabaseBrowserClient, hasSupabaseEnv } from "@/data/supabase/client";
import { getActiveDataSource } from "@/data";
import { TopBar } from "@/components/ui/navigation";
import { Button, Card } from "@/components/ui/primitives";
import { Badge } from "@/components/ui/feedback";

interface HealthReport {
  connected: boolean;
  server_time?: string;
  extensions?: string[];
  rls_enabled_tables?: number;
  tables_without_rls?: string[];
  categories_count?: number;
  buckets_count?: number;
  error?: string;
}

export default function DevHealthPage() {
  const [report, setReport] = useState<HealthReport | null>(null);
  const [loading, setLoading] = useState(false);

  const runCheck = async () => {
    setLoading(true);
    try {
      if (!hasSupabaseEnv()) {
        setReport({
          connected: false,
          error: "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
        });
        return;
      }
      const sb = getSupabaseBrowserClient();
      const { data, error } = await sb.rpc("health_check");
      if (error) {
        const pingRes = await sb.rpc("ping");
        if (pingRes.error) {
          setReport({ connected: false, error: pingRes.error.message });
        } else {
          setReport({
            connected: true,
            server_time: String(pingRes.data),
            error: "Connected via ping(). Run supabase/migrations/001_super_admin_and_phase2_fixes.sql for full health_check details.",
          });
        }
        return;
      }
      setReport(data as HealthReport);
    } catch (err) {
      setReport({
        connected: false,
        error: err instanceof Error ? err.message : "Health check failed",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const t = setTimeout(runCheck, 0);
    return () => clearTimeout(t);
  }, []);

  if (process.env.NODE_ENV === "production") {
    return (
      <div>
        <TopBar title="Not available" backHref="/" />
        <div className="p-4 text-[14px] text-[var(--ink-2)]">
          Health diagnostics are dev-only.
        </div>
      </div>
    );
  }

  return (
    <div className="pb-24">
      <TopBar title="Supabase health (dev)" backHref="/me" />
      <div className="space-y-4 p-4">
        <Card className="space-y-2 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-medium text-[var(--ink)]">Active data source</span>
            <Badge variant="neutral">{getActiveDataSource()}</Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-medium text-[var(--ink)]">Supabase env present</span>
            <Badge variant={hasSupabaseEnv() ? "open" : "urgent"}>
              {hasSupabaseEnv() ? "Yes" : "No"}
            </Badge>
          </div>
        </Card>

        {report ? (
          <Card className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold text-[var(--ink)]">Connection status</h2>
              <Badge variant={report.connected ? "open" : "urgent"}>
                {report.connected ? "Connected" : "Failed"}
              </Badge>
            </div>
            {report.server_time ? (
              <p className="text-[13px] text-[var(--ink-2)]">Server time: {report.server_time}</p>
            ) : null}
            {report.extensions ? (
              <div className="text-[13px]">
                <span className="font-medium text-[var(--ink)]">Extensions: </span>
                <span className="text-[var(--ink-2)]">
                  {report.extensions.join(", ") || "None"} (expected: pg_trgm, postgis, unaccent)
                </span>
              </div>
            ) : null}
            {report.rls_enabled_tables !== undefined ? (
              <div className="text-[13px]">
                <span className="font-medium text-[var(--ink)]">RLS-enabled tables: </span>
                <span className="text-[var(--ink-2)]">{report.rls_enabled_tables} (expected: 22)</span>
              </div>
            ) : null}
            {report.tables_without_rls && report.tables_without_rls.length > 0 ? (
              <div className="rounded-xl bg-[var(--danger-bg)] p-2.5 text-[12px] text-[var(--danger)]">
                Tables missing RLS: {report.tables_without_rls.join(", ")}
              </div>
            ) : null}
            {report.categories_count !== undefined ? (
              <div className="text-[13px]">
                <span className="font-medium text-[var(--ink)]">Categories: </span>
                <span className="text-[var(--ink-2)]">{report.categories_count} (expected: 8)</span>
              </div>
            ) : null}
            {report.buckets_count !== undefined ? (
              <div className="text-[13px]">
                <span className="font-medium text-[var(--ink)]">Storage buckets: </span>
                <span className="text-[var(--ink-2)]">{report.buckets_count} (expected: 5)</span>
              </div>
            ) : null}
            {report.error ? (
              <div className="rounded-xl bg-[var(--cream)] p-3 text-[12px] text-[var(--cream-ink)]">
                {report.error}
              </div>
            ) : null}
          </Card>
        ) : null}

        <Button fullWidth onClick={runCheck} disabled={loading}>
          {loading ? "Checking…" : "Re-run health check"}
        </Button>
      </div>
    </div>
  );
}
