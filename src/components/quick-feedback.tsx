import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  QUICK_MISSING_MAX,
  QUICK_USE_OPTIONS,
  submitQuickAnswer,
  submitQuickFollowUpContact,
  type QuickAnswer,
  type QuickResourceType,
} from "@/lib/feedback.functions";
import { trackEvent } from "@/lib/analytics";
import {
  RESEARCH_SURVEY_URL,
  followUpAnalyticsOption,
  markShownThisSession,
  wasShownThisSession,
} from "@/lib/quick-feedback";

function session(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * One-tap "Did this answer your question?" prompt.
 * - floating: desktop bottom-right; mobile in-flow at the end, shown only when reached.
 * - inline: renders in place and counts as shown when scrolled into view (end of reports).
 */
export function QuickFeedback({
  resourceType,
  resourcePath,
  recordId,
  recordType,
  active = true,
  variant = "floating",
}: {
  resourceType: QuickResourceType;
  resourcePath: string;
  recordId?: string;
  recordType?: "fee_record" | "fee_change" | "policy_change";
  active?: boolean;
  variant?: "floating" | "inline";
}) {
  const [visible, setVisible] = useState(false);
  const [blocked, setBlocked] = useState(true);
  const [answer, setAnswer] = useState<QuickAnswer | null>(null);
  const [step, setStep] = useState<"ask" | "follow" | "thanks">("ask");
  const [selectedUse, setSelectedUse] = useState<(typeof QUICK_USE_OPTIONS)[number] | null>(null);
  const [missing, setMissing] = useState("");
  const [email, setEmail] = useState("");
  const idRef = useRef<string | null>(null);
  const savedRef = useRef<Promise<unknown> | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const saveAnswer = useServerFn(submitQuickAnswer);
  const saveFollow = useServerFn(submitQuickFollowUpContact);

  useEffect(() => {
    setBlocked(wasShownThisSession(session(), resourcePath));
  }, [resourcePath]);

  const show = () => {
    if (visible) return;
    markShownThisSession(session(), resourcePath);
    setVisible(true);
    trackEvent("feedback_prompt_shown", { resource_type: resourceType });
  };

  useEffect(() => {
    if (blocked || visible || variant !== "floating" || !active) return;
    const media = window.matchMedia("(min-width: 768px)");
    if (media.matches) { show(); return; }
    if (!boxRef.current) return;
    const io = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { show(); io.disconnect(); }
    }, { threshold: 0.5 });
    io.observe(boxRef.current);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, blocked, variant]);

  useEffect(() => {
    if (blocked || visible || variant !== "inline" || !boxRef.current) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { show(); io.disconnect(); }
    }, { threshold: 0.5 });
    io.observe(boxRef.current);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocked, variant]);

  const dismissed = step === "ask" && blocked && !visible;
  if (variant === "floating" && !visible) return blocked || !active ? null : <div ref={boxRef} aria-hidden="true" className="h-px md:hidden" />;
  if (variant === "inline" && dismissed) return null;

  const tap = (a: QuickAnswer) => {
    if (answer) return;
    setAnswer(a);
    setStep("follow");
    trackEvent("feedback_answered", { answer: a, resource_type: resourceType });
    const id = crypto.randomUUID();
    idRef.current = id;
    savedRef.current = saveAnswer({ data: { id, resourceType, resourcePath, recordId, recordType, answer: a } }).catch(() => undefined);
  };

  const follow = async () => {
    if (!answer || !idRef.current) return;
    const followUp = answer === "yes" ? selectedUse : missing.trim();
    const followUpEmail = email.trim();
    if (!followUp && !followUpEmail) return;
    setStep("thanks");
    if (followUp) trackEvent("feedback_followup", { option: followUpAnalyticsOption(answer, followUp) });
    await savedRef.current;
    const id = idRef.current;
    const contact = followUpEmail ? { followUpEmail } : {};
    const payload = answer === "yes"
      ? { id, answer: "yes" as const, ...(followUp ? { followUp: followUp as (typeof QUICK_USE_OPTIONS)[number] } : {}), ...contact }
      : { id, answer: "no" as const, ...(followUp ? { followUp } : {}), ...contact };
    saveFollow({ data: payload }).catch(() => undefined);
  };

  const close = () => { setVisible(false); setBlocked(true); setStep("ask"); };

  const wrapper = variant === "floating"
    ? "relative w-full rounded-lg border border-border bg-card p-3 md:fixed md:bottom-4 md:right-4 md:z-50 md:w-[22rem] md:p-4 md:shadow-lg"
    : "relative mt-8 rounded-lg border border-border bg-card p-4";

  const emailField = (
    <div className="mt-3">
      <label htmlFor="quick-follow-up-email" className="text-xs font-medium text-foreground">Email (optional) — leave it if we may follow up with you.</label>
      <Input
        id="quick-follow-up-email"
        type="email"
        autoComplete="email"
        maxLength={254}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        className="mt-1.5"
      />
    </div>
  );

  return (
    <div ref={boxRef} className={wrapper} role="region" aria-label="Quick feedback">
      <Button type="button" variant="ghost" size="icon" onClick={close} aria-label="Dismiss" className="absolute right-1 top-1 h-7 w-7 text-muted-foreground">
        <X className="h-4 w-4" />
      </Button>

      {step === "ask" && (
        <div className="flex flex-wrap items-center gap-3 pr-6">
          <p className="text-sm font-medium text-foreground">Did this answer your question?</p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => tap("yes")}>Yes</Button>
            <Button size="sm" variant="outline" onClick={() => tap("no")}>No</Button>
          </div>
        </div>
      )}

      {step === "follow" && answer === "yes" && (
        <form className="pr-6" onSubmit={(event) => { event.preventDefault(); void follow(); }}>
          <p className="text-sm font-medium text-foreground">What will you use it for? <span className="font-normal text-muted-foreground">(optional)</span></p>
          <div className="mt-2 flex flex-wrap gap-2">
            {QUICK_USE_OPTIONS.map((option) => (
              <Button
                key={option}
                type="button"
                size="sm"
                variant={selectedUse === option ? "default" : "secondary"}
                aria-pressed={selectedUse === option}
                onClick={() => setSelectedUse((current) => current === option ? null : option)}
              >
                {option}
              </Button>
            ))}
          </div>
          {emailField}
          <div className="mt-3 flex items-center gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setStep("thanks")}>Skip</Button>
            <Button type="submit" size="sm" disabled={!selectedUse && !email.trim()}>Send</Button>
          </div>
        </form>
      )}

      {step === "follow" && answer === "no" && (
        <form className="pr-6" onSubmit={(event) => { event.preventDefault(); void follow(); }}>
          <label htmlFor="quick-missing" className="text-sm font-medium text-foreground">What was missing? <span className="font-normal text-muted-foreground">(optional)</span></label>
          <Textarea id="quick-missing" className="mt-2" rows={2} maxLength={QUICK_MISSING_MAX} value={missing} onChange={(event) => setMissing(event.target.value)} />
          <div className="mt-1 text-right text-xs text-muted-foreground">{missing.length}/{QUICK_MISSING_MAX}</div>
          {emailField}
          <div className="mt-3 flex items-center gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setStep("thanks")}>Skip</Button>
            <Button type="submit" size="sm" disabled={!missing.trim() && !email.trim()}>Send</Button>
          </div>
        </form>
      )}

      {step === "thanks" && (
        <div className="pr-6">
          <p className="text-sm font-medium text-foreground">Thank you for your feedback.</p>
          {RESEARCH_SURVEY_URL && (
            <a href={RESEARCH_SURVEY_URL} target="_blank" rel="noreferrer" className="mt-1 block text-sm text-primary hover:underline">
              Sell in the U.S.? Help with a 3-minute research survey →
            </a>
          )}
        </div>
      )}
    </div>
  );
}
