"""Read two inventory manifests, without opening PDFs or connecting to a database.

Usage: python3 scripts/pdf-inventory-report.py database.txt storage.txt
Both manifests contain one relative key per line: <userId>/<storedFilename>
or demo/<storedFilename>. Use matching snapshots taken outside uploads.
This report is advisory only. Never use it as an automatic deletion list.
"""

import argparse
import json
from pathlib import Path


def inventory(path: Path) -> set[str]:
    keys = set()
    with path.open(encoding="utf-8-sig") as source:
        for number, line in enumerate(source, 1):
            key = line.strip()
            if not key:
                continue
            owner, _, filename = key.partition("/")
            if (not (owner.isdecimal() or owner == "demo") or not filename
                    or "/" in filename or chr(92) in filename or filename in (".", "..")):
                raise ValueError(f"Invalid inventory key on line {number} in {path.name}")
            keys.add(key)
    return keys


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("database", type=Path)
    parser.add_argument("storage", type=Path)
    args = parser.parse_args()
    records = inventory(args.database)
    files = inventory(args.storage)
    if not records or not files:
        parser.error("Both manifests must be non-empty to avoid misleading results")
    partial = {name for name in files if name.endswith(".part")}
    print(json.dumps({
        "missing": sorted(records - files),
        "unreferenced": sorted(files - records - partial),
        "pending": sorted(partial),
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
