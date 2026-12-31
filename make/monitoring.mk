# Operational monitoring is independent of protected research and promotion.
MONITORING_API_URL ?= http://127.0.0.1:8000/api/v1/forecast-reliability

.PHONY: monitoring-verify monitor
monitoring-verify:
	$(PYTHON) -m pytest -q tests/worker tests/serving
	$(NPM) --prefix app/server test

monitor:
	@set -o pipefail; $(CURL) -fsS "$(MONITORING_API_URL)" | $(PYTHON) -m json.tool
