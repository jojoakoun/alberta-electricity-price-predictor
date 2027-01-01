SHELL := /bin/bash
.DEFAULT_GOAL := help
MAKEFLAGS += --no-print-directory

PYTHON ?= python
PIP ?= pip
PYTEST ?= pytest
NPM ?= npm
CURL ?= curl

SERVER_DIR := app/server
CLIENT_DIR := app/client
DOTENV := $(SERVER_DIR)/node_modules/.bin/dotenv

GENERATED_DIRECTORIES := \
	data/interim \
	data/processed \
	reports \
	models/candidates \
	models/production \
	dist/model-releases

PROTECTED_REGRESSION_TEST := \
	tests/modeling/regression/test_final_test_evaluation.py

PROTECTED_CLASSIFICATION_TEST := \
	tests/modeling/classification/test_final_test_evaluation.py

# Daily commands.
.PHONY: help setup refresh train test build report promote

help:
	@echo "WattWise - daily commands"
	@echo "  make setup    Install dependencies"
	@echo "  make dev      Start the application"
	@echo "  make stop     Stop the application"
	@echo "  make refresh  Update data and predictions"
	@echo "  make train    Refit candidate models"
	@echo "  make report   Read saved evaluation results"
	@echo "  make export-report  Export historical metrics"
	@echo "  make test     Run automated checks"
	@echo "  make build    Build the frontend"
	@echo "  make status   Inspect the system"

setup: install
refresh: sync
test: verify
report: research-report
promote: activate

MODE ?= fast

train:
	@case "$(MODE)" in \
	  fast) $(MAKE) retrain ;; \
	  full) $(MAKE) rebuild ;; \
	  *) echo "Use MODE=fast or MODE=full"; exit 1 ;; \
	esac

build:
	$(NPM) --prefix $(CLIENT_DIR) run build

# Existing operational and advanced commands.
include make/operations.mk
include make/research.mk
include make/monitoring.mk
include make/retraining.mk

.PHONY: export-report
export-report: research-export
