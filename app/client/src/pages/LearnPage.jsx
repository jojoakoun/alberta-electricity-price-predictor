import "../styles/reliability.css";
import { getLanguage } from "../i18n/language";
import "../styles/learn.css";
import { usePageAnalytics } from "../analytics/usePageAnalytics";
import { AudienceNotice } from "../components/learn/AudienceNotice";
import { ConfidenceLevels } from "../components/learn/ConfidenceLevels";
import { DataSourceCard } from "../components/learn/DataSourceCard";
import { LearnCallToAction } from "../components/learn/LearnCallToAction";
import { LearningTimeline } from "../components/learn/LearningTimeline";
import { LimitationsCard } from "../components/learn/LimitationsCard";
import { RecommendationExplorer } from "../components/learn/RecommendationExplorer";
import { EvidenceExplainer } from "../components/EvidenceExplainer";
import { PageHeading } from "../components/PageHeading";
import { copy } from "../copy";

const lessons = [
  {
    en: {
      question: "Is this my electricity bill?",
      answer: "No. WattWise shows wholesale electricity prices. Your actual bill depends on your electricity plan, delivery charges and other fees. A lower market price does not automatically mean a lower bill.",
    },
    fr: {
      question: "Est-ce le prix que je paie ?",
      answer: "Non. WattWise affiche le prix de gros de l’électricité. Votre facture dépend de votre forfait, des frais de distribution et des autres frais. Un prix de marché plus bas ne signifie pas automatiquement une facture moins élevée.",
    },
  },
  {
    en: {
      question: "Where do electricity prices come from?",
      answer: "WattWise uses market data from the Alberta Electric System Operator (AESO). Electricity prices reflect market conditions, including the availability of electricity and demand.",
    },
    fr: {
      question: "D’où viennent les prix de l’électricité ?",
      answer: "WattWise utilise les données de l’Alberta Electric System Operator (AESO). Les prix reflètent les conditions du marché, notamment la disponibilité de l’électricité et la demande.",
    },
  },
  {
    en: {
      question: "Why do electricity prices change?",
      answer: "Demand and supply change throughout the day. Weather, outages and changes in electricity production can also affect prices. Some changes are sudden and difficult to forecast.",
    },
    fr: {
      question: "Pourquoi les prix changent-ils ?",
      answer: "L’offre et la demande évoluent pendant la journée. La météo, les pannes et les variations de production peuvent également modifier les prix. Certains changements sont soudains et difficiles à prévoir.",
    },
  },
  {
    en: {
      question: "How does WattWise predict electricity prices?",
      answer: "WattWise studies historical prices and recent market information. It produces estimates for five horizons: 1, 3, 6, 12 and 24 hours after the forecast source time. A forecast is an estimate, not a promise.",
    },
    fr: {
      question: "Comment WattWise prédit-il les prix ?",
      answer: "WattWise analyse les prix historiques et les informations récentes du marché. Il produit des estimations à cinq horizons : 1, 3, 6, 12 et 24 heures après l’heure de référence. Une prévision est une estimation, pas une promesse.",
    },
  },
  {
    en: {
      question: "How should I use WattWise?",
      answer: "Check the timestamp first. Compare recent electricity prices with the available future estimates. Look at completed forecast comparisons to understand their limitations. WattWise is a market information tool, not a guarantee of household savings.",
    },
    fr: {
      question: "Comment utiliser WattWise ?",
      answer: "Vérifiez d’abord l’heure des données. Comparez les prix récents aux estimations futures disponibles. Consultez les prévisions vérifiées pour comprendre leurs limites. WattWise est un outil d’information sur le marché, pas une garantie d’économies.",
    },
  },
];

export function LearnPage() {
  usePageAnalytics("learn");
  const t = copy.design;
  const language = getLanguage() === "fr" ? "fr" : "en";
  const existingQuestions = [[t.faq1,t.faq1Answer],[t.faq2,t.faq2Answer],[t.faq3,t.faq3Answer],[t.faq4,t.faq4Answer]];

  // Keep existing FAQs and merge the new plain-language lessons.
  const additionalQuestions = lessons.map(lesson => [
    lesson[language].question,
    lesson[language].answer,
  ]);

  const questions = [...new Map(
    [...existingQuestions, ...additionalQuestions]
      .map(([question, answer]) => [question, answer])
  ).entries()];
  return (
    <div className="product-page learn-page">
      <PageHeading title={t.learnTitle} description={t.learnDescription}/>
      <nav className="ww-learn-toc" aria-label={copy.navigation.learn}>
        <a href="#market-and-plans">{t.learnMarket}</a>
        <a href="#forecast-guide">{t.learnForecast}</a>
        <a href="#trust-guide">{t.learnTrust}</a>
        <a href="#faq">{t.faq}</a>
      </nav>

      <section className="ww-learn-section grid gap-4" id="market-and-plans">
        <h2>{t.learnMarket}</h2>
        <div className="ww-learn-grid">
          <AudienceNotice/>
          <DataSourceCard/>
        </div>
      </section>

      <section className="ww-learn-section grid gap-4" id="forecast-guide">
        <h2>{t.learnForecast}</h2>
        <div className="ww-learn-grid">
          <LearningTimeline/>
          <ConfidenceLevels/>
        </div>
        <RecommendationExplorer/>
      </section>

      <section className="ww-learn-section grid gap-4" id="trust-guide">
        <h2>{t.learnTrust}</h2>
        <div className="ww-learn-grid">
          <EvidenceExplainer/>
          <LimitationsCard/>
        </div>
      </section>

      <section className="ww-faq ww-learn-section" id="faq">
        <h2>{t.faq}</h2>
        {questions.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </section>

      <LearnCallToAction/>
    </div>
  );
}
