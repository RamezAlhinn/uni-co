"""
Uni-Co agent package.

Phase 0 of the roadmap (see THI_CoPilot_Feasibility_Report.md §6 Phase 0):
a minimal Bedrock-backed deep agent skeleton that later phases layer
Neuland, Moodle-SSO, and THI-REST tools onto.

Public surface kept intentionally thin — the graph is lazy-constructed so
``python -m agent`` does not pay the Bedrock client init cost at import.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

__all__ = [
    "AgentState",
    "build_agent",
    "empty_state",
    "get_settings",
]

_LAZY_EXPORTS = {
    "AgentState": ("agent.state", "AgentState"),
    "empty_state": ("agent.state", "empty_state"),
    "build_agent": ("agent.graph", "build_agent"),
    "get_settings": ("agent.config", "get_settings"),
}


def __getattr__(name: str) -> Any:
    if name in _LAZY_EXPORTS:
        import importlib
        module_name, attr = _LAZY_EXPORTS[name]
        module = importlib.import_module(module_name)
        value = getattr(module, attr)
        globals()[name] = value
        return value
    raise AttributeError(f"module 'agent' has no attribute {name!r}")


def __dir__() -> list[str]:
    return sorted(list(globals().keys()) + __all__)


if TYPE_CHECKING:  # pragma: no cover
    from .config import get_settings
    from .graph import build_agent
    from .state import AgentState, empty_state
