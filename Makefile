.PHONY: setup refs install pip-install requirements dev verify verify-moodle test

setup: install refs
	@if [ ! -f .env ]; then cp .env.example .env && echo "Created .env from template — fill in your credentials"; fi

# Primary install — uses uv (recommended)
install:
	uv sync
	uv run playwright install chromium

# Pip-based install — uses the pinned requirements.txt files (CI / no-uv environments)
pip-install:
	pip install -r requirements.txt
	pip install -r frontend/agent/requirements.txt
	python -m playwright install chromium

# Regenerate requirements.txt from the current lock files
requirements:
	uv export --no-hashes --output-file requirements.txt
	cd frontend/agent && uv export --no-hashes --output-file requirements.txt

refs:
	npx opensrc path neuland-ingolstadt/neuland.app-native
	npx opensrc path neuland-ingolstadt/neuland.app-backend

dev:
	uv run python -m agent

verify:
	uv run python scripts/verify.py

verify-moodle:
	uv run python scripts/verify_moodle.py

test:
	uv run pytest tests/
