export const en = {
  marketScreen: {
    "title": "Alberta electricity market",
    "description": "Follow wholesale prices, recent market conditions and the next five forecast horizons.",
    "current": "Latest market price",
    "reference": "Typical price at this hour",
    "referencePeriod": "Median of the previous 30 days",
    "samples": "historical observations",
    "available": "Available forecasts",
    "updated": "Market-data hour",
    "sourceHour": "Forecast source hour",
    "history": "Market price history and outlook",
    "historyDescription": "Finalized prices from the past 24 hours and available future estimates, positioned on a real time axis.",
    "actual": "Observed",
    "forecast": "Model forecast",
    "referenceForecast": "Persistence reference",
    "unknownForecast": "Unverified source",
    "unavailable": "Not available",
    "estimate": "AESO estimate",
    "fallback": "Last finalized price",
    "reload": "Reload market data",
    "forecastTitle": "Forecast horizons",
    "forecastDescription": "Five estimates from the forecast source hour. Missing or expired targets are not replaced with invented values.",
    "table": "View historical values",
    "time": "Alberta time",
    "price": "Price",
    "note": "Wholesale market prices are not your retail electricity rate or a complete bill.",
    "outcomes": "Recent forecast outcomes",
    "outcomeDescription": "Predictions recorded before the target hour, compared with finalized prices. Latest 30 verified model outcomes for the selected horizon and period.",
    "predicted": "Predicted",
    "error": "Absolute error",
    "emptyOutcomes": "No verified model outcomes are available for this selection yet.",
    "version": "Model version",
    "learnMore": "Understand the market and forecasts",
    "trackTitle": "Track record"
},
  brand: {
    name: "WattWise",
    tagline: "Use electricity at a smarter time.",
  },

  design: {
      "shortMarketNote": "These are wholesale prices, not your bill. Your electricity plan determines what you pay.",
      "openPlanner": "Estimate energy cost",
      "helpLink": "How it works",
      "portfolio": "Back to portfolio",
      "skip": "Skip to content",
      "lightTheme": "Switch to light mode",
      "darkTheme": "Switch to dark mode",
      "footerDescription": "Alberta electricity market · Developed by Joël-Hervé Akoun",
      "source": "AESO data source",
      "overviewTitle": "Is now a good time?",
      "overviewDescription": "Check the market price and find a lower-price time to use flexible appliances.",
      "forecastTitle": "Find a better time",
      "forecastDescription": "Compare predicted prices at available times in Alberta.",
      "market": "Alberta electricity market",
      "upcoming": "Upcoming opportunity",
      "noLower": "No lower-price opportunity identified",
      "comparisonUnavailable": "A lower-price comparison is not available for these forecasts.",
      "noFuture": "No actionable forecast available.",
      "forecastLoading": "Checking available forecasts…",
      "forecastUnavailable": "Forecast information is temporarily unavailable.",
      "forecastTime": "Forecast target",
      "forecastSource": "Forecast source",
      "marketReference": "Current market reference",
      "selectHorizon": "Select a forecast horizon",
      "plannerTitle": "Energy planner",
      "plannerDescription": "Compare the estimated wholesale energy cost of a flexible activity using the selected market price and forecast.",
      "consumption": "Energy consumption (kWh)",
      "alternative": "Alternative forecast",
      "currentCost": "Current cost",
      "alternativeCost": "Alternative cost",
      "difference": "Difference (current − alternative)",
      "plannerLimit": "Illustrative wholesale energy component only, excluding retail contract terms, fees and taxes. The estimate assumes all entered energy is priced at the selected hourly rate; it is not a bill estimate or guaranteed saving.",
      "plannerMissing": "A current market price and an actionable forecast are required.",
      "plannerInput": "Enter a non-negative energy amount up to 10,000 kWh.",
      "learnTitle": "Understand the electricity market",
      "learnDescription": "Understand the price, choose the right horizon, and know what WattWise can and cannot tell you.",
      "learnMarket": "Market and electricity plans",
      "learnForecast": "How forecasts work",
      "learnTrust": "Reliability and limitations",
      "faq": "Frequently asked questions",
      "faq1": "Will WattWise reduce my electricity bill?",
      "faq1Answer": "Not necessarily. Your contract determines whether the timing of consumption affects the energy rate. Fixed rates generally do not change with the time of use, and floating retail rates need not follow each hourly wholesale price.",
      "faq2": "Why is a forecast missing?",
      "faq2Answer": "Forecasts require recent, usable market data. A missing or delayed forecast is marked as unavailable instead of replacing it with an invented price.",
      "faq3": "Can electricity prices be negative in Alberta?",
      "faq3Answer": "Under Alberta's current electricity market rules, the wholesale price floor is $0/MWh. The AESO plans to introduce a negative price floor of -$100/MWh in 2032. A zero or negative wholesale price does not automatically mean free electricity for households.",
      "faq4": "What does the reliability report show?",
      "faq4Answer": "It compares forecasts recorded before their target hour with finalized observed prices. Limited samples are marked as preliminary. Past errors cannot guarantee future performance.",
      "comparisonTitle": "Compare available times",
      "modelSource": "Model forecast",
      "referenceSource": "Rule-based reference",
      "verifiedSummary": "Verified evidence by horizon",
      "technicalMetrics": "Model details and metrics",
      "versionNote": "Different model versions are never combined into a single accuracy score."
  },

  reliability: {
    "simpleExample": "Example only: if we predict 4 ¢/kWh and the actual price is 5 ¢/kWh, the error is 1 ¢/kWh. A smaller error is better.",
    "simpleMissing": "No single trained-model error is available for this selection. See the details if you want to compare models.",
    "simpleError": "Average difference from the actual price",
    "simpleDescription": "Choose how far ahead the prediction was made.",
    "simpleTitle": "How close were our forecasts?",
    "navigation": "Reliability",
    "title": "Can I trust the forecasts?",
    "description": "See how close past forecasts were to actual wholesale electricity prices.",
    "unavailable": "Reliability data is unavailable",
    "unavailableDescription": "The monitoring service could not be reached. This does not establish whether forecasts are accurate. Try again later.",
    "asOf": "Report generated",
    "albertaTime": "Alberta time",
    "refresh": "Refresh report",
    "coverageTitle": "Forecast evidence",
    "period": "Reporting period",
    "days": "days",
    "horizon": "Forecast horizon",
    "issued": "Recorded forecasts",
    "verified": "Compared with actual prices",
    "awaiting": "Awaiting actual prices",
    "verifiedIssued": "Verified / recorded",
    "countNote": "Counts are individual forecast outcomes, not unique market hours. The selected period is based on issuance time.",
    "noEvidence": "There are no verified forecasts in this period yet. WattWise will collect evidence as actual prices become available.",
    "supportNote": "Minimum evaluated outcomes per model:",
    "eventSupport": "Minimum positive and negative spike events (each):",
    "modelResults": "Results by model",
    "separateLineages": "Each model and version is reported separately so that different systems are never combined into one accuracy figure.",
    "regression": "Price forecasts",
    "classification": "Price-spike detection",
    "noModelEvidence": "No identified model has recorded evidence for this selection.",
    "reference": "Rule-based reference",
    "model": "Trained model",
    "sufficient": "Minimum sample reached",
    "preliminary": "Preliminary evidence — limited sample",
    "averageError": "Average error (¢/kWh)",
    "rmse": "RMSE (¢/kWh)",
    "bias": "Bias (¢/kWh)",
    "spikes": "Observed spikes",
    "precision": "Precision",
    "recall": "Recall",
    "f1": "F1 score",
    "brier": "Brier score",
    "spikeThreshold": "Spike threshold (¢/kWh)",
    "decisionThreshold": "Decision threshold",
    "technicalTitle": "Technical details: market and model changes",
    "driftDescription": "The last 30 days are compared with the preceding 30 days using Population Stability Index (PSI). These are descriptive comparisons, not automatic drift alarms.",
    "marketPrice": "Actual market price",
    "features": {
      "forecast_input_price": "AESO forecast input",
      "actual_lag_24h": "Observed price 24 hours earlier"
    },
    "currentReference": "recent / reference observations",
    "notEnough": "Not enough observations for a comparison.",
    "performanceChange": "Change in model performance",
    "performanceDescription": "Recent error minus previous error; only the same model and version are compared when both periods meet the minimum sample. Positive error changes indicate higher error. Classification uses Brier score only for probability models.",
    "conceptLimit": "Distribution changes or higher errors do not prove concept drift. Model changes require separate evaluation and review; there is no automatic promotion.",
    "finalNote": "Results describe recorded historical performance, not a guarantee of future forecasts. Market prices exclude retail contract terms, fees and taxes.",
    "linkTitle": "How reliable are our forecasts?",
    "linkDescription": "See actual forecast outcomes and how performance is tracked.",
    "marketTitle": "Market price, not your bill",
    "marketDescription": "The displayed price is an hourly wholesale market price. Your electricity provider, contract, fees and taxes determine what you pay. A variable-rate plan does not necessarily track hourly prices.",
    "refreshMarket": "Check for updated prices",
    "forecastGuide": "Each point is an available forecast time, not a full hourly forecast. The line connects evenly spaced points for comparison. Swipe or scroll the chart to see all times.",
    "bestOption": "Best available option",
    "legend": "Price recommendation legend",
    "learnTitle": "How we check forecast accuracy",
    "learnDescription": "A forecast is recorded before its target hour and compared with the finalized actual price when available. That difference tells us how far the estimate was from reality. Limited evidence is marked as preliminary.",
    "projectTitle": "Operational model monitoring",
    "projectDescription": "WattWise records prospective forecast observations, model versions and outcomes separately from display retries. A read-only API reports error, classification performance and distribution changes by horizon. Candidate models require reviewed evaluation before promotion.",
    "projectSteps": {
      "history": "Forecast ledger",
      "historyDescription": "Preserve first eligible issues and model lineage.",
      "monitoring": "Performance monitoring",
      "monitoringDescription": "Measure actual outcomes, data shifts and performance changes.",
      "lifecycle": "Controlled model lifecycle",
      "lifecycleDescription": "Evaluate challengers without automatically replacing production models."
    }
  },

  navigation: {
    now: "Now",
    today: "Forecast",
    learn: "Learn",
    project: "Project",
  },

  language: {
    selector: "Language",
    english: "English",
    french: "Français",
    mainNavigation: "Main navigation",
    mobileNavigation: "Mobile navigation",
    openMenu: "Open menu",
    closeMenu: "Close menu",
  },

  audience: {
    compactTitle: "Designed for variable electricity plans.",
    compactText:
      "WattWise is most useful for Alberta households whose electricity rate changes with the market.",
    fixedCompact:
      "With a fixed-rate plan, changing the time of use will usually not change your energy rate.",
    title: "Who WattWise is for",
    primary:
      "Anyone interested in Alberta’s wholesale electricity market.",
    detail:
      "Explore observed prices, market patterns and forecast uncertainty. Retail tariffs do not necessarily follow hourly wholesale prices.",
    fixedTitle: "On a fixed-rate plan?",
    fixedDetail:
      "Changing when you use electricity will usually not change the electricity rate charged on your bill.",
    project:
      "WattWise is primarily designed for Alberta households on variable or floating electricity plans who can move flexible electricity use to another hour.",
  },

  recommendations: {
    recommended: {
      label: "Good time",
      defaultExplanation:
        "Electricity prices are favourable right now.",
    },
    acceptable: {
      label: "Okay time",
      defaultExplanation:
        "Electricity use is acceptable, but this is not the best time.",
    },
    avoid: {
      label: "Better to wait",
      defaultExplanation:
        "Prices are higher than usual right now.",
    },
    unavailable: {
      label: "Recommendation unavailable",
      defaultExplanation:
        "We cannot make a confident recommendation right now.",
    },
  },

  actions: {
    run_heavy_appliances:
      "This may be a good time to run flexible appliances.",
    use_if_needed:
      "Use electricity now if you need to.",
    wait_if_possible:
      "Wait for a better time if your task can be delayed.",
  },

  context: {
    lower_than_usual:
      "Lower than usual for the recent market.",
    about_average:
      "About average for the recent market.",
    higher_than_usual:
      "Higher than usual for the recent market.",
  },

  temporal: {
    recently_passed: "Recently passed",
    very_soon: "Very soon",
    in_a_few_hours: "In a few hours",
    this_afternoon: "This afternoon",
    this_evening: "This evening",
    overnight: "Overnight",
    later_today: "Later today",
    tomorrow_around_this_time:
      "Tomorrow around this time",
  },

  learnPage: {
    hero: {
      title: "Understand WattWise",
      description:
        "See how official Alberta electricity data becomes a simple recommendation you can use.",
      chips: {
        data: "Official data",
        forecasts: "Five horizons",
        recommendations: "Clear recommendations",
      },
    },

    process: {
      title: "How WattWise works",
      description:
        "WattWise uses hourly electricity market information to estimate future prices and price-spike risk.",
      modelReview:
        "Models are periodically re-evaluated with newer market data and are used only after review and approval.",
      stepLabel: "Step",

      steps: {
        data: {
          title: "Official electricity data",
          description:
            "WattWise starts with public hourly electricity prices and Alberta electricity demand.",
        },
        patterns: {
          title: "Historical patterns",
          description:
            "The system compares current conditions with patterns found in several years of historical data.",
        },
        forecasts: {
          title: "Five forecast horizons",
          description:
            "Models estimate prices 1, 3, 6, 12, and 24 hours ahead. The interface displays only these five forecast horizons.",
        },
        recommendation: {
          title: "Understand market trends",
          description:
            "Compare observed prices and future estimates to understand possible market movements.",
        },
      },
    },

    recommendations: {
      title: "What the recommendations mean",
      description:
        "The recommendation helps you decide whether a flexible task should happen now or later.",

      good: {
        title: "Good time",
        description:
          "Prices are favourable compared with recent market conditions. This may be a useful time for flexible appliances.",
      },
      okay: {
        title: "Okay time",
        description:
          "Prices are acceptable. You can use electricity if needed, although a better forecast time may be available.",
      },
      wait: {
        title: "Better to wait",
        description:
          "Prices or market risk are elevated. Delaying a flexible task may be the safer choice.",
      },
    },

    dataSource: {
      title: "Where the data comes from",
      organization:
        "Alberta Electric System Operator (AESO)",
      description:
        "The Alberta Electric System Operator is responsible for the safe and reliable operation of Alberta's interconnected electricity system. AESO publishes the official hourly market information used by WattWise.",
      websiteLabel: "Visit the official AESO website",
      websiteUrl: "https://www.aeso.ca",

      items: {
        prices: "Hourly Alberta pool prices",
        forecastPrices: "AESO forecast prices",
        load: "Alberta Internal Load (AIL)",
        public:
          "Public Alberta electricity market information",
      },
    },

    confidence: {
      title: "How to use each forecast horizon",
      description:
        "Each horizon supports a different planning decision. Near-term forecasts are best for immediate choices, while longer horizons provide broader planning context.",

      horizons: {
        one: {
          label: "1 hour ahead",
          detail: "Most useful for immediate decisions",
        },
        three: {
          label: "3 hours ahead",
          detail: "Useful for short-term planning",
        },
        six: {
          label: "6 hours ahead",
          detail: "Useful for planning later today",
        },
        twelve: {
          label: "12 hours ahead",
          detail: "Use as a broader guide with more uncertainty",
        },
        twentyFour: {
          label: "24 hours ahead",
          detail: "Use as a reference for next-day planning",
        },
      },
    },

    limits: {
      eyebrow: "Planning responsibly",
      title: "Important limits",
      introduction:
        "WattWise supports planning, but it cannot guarantee a future electricity price.",
      detailsLabel: "What can change a forecast?",

      items: {
        prediction:
          "Forecasts are estimates based on historical and current market information.",
        events:
          "Unexpected outages, weather, demand, and market events can change prices quickly.",
        bill:
          "The displayed market price is not the same as your complete electricity bill.",
        planning:
          "Use WattWise as a planning aid rather than a financial guarantee.",
      },
    },

    cta: {
      eyebrow: "Next step",
      title: "Use the forecast in context",
      description:
        "Open Now to explore current market prices and the five forecast horizons.",
      label: "View today’s outlook",
    },
  },

  projectPage: {
    hero: {
      eyebrow: "Project",
      title: "WattWise",
      description:
        "An end-to-end machine learning application that turns Alberta electricity market data into clear, practical recommendations.",
      byline: "Built in Alberta",
      ctaTitle: "See WattWise in action",
      ctaDescription:
        "Compare the current price with five forecast horizons and get a clear recommendation.",
      ctaLabel: "View forecasts",
      disciplines: {
        data: "Data engineering",
        machineLearning: "Machine learning",
        product: "Full-stack product",
      },
    },

    story: {
      eyebrow: "Why WattWise",
      title: "The story",
      introduction:
        "Alberta electricity prices can change significantly from one hour to the next.",
      problem:
        "Most people do not have the time or technical background to interpret market prices, electricity demand, and forecasting data.",
      solution:
        "WattWise converts that complexity into simple recommendations that help users decide whether to use electricity now or consider waiting.",
    },

    highlights: {
      title: "Project highlights",
      description:
        "WattWise combines data engineering, machine learning, backend development, and responsive product design.",
      records: {
        value: "57,000+",
        label: "Hourly market records",
      },
      horizons: {
        value: "5",
        label: "Forecast horizons",
      },
      window: {
        value: "24 h",
        label: "Planning window",
      },
      system: {
        value: "End-to-end",
        label: "Data-to-interface system",
      },
    },

    journey: {
      title: "From data to decisions",
      description:
        "Each layer has a clear responsibility, from collecting official market data to presenting a practical recommendation.",
      startLabel: "Market data enters WattWise",
      endLabel:
        "Understand market trends reaches the user",
      stepLabel: "Step",

      steps: {
        source: {
          title: "AESO market data",
          description:
            "Official hourly pool prices, forecast prices, and Alberta Internal Load provide the foundation.",
        },
        data: {
          title: "Data engineering",
          description:
            "Historical and recent records are cleaned, validated, standardized, and combined.",
        },
        features: {
          title: "Feature engineering",
          description:
            "Time, price history, market behaviour, and load signals become model-ready features.",
        },
        models: {
          title: "Machine learning",
          description:
            "Models estimate future prices and identify periods of elevated market risk.",
        },
        api: {
          title: "Prediction API",
          description:
            "PostgreSQL and Express provide normalized prediction responses to the application.",
        },
        product: {
          title: "React experience",
          description:
            "The interface converts predictions into clear recommendations for everyday planning.",
        },
      },
    },

    principles: {
      title: "Engineering principles",
      description:
        "WattWise was designed around reliable data, honest evaluation, and understandable product behaviour.",

      items: [
        {
          title: "Chronological validation",
          description:
            "Models are trained on earlier data and then evaluated on more recent periods.",
        },
        {
          title: "Leakage-aware evaluation",
          description:
            "Temporal boundaries prevent models from using information that would not yet be available when a forecast is produced.",
        },
        {
          title: "Leakage-safe threshold selection",
          description:
            "Thresholds were selected from training and validation data before the final model refit.",
        },
        {
          title: "Explainable recommendations",
          description:
            "Users receive clear guidance with understandable context instead of unexplained raw model outputs.",
        },
        {
          title: "Modular architecture",
          description:
            "Data, models, the worker, the API, and the interface are organized as separate responsibilities.",
        },
        {
          title: "Automated verification",
          description:
            "Python, API, and frontend tests protect the application through every change.",
        },
      ],
    },

    stack: {
      title: "Technology stack",
      description:
        "The application combines tools from data engineering, machine learning, backend systems, and frontend development.",

      technologies: [
        "Python",
        "Pandas",
        "scikit-learn",
        "PostgreSQL",
        "Node.js",
        "Express",
        "React",
        "JavaScript",
        "Docker",
        "Vite",
        "Vitest",
        "Jest",
        "Git",
      ],
    },

    developer: {
      title: "Meet the developer",
      name: "Joël-Hervé Akoun",
      roles:
        "Data Analyst · BI Developer · Data Engineer",
      location: "Edmonton, Alberta",
      education:
        "Artificial Intelligence and Data Analytics · Red Deer Polytechnic",
      description:
        "I build complete data products, from data engineering and machine learning to backend APIs and responsive web applications that help people make better decisions.",
      linkedInLabel: "View LinkedIn profile",
      linkedInUrl:
        "https://www.linkedin.com/in/joelakoun/",
      photoPath: "/joel.png",
      initials: "JHA",
      photoFallbackLabel: "Joël-Hervé Akoun initials",
    },

    reflection: {
      eyebrow: "Reflection",
      title: "What this project taught me",
      description:
        "Building WattWise taught me how to turn a predictive model into a product people can actually use. The work did not stop at model training: I had to organize the data, prevent temporal leakage, automate predictions, build a reliable API, and make the results understandable to users.",
    },

    signature: {
      label: "Designed and developed in Alberta by",
      name: "Joël-Hervé Akoun",
    },
  },

  pages: {
    now: {
      eyebrow: "Live decision",
      title: "Should I use electricity now?",
      description:
        "Understand market trends based on the latest available Alberta electricity market conditions.",
      todayLink: "See today's forecast",
      todayLinkDescription:
        "Compare all five forecast horizons.",
    },

    today: {
      eyebrow: "Today planning",
      title: "When would be a better time?",
      description:
        "Five genuine forecasts show how prices may change over the next 24 hours.",
      exploreTitle: "Explore each forecast",
      exploreDescription:
        "Open the detailed forecasts to compare the recommendation at every horizon.",
    },

    learn: {
      title: "How WattWise works",
      description:
        "Plain-language details about the data, forecasts, and limits.",
    },
  },

  freshness: {
    forecastsCalculatedThrough:
      "Forecasts calculated from market data up to",
    observed: "Price observed at",

    observedPrice: {
      moderate: {
        title: "Observed price delayed",
        description:
          "The latest finalized price is older than usual. The recommendation below still uses that observed price.",
      },
      low: {
        title: "Observed price is stale",
        description:
          "This recommendation uses an older finalized price. Check its observation time before acting.",
      },
    },

    forecasts: {
      moderate: {
        title: "Forecasts delayed",
        description:
          "These forecasts use an older market-data hour than usual.",
      },
      low: {
        title: "Forecasts are stale",
        description:
          "These forecasts use old market data. Check the source-data time before acting.",
      },
    },
  },

  forecast: {
    bestTimeTitle: "Best forecast time",
    bestOpportunity: "Best opportunity",
    futurePriceLabel: "Lowest comparable forecast",
    currentObservedPriceLabel:
      "Current AESO market price",
    currentPriceSourceHour:
      "Market price hour",

    futureStatus: {
      available:
        "A best-time comparison is unavailable. Forecast details remain visible below.",
      none_remaining:
        "No future forecast targets remain. The five-point forecast remains visible below for context.",
      reference_only:
        "Only the +24-hour persistence reference remains in the future. It is context, not a savings opportunity.",
      provenance_unavailable:
        "Forecast provenance cannot support a best-time claim. The five points remain visible below.",
    },

    horizons: {
      one: "1 hour",
      three: "3 hours",
      six: "6 hours",
      twelve: "12 hours",
      twentyFour: "24 hours",
    },

    comparison: {
      lowerEyebrow: "Possible saving",
      lowerTitle: "A lower price is forecast",
      lowerBefore: "The lowest forecast is",
      lowerAfter:
        "¢/kWh below the current AESO market price.",

      sameEyebrow: "No expected saving",
      sameTitle:
        "Waiting is not expected to lower the price",
      sameDescription:
        "The lowest future forecast matches the current AESO market price.",
      sameBadge: "Same as now",

      currentEyebrow: "Current price is better",
      currentTitle:
        "The current price is already lower",
      currentBefore:
        "The current AESO market price is",
      currentAfter:
        "¢/kWh below the lowest future forecast.",
      currentBadge: "Now is lower",

      unavailableEyebrow:
        "Comparison unavailable",
      unavailableTitle:
        "A lower price cannot be confirmed",
      unavailableDescription:
        "The current AESO market price is unavailable, so WattWise cannot determine whether waiting would lower the price.",
      unavailableBadge:
        "Current price unavailable",
    },

    currentPriceReference: "Current price",
    nowLabel: "Now",
    observedPriceAt: "Observed price at",
    sameAsObservedPrice: "Same as observed price",
    todayLabel: "Today",
    tomorrowLabel: "Tomorrow",
    expectedPrice: "Expected price",
    bestTimeExplanation:
      "Lowest predicted price in the next 24 hours.",
    tomorrowCaution:
      "The 24-hour forecast is less reliable. Use it as a planning guide, not a guarantee.",
    persistenceReferenceTitle:
      "Persistence reference",
    persistenceReferenceDescription:
      "This value uses the previous-hour observed-price feature as a persistence reference. It remains visible for transparency and is not treated as a savings opportunity.",
    timelineLabel:
      "Five forecast points for today",
    viewForecasts: "Forecast details",
    priceComparison: "Price comparison",
    forecastDetails: "Forecast details",
    hideDetails: "Hide details",
    priceTrendTitle: "Price trend",
    priceTrendDescription:
      "The first point is the current AESO market price. The next five points are model forecasts. The smooth line is only a visual guide.",
  },

  explanations: {
    lower_than_usual:
      "The predicted price is favourable compared with the recent market.",
    about_average:
      "The observed price is within the recent market's normal range.",
    acceptable_market_risk:
      "The predicted price is acceptable, but market risk is increasing.",
    higher_than_usual:
      "The predicted price is high compared with the recent market.",
  },

  states: {
    loading:
      "Checking the latest electricity data…",
    errorTitle:
      "WattWise could not load the latest update.",
    retry: "Try again",
  },

  price: {
    label: "Price now",
    currentTime: "Current Alberta time",
    marketHour: "Market hour",
    kinds: {
      actual:
        "Finalized AESO price for the current market hour.",
      forecast:
        "AESO estimate for the current market hour.",
      fallback_actual:
        "Latest finalized AESO price because current-hour data is unavailable.",
    },
  },

  confidence: {
    high: "Latest data is current",
    moderate: "Latest data may be delayed",
    low: "Latest data is stale",
  },

  creator: {
    label: "Created by",
    name: "Joël-Hervé Akoun",
    initials: "JA",
    photoPath: "/joel.png",
    linkedInUrl:
      "https://www.linkedin.com/in/joelakoun/",
    linkedInLabel: "View LinkedIn profile",
  },

  footer: {
    disclaimer:
      "Your final bill depends on your retailer and electricity plan.",
  },
};
