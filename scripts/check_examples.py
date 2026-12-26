"""Verify sourced examples without changing approved text or uploading learner data."""
import argparse
import bz2
import gzip
import json
import shutil
import sqlite3
import urllib.request
from collections import defaultdict
from contextlib import closing

from refresh_glosses import CACHE, DATA, URLS

TATOEBA = 'https://downloads.tatoeba.org/exports/per_language/'
FILES = {
    'englishcue.json': 'https://englishcue.app/datasets/english-vocabulary-by-topic.json',
    'eng_sentences_detailed.tsv.bz2': TATOEBA + 'eng/eng_sentences_detailed.tsv.bz2',
    'vie_sentences_detailed.tsv.bz2': TATOEBA + 'vie/vie_sentences_detailed.tsv.bz2',
    'vie-eng_links.tsv.bz2': TATOEBA + 'vie/vie-eng_links.tsv.bz2',
    'glosses-new.db': URLS['glosses-new.db'],
    'viwiktionary.jsonl.gz': URLS['viwiktionary.jsonl.gz'],
}


def download(refresh):
    CACHE.mkdir(exist_ok=True)
    for name, url in FILES.items():
        path = CACHE / name
        if refresh or not path.exists():
            temp = path.with_suffix('.part')
            req = urllib.request.Request(url, headers={'User-Agent': 'RubyAcademyVocabulary/1.0'})
            with urllib.request.urlopen(req, timeout=180) as src, temp.open('wb') as dest:
                shutil.copyfileobj(src, dest)
            temp.replace(path)


def sentences(lang, ids):
    found = {}
    wanted = {str(i).encode() for i in ids}
    with bz2.open(CACHE / f'{lang}_sentences_detailed.tsv.bz2') as stream:
        for line in stream:
            if line.partition(b'\t')[0] in wanted:
                key, _, text, author, *_ = line.decode().rstrip().split('\t')
                found[int(key)] = (text, author)
    return found


def check_tatoeba(rows):
    en = sentences('eng', {r['exampleCredit']['id'] for r in rows})
    vi = sentences('vie', {r['exampleCredit']['viId'] for r in rows if 'viId' in r['exampleCredit']})
    with bz2.open(CACHE / 'vie-eng_links.tsv.bz2', 'rt', encoding='utf8') as stream:
        links = {tuple(map(int, line.split())) for line in stream}
    for row in rows:
        c = row['exampleCredit']
        if en.get(c['id']) != (row['exampleEn'], c['author']):
            yield row['id']
        if 'viId' in c:
            original, author = vi.get(c['viId'], ('', None))
            if author != c['viAuthor'] or (c['viId'], c['id']) not in links:
                yield row['id']
            elif c.get('translation') != 'edited' and original.rstrip('.?!') != row['exampleVi'].rstrip('.?!'):
                yield row['id']
        elif c.get('translation') != 'local':
            yield row['id']


def check_wiktionary(rows):
    missing = {(r['exampleCredit']['entry'], r['exampleEn'], r['exampleVi']): r['id'] for r in rows}
    with gzip.open(CACHE / 'viwiktionary.jsonl.gz', 'rt', encoding='utf8') as stream:
        for line in stream:
            record = json.loads(line)
            if record.get('lang_code') == 'en':
                for sense in record.get('senses', []):
                    for ex in sense.get('examples', []):
                        missing.pop((record['word'].lower(), ex.get('text'), ex.get('translation')), None)
            if not missing:
                break
    yield from missing.values()


def check_skypedia(rows):
    url = (CACHE / 'glosses-new.db').as_uri() + '?immutable=1&mode=ro'
    with closing(sqlite3.connect(url, uri=True)) as db:
        for row in rows:
            credit = row['exampleCredit']
            result = db.execute('''SELECT w.word, wd.example FROM word_definitions wd
                                   JOIN words w ON wd.word_id = w.id WHERE wd.id = ?''',
                                (credit['id'],)).fetchone()
            if not result or result[0].lower() != row['word'].lower():
                yield row['id']
            elif not credit.get('adapted') and result[1] != row['exampleEn']:
                yield row['id']


def check_englishcue(rows):
    data = json.loads((CACHE / 'englishcue.json').read_text(encoding='utf8'))['data']
    examples = {(item['word'].lower(), item['example'], item['url']) for item in data}
    for row in rows:
        if (row['word'].lower(), row['exampleEn'], row['exampleCredit']['url']) not in examples:
            yield row['id']


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--refresh', action='store_true', help='Download new copies of all sources.')
    args = parser.parse_args()
    download(args.refresh)
    groups = defaultdict(list)
    for card in json.loads((DATA / 'vocabulary.json').read_text(encoding='utf8')):
        groups[card['exampleCredit']['source']].append(card)
    errors = set()
    for name, check in [('Tatoeba', check_tatoeba), ('EnglishCue', check_englishcue),
                        ('Skypedia', check_skypedia), ('Wiktionary', check_wiktionary)]:
        rows = groups.pop(name, [])
        failures = set(check(rows))
        print(f'{name}: {len(rows)} cards, {len(failures)} mismatches')
        errors.update(failures)
    print(f"{len(groups.pop('Ruby Academy', []))} existing catalog examples outside source checks.")
    if groups or errors:
        raise SystemExit(f'Review source records before publishing: {sorted(groups)}, {sorted(errors)}')
