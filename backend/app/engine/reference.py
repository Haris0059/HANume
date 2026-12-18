"""
The reference data the engine checks against: publishers and their sources.

The engine never talks to the database itself. db.py loads these objects from Postgres and
passes them in; tests load them straight from the sample pack with load_pack(). Same objects
either way, so the engine can be tested without a database.
"""

import csv
import json
from dataclasses import dataclass
from datetime import date
from pathlib import Path


@dataclass(frozen=True)
class Publisher:
    publisher_id: str  # P-3
    name: str  # Varnholt Transit Authority
    kind: str  # public body / news outlet / anonymous website
    website: str  # transit.varnholt.example

    @property
    def counts_as_evidence(self) -> bool:
        # Sample-pack rule: an anonymous website doesn't count on its own.
        return self.kind != "anonymous website"


@dataclass(frozen=True)
class Source:
    source_id: str  # S-02
    publisher_id: str
    published_at: date
    title: str
    url: str  # https://transit.varnholt.example/news/fares-2027
    image_path: str | None  # source-images/S-02.png, when the pack has a screenshot
    sentences: tuple[str, ...]  # sentence n has the ID f"{source_id}#{n}"


def load_pack(folder: str | Path) -> tuple[list[Publisher], list[Source]]:
    """Read publishers.csv and sources.json from an unzipped sample pack."""
    folder = Path(folder)
    with open(folder / "publishers.csv", encoding="utf-8") as f:
        publishers = [Publisher(**row) for row in csv.DictReader(f)]
    sources = [
        Source(
            source_id=s["source_id"],
            publisher_id=s["publisher_id"],
            published_at=date.fromisoformat(s["published_at"]),
            title=s["title"],
            url=s["url"],
            image_path=s.get("image"),
            sentences=tuple(s["text"]),
        )
        for s in json.loads((folder / "sources.json").read_text(encoding="utf-8"))
    ]
    return publishers, sources
