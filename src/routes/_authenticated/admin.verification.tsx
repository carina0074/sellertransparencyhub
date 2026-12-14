import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { AdminNav } from "@/components/layout/AdminNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createMonthlyVerification, getMonthlyVerifications } from "@/lib/monthly-verifications.functions";
import { formatVerificationMonth } from "@/lib/monthly-verifications";
import { formatVerificationDate } from "@/lib/coverage-statistics";
import { todayInEastern } from "@/lib/eastern-time";

export const Route = createFileRoute("/_authenticated/admin/verification")({
  ssr: false,
  component: MonthlyVerificationAdminPage,
  head: () => ({ meta: [{ title: "Monthly verification — Admin" }, { name: "robots", content: "noindex" }] }),
});

function MonthlyVerificationAdminPage() {
  const queryClient = useQueryClient();
  const fetchEntries = useServerFn(getMonthlyVerifications);
  const saveEntry = useServerFn(createMonthlyVerification);
  const { data: entries, isLoading, error } = useQuery({
    queryKey: ["monthly-verifications"],
    queryFn: () => fetchEntries(),
  });
  const [month, setMonth] = useState(() => todayInEastern().slice(0, 7));
  const [dateCompleted, setDateCompleted] = useState(() => todayInEastern());
  const [recordsChecked, setRecordsChecked] = useState("");
  const [recordsUpdated, setRecordsUpdated] = useState("");
  const [correctionsIssued, setCorrectionsIssued] = useState("0");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setFormError(null);
    setSaved(false);
    try {
      await saveEntry({ data: {
        month,
        date_completed: dateCompleted,
        records_checked: Number(recordsChecked),
        records_updated: Number(recordsUpdated),
        corrections_issued: Number(correctionsIssued),
        notes,
      } });
      setRecordsChecked("");
      setRecordsUpdated("");
      setCorrectionsIssued("0");
      setNotes("");
      setSaved(true);
      await queryClient.invalidateQueries({ queryKey: ["monthly-verifications"] });
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : "Unable to save the entry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-2xl font-semibold">Monthly verification</h1>
      <p className="mt-1 text-sm text-muted-foreground">Add a completed monthly check to the public Changelog. Saving an entry does not change fee records.</p>
      <div className="mt-2"><AdminNav /></div>

      <section className="mt-8 rounded-lg border border-border p-6" aria-labelledby="add-verification">
        <h2 id="add-verification" className="text-lg font-semibold">Add monthly entry</h2>
        <form className="mt-5 space-y-5" onSubmit={submit}>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="verification-month">Month</Label><Input id="verification-month" type="month" required value={month} onChange={(event) => setMonth(event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="verification-completed">Date completed</Label><Input id="verification-completed" type="date" required value={dateCompleted} onChange={(event) => setDateCompleted(event.target.value)} /></div>
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            <div className="space-y-2"><Label htmlFor="records-checked">Records checked</Label><Input id="records-checked" type="number" min="0" step="1" required value={recordsChecked} onChange={(event) => setRecordsChecked(event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="records-updated">Records updated</Label><Input id="records-updated" type="number" min="0" step="1" required value={recordsUpdated} onChange={(event) => setRecordsUpdated(event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="corrections-issued">Corrections issued</Label><Input id="corrections-issued" type="number" min="0" step="1" required value={correctionsIssued} onChange={(event) => setCorrectionsIssued(event.target.value)} /></div>
          </div>
          <div className="space-y-2"><Label htmlFor="verification-notes">Notes (optional)</Label><Textarea id="verification-notes" maxLength={2000} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Public notes about this monthly check" /></div>
          {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
          {saved && <p role="status" className="text-sm text-primary">Monthly verification entry saved.</p>}
          <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Add to Changelog"}</Button>
        </form>
      </section>

      <section className="mt-10" aria-labelledby="saved-verifications">
        <h2 id="saved-verifications" className="text-lg font-semibold">Saved entries</h2>
        {isLoading && <p className="mt-4 text-sm text-muted-foreground">Loading…</p>}
        {error && <p className="mt-4 text-sm text-destructive">Unable to load saved entries.</p>}
        {entries?.length === 0 && <p className="mt-4 text-sm text-muted-foreground">No monthly verification entries yet.</p>}
        {entries && entries.length > 0 && <div className="mt-4 divide-y divide-border rounded-lg border border-border">
          {entries.map((entry) => <article key={entry.id} className="p-4 text-sm">
            <div className="flex flex-wrap justify-between gap-2"><h3 className="font-medium">{formatVerificationMonth(entry.month)}</h3><span className="text-muted-foreground">Completed {formatVerificationDate(entry.date_completed)}</span></div>
            <p className="mt-2 text-muted-foreground">{entry.records_checked} checked · {entry.records_updated} updated · {entry.corrections_issued} corrections</p>
            {entry.notes && <p className="mt-2 text-muted-foreground">{entry.notes}</p>}
          </article>)}
        </div>}
      </section>
    </main>
  );
}
