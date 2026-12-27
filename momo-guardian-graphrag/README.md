# MoMo Guardian 2.0

**Same door, different story.** Find out what helped in a similar situation by following a household observation to its ticket, the recorded action and a parent confirmation.

Week 2 of The Gen Academy. This is a bring-your-own-use-case adaptation of Project 3, GraphRAG for organizational knowledge. The household is the organization. The application works on a labeled demonstration corpus. No real household event history is included.

## Open the app

Download [MoMo-Guardian-2.html](MoMo-Guardian-2.html) and open the saved file in a desktop browser with JavaScript enabled. GitHub displays the source. The downloaded HTML includes the full index and runs offline without credentials. Select **Guided tour** for the 132-second walkthrough.

- Select **Morning**, **Evening** and **Doorbell** to compare three histories.
- On **Ask MoMo**, explore **When was MoMo noticed?** Filter the hourly observation chart by date and select a bar to open its evidence. Counts describe the synthetic event log and do not measure active minutes or sleep.
- Read the [user guide](docs/MoMo-Guardian-Guide.html) for every tab, the E28 evidence chain and the hourly chart. An [editable copy](docs/MoMo-Guardian-Guide.docx) and [PDF](docs/MoMo-Guardian-Guide.pdf) are included.
- Select **What the family did**, then **Explore connections**. Follow the connection to **Did it help?** The original A30 and F30 labels remain available for checking sources.
- Open **Watch videos** to play four silent Week 1 clips offline. Select **Read the observation** to see the saved review, or **Watch this video** from a video observation. The clips are separate from the synthetic event history.
- Expand **What do E28, T28, A28 and F28 mean?** for a plain-language example of the four evidence steps.
- Expand **Correct this event**. Add a note, ask again, then remove the note. Corrections apply only in this tab. Reload to reset.
- Try “Could you hear barking in the doorway video?” The owner report and silent video are distinct sources.
- In **How well it works**, compare the first stress run with the retest. Click a question to run it on the current engine.

[Project and evaluation report](docs/MoMo-Guardian-Report.pdf) · [Editable report](docs/MoMo-Guardian-Report.docx) · [30 questions](evaluation/questions.json) · [Stress test](evaluation/stress.json)

## Architecture

```mermaid
flowchart LR
    Source[CSV, JSON and Markdown] --> Build[Validate and chunk]
    Build --> Vector[48D LSA index]
    Build --> Links[Typed adjacency lists]
    Question --> Search[Rank and filter]
    Vector --> Search
    Links --> Path[Follow up to three edges]
    Search --> Path
    Path --> Gate[Check support and context]
    Gate --> Answer[Cited answer or abstention]
    Note[Session correction] --> Links
```

Python and NumPy build the 131-node, 149-edge snapshot. The corpus contains 112 synthetic household records, 15 Week 1 labeled examples and four human-reviewed clip summaries. Week 1 provides the portrait and the sample context. The standalone HTML embeds all four sample videos. No cloud service or ticket database is needed. Playing a clip does not run new analysis or automatically create tickets.

The shared JavaScript engine uses TF-IDF and truncated SVD, typed links and deterministic generation. The guarded path combines 65% latent cosine similarity and 35% word overlap, checks the requested date and validates links. Session corrections supersede the earlier interpretation for the affected event. Free-form language outside the supported patterns may be missed. No medical advice or intent detection is provided.

## Reproduce

To run the prebuilt index use Node.js 20+ without npm packages. To re-index edited records use Python 3.11+ and NumPy. The recorded environment used Python 3.12, NumPy 2.3.5 and Node.js 24.

```sh
node cli.js "What helped after the latest evening wait by the door?"
node demo.js
node tests/check.js
node tests/bundle.js
```

Rebuild from this directory. Re-evaluation overwrites the current metrics and can change timings. The first stress snapshot is preserved.

```sh
python3 -m pip install -r requirements.txt
python3 build.py
node evaluation/run.js
node evaluation/run.js --stress
node evaluation/audit.js
python3 build.py --bundle
node tests/check.js
node tests/bundle.js
```

## Results and limits

| Evaluation | Vector top 5 | Graph | Guarded graph |
|---|---:|---:|---:|
| Development | 14/30 | 28/30 | 30/30 |
| Multi-hop subset | 0/14 | 14/14 | 14/14 |
| Initial stress | 2/10 | 6/10 | 7/10 |
| Stress retest | 2/10 | 6/10 | 10/10 |

The graph can filter the entire event log and fetch linked facts outside the nearest five. The comparison measures whole pipelines. The vector baseline struggles because linked outcomes are intentionally separate chunks. A parent-document vector baseline would be a useful next experiment. All sets were used in development. Scores do not estimate performance on new households. The support audit checks field consistency and linked sources. It does not perform independent semantic grading.

## Optional LangGraph workflow

The offline submission uses the custom implementation described above. An additional Python entry point wraps retrieval, conditional routing and validated answer composition with LangChain Core and LangGraph. With an installed local Ollama model, a planner can reorder evidence. The renderer accepts a permutation of known source IDs only and falls back to the template for invalid output. The optional integrations were not used for the evaluation. The bridge and validation were tested separately. The package registry was unavailable for a full LangGraph or Ollama run.

```sh
python3 -m pip install -r optional/requirements.txt
python3 optional/graph.py "What helped after the latest evening wait by the door?"
python3 tests/bridge.py
```

Install optional providers with `python3 -m pip install -r optional/providers.txt` only if needed. For the optional local planner, append `--model` followed by a locally installed model name. Keep credentials, personal records and machine-specific settings out of this repository.

OpenRouter planning requires explicit `--openrouter --model PROVIDER/MODEL`, a confirmation and an OpenRouter API key. Enter the key at the hidden prompt. The provider receives the question and retrieved records and may charge for usage. Neither the offline app nor the default LangGraph command needs a provider. No cloud inference was used to produce the benchmark.
