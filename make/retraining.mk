# Operational refit: reuse validated configurations, compare, never promote.
RETRAIN_WORKERS ?= 2

.PHONY: retrain retrain-scheduled retrain-verify

retrain:
	$(PYTHON) -u -m electricity_predictor.modeling.lifecycle.model_retraining_scheduler --reuse-validated --force --workers "$(RETRAIN_WORKERS)"

retrain-scheduled:
	$(PYTHON) -u -m electricity_predictor.modeling.lifecycle.model_retraining_scheduler --reuse-validated --workers "$(RETRAIN_WORKERS)"

retrain-verify:
	$(PYTHON) -m pytest -q tests/modeling/lifecycle/test_retraining_selection.py tests/modeling/lifecycle/test_live_candidate_training.py tests/modeling/lifecycle/test_model_retraining_scheduler.py
