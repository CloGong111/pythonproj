#!/usr/bin/env python3
"""
Chloe's Candy Violin Castle - weekly updater

  python update_week.py          -> enter this week's pieces, then build game.html
  python update_week.py --build  -> rebuild game.html from assignments.json
"""
import datetime
import hashlib
import json
import sys
from pathlib import Path

HERE = Path(__file__).parent
ASSIGN = HERE / "assignments.json"
TEMPLATE = HERE / "game_template.html"
OUTPUT = HERE / "game.html"


def ask(prompt, default=None, cast=str):
    """Ask a question; pressing Enter keeps the default."""
    hint = f" [{default}]" if default not in (None, "") else ""
    while True:
        raw = input(f"{prompt}{hint}: ").strip()
        if not raw and default is not None:
            return default
        try:
            return cast(raw)
        except ValueError:
            print("  Oops, please try again.")


def load_assignments():
    if ASSIGN.exists():
        return json.loads(ASSIGN.read_text(encoding="utf-8"))
    return {}


def clamp_weight(w):
    return max(1, min(5, int(w)))


def enter_tasks():
    old = load_assignments()
    tasks = []
    print("\n🎻 A new week of violin practice!\n")

    if old.get("tasks"):
        print("Last week's pieces:")
        for t in old["tasks"]:
            print(f"  - {t['name']} (weight {t['weight']})")
        if ask("Keep some of last week's pieces? (y/n)", "y").lower().startswith("y"):
            for t in old["tasks"]:
                if ask(f"  Keep '{t['name']}'? (y/n)", "y").lower().startswith("y"):
                    t["weight"] = clamp_weight(ask("    Importance 1-5 (= steps)", t["weight"], int))
                    tasks.append(t)

    print("\nAdd new pieces (press Enter on an empty name when finished).")
    while True:
        name = input("Piece name: ").strip()
        if not name:
            break
        weight = clamp_weight(ask("  Importance from teacher 1-5 (= steps)", 3, int))
        minutes = ask("  Minutes to practice", 5, int)
        tip = input("  Teacher's tip (optional): ").strip()
        tasks.append({"name": name, "weight": weight, "minutes": minutes, "tip": tip})

    if not tasks:
        sys.exit("No pieces entered - nothing changed.")

    data = {
        "week": ask("Week starting (YYYY-MM-DD)", str(datetime.date.today())),
        "teacher_note": ask("Note from teacher (optional)", old.get("teacher_note", "")),
        "rounds": max(1, ask("How many times through the list to reach the castle? (1-3)",
                             old.get("rounds", 2), int)),
        "tasks": tasks,
    }
    ASSIGN.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\n✅ Saved {ASSIGN.name}")
    return data


def build_game(data):
    data.setdefault("rounds", 2)
    for t in data["tasks"]:
        t["weight"] = clamp_weight(t["weight"])
        t.setdefault("minutes", 5)
        t.setdefault("tip", "")

    # Same list = same id = progress is kept. A new list starts a fresh game.
    fingerprint = json.dumps(data, sort_keys=True, ensure_ascii=False).encode("utf-8")
    game = dict(data, game_id=hashlib.md5(fingerprint).hexdigest()[:10])

    js_data = json.dumps(game, ensure_ascii=False).replace("</", "<\\/")
    html = TEMPLATE.read_text(encoding="utf-8").replace("/*__GAME_DATA__*/null", js_data)
    OUTPUT.write_text(html, encoding="utf-8")

    steps = sum(t["weight"] for t in data["tasks"]) * data["rounds"]
    cards = len(data["tasks"]) * data["rounds"]
    print(f"\n🏰 Built {OUTPUT.name}: {steps} candy spaces, {cards} practice cards")
    for t in data["tasks"]:
        print(f"  {'⭐' * t['weight']:<10} {t['name']}  ({t['weight']} steps x {data['rounds']})")
    print("\nOpen game.html in a web browser to play!")


if __name__ == "__main__":
    if "--build" in sys.argv:
        data = load_assignments()
        if not data.get("tasks"):
            sys.exit("No assignments.json yet - run without --build first.")
    else:
        data = enter_tasks()
    build_game(data)
