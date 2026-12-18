"""
Who posted it. The account behind a post is never evidence: it can't support or contradict a
claim, only make a person look harder. These are the warning signs we can state as plain facts
from the post's own details, with no guessing about intent.
"""

from dataclasses import dataclass
from datetime import date, datetime

NEW_ACCOUNT_DAYS = 30


@dataclass(frozen=True)
class Post:
    account: str | None = None
    account_created: date | None = None
    posted_at: datetime | None = None
    source_given: str | None = None

    @classmethod
    def from_dict(cls, d: dict | None) -> "Post | None":
        if not d:
            return None
        created, posted = d.get("account_created"), d.get("posted_at")
        return cls(
            account=d.get("account") or None,
            account_created=date.fromisoformat(created) if created else None,
            posted_at=datetime.fromisoformat(posted) if posted else None,
            source_given=(d.get("source_given") or "").strip() or None,
        )


def post_flags(post: Post | None) -> list[str]:
    if post is None:
        return []
    flags = []
    who = post.account or "The account"
    if post.account_created and post.posted_at:
        days = (post.posted_at.date() - post.account_created).days
        if 0 <= days <= NEW_ACCOUNT_DAYS:
            age = "the same day" if days == 0 else f"{days} day{'s' if days > 1 else ''} before"
            flags.append(
                f"{who} was created {age} it posted this ({post.account_created:%-d %B %Y})"
            )
    if post.account or post.account_created:
        flags.append(f"{who} is not a published source: it can't count as evidence")
    if post.source_given is None:
        flags.append("The post gives no source")
    return flags
