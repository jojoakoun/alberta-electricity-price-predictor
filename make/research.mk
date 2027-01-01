# Research commands are isolated from database operations and promotion.

RESEARCH_CONFIG ?= configs/research/wattwise-v2.mk
include $(RESEARCH_CONFIG)

RESEARCH_PYTHON ?= .venv/bin/python

RESEARCH_WORKFLOW := $(RESEARCH_PYTHON) -m electricity_predictor.modeling.lifecycle.research_workflow
RESEARCH_EVALUATOR := $(RESEARCH_PYTHON) -m electricity_predictor.modeling.lifecycle.protected_test_evaluation

RESEARCH_PREPARE_OUTPUT ?= $(RESEARCH_ROOT)
RESEARCH_CALIBRATION_OUTPUT ?= $(RESEARCH_ROOT)/classification_calibration
RESEARCH_HISTORICAL ?= data/interim/current_historical_prices_clean.csv

.PHONY: \
	research-help \
	research-verify \
	research-refresh \
	research-prepare \
	research-tune-regression \
	research-tune-classification \
	research-calibrate \
	research-evaluate \
	research-report

research-help:
	@echo "WattWise research commands"
	@echo "  make research-verify"
	@echo "  make research-report"
	@echo "  make research-export"
	@echo "  make research-refresh REFRESH_OUTPUT=... REFRESH_START=... REFRESH_END=..."
	@echo "  make research-prepare RESEARCH_PREPARE_OUTPUT=..."
	@echo "  make research-tune-regression RESEARCH_ROOT=..."
	@echo "  make research-tune-classification RESEARCH_ROOT=..."
	@echo "  make research-calibrate RESEARCH_ROOT=..."
	@echo "  make research-evaluate CONFIRM=YES"
	@echo ""
	@echo "Research commands never automatically promote production models."
	@echo "Existing experiment output directories are not overwritten."

research-verify:
	$(RESEARCH_PYTHON) -m pytest -q \
		tests/modeling/lifecycle/test_probability_calibration.py \
		tests/modeling/lifecycle/test_research_workflow.py \
		tests/modeling/lifecycle/test_protected_test_evaluation.py \
		tests/modeling/lifecycle/test_research_report.py

research-refresh:
	@test -n "$(REFRESH_OUTPUT)" || { echo "REFRESH_OUTPUT is required."; exit 1; }
	@test -n "$(REFRESH_START)" || { echo "REFRESH_START is required."; exit 1; }
	@test -n "$(REFRESH_END)" || { echo "REFRESH_END is required."; exit 1; }
	@test ! -e "$(REFRESH_OUTPUT)" || { echo "Snapshot already exists."; exit 1; }
	$(RESEARCH_WORKFLOW) refresh \
		--historical "$(RESEARCH_HISTORICAL)" \
		--output "$(REFRESH_OUTPUT)" \
		--start-date "$(REFRESH_START)" \
		--end-date "$(REFRESH_END)"

research-prepare:
	$(RESEARCH_WORKFLOW) prepare \
		--source "$(RESEARCH_SNAPSHOT)/historical_candidate.csv" \
		--contract "$(RESEARCH_SNAPSHOT)/evaluation_contract.json" \
		--output "$(RESEARCH_PREPARE_OUTPUT)" \
		--source-sha256 "$(RESEARCH_SOURCE_SHA256)" \
		--contract-sha256 "$(RESEARCH_CONTRACT_SHA256)" \
		--train-start "$(TRAIN_START)" \
		--train-end "$(TRAIN_END)" \
		--validation-start "$(VALIDATION_START)" \
		--validation-end "$(VALIDATION_END)" \
		--test-start "$(TEST_START)" \
		--test-end "$(TEST_END)"

research-tune-regression:
	$(RESEARCH_WORKFLOW) tune \
		--root "$(RESEARCH_ROOT)" \
		--task regression

research-tune-classification:
	$(RESEARCH_WORKFLOW) tune \
		--root "$(RESEARCH_ROOT)" \
		--task classification \
		--spike-threshold "$(SPIKE_THRESHOLD)"

research-calibrate:
	$(RESEARCH_WORKFLOW) calibrate \
		--root "$(RESEARCH_ROOT)" \
		--output "$(RESEARCH_CALIBRATION_OUTPUT)"

research-evaluate:
	@test "$(CONFIRM)" = "YES" || { echo "Explicit protected-test confirmation required."; exit 1; }
	@test ! -d "$(RESEARCH_ROOT)/protected_test_evaluation" || { echo "Protected test already evaluated. Use make research-report."; exit 1; }
	$(RESEARCH_EVALUATOR) \
		--snapshot "$(RESEARCH_SNAPSHOT)" \
		--test-start "$(TEST_START)" \
		--test-end "$(TEST_END)" \
		--expected-rows "$(TEST_ROWS)" \
		--manifest-sha256 "$(RESEARCH_CANDIDATE_SHA256)"

research-report:
	$(RESEARCH_PYTHON) -m \
		electricity_predictor.modeling.lifecycle.research_report \
		--output "$(RESEARCH_ROOT)/protected_test_evaluation"

# Export verified historical metrics without rerunning the protected test.
.PHONY: research-export

research-export:
	$(RESEARCH_PYTHON) scripts/export_historical_evaluation.py \
		--output "$(RESEARCH_ROOT)/protected_test_evaluation" \
		--frozen "$(RESEARCH_ROOT)/frozen_candidate" \
		--destination app/client/src/data/historical-evaluation.json
