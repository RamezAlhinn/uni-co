.PHONY: setup refs install dev verify

setup: install refs
	@if [ ! -f .env ]; then cp .env.example .env && echo "Created .env from template — fill in your credentials"; fi

install:
	uv sync

refs:
	npx opensrc path neuland-ingolstadt/neuland.app-native
	npx opensrc path neuland-ingolstadt/neuland.app-backend

dev:
	uv run uvicorn main:app --reload

verify:
	uv run python verify.py
