import { ArrowUpRight, Camera, Gift, Heart, Music2 } from "lucide-react";
import type { ReactNode } from "react";

export type MemoryCardKind = "love" | "reminder" | "birthday";

type MemoryCardProps = {
  kind: MemoryCardKind;
  eyebrow: string;
  title: string;
  note: string;
  active?: boolean;
  onClick: () => void;
  children?: ReactNode;
};

const cardVisuals: Record<MemoryCardKind, { className: string; icon: ReactNode; stamp: string }> = {
  love: {
    className: "memory-card--coral",
    icon: <Heart size={42} strokeWidth={1.7} fill="currentColor" />,
    stamp: "keepsake 01",
  },
  reminder: {
    className: "memory-card--gold",
    icon: <Music2 size={42} strokeWidth={1.7} />,
    stamp: "mixtape 02",
  },
  birthday: {
    className: "memory-card--plum",
    icon: <Gift size={42} strokeWidth={1.7} />,
    stamp: "wish 03",
  },
};

export default function MemoryCard({ kind, eyebrow, title, note, active, onClick, children }: MemoryCardProps) {
  const visual = cardVisuals[kind];

  return (
    <button className={`memory-card ${visual.className} ${active ? "is-active" : ""}`} onClick={onClick} type="button">
      <span className="memory-card__tape" aria-hidden="true" />
      <span className="memory-card__photo">
        <span className="memory-card__photo-glow" aria-hidden="true" />
        <span className="memory-card__icon">{visual.icon}</span>
        <span className="memory-card__camera" aria-hidden="true"><Camera size={15} /></span>
        <span className="memory-card__stamp">{visual.stamp}</span>
      </span>
      <span className="memory-card__copy">
        <span className="eyebrow">{eyebrow}</span>
        <strong>{title}</strong>
        <span className="memory-card__note">{note}</span>
      </span>
      <span className="memory-card__arrow" aria-hidden="true"><ArrowUpRight size={19} /></span>
      {children}
    </button>
  );
}
