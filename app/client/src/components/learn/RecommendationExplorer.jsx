
import { useState } from "react";
import { Card } from "../Card";
import { getLanguage } from "../../i18n/language";

export function RecommendationExplorer() {
  const fr = getLanguage() === "fr";
  const [selected, setSelected] = useState("stable");

  const trends = [
    {
      id: "falling",
      label: fr ? "En baisse" : "Falling prices",
      price: 2,
      description: fr
        ? "Les estimations diminuent aux heures comparées."
        : "Estimated prices decrease across the selected times.",
    },
    {
      id: "stable",
      label: fr ? "Stables" : "Stable prices",
      price: 3,
      description: fr
        ? "Les estimations restent relativement proches."
        : "Estimated prices remain relatively similar.",
    },
    {
      id: "rising",
      label: fr ? "En hausse" : "Rising prices",
      price: 4,
      description: fr
        ? "Les estimations augmentent aux heures comparées."
        : "Estimated prices increase across the selected times.",
    },
  ];

  const trend = trends.find((item) => item.id === selected);

  return (
    <Card className="reliability-section">
      <h2>{fr ? "Comprendre les tendances" : "Understanding price trends"}</h2>
      <p>{fr
        ? "Comparez le prix actuel avec un exemple de prévision dans trois heures."
        : "Compare the current price with an illustrative forecast three hours ahead."}
      </p>

      <div className="reliability-selector" role="tablist"
        aria-label={fr ? "Tendances" : "Price trends"}>
        {trends.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={selected === item.id}
            aria-pressed={selected === item.id}
            aria-controls="trend-example"
            onClick={() => setSelected(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div id="trend-example" role="tabpanel">

        <div className="reliability-counts">
          <div>
            <p>{fr ? "Prix actuel" : "Current price"}</p>
            <strong>{fr ? "3,00" : "3.00"} ¢/kWh</strong>
            <p>{fr ? "Maintenant" : "Now"}</p>
          </div>

          <div>
            <p>{fr ? "Prix estimé" : "Estimated price"}</p>
            <strong>
              {trend.price.toLocaleString(fr ? "fr-CA" : "en-CA", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })} ¢/kWh
            </strong>
            <p>{fr ? "Dans 3 heures" : "In 3 hours"}</p>
          </div>
        </div>

        <h3>{trend.label}</h3>
        <p>{trend.description}</p>
      </div>

      <small>{fr
        ? "Exemple pédagogique, et non une prévision réelle. Une baisse du prix de gros ne garantit pas une baisse de votre facture."
        : "Illustrative example, not a live forecast. Lower wholesale prices do not guarantee a lower electricity bill."}
      </small>

      <div className="technical-explanation">
        <h3>{fr ? "Qu’est-ce qu’un pic de prix ?" : "What is a price spike?"}</h3>
        <p>{fr
          ? "Un pic correspond à un prix dépassant le seuil utilisé par le modèle. WattWise estime aussi la probabilité de cet événement, sans garantir qu’il se produira."
          : "A spike is a price above the threshold used by the model. WattWise also estimates the probability of this event, without guaranteeing that it will occur."}
        </p>
      </div>

      <div className="technical-explanation">
        <h3>{fr ? "Comprendre les unités" : "Understanding price units"}</h3>
        <p>100 CAD/MWh = 10 ¢/kWh</p>
        <p>{fr
          ? "WattWise convertit les prix de gros en cents par kilowattheure pour faciliter la lecture."
          : "WattWise converts wholesale prices to cents per kilowatt-hour for easier reading."}
        </p>
      </div>
    </Card>
  );
}
