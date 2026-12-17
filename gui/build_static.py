#!/usr/bin/env python3
"""Export static JSON files into gui/data/ so the GUI deploys cleanly on Netlify or GitHub Pages."""

from __future__ import annotations

import json
from pathlib import Path

from server import CONFIGS_DIR, GUI_DIR, build_topology_payload


def main() -> None:
    data_dir = GUI_DIR / "data"
    data_dir.mkdir(parents=True, exist_ok=True)

    topo = build_topology_payload()
    topo_path = data_dir / "topology.json"
    topo_path.write_text(json.dumps(topo, separators=(",", ":")), encoding="utf-8")

    configs: dict[str, str] = {}
    if CONFIGS_DIR.exists():
        for cfg in sorted(CONFIGS_DIR.glob("*.txt")):
            configs[cfg.stem] = cfg.read_text(encoding="utf-8", errors="ignore")
    cfg_path = data_dir / "configs.json"
    cfg_path.write_text(json.dumps(configs, separators=(",", ":")), encoding="utf-8")

    print(f"Wrote {topo_path} ({topo_path.stat().st_size:,} bytes)")
    print(f"Wrote {cfg_path} ({cfg_path.stat().st_size:,} bytes, {len(configs)} configs)")


if __name__ == "__main__":
    main()
