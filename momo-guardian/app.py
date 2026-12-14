"""MoMo's BarkBack: a tiny, playful dog-behavior demo using Python only."""

from __future__ import annotations

import json
import re
from pathlib import Path


DATA_PATH = Path(__file__).parent / "data" / "behaviors.json"
MIN_CONFIDENCE = 0.16
STOP_WORDS = {
    "a", "an", "and", "are", "at", "be", "by", "for", "from", "he",
    "i", "in", "is", "it", "me", "my", "of", "on", "or", "the",
    "they", "this", "to", "we", "while", "with", "you",
}


def load_examples() -> list[dict[str, str]]:
    with DATA_PATH.open(encoding="utf-8") as file:
        examples = json.load(file)
    for example in examples:
        example["reply"] = "Dear Parents, " + example["reply"].removeprefix("Dear Parents, ")
    return examples


def tokenize(text: str) -> set[str]:
    """Normalize text into a basic bag of words for the starter classifier."""
    return {word for word in re.findall(r"[a-z]+", text.lower()) if word not in STOP_WORDS}


def classify_behavior(user_text: str, examples: list[dict[str, str]]) -> tuple[dict | None, float]:
    """Find the closest labeled example using token overlap (Jaccard similarity).

    This is an explainable baseline, not a trained production model. It makes
    the first demo work without API keys or extra packages.
    """
    input_tokens = tokenize(user_text)
    if not input_tokens:
        return None, 0.0

    best_example = None
    best_score = 0.0
    for example in examples:
        example_tokens = tokenize(example["text"])
        union = input_tokens | example_tokens
        score = len(input_tokens & example_tokens) / len(union) if union else 0.0
        if score > best_score:
            best_example, best_score = example, score

    if best_score < MIN_CONFIDENCE:
        return None, best_score
    return best_example, best_score


def respond(user_text: str, examples: list[dict[str, str]]) -> str:
    match, confidence = classify_behavior(user_text, examples)
    if match is None:
        return (
            "🐾 MoMo says: I am not sure what this means yet. Can you describe what I am "
            "doing, where I am, and what happened just before?\n"
            "Tip: This demo is learning from a small example set, so try one of the sample behaviors."
        )

    return (
        f"🐾 MoMo's ticket: {match['reply']}\n\n"
        f"🔎 Predicted behavior: {match['label'].replace('_', ' ')} "
        f"(demo similarity: {confidence:.0%})\n"
        f"💡 Suggestion: {match['suggestion']}"
    )


def main() -> None:
    examples = load_examples()
    print("🐶 MoMo's BarkBack — Dog Complaint Department")
    print("Describe what MoMo is doing, or type 'examples' or 'quit'.\n")

    while True:
        try:
            user_text = input("What is MoMo doing? > ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\nMoMo has closed the ticket window. Bye!")
            break

        if user_text.lower() in {"quit", "exit", "q"}:
            print("MoMo has closed the ticket window. Bye!")
            break
        if user_text.lower() == "examples":
            for index, example in enumerate(examples, start=1):
                print(f"{index:>2}. {example['text']}")
            print()
            continue
        if not user_text:
            continue
        print(respond(user_text, examples), "\n")


if __name__ == "__main__":
    main()
