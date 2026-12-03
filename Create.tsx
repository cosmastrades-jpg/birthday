import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, ArrowRight, Check, Copy, ExternalLink, Heart, Loader2, Music2, Sparkles } from "lucide-react";
import MemoryCard from "@/components/MemoryCard";
import { queryStkPayment, startStkPush } from "@/lib/api";
import { createPreviewUrl, DEFAULT_CELEBRATION, normalizeCelebration, type CelebrationData } from "@/lib/celebration";

const PENDING_PAYMENT_KEY = "little-birthday-love-pending-payment";

export default function Create() {
  const [form, setForm] = useState<CelebrationData>(DEFAULT_CELEBRATION);
  const [phone, setPhone] = useState("");
  const [active, setActive] = useState<"love" | "reminder" | "birthday">("love");
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [shareUrl, setShareUrl] = useState("");

  const normalized = useMemo(() => normalizeCelebration(form), [form]);

  useEffect(() => {
    const raw = sessionStorage.getItem(PENDING_PAYMENT_KEY);
    if (!raw) return;
    try {
      const pending = JSON.parse(raw) as { checkoutRequestId: string; draftToken: string; phone: string };
      if (pending.checkoutRequestId && pending.draftToken) {
        setPhone(pending.phone || "");
        void pollPayment(pending.checkoutRequestId, pending.draftToken);
      }
    } catch {
      sessionStorage.removeItem(PENDING_PAYMENT_KEY);
    }
    // The saved pending payment is intentionally checked once after a refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function pollPayment(checkoutRequestId: string, draftToken: string) {
    setBusy(true);
    setStatusMessage("Check your phone and enter your M-Pesa PIN. Waiting for confirmation…");
    try {
      for (let attempt = 0; attempt < 24; attempt += 1) {
        const result = await queryStkPayment(checkoutRequestId, draftToken);
        if (result.status === "paid" && result.paidToken) {
          const url = `${window.location.origin}/surprise?token=${encodeURIComponent(result.paidToken)}`;
          setShareUrl(url);
          setStatusMessage("Payment confirmed — your birthday page is ready to share.");
          sessionStorage.removeItem(PENDING_PAYMENT_KEY);
          return;
        }
        if (result.status === "failed") throw new Error(result.message);
        await new Promise(resolve => window.setTimeout(resolve, 4000));
      }
      setStatusMessage("The prompt is taking a little longer than expected. Keep this page open and tap the button again to check.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "We could not confirm the payment yet.");
    } finally {
      setBusy(false);
    }
  }

  function updateField<K extends keyof CelebrationData>(field: K, value: CelebrationData[K]) {
    setForm(previous => ({ ...previous, [field]: value }));
  }

  function updateReason(index: number, value: string) {
    setForm(previous => ({ ...previous, reasons: previous.reasons.map((reason, reasonIndex) => reasonIndex === index ? value : reason) }));
  }

  function openPreview() {
    window.location.assign(createPreviewUrl(normalized));
  }

  async function handleCheckout() {
    if (!phone.trim()) {
      setStatusMessage("Add the Kenyan M-Pesa number that should receive the prompt.");
      return;
    }
    setBusy(true);
    setStatusMessage("Sending the KSh 55 M-Pesa prompt…");
    try {
      const result = await startStkPush(normalized, phone);
      sessionStorage.setItem(PENDING_PAYMENT_KEY, JSON.stringify({ checkoutRequestId: result.checkoutRequestId, draftToken: result.draftToken, phone }));
      await pollPayment(result.checkoutRequestId, result.draftToken);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Could not start the M-Pesa prompt.");
      setBusy(false);
    }
  }

  async function copyShareUrl() {
    if (!shareUrl) return;
    await navigator.clipboard?.writeText(shareUrl);
    setStatusMessage("Link copied — send a little birthday magic.");
  }

  return (
    <main className="site-shell creator-page">
      <div className="paper-grain" aria-hidden="true" />
      <header className="topbar container"><Link href="/" className="brand-mark"><span className="brand-mark__seal"><Heart size={15} fill="currentColor" /></span><span>little birthday love</span></Link><Link href="/" className="topbar__link"><ArrowLeft size={16} /> Back to template</Link></header>

      <section className="creator-hero container"><div><span className="eyebrow hero__eyebrow"><Sparkles size={15} /> your version starts here</span><h1>Make it feel like <em>you.</em></h1><p>Fill in the little details, preview the surprise, then pay KSh 55 by M-Pesa to unlock a shareable link.</p></div><div className="price-badge"><span>one-time</span><strong>KSh 55</strong><small>via M-Pesa STK Push</small></div></section>

      <section className="creator-layout container">
        <form className="editor-panel" onSubmit={event => { event.preventDefault(); void handleCheckout(); }}>
          <div className="editor-panel__heading"><div><span className="eyebrow">the letter writer</span><h2>Personalize your surprise</h2></div><span className="editor-step">01 / 02</span></div>
          <label>Birthday person<input value={form.recipientName} onChange={event => updateField("recipientName", event.target.value)} placeholder="e.g. Amina" /></label>
          <label>From<input value={form.fromName} onChange={event => updateField("fromName", event.target.value)} placeholder="e.g. Cosmas" /></label>
          <label>M-Pesa number for the KSh 55 prompt<input value={phone} onChange={event => setPhone(event.target.value)} placeholder="0712 345 678" inputMode="tel" autoComplete="tel" /></label>
          <label>Opening line<textarea value={form.intro} onChange={event => updateField("intro", event.target.value)} rows={2} /></label>
          <fieldset><legend>Reasons why I love you</legend>{form.reasons.slice(0, 3).map((reason, index) => <label key={index} className="reason-input"><span>0{index + 1}</span><input value={reason} onChange={event => updateReason(index, event.target.value)} /></label>)}</fieldset>
          <label>What reminds me of you<textarea value={form.reminder} onChange={event => updateField("reminder", event.target.value)} rows={3} /></label>
          <div className="two-col"><label>Music title<input value={form.musicTitle} onChange={event => updateField("musicTitle", event.target.value)} /></label><label>Music URL<input type="url" value={form.musicUrl} onChange={event => updateField("musicUrl", event.target.value)} /></label></div>
          <label>Birthday message<textarea value={form.birthdayMessage} onChange={event => updateField("birthdayMessage", event.target.value)} rows={5} /></label>
          <div className="editor-actions"><button className="button button--outline" type="button" onClick={openPreview}><ExternalLink size={16} /> Preview page</button><button className="button button--dark" type="submit" disabled={busy}>{busy ? <Loader2 className="spin" size={17} /> : <Heart size={17} fill="currentColor" />} {busy ? "Waiting for M-Pesa…" : "Pay KSh 55 & create link"} <ArrowRight size={16} /></button></div>
          {statusMessage && <p className="form-status" role="status">{statusMessage}</p>}
          {shareUrl && <div className="share-reveal"><div className="share-reveal__icon"><Check size={18} /></div><div><span className="eyebrow">your page is ready</span><strong>{shareUrl}</strong></div><button className="icon-button" type="button" onClick={() => void copyShareUrl()} aria-label="Copy share link"><Copy size={17} /></button></div>}
        </form>

        <aside className="preview-panel"><div className="preview-panel__top"><span className="eyebrow">live preview</span><span className="preview-dot"><span /> updating</span></div><div className="mini-letter"><span className="mini-letter__label">birthday edition ✦</span><h3>For <em>{normalized.recipientName || "your favorite person"}</em></h3><p>{normalized.intro}</p><div className="mini-cards">{(["love", "reminder", "birthday"] as const).map((kind, index) => <MemoryCard key={kind} kind={kind} eyebrow={`0${index + 1}`} title={kind === "love" ? "Love" : kind === "reminder" ? "Reminds me" : "Birthday"} note="tap to open" active={active === kind} onClick={() => setActive(kind)} />)}</div><div className="mini-detail"><span className="eyebrow">{active === "love" ? "reasons why" : active === "reminder" ? "the soundtrack" : "a note for you"}</span><p>{active === "love" ? normalized.reasons[0] : active === "reminder" ? normalized.reminder : normalized.birthdayMessage}</p>{active === "reminder" && <div className="mini-audio"><Music2 size={14} /> {normalized.musicTitle}</div>}</div><div className="mini-signoff">made with love by {normalized.fromName || "someone special"} <Heart size={14} fill="currentColor" /></div></div></aside>
      </section>

      <section className="how-it-works container"><div><span className="eyebrow">how it works</span><h2>One page. One little surprise.</h2></div><div className="how-steps"><div><span>01</span><strong>Write the feeling</strong><p>Fill in the words that only you would say.</p></div><div><span>02</span><strong>Confirm on M-Pesa</strong><p>Get a secure KSh 55 STK prompt on your phone.</p></div><div><span>03</span><strong>Send the surprise</strong><p>Drop the link in their messages and wait for the smile.</p></div></div></section>
    </main>
  );
}
