"""Extract candidate senses from open dictionaries. Never infer a gloss from word order."""
import argparse
import gzip
import json
import re
import sqlite3
import urllib.request
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / 'scripts' / 'sources'
DATA = ROOT / 'data'
SKY = 'https://github.com/skypediacode/english-vietnamese-dictionary'
REV = '6c2ee34d56f66f0fd423bfe83f25b52ab2f9d921'
URLS = {
    'glosses-new.db': f'https://raw.githubusercontent.com/skypediacode/english-vietnamese-dictionary/{REV}/dictionary_en_vi.db',
    'viwiktionary.jsonl.gz': 'https://kaikki.org/viwiktionary/raw-wiktextract-data.jsonl.gz',
    'vi-words.jsonl': 'https://kaikki.org/dictionary/Vietnamese/kaikki.org-dictionary-Vietnamese.jsonl',
}
POS = {'N':'noun','V':'verb','A':'adj','D':'adv','E':'prep','C':'conj','P':'pron','O':'intj',
       'n':'noun','v':'verb','adjective':'adj','adverb':'adv','preposition':'prep','pronoun':'pron'}

def fetch(refresh):
    CACHE.mkdir(exist_ok=True)
    for name, url in URLS.items():
        path = CACHE / name
        if refresh or not path.exists():
            request = urllib.request.Request(url, headers={'User-Agent':'RubyAcademyVocabulary/1.0'})
            with urllib.request.urlopen(request, timeout=120) as response:
                tmp = path.with_suffix('.part')
                tmp.write_bytes(response.read())
                tmp.replace(path)

def candidates(rows):
    index = {row['word'].casefold(): {} for row in rows}
    def add(word, pos, raw, source):
        if word not in index:
            return
        pos = POS.get(pos, pos)
        raw = re.sub(r'\([^()]*\)|\[[^\]]*\]', '', raw)
        for term in re.split(r'[;,]', raw):
            term = ' '.join(term.split()).strip(' .:').lower()
            if 1 <= len(term) <= 48 and re.fullmatch(r"[\w ’'-]+", term) and term != word:
                index[word].setdefault((term,pos), {}).setdefault(source, None)

    db = sqlite3.connect((CACHE/'glosses-new.db').as_uri()+'?immutable=1&mode=ro',uri=True)
    try:
        db.execute('PRAGMA trusted_schema=OFF')
        for word, pos, definition in db.execute("""
            SELECT w.word,d.pos,d.definition FROM words w
            JOIN word_definitions wd ON w.id=wd.word_id JOIN definitions d ON d.id=wd.definition_id
            WHERE w.lang_code='en' AND d.definition_lang='vi' ORDER BY wd.id
        """):
            add(word.casefold(),pos,definition,'sky')
    finally:
        db.close()
    with gzip.open(CACHE/'viwiktionary.jsonl.gz','rt',encoding='utf8') as stream:
        for line in stream:
            entry = json.loads(line)
            word = entry.get('word','').casefold()
            if entry.get('lang_code') != 'en' or word not in index:
                continue
            for sense in entry.get('senses',[]):
                for gloss in sense.get('glosses',[]):
                    add(word,entry['pos'],gloss,'vi')
    with (CACHE/'vi-words.jsonl').open(encoding='utf8') as stream:
        for line in stream:
            entry = json.loads(line)
            if entry.get('lang_code') != 'vi':
                continue
            for sense in entry.get('senses',[]):
                if {'obsolete','archaic','vulgar','derogatory','offensive'}.intersection(sense.get('tags',[])):
                    continue
                for gloss in sense.get('glosses',[]):
                    for item in re.split('[;,]',re.sub(r'\([^()]*\)','',gloss)):
                        word = re.sub('^(to |the |an? )','',item.strip(' .').casefold())
                        add(word,entry['pos'],entry.get('word',''),'en')
    return {word:[[t,p,list(s)] for (t,p),s in choices.items()] for word,choices in index.items()}

def translations(words, refresh=False):
    import time
    from urllib.parse import urlencode
    dst = CACHE/'english-translations.json'
    cache = {} if refresh or not dst.exists() else json.loads(dst.read_text(encoding='utf8'))
    pending = sorted(set(words)-set(cache))
    for start in range(0,len(pending),32):
        params = dict(action='query',format='json',prop='revisions',rvslots='main',
                      rvprop='content|ids',titles='|'.join(pending[start:start+32]))
        request = urllib.request.Request('https://en.wiktionary.org/w/api.php?'+urlencode(params),
            headers={'User-Agent':'RubyAcademyVocabulary/1.0 (https://github.com/Duong-Dung/Ruby-Academy)'})
        with urllib.request.urlopen(request,timeout=60) as response:
            result = json.load(response)
        for page in result['query']['pages'].values():
            rev = page.get('revisions',[{}])[0]
            body = rev.get('slots',{}).get('main',{}).get('*','')
            sections = re.split(r'(?m)^==English==\s*$',body)
            english = re.split(r'(?m)^==[^=]',sections[-1])[0] if len(sections)>1 else ''
            terms = re.findall(r'\{\{tt?\+?\|vi\|([^}|#\n]+)',english)
            cache[page['title']] = [rev.get('revid'),list(dict.fromkeys(terms))]
        dst.write_text(json.dumps(cache,ensure_ascii=False),encoding='utf8')
        time.sleep(1)
    return cache

def verify(rows, index, wiki):
    """Require an exact source match, even after upstream sense reordering."""
    import csv
    errors = []
    total = 0
    with (CACHE/'sense-review.csv').open('w',newline='',encoding='utf-8-sig') as file:
        report = csv.writer(file)
        report.writerow(['id','word','type','meaningVi','exampleEn','exampleVi','sourceMatch','candidates'])
        for row in rows:
            word = row['word'].casefold()
            current = row['meaningVi'].casefold()
            source = row.get('meaningSource')
            options = index.get(word,[])
            pos = row['type'].rstrip('.')
            senses = [t for t,p,_ in options if p == POS.get(pos,pos)]
            match = current in senses
            if row.get('translationEntry'):
                entry = row['translationEntry']
                valid = current in [term.casefold() for term in wiki[entry][1]]
            elif source == 'Ruby Academy · trích ví dụ song ngữ':
                valid = current in ' '.join(re.findall(r'\w+',row['exampleVi'].casefold()))
            elif source in ('Wiktionary tiếng Việt','English Wiktionary','Skypedia'):
                key = {'Wiktionary tiếng Việt':'vi','English Wiktionary':'en','Skypedia':'sky'}[source]
                valid = any(t == current and key in sources for t,_,sources in options)
            else:
                valid = None
            if valid is False:
                errors.append(row['id'])
            if valid:
                total += 1
            report.writerow([row['id'],row['word'],row['type'],current,row['exampleEn'],row['exampleVi'],
                             valid if valid is not None else match, ' | '.join(senses)])
    print(f'{len(rows)} cards compared, {total} selected senses located in source data.')
    if errors:
        raise ValueError(f'Source changed, review before publishing: {errors}')

def export(rows):
    raw = json.dumps(rows,ensure_ascii=False,indent=2)
    (DATA/'vocabulary.json').write_text(raw+'\n',encoding='utf8')
    (DATA/'vocabulary.generated.mjs').write_text(
        '// Generated by scripts/fetch_vocab.py\nexport const generatedVocabulary = '+raw+';\n',encoding='utf8')

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--refresh',action='store_true',help='Download new dictionaries instead of using the cache.')
    parser.add_argument('--export',action='store_true',help='Rebuild the web module after checking selected senses.')
    args = parser.parse_args()
    rows = json.loads((DATA/'vocabulary.json').read_text(encoding='utf8'))
    fetch(args.refresh)
    wiki = translations([r['translationEntry'] for r in rows if r.get('translationEntry')],args.refresh)
    index = candidates(rows)
    verify(rows,index,wiki)
    if args.export:
        export(rows)
