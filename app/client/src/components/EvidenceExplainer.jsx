import { Card } from "./Card";
import { copy } from "../copy";

export function EvidenceExplainer() {
  const t = copy.reliability;
  return (
    <Card className="space-y-[var(--space-3)]">
      <h2>{t.learnTitle}</h2>
      <p>{t.learnDescription}</p>
      <a className="font-semibold text-[var(--color-brand)] underline" href="/reliability">{t.linkTitle}</a>
      <div className="border-t border-[var(--color-border)] pt-[var(--space-3)]">
        <h3>{t.marketTitle}</h3>
        <p className="mt-2 text-[var(--color-text-muted)]">{t.marketDescription}</p>
      </div>
    </Card>
  );
}
