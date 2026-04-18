.PHONY: setup refs install dev verify verify-moodle test

setup: install refs
	@if [ ! -f .env ]; then cp .env.example .env && echo "Created .env from template — fill in your credentials"; fi

install:
	uv sync
	uv run playwright install chromium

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
