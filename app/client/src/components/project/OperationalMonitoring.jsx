import { Card } from "../Card";
import { Reveal } from "../motion/Reveal";
import { copy } from "../../copy";

export function OperationalMonitoring() {
  const t = copy.reliability;
  const steps = t.projectSteps;
  return (
    <Reveal>
      <section aria-labelledby="operational-monitoring" className="project-section-panel project-section-soft">
        <h2 id="operational-monitoring">{t.projectTitle}</h2>
        <p className="text-[var(--color-text-muted)]">{t.projectDescription}</p>
        <div className="grid gap-[var(--space-3)] md:grid-cols-3">
          {["history", "monitoring", "lifecycle"].map((key) => (
            <Card key={key} className="project-interactive-card space-y-2">
              <h3>{steps[key]}</h3>
              <p className="text-[var(--color-text-muted)]">{steps[key + "Description"]}</p>
            </Card>
          ))}
        </div>
        <a className="font-semibold text-[var(--color-brand)] underline" href="/reliability">{t.linkTitle}</a>
      </section>
    </Reveal>
  );
}
