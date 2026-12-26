# Build the Ruby Academy vocabulary dataset

## Refresh dictionary evidence for existing cards

Run `python scripts/check_examples.py` to compare credited examples against public source files. It downloads missing files to the ignored `scripts/sources` directory. Use `--refresh` to fetch updated copies. The check covers Tatoeba sentence IDs, authors and direct translation links, EnglishCue examples by topic, Skypedia example IDs and Wiktionary pairs. It reports changes without overwriting reviewed wording. Locally translated or edited Vietnamese text still requires editorial review. Existing catalog examples are counted separately.

Use Python 3.10+ and the standard library. Run `npm run vocabulary:review -- --refresh` to download Skypedia and Wiktionary data, check the selected senses and generate `scripts/sources/sense-review.csv` locally. Run without `--refresh` to reuse the download cache. There are no LLM calls. The script fetches public dictionary terms only. Raw sources, including the Kaikki extracts, stay out of Git.

Review each ambiguous case against the English definition, example and part of speech. The report lists dictionary candidates matching the part of speech. A match alone does not prove the intended meaning. Avoid automatically selecting the first gloss. Update the approved card in `data/vocabulary.json` and retain its ID, source, license and entry URL. The optional `translationEntry` records a direct translation lookup, including spelling variants and synonyms. `omitExample` and `omitDefinition` suppress unrelated material until it can be replaced. Run `npm run vocabulary:review -- --export` to validate sources and write the web module, then `npm test`. A missing selection requires review before export.

The live dataset uses `data/vocabulary.json` and `data/vocabulary.generated.mjs`. The CSV and curriculum files belong to separate older import pipelines. Run those pipelines only to replace their respective datasets, since they can overwrite the live module.

## Legacy seed pipeline

The native Node.js pipeline is `scripts/build-vocabulary.mjs`. It reads the included `data/vocabulary-seed.csv`, removes duplicate words, keeps the occurrence from the lowest level, looks up pronunciation, audio, part of speech and examples in Free Dictionary API, then exports JSON and CSV.

```powershell
# Offline check using seed data only
node scripts/build-vocabulary.mjs --offline

# Normal run: dictionary lookup plus JSON and CSV output
npm run vocabulary:build

# Read one or more TXT/CSV files; TXT may contain one word per line or word|level
node scripts/build-vocabulary.mjs --input=data/my-words.txt --input=data/extra.csv

# Read a public raw CSV/TXT URL in addition to the local seed file
node scripts/build-vocabulary.mjs --source=https://example.org/words.csv

# Select a level for plain word lists and change lookup pacing
node scripts/build-vocabulary.mjs --input=data/words.txt --level=starters --rate-ms=500
```

The default outputs are `data/vocabulary.json` and `data/vocabulary.csv`. JSON objects use the Ruby Academy level IDs (`primary`, `secondary`, `starters`, `movers`, `flyers`, `ket`, `pet`) in `level`, with the display/CEFR label in `cefr`. The CSV includes the same columns and can be imported into a database. Dictionary and audio source/license fields are retained when the API provides them. The default JSON run also updates `data/vocabulary.generated.mjs`, which `catalog.mjs` includes in the website; rebuild or restart the app to pick up newly exported words.

Successful dictionary results and translations are stored in `data/.vocabulary-cache.json`. A later run skips cached dictionary entries. Failed lookups are retried on a later run. The script retries temporary HTTP/network errors with backoff and waits between dictionary requests; use `--format=json`, `--format=csv`, `--limit=20`, `--output=PATH`, `--csv-output=PATH`, or `--cache=PATH` to customize a run.

## Optional Vietnamese translation

Seed meanings and translations are retained. To translate rows that lack Vietnamese fields, the script can use OpenAI or Gemini in batches of 25, or a LibreTranslate endpoint. Create `.env.vocabulary.local` from `.env.vocabulary.example`, put the key in that local file, and run one of these commands:

```powershell
node --env-file=.env.vocabulary.local scripts/build-vocabulary.mjs
node --env-file=.env.vocabulary.local scripts/build-vocabulary.mjs --translator=gemini
node --env-file=.env.vocabulary.local scripts/build-vocabulary.mjs --translator=libretranslate
```

To refresh existing Vietnamese translations as well, add `--translate`. Keys are read from the environment and are never written to the output dataset. The script uses only Node built-in modules and requires Node 22.13 or newer.

## Grade and Cambridge curriculum sets

Run the curriculum importer to download EnglishCue's open topic dataset, balance terms across topics, translate definitions and examples to Vietnamese, and create the website data:

```powershell
npm run vocabulary:curriculum
```

The importer creates 100 cards for each primary grade (1–5), secondary grade (6–9), and Cambridge set (Starters, Movers, Flyers, KET, PET). Use **Cấp độ → Tiểu học / THCS → Lớp** on the vocabulary page to see each grade separately. Dataset terms are selected by topic and CEFR level; Cambridge groups are level-matched practice collections, not a claim that every item appears in Cambridge's official word list. Outputs include `data/curriculum-vocabulary.json`, merged JSON/CSV, and `data/vocabulary.generated.mjs`. EnglishCue requires CC BY 4.0 attribution; see `data/vocabulary-attribution.txt`.

## Multi-source fetcher

`scripts/fetch_vocab.py` additionally imports the Cambridge YLE CSV, the latest YLE repository CSVs, Oxford word JSON, and Oxford audio/definition JSON. It downloads source files to `scripts/sources/`, resumes dictionary, translation, and image searches from `data/.fetch-vocab-cache.json`, and writes `data/vocabulary.json`, `data/vocabulary.generated.mjs`, and source/credit notes. It maps Cambridge levels to classroom grades using the A1/A2/B1 plan in the script and groups words by topic.

```powershell
python scripts/fetch_vocab.py
# Defaults to small batches of 10 lookups per source. Repeat to continue from cache.
# Process half of the currently pending lookups in each enrichment stage:
python scripts/fetch_vocab.py --percent 50 --limit 0 --translation-limit 0 --image-limit 0
# Increase a batch after confirming the external APIs respond reliably:
python scripts/fetch_vocab.py --limit 100 --translation-limit 100 --image-limit 100
# Use --image-limit 0 to fetch all remaining images.
# Add --skip-images for a quicker import, or --translate to opt in to translation for new cards.
```

Machine translation is off by default in fetch_vocab.py. Existing word senses, examples, source information and IDs are preserved as a unit. Optional environment variables: `GEMINI_API_KEY` to use Gemini for translations; `UNSPLASH_ACCESS_KEY` to use Unsplash only when Openverse has no result. Each Openverse image keeps its credit, source page and license. Check upstream licenses before republishing third-party datasets or audio. The Cambridge CSV repository is marked CC BY-SA 4.0; the official Cambridge PDF remains a reference source.
