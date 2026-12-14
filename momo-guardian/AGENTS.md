# Repository Guidelines

## Project Structure

`app.py` contains the command-line loop, tokenization, Jaccard similarity scoring, and ticket formatting. Keep input handling in `main()` so contributors can test `classify_behavior()` and `respond()` independently. Store labeled examples in `data/behaviors.json`. Update `README.md` when setup or commands change.

## Local Development

Use Python 3.10 or newer as specified in the README. The app uses only the standard library and needs no build step or API keys. Run these commands from the project root.

- `python3 app.py` starts the interactive prompt. Type `examples` to list sample inputs and `quit` to exit.
- `python3 -m json.tool data/behaviors.json` checks JSON syntax and prints the formatted dataset.

## Coding Style and Data Conventions

Use four spaces for Python indentation, type hints for function signatures, `snake_case` for functions and variables, and uppercase constants such as `MIN_CONFIDENCE`. No formatter or linter is configured.

Indent JSON with two spaces. Give each record four string fields named `text`, `label`, `suggestion`, and `reply`. Use labels like `wants_outside`. Write playful replies in MoMo’s voice and keep suggestions practical. Direct serious health concerns to a veterinarian.

## Testing Guidelines

There is no automated suite or coverage target. After changing the classifier or dataset, run the app and check both paths.

- Enter `MoMo is whining by the front door.` and verify that the ticket predicts `wants outside` with 100% similarity.
- Enter `xyzzy` and verify that MoMo asks for more detail.

For new automated tests, use `unittest`, name files like `tests/test_app.py`, and run `python3 -m unittest discover -s tests` once the directory exists.

## Commits and Pull Requests

This checkout has no Git history to establish a convention. Use short, imperative subjects such as `Add leash examples for wants_walk`. Describe the behavior change, link related issues, and list checks performed. Include sample input and before-and-after output for changes to predictions or replies.
