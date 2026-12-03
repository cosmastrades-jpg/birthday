import { Link } from "wouter";
import { ArrowRight, Heart, Music2, Sparkles } from "lucide-react";
import { useState } from "react";
import MemoryCard, { type MemoryCardKind } from "@/components/MemoryCard";
import { DEFAULT_CELEBRATION } from "@/lib/celebration";

const tabs: { id: MemoryCardKind; eyebrow: string; title: string; note: string }[] = [
  { id: "love", eyebrow: "Open the first note", title: "Why I love you", note: "A few of the million reasons." },
  { id: "reminder", eyebrow: "Press play", title: "What reminds me of you", note: "The little things + a soundtrack." },
  { id: "birthday", eyebrow: "Save this one", title: "Your birthday message", note: "A wish made just for you." },
];

export default function Home() {
  const [activeTab, setActiveTab] = useState<MemoryCardKind>("love");
  const activeIndex = tabs.findIndex(tab => tab.id === activeTab);
  const data = DEFAULT_CELEBRATION;

  return (
    <main className="site-shell">
      <div className="paper-grain" aria-hidden="true" />
      <header className="topbar container">
        <Link href="/" className="brand-mark"><span className="brand-mark__seal"><Heart size={15} fill="currentColor" /></span><span>little birthday love</span></Link>
        <Link href="/create" className="topbar__link">Make your own <ArrowRight size={16} /></Link>
      </header>

      <section className="hero container">
        <div className="hero__copy">
          <span className="eyebrow hero__eyebrow"><Sparkles size={15} /> a tiny digital keepsake</span>
          <h1>For the person who makes life feel <em>more golden.</em></h1>
          <p className="hero__dek">Three little windows into why someone is loved. Tap a photo to open the next page.</p>
          <div className="hero__signature"><span className="signature-line" /> with all my heart</div>
        </div>
        <div className="hero__aside">
          <span className="hero__date">birthday edition <span>✦</span></span>
          <p>Made slowly, with a little extra feeling.</p>
        </div>
      </section>

      <section className="memory-board container" aria-label="Birthday memories">
        <div className="board-intro">
          <span className="eyebrow">the memory board</span>
          <p>Start anywhere. Stay for the feeling.</p>
        </div>
        <div className="memory-grid">
          {tabs.map((tab, index) => (
            <MemoryCard
              key={tab.id}
              kind={tab.id}
              eyebrow={tab.eyebrow}
              title={tab.title}
              note={tab.note}
              active={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
            />
          ))}
        </div>

        <div className="memory-detail">
          <div className="memory-detail__index">0{activeIndex + 1} / 03</div>
          {activeTab === "love" && (
            <div className="memory-detail__content">
              <div><span className="eyebrow">a list I could never finish</span><h2>Reasons why I love you</h2></div>
              <ol className="reason-list">{data.reasons.map((reason, index) => <li key={reason}><span>0{index + 1}</span>{reason}</li>)}</ol>
            </div>
          )}
          {activeTab === "reminder" && (
            <div className="memory-detail__content">
              <div><span className="eyebrow">the soundtrack of us</span><h2>What reminds me of you</h2></div>
              <div className="reminder-detail"><p>{data.reminder}</p><div className="music-player"><div className="music-player__icon"><Music2 size={19} /></div><div className="music-player__copy"><strong>{data.musicTitle}</strong><span>press play, think of me</span></div><audio controls preload="none" src={data.musicUrl}>Your browser does not support audio.</audio></div></div>
            </div>
          )}
          {activeTab === "birthday" && (
            <div className="memory-detail__content">
              <div><span className="eyebrow">the one with the candles</span><h2>Happy birthday, you.</h2></div>
              <div className="birthday-note"><p>{data.birthdayMessage}</p><div className="birthday-note__signoff">always cheering for you <Heart size={17} fill="currentColor" /></div></div>
            </div>
          )}
        </div>
      </section>

      <section className="creator-banner container">
        <div><span className="eyebrow">make it yours</span><h2>Want to send your own little love letter?</h2><p>Personalize the words, add a song, and make a birthday surprise that feels like you.</p></div>
        <Link href="/create" className="button button--dark">Create a birthday page <ArrowRight size={17} /></Link>
      </section>

      <footer className="footer container"><span>little birthday love</span><span>made for the very special ones</span></footer>
    </main>
  );
}
