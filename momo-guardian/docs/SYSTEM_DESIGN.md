# MoMo Guardian — System Design

<img src="../assets/momo.jpg" alt="MoMo, the dog in the dashboard logo" width="120">

## Current offline dashboard

Launch **Start MoMo.command** on macOS. The local Python server binds to the loopback interface on a dynamically assigned port. The [file preview](../index.html) displays saved results matched to each sample by SHA-256.

```mermaid
flowchart LR
    A[Video selection] --> B[Browser samples nine frames]
    B --> C[Local Swift helper and Apple Vision]
    C --> D[Compare dog positions]
    D --> E{Clear movement?}
    E -->|Yes| F[SQLite ticket keyed by file hash]
    E -->|No| G[No ticket]
    F --> H[Open, resolved or incorrect]
```

The browser sends nine JPEGs and a SHA-256 digest to the local server. A repeated digest returns the existing ticket before inference. Detection uses a 0.55 minimum dog score. At least five frames must show a dog, with no frame containing multiple qualifying dogs. The dominant axis must shift by at least 18% of the frame between the median positions of the first two and last two detections. If the endpoint check misses movement, the detector also checks for three consecutive positions at least 18% from the initial two-frame baseline in the same direction. These are prototype thresholds. Camera movement and changes of subject can produce false positives.

A template converts the observed direction to a complaint. No identity, intent, or medical inference is made. Tickets persist locally until the database is removed. The clip and frames stay out of the database.

## Optional manual text flow

```mermaid
flowchart LR
    V[Sample or local clip] --> P[Browser player]
    P --> U[Human observation]
    U --> T[Text input]
    E[15 labeled examples] --> J[Jaccard similarity]
    T --> F[Tokenize and filter common words] --> J
    J --> R[Ticket or follow-up question]
    R --> H[Session history and corrections]
```

The [sample video](sample_videos/dog_walking_indoor.mp4) shows a Labrador looking up and moving left indoors. It lasts 6.37 seconds and has no audio. [Source and license](sample_videos/SOURCE.md).

The Python CLI and browser compare sets of lowercase English words. The highest score wins, with ties resolved by dataset order. Below 0.16 the app asks for details. For example, “at the door” reduces to “door” and matches “wants outside” at 25% similarity.

The build script embeds examples, stop words, and the threshold in the page. Local video playback is independent of the classifier. Corrections stay in page memory and do not train a model. The manual flow does not use the ticket database.

## Planned camera system

The proposed system watches short camera and microphone events, detects MoMo's activity, retrieves relevant information from his routine and history, and generates an evidence-based behavior explanation, suggestion, confidence score, and funny complaint in MoMo's voice.

## Target architecture

```mermaid
flowchart TD
    A[Webcam, CCTV, or uploaded clip] --> B[Local capture service]
    M[Microphone or camera audio] --> B
    B --> C[Motion and sound trigger]
    C --> D[Save short event]
    D --> E[Dog detection and tracking]
    D --> F[Audio event classification]
    E --> G[Structured observations]
    F --> G
    G --> H[RAG retrieval]
    K[MoMo profile, routine, history, and care notes] --> H
    H --> I[Multimodal LLM]
    I --> J[Behavior, evidence, confidence, and suggestion]
    J --> L[Dashboard and alerts]
    L --> O[User correction]
    O --> K
```

## Recommended components

| Layer | Choice | Responsibility |
| --- | --- | --- |
| UI | Streamlit | Live view, uploads, event timeline, corrections |
| Video capture | OpenCV | Webcam, video file, or RTSP stream |
| Dog detection | Pretrained YOLO model | Find and track the dog |
| Audio capture | sounddevice | Record 16 kHz mono audio |
| Audio classification | YAMNet initially | Detect bark and other sound events |
| Event storage | Local filesystem | Store selected clips, WAV files, and frames |
| Metadata | SQLite | Store timestamps, predictions, and feedback |
| Retrieval | ChromaDB plus embeddings | Search profile, routines, and previous events |
| Interpretation | Vision-capable multimodal LLM | Explain observations and generate responses |
| Validation | Pydantic/JSON schema | Enforce predictable LLM output |

## Event flow

1. Maintain short video and audio buffers locally.
2. Trigger an event when motion, dog presence, barking, or whining is detected.
3. Save a 5–15 second video and matching 16 kHz mono WAV file.
4. Select representative frames and run dog detection and tracking.
5. Convert vision and audio results into structured observations.
6. Retrieve relevant details from MoMo's routine, profile, and event history.
7. Send selected frames, observations, and retrieved context to the LLM.
8. Save the structured result in SQLite and show it in the dashboard.
9. Collect user corrections for evaluation and later retraining.

## Storage layout for the expanded version

```text
data/
├── events.db
├── raw/
│   ├── video/YYYY-MM-DD/event_id.mp4
│   └── audio/YYYY-MM-DD/event_id.wav
├── frames/YYYY-MM-DD/event_id/
├── knowledge/
│   ├── momo_profile.md
│   ├── routine.md
│   └── care_notes.md
└── vector_store/
```

Only event recordings should be stored. Non-event audio and video buffers should be discarded. A reasonable prototype policy is seven days for raw audio/video, 30 days for selected frames, and longer retention for structured summaries and user corrections.

## Model responsibilities

- **YOLO:** Detect and track MoMo in video frames.
- **YAMNet or custom audio classifier:** Identify barking, whining, speech, doorbells, and background sounds.
- **Speech-to-text model:** Transcribe optional questions spoken by the user.
- **Embedding model:** Index and retrieve MoMo's profile, schedule, care notes, and event summaries.
- **Multimodal LLM:** Interpret selected frames plus structured signals and retrieved context. It should not process the continuous camera stream.

## Target structured output

```json
{
  "behavior": "anticipating_walk",
  "confidence": 0.84,
  "evidence": [
    "MoMo remained near the front door",
    "Pacing and whining occurred together",
    "The event happened near his normal walk time"
  ],
  "suggestion": "Check whether MoMo is ready for his evening walk.",
  "funny_response": "The evening inspection starts in five minutes. I am ensuring management is prepared.",
  "needs_immediate_attention": false
}
```

## Delivery phases

1. **Current prototype:** Apple Vision dog detection, directional movement, local SQLite tickets, and optional text classification.
2. **Cohort MVP:** Upload a short video, extract frames, detect MoMo, retrieve profile context, and generate a structured explanation.
3. **Interactive demo:** Add audio classification, event history, feedback, and charts.
4. **Live version:** Replace uploads with webcam capture and event-triggered processing.
5. **Home version:** Add a compatible CCTV/RTSP stream, alerts, retention controls, and local edge processing.

## Cohort MVP boundary

The best presentation scope is a 10-second uploaded video, six extracted frames, one of five behavior labels, RAG using MoMo's profile and schedule, an evidence-based explanation, and a user correction button. Live CCTV monitoring is the planned extension.
