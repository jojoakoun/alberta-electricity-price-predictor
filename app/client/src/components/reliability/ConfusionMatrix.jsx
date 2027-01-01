import { formatNumber } from "../../i18n/formatters";
import { getLanguage } from "../../i18n/language";

/** Display actual classes by row and predicted classes by column. */
export function ConfusionMatrix({ title, tp, fp, fn, tn }) {
  const fr = getLanguage() === "fr";
  const counts = [tp, fp, fn, tn];

  if (!counts.every(value => Number.isInteger(value) && value >= 0)) {
    return null;
  }

  if (counts.reduce((sum, value) => sum + value, 0) === 0) {
    return null;
  }

  return (
    <section className="confusion-matrix">
      <table>
        <caption>{title}</caption>

        <thead>
          <tr>
            <th scope="col">
              {fr ? "Réel / Prévu" : "Actual / Predicted"}
            </th>
            <th scope="col">
              {fr ? "Sans pic" : "No spike"}
            </th>
            <th scope="col">Spike</th>
          </tr>
        </thead>

        <tbody>
          <tr>
            <th scope="row">
              {fr ? "Sans pic" : "No spike"}
            </th>
            <td className="matrix-correct">
              <small>TN</small>
              <strong>{formatNumber(tn, 0)}</strong>
            </td>
            <td className="matrix-error">
              <small>FP</small>
              <strong>{formatNumber(fp, 0)}</strong>
            </td>
          </tr>

          <tr>
            <th scope="row">Spike</th>
            <td className="matrix-error">
              <small>FN</small>
              <strong>{formatNumber(fn, 0)}</strong>
            </td>
            <td className="matrix-correct">
              <small>TP</small>
              <strong>{formatNumber(tp, 0)}</strong>
            </td>
          </tr>
        </tbody>
      </table>

      <p className="consumer-muted">
        {fr
          ? "TP : pics détectés · FP : fausses alertes · FN : pics manqués · TN : situations normales correctement identifiées."
          : "TP: detected spikes · FP: false alarms · FN: missed spikes · TN: correctly identified normal prices."}
      </p>
    </section>
  );
}
