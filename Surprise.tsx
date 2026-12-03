import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, Heart, Music2, Sparkles } from "lucide-react";
import MemoryCard, { type MemoryCardKind } from "@/components/MemoryCard";
import { resolveShareToken } from "@/lib/api";
import { decodePreview, DEFAULT_CELEBRATION, type CelebrationData } from "@/lib/celebration";

export default function Surprise() {
  const [, navigate] = useLocation();
  const [data, setData] = useState<CelebrationData | null>(null);
  const [activeTab, setActiveTab] = useState<MemoryCardKind>("love");
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const preview = decodePreview(params.get("preview"));
    if (preview) {
      setData(preview);
      return;
    }
    const token = params.get("token");
    if (!token) {
      setLocked(true);
      return;
    }
    resolveShareToken(token)
      .then(result => setData(result.data))
      .catch(() => setLocked(true));
  }, []);

  if (locked) {
    return <main className="locked-page site-shell"><div className="paper-grain" aria-hidden="true" /><div className="locked-card"><span className="brand-mark__seal"><Heart size={20} fill="currentColor" /></span><span className="eyebrow">almost there</span><h1>This birthday page is still waiting to be unlocked.</h1><p>Go back to the creator page, complete the KSh 55 M-Pesa payment, and your share link will appear.</p><Link href="/create" className="button button--dark">Create a page <ArrowLeft size={17} /></Link></div></main>;
  }

  if (!data) return <main className="locked-page site-shell"><div className="loader-heart"><Heart size={28} fill="currentColor" /></div></main>;

  const tabs: { id: MemoryCardKind; eyebrow: string; title: string; note: string }[] = [
    { id: "love", eyebrow: "open the first note", title: "Why I love you", note: "a few of the million reasons" },
    { id: "reminder", eyebrow: "press play", title: "What reminds me of you", note: "the little things + a soundtrack" },
    { id: "birthday", eyebrow: "save this one", title: "Your birthday message", note: "a wish made just for you" },
  ];

  return (
    <main className="site-shell surprise-page">
      <div className="paper-grain" aria-hidden="true" />
      <header className="topbar container"><Link href="/" className="brand-mark"><span className="brand-mark__seal"><Heart size={15} fill="currentColor" /></span><span>little birthday love</span></Link><Link href="/create" className="topbar__link">Make one for someone <Sparkles size={15} /></Link></header>
      <section className="surprise-hero container"><span className="eyebrow hero__eyebrow"><Sparkles size={15} /> a birthday note for {data.recipientName}</span><h1>For you, <em>{data.recipientName}.</em></h1><p>{data.intro}</p><div className="hero__signature"><span className="signature-line" /> with love, {data.fromName}</div></section>
      <section className="memory-board container" aria-label="Personal birthday memories"><div className="board-intro"><span className="eyebrow">three little windows</span><p>Tap a photo. Keep the feeling.</p></div><div className="memory-grid">{tabs.map(tab => <MemoryCard key={tab.id} kind={tab.id} eyebrow={tab.eyebrow} title={tab.title} note={tab.note} active={activeTab === tab.id} onClick={() => setActiveTab(tab.id)} />)}</div><div className="memory-detail">{activeTab === "love" && <div className="memory-detail__content"><div><span className="eyebrow">a list I could never finish</span><h2>Reasons why I love you</h2></div><ol className="reason-list">{data.reasons.map((reason, index) => <li key={reason}><span>0{index + 1}</span>{reason}</li>)}</ol></div>}{activeTab === "reminder" && <div className="memory-detail__content"><div><span className="eyebrow">the soundtrack of us</span><h2>What reminds me of you</h2></div><div className="reminder-detail"><p>{data.reminder}</p><div className="music-player"><div className="music-player__icon"><Music2 size={19} /></div><div className="music-player__copy"><strong>{data.musicTitle}</strong><span>press play, think of me</span></div><audio controls preload="none" src={data.musicUrl}>Your browser does not support audio.</audio></div></div></div>}{activeTab === "birthday" && <div className="memory-detail__content"><div><span className="eyebrow">the one with the candles</span><h2>Happy birthday, you.</h2></div><div className="birthday-note"><p>{data.birthdayMessage}</p><div className="birthday-note__signoff">always cheering for you <Heart size={17} fill="currentColor" /></div></div></div>}</div></section>
      <section className="surprise-footer container"><div className="surprise-footer__heart"><Heart size={28} fill="currentColor" /></div><div><span className="eyebrow">keep this close</span><h2>Some people are the present.</h2><p>Happy birthday, {data.recipientName}. May this year be soft, bright, and full of your kind of magic.</p></div></section>
      <footer className="footer container"><span>little birthday love</span><button className="footer__back" type="button" onClick={() => navigate("/")}>back to the beginning</button></footer>
    </main>
  );
}
