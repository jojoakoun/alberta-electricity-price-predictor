import { DurableObject } from "cloudflare:workers";

const WEB_PORT = 8000;
const WEB_IDLE_TIMEOUT = 60_000;

function requiredEnvironment(env, names) {
  const values = {};

  for (const name of names) {
    if (typeof env[name] !== "string" || !env[name]) {
      throw new Error(`Missing production configuration: ${name}`);
    }

    values[name] = env[name];
  }

  return values;
}

/**
 * Start the web application on demand and forward HTTP requests.
 */
export class WebContainer extends DurableObject {
  starting;

  async ensureReady() {
    const container = this.ctx.container;

    if (!container.running) {
      container.start({
        image: container.images.base,
        instance: "basic",
        enableInternet: true,
        env: {
          ...requiredEnvironment(this.env, ["DATABASE_URL"]),
          NODE_ENV: "production",
          PORT: String(WEB_PORT),
        },
      });
    }

    await container.setInactivityTimeout(WEB_IDLE_TIMEOUT);

    const port = container.getTcpPort(WEB_PORT);

    for (let attempt = 0; attempt < 100; attempt += 1) {
      try {
        const response = await port.fetch("http://container/", {
          signal: AbortSignal.timeout(1000),
        });

        await response.body?.cancel();

        if (response.ok) {
          return;
        }
      } catch {
        // The HTTP server may still be starting.
      }

      await scheduler.wait(250);
    }

    throw new Error("The WattWise web container did not become ready.");
  }

  async fetch(request) {
    this.starting ??= this.ensureReady().finally(() => {
      this.starting = undefined;
    });

    await this.starting;

    const url = new URL(request.url);
    url.protocol = "http:";
    url.host = "container";

    const forwarded = new Request(url, request);
    forwarded.headers.delete("host");

    return this.ctx.container.getTcpPort(WEB_PORT).fetch(forwarded);
  }
}

/**
 * Run a single prediction cycle without overlapping scheduled runs.
 */
export class PredictionContainer extends DurableObject {
  currentRun;

  run() {
    this.currentRun ??= this.runOnce().finally(() => {
      this.currentRun = undefined;
    });

    return this.currentRun;
  }

  async runOnce() {
    const container = this.ctx.container;

    if (!container.running) {
      container.start({
        image: container.images.base,
        instance: "basic",
        enableInternet: true,
        env: requiredEnvironment(this.env, [
          "DATABASE_URL",
          "AESO_API_SUBSCRIPTION_KEY",
          "MODEL_RELEASE_URL",
          "MODEL_RELEASE_SHA256",
        ]),
      });
    }

    await container.monitor();
  }
}

export default {
  async fetch(request, env) {
    try {
      return await env.WEB_CONTAINER
        .getByName("web")
        .fetch(request);
    } catch {
      return new Response("WattWise is temporarily unavailable.", {
        status: 503,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
        },
      });
    }
  },

  async scheduled(controller, env) {
    await env.PREDICTION_CONTAINER
      .getByName("hourly-prediction")
      .run();
  },
};
