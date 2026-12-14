# MoMo Guardian

<img src="assets/momo.jpg" alt="MoMo resting his chin on the sofa" width="150">

## Automatic tickets on macOS

Double-click **Start MoMo.command** in Finder. Keep its Terminal window open. The launcher builds the Apple Vision helper and opens a local dashboard. It needs Python 3 and the Swift compiler from Xcode Command Line Tools. No API key is required.

1. The [sample Labrador clip](docs/sample_videos/dog_walking_indoor.mp4) opens automatically. A saved ticket appears if the clip has already been processed.
2. Select a clip from **Sample videos** or choose a 1–60 second video up to 150 MB. Use a fixed camera and keep one dog visible. No description or submit button is required.
3. Expand a ticket to see the evidence. Set its status to **Resolved** or **Incorrect** as needed. Identical files reuse their existing ticket.
4. Press Control-C in Terminal to stop the dashboard.

Apple Vision detects dogs. The app estimates movement across the frame, which camera motion can distort. It cannot identify MoMo or infer hunger, anxiety, or a medical condition. Only ticket details and file hashes persist in `data/tickets.sqlite3`. No video or frames are saved by the app.

Add MP4 files to `docs/sample_videos/` and restart the launcher to refresh the sample list. Choose a sample to analyze it.

Opening [index.html](index.html) directly shows previously computed sample results when available and supports manual text predictions. It cannot start Apple Vision. Manual corrections last until refresh.

## Develop locally

Use Python 3.10+ and the standard library.

- `python3 app.py` launches the text interface. Type `examples` or `quit`.
- `python3 web.py` regenerates the dashboard from `web/template.html`, `data/behaviors.json`, and the classifier settings in `app.py`. Rebuild after editing these files.
- `python3 -m unittest discover -s tests` checks predictions, media references, and the generated page.

See the [system design](docs/SYSTEM_DESIGN.md) for the current architecture and planned camera pipeline, and the [video credits](docs/sample_videos/SOURCE.md) for licensing.

## Build the shareable demo

Run `python3 share.py` from the project root. Open `share/MoMo-Guardian-Overview.html` for the captioned walkthrough or `share/MoMo-Guardian-Demo.html` for the four sample videos. The generated ZIP contains both pages. Neither page requires an API key.

Keep generated packages, ticket databases, and credentials out of Git. Review [sample credits](docs/sample_videos/SOURCE.md) before redistributing the clips.
