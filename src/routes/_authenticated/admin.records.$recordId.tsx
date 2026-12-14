import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { ExternalLink } from "lucide-react";
import { AdminNav } from "@/components/layout/AdminNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getAdminFeeRecord, markAdminFeeRecordVerifiedToday, updateAdminFeeRecord, type AdminFeeRecord } from "@/lib/admin-record-edit.functions";
import { isAllowedArchiveUrl } from "@/lib/admin-record-edit";
import { formatVerificationDate } from "@/lib/coverage-statistics";
import { formatEasternTimestamp } from "@/lib/eastern-time";
import { changedJsonKeys, formatHistoryJsonValue } from "@/lib/history-json";

export const Route = createFileRoute("/_authenticated/admin/records/$recordId")({
  ssr: false,
  component: AdminRecordEditPage,
  head: () => ({ meta: [{ title: "Edit fee record — Admin" }, { name: "robots", content: "noindex" }] }),
});

function AdminRecordEditPage() {
  const { recordId } = useParams({ from: "/_authenticated/admin/records/$recordId" });
  const fetchRecord = useServerFn(getAdminFeeRecord);
  const { data: record, isLoading, error } = useQuery({
    queryKey: ["admin-fee-record", recordId],
    queryFn: () => fetchRecord({ data: { recordId } }),
  });
  return <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
    <Link to="/admin/data-quality" className="text-sm text-primary hover:underline">← Back to Data quality</Link>
    <div className="mt-4"><AdminNav /></div>
    {isLoading && <p className="mt-8 text-sm text-muted-foreground">Loading…</p>}
    {error && <p className="mt-8 text-sm text-destructive">Unable to open this record. Admin access is required.</p>}
    {record && <EditRecord key={record.id} initialRecord={record} />}
  </main>;
}

function EditRecord({ initialRecord }: { initialRecord: AdminFeeRecord }) {
  const queryClient = useQueryClient();
  const saveRecord = useServerFn(updateAdminFeeRecord);
  const markVerified = useServerFn(markAdminFeeRecordVerifiedToday);
  const [sourceUrl, setSourceUrl] = useState(initialRecord.source_url);
  const [archiveUrl, setArchiveUrl] = useState(initialRecord.archive_url ?? "");
  const [sourceTitle, setSourceTitle] = useState(initialRecord.source_title);
  const [notes, setNotes] = useState(initialRecord.notes ?? "");
  const [verificationStatus, setVerificationStatus] = useState(initialRecord.verification_status);
  const [references, setReferences] = useState(initialRecord.references);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-fee-record", initialRecord.id] }),
      queryClient.invalidateQueries({ queryKey: ["data-quality-records"] }),
      queryClient.invalidateQueries({ queryKey: ["fee-records"] }),
      queryClient.invalidateQueries({ queryKey: ["fee-stats"] }),
      queryClient.invalidateQueries({ queryKey: ["archive-links"] }),
    ]);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(null); setStatus(null);
    try {
      await saveRecord({ data: {
        recordId: initialRecord.id, sourceUrl, archiveUrl, sourceTitle, notes, verificationStatus, references,
      } });
      setStatus("Record saved. Last verified was not changed.");
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save the record.");
    } finally { setBusy(false); }
  }

  async function verifyToday() {
    setBusy(true); setError(null); setStatus(null);
    try {
      const result = await markVerified({ data: { recordId: initialRecord.id } });
      setStatus(`Marked as verified ${formatVerificationDate(result.lastVerified)}.`);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update the verification date.");
    } finally { setBusy(false); }
  }

  function updateReference(index: number, field: "title" | "url" | "quote" | "heading", value: string) {
    setReferences((current) => current.map((reference, i) => i === index ? { ...reference, [field]: value } : reference));
  }

  return <>
    <div className="mt-8 flex flex-wrap items-start justify-between gap-5">
      <div>
        <p className="text-sm text-muted-foreground">{initialRecord.marketplace}</p>
        <h1 className="mt-1 text-2xl font-semibold">{initialRecord.fee_name}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{initialRecord.category} · {initialRecord.fee_type}</p>
      </div>
      <div className="rounded-lg border border-border p-4">
        <p className="text-sm text-muted-foreground">Last verified</p>
        <p className="mt-1 text-lg font-semibold">{formatVerificationDate(initialRecord.last_verified)}</p>
        <p className="mt-2 max-w-56 text-xs text-muted-foreground">Ordinary saves never change this date. Use the separate verification button below only after checking the official source.</p>
      </div>
    </div>

    <form onSubmit={submit} className="mt-8 space-y-8">
      <section className="grid gap-5 rounded-lg border border-border p-6 sm:grid-cols-2" aria-labelledby="source-details">
        <h2 id="source-details" className="text-lg font-semibold sm:col-span-2">Official source</h2>
        <div className="space-y-2 sm:col-span-2"><Label htmlFor="record-source-url">Source URL</Label><Input id="record-source-url" type="url" required value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} /></div>
        <div className="space-y-2 sm:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="record-archive-url">Archived source URL</Label>
            {isAllowedArchiveUrl(archiveUrl) && <a href={archiveUrl.trim()} target="_blank" rel="noreferrer" aria-label="Open archived source" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">Open <ExternalLink className="h-3 w-3" /></a>}
          </div>
          <Input id="record-archive-url" type="url" value={archiveUrl} onChange={(event) => setArchiveUrl(event.target.value)} placeholder="https://web.archive.org/…" aria-describedby="record-archive-help" />
          <p id="record-archive-help" className="text-xs text-muted-foreground">Use an HTTPS link on web.archive.org, archive.ph or archive.today.</p>
        </div>
        <div className="space-y-2 sm:col-span-2"><Label htmlFor="record-source-title">Source title</Label><Input id="record-source-title" required value={sourceTitle} onChange={(event) => setSourceTitle(event.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="record-status">Verification status</Label><select id="record-status" value={verificationStatus} onChange={(event) => setVerificationStatus(event.target.value as typeof verificationStatus)} className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm">
          <option value="verified_current_value">Current value checked against source</option><option value="partially_verified">Partially verified</option><option value="verification_pending">Verification pending</option>
        </select></div>
        <div className="space-y-2 sm:col-span-2"><Label htmlFor="record-notes">Public notes</Label><Textarea id="record-notes" value={notes} onChange={(event) => setNotes(event.target.value)} /></div>
      </section>

      <section aria-labelledby="reference-evidence">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 id="reference-evidence" className="text-lg font-semibold">Reference evidence</h2><p className="mt-1 text-sm text-muted-foreground">Quotes must be copied word for word from the official source.</p></div><Button type="button" variant="outline" onClick={() => setReferences((current) => [...current, { title: "", url: sourceUrl, quote: "", heading: "" }])}>Add reference</Button></div>
        <div className="mt-4 space-y-4">{references.map((reference, index) => <fieldset key={index} className="rounded-lg border border-border p-5">
          <legend className="px-1 text-sm font-medium">Reference {index + 1}</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor={`reference-title-${index}`}>Reference title</Label><Input id={`reference-title-${index}`} required value={reference.title} onChange={(event) => updateReference(index, "title", event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor={`reference-heading-${index}`}>Source section heading</Label><Input id={`reference-heading-${index}`} required value={reference.heading} onChange={(event) => updateReference(index, "heading", event.target.value)} /></div>
            <div className="space-y-2 sm:col-span-2"><Label htmlFor={`reference-url-${index}`}>Reference URL</Label><Input id={`reference-url-${index}`} type="url" required value={reference.url} onChange={(event) => updateReference(index, "url", event.target.value)} /></div>
            <div className="space-y-2 sm:col-span-2"><Label htmlFor={`reference-quote-${index}`}>Verbatim quote</Label><Textarea id={`reference-quote-${index}`} value={reference.quote} onChange={(event) => updateReference(index, "quote", event.target.value)} /></div>
          </div>
          <Button type="button" variant="ghost" className="mt-3 text-destructive" onClick={() => setReferences((current) => current.filter((_, i) => i !== index))}>Remove reference</Button>
        </fieldset>)}</div>
        {references.length === 0 && <p className="mt-4 text-sm text-muted-foreground">No references. Add at least one complete reference before changing evidence.</p>}
      </section>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {status && <p role="status" className="text-sm text-primary">{status}</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={busy}>{busy ? "Working…" : "Save record"}</Button>
        <Button type="button" variant="outline" disabled={busy} onClick={verifyToday}>Mark as verified today</Button>
      </div>
      <p className="text-xs text-muted-foreground">Saving does not change the verification date. Mark as verified today is a separate action.</p>
    </form>

    <section className="mt-12" aria-labelledby="record-history">
      <h2 id="record-history" className="text-lg font-semibold">Edit history</h2>
      <p className="mt-1 text-sm text-muted-foreground">Every changed field is logged with its old and new value, including verification-only updates.</p>
      {initialRecord.history.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">No edits have been logged for this record.</p> : <div className="mt-4 overflow-x-auto rounded-lg border border-border"><table className="w-full min-w-[800px] text-sm">
        <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground"><tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Field</th><th className="px-4 py-3">Old value</th><th className="px-4 py-3">New value</th></tr></thead>
        <tbody>{initialRecord.history.map((entry) => <tr key={entry.id} className="border-t border-border align-top">
          <td className="whitespace-nowrap px-4 py-3">{formatEasternTimestamp(entry.changed_at)}</td><td className="px-4 py-3 font-medium">{entry.field_changed}</td><HistoryValues oldValue={entry.old_value} newValue={entry.new_value} />
        </tr>)}</tbody>
      </table></div>}
    </section>
  </>;
}

function HistoryValues({ oldValue, newValue }: { oldValue: unknown; newValue: unknown }) {
  const [showFull, setShowFull] = useState(false);
  const changes = changedJsonKeys(oldValue, newValue);
  if (changes === null) return <>
    <td className="max-w-80 px-4 py-3"><HistoryValue value={oldValue} /></td>
    <td className="max-w-80 px-4 py-3"><HistoryValue value={newValue} /></td>
  </>;
  return <td colSpan={2} className="max-w-2xl px-4 py-3">
    <ul className="space-y-1.5" aria-label="Changed JSON keys">
      {changes.map((change) => <li key={change.key} className="break-words text-xs">
        <span className="font-medium">{change.key}:</span>{" "}
        <span className="text-muted-foreground">{formatHistoryJsonValue(change.oldValue)}</span>{" "}→{" "}
        <span>{formatHistoryJsonValue(change.newValue)}</span>
      </li>)}
      {changes.length === 0 && <li className="text-xs text-muted-foreground">No changed keys detected.</li>}
    </ul>
    <Button type="button" variant="outline" size="sm" className="mt-3" aria-expanded={showFull} onClick={() => setShowFull((current) => !current)}>
      {showFull ? "Hide full values" : "Show full values"}
    </Button>
    {showFull && <div className="mt-3 grid gap-3 md:grid-cols-2">
      <div><p className="mb-1 text-xs font-medium">Old full value</p><HistoryValue value={oldValue} /></div>
      <div><p className="mb-1 text-xs font-medium">New full value</p><HistoryValue value={newValue} /></div>
    </div>}
  </td>;
}

function HistoryValue({ value }: { value: unknown }) {
  if (value === null || value === undefined) return <span className="text-muted-foreground">Empty</span>;
  const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  return <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words font-sans text-xs text-muted-foreground">{text}</pre>;
}
