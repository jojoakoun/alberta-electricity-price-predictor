import { Link } from "react-router";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { copy } from "../copy";

export function ConsumerEvidenceLinks() {
  const t = copy.reliability;
  return (
    <aside className="grid gap-[var(--space-3)]">
      <Link to="/reliability" className="product-link-card">
        <ShieldCheck aria-hidden="true" size={22} className="shrink-0" />
        <span><strong>{t.linkTitle}</strong><small>{t.linkDescription}</small></span>
        <ArrowRight aria-hidden="true" size={20} />
      </Link>
      <div className="text-sm text-[var(--color-text-muted)] leading-relaxed">
        <strong className="text-[var(--color-text)]">{t.marketTitle}. </strong>{t.marketDescription}
      </div>
    </aside>
  );
}
