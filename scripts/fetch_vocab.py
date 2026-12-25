#!/usr/bin/env python3
"""Fetch and merge Ruby Academy vocabulary data from YLE/Oxford public datasets.

Uses only Python's standard library. Progress is cached in data/.fetch-vocab-cache.json.
Run: python scripts/fetch_vocab.py [--limit 250] [--skip-images]
"""
from __future__ import annotations

import argparse
import csv
import json
import math
import os
import re
import sqlite3
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
SOURCES = ROOT / "scripts" / "sources"
OUT = DATA / "vocabulary.json"
CACHE_PATH = DATA / ".fetch-vocab-cache.json"
UA = "RubyAcademyVocabulary/1.0 (educational vocabulary importer)"
SOURCES_URLS = {
    "yle": "https://raw.githubusercontent.com/ozbonus/yle-vocabulary-dataset/main/yle-vocabulary-dataset.csv",
    "oxford": "https://raw.githubusercontent.com/tyypgzl/Oxford-5000-words/main/full-word.json",
    "audio_definition": "https://raw.githubusercontent.com/winterdl/oxford-5000-vocabulary-audio-definition/main/data/oxford_5000.json",
}
CAMBRIDGE_PDF_URL = "https://www.cambridgeenglish.org/images/506166-starters-movers-flyers-word-list-2025.pdf"
LATEST_YLE_API = "https://api.github.com/repos/ozbonus/cambridge-english-test-vocabulary/git/trees/HEAD?recursive=1"
VI_DICTIONARY_URL = "https://github.com/skypediacode/english-vietnamese-dictionary/raw/main/dictionary_en_vi.db"
VI_DICTIONARY_PATH = SOURCES / "english-vietnamese-dictionary.db"

TOPICS = {
    "Animals": ("animal", "cat", "dog", "bird", "fish", "horse", "farm", "pet", "zoo", "lion", "elephant", "rabbit", "bear", "insect"),
    "Colors": ("colour", "color", "red", "blue", "green", "yellow", "black", "white", "pink", "purple", "brown", "orange", "gold", "silver"),
    "Numbers": ("number", "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety", "hundred", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"),
    "School": ("school", "class", "teacher", "student", "book", "pencil", "lesson", "study", "homework", "exam", "learn", "classroom", "desk", "board", "ruler"),
    "Food": ("food", "fruit", "apple", "bread", "rice", "meal", "eat", "drink", "water", "milk", "cake", "vegetable", "cook", "soup"),
    "Family": ("family", "mother", "father", "sister", "brother", "parent", "grand", "cousin", "aunt", "uncle", "baby", "friend"),
    "Home": ("home", "house", "room", "kitchen", "bathroom", "bedroom", "garden", "furniture", "door", "window"),
    "Body and health": ("body", "head", "face", "hand", "foot", "health", "doctor", "hospital", "pain", "ill", "healthy", "medicine"),
    "Clothes": ("clothes", "shirt", "dress", "shoe", "wear", "coat", "hat", "trousers", "skirt", "sock"),
    "Travel": ("travel", "trip", "train", "bus", "plane", "airport", "station", "hotel", "visit", "journey", "map", "ticket", "road"),
    "Daily Life": ("daily", "morning", "evening", "sleep", "wash", "clean", "work", "play", "walk", "day", "week", "time", "routine"),
    "Nature": ("nature", "tree", "flower", "plant", "river", "sea", "mountain", "weather", "rain", "wind", "season", "environment"),
    "Sports and hobbies": ("sport", "football", "game", "swim", "run", "hobby", "music", "dance", "draw", "sing", "read", "play"),
    "People and feelings": ("people", "person", "friend", "happy", "sad", "angry", "kind", "afraid", "feel", "character", "emotion"),
    "Entertainment": ("movie", "film", "television", "tv", "show", "cartoon", "concert", "actor", "actress", "cinema", "entertainment"),
    "Work": ("work", "job", "office", "business", "worker", "career", "manager", "earn", "company", "profession"),
    "Technology": ("computer", "phone", "internet", "website", "digital", "technology", "screen", "email", "online", "software"),
    "Communication": ("say", "speak", "talk", "tell", "ask", "answer", "write", "language", "conversation", "message"),
    "Shopping and money": ("shop", "buy", "sell", "money", "price", "pay", "cost", "market", "customer", "bank"),
    "Society": ("politics", "politician", "government", "election", "society", "community"),
}
YLE_TOPICS = {
    "animals": "Animals", "body_and_face": "Body and health", "clothes": "Clothes", "colours": "Colors",
    "family_and_friends": "Family", "food_and_drink": "Food", "health": "Body and health", "home": "Home",
    "materials": "Other", "names": "People and feelings", "numbers": "Numbers", "places_and_directions": "Travel",
    "school": "School", "sports_and_leisure": "Sports and hobbies", "time": "Daily Life", "toys": "Sports and hobbies",
    "transport": "Travel", "weather": "Nature", "work": "Work", "world_around_us": "Nature",
    "appliances": "Home", "clothes_and_accessories": "Clothes", "communication_and_technology": "Technology",
    "documents_and_texts": "Communication", "education": "School", "entertainment_and_media": "Entertainment",
    "health_medicine_and_exercise": "Body and health", "hobbies_and_leisure": "Sports and hobbies", "house_and_home": "Home",
    "personal_feelings_opinions_and_experiences_adjectives": "People and feelings", "places_buildings": "Travel",
    "places_countryside": "Nature", "places_town_and_city": "Travel", "services": "Travel", "shopping": "Shopping and money",
    "sport": "Sports and hobbies", "the_natural_world": "Nature", "travel_and_transport": "Travel", "work_and_jobs": "Work",
}
TOPIC_ALIASES = {
    "animals and pets": "Animals", "books and reading": "School", "childhood and memories": "Daily Life",
    "cities and hometowns": "Travel", "culture and traditions": "Entertainment", "daily routines": "Daily Life",
    "family and friends": "Family", "food and drink": "Food", "friends and friendship": "Family",
    "health and the body": "Body and health", "health medicine and exercise": "Body and health",
    "holidays and celebrations": "Entertainment", "home and housing": "Home", "movies and tv": "Entertainment",
    "music": "Entertainment", "nature and the environment": "Nature", "news and media": "Technology",
    "school and education": "School", "shopping": "Shopping and money", "social media": "Technology",
    "sports and exercise": "Sports and hobbies", "sports and leisure": "Sports and hobbies",
    "technology and the internet": "Technology", "travel and holidays": "Travel", "weather and seasons": "Nature",
    "work and jobs": "Work", "money and banking": "Shopping and money", "places and directions": "Travel",
    "entertainment and media": "Entertainment", "communication and technology": "Technology",
    "clothes and fashion": "Clothes", "hobbies and free time": "Sports and hobbies",
    "the future and plans": "Daily Life", "materials": "Other", "numbers": "Numbers", "number": "Numbers",
}
TOPIC_OVERRIDES = {"politics": "Society", "holly": "Nature", "eyes": "Body and health", "exit": "Travel", "pyramid": "Other"}
TYPE_OVERRIDES = {"frank": "adj.", "pyramid": "n."}
EMOJI = {
    "Animals": "🐾", "Colors": "🎨", "School": "🏫", "Food": "🍎", "Family": "👨‍👩‍👧", "Home": "🏠",
    "Body and health": "💚", "Clothes": "👕", "Travel": "🧳", "Daily Life": "🕒",
    "Nature": "🌱", "Sports and hobbies": "⚽", "People and feelings": "😊", "Entertainment": "🎬", "Work": "🧑‍💼",
    "Technology": "💻", "Communication": "💬", "Shopping and money": "🛍️", "Society": "🤝", "Other": "📘",
}
LEVELS = {"starters": "Pre A1", "movers": "A1", "flyers": "A2", "ket": "A2 Key", "pet": "B1 Preliminary", "primary": "Lớp 1–5", "secondary": "Lớp 6–9"}


# Reviewed short glosses take precedence over full dictionary-definition translations.
CURATED_GLOSSES = {
    "surname": "họ", "daddy": "bố; ba", "granny": "bà", "mummy": "mẹ",
    "gold": "màu vàng kim", "silver": "màu bạc", "golden": "vàng óng", "pale": "nhạt màu",
    "adopt": "nhận nuôi", "spoil": "nuông chiều; làm hư", "age": "tuổi", "aunt": "cô; dì; bác gái",
    "mother": "mẹ", "father": "bố; ba", "mum": "mẹ", "mom": "mẹ", "dad": "bố; ba",
    "grandmother": "bà", "grandma": "bà", "grandfather": "ông", "grandpa": "ông",
    "brother": "anh; em trai", "sister": "chị; em gái", "parent": "cha hoặc mẹ", "parents": "cha mẹ",
    "cousin": "anh, chị, em họ", "uncle": "chú; cậu; bác trai", "baby": "em bé", "family": "gia đình",
    "book": "sách", "pencil": "bút chì", "teacher": "giáo viên", "student": "học sinh", "ruler": "thước kẻ",
    "school": "trường học", "classroom": "phòng học", "desk": "bàn học", "chair": "ghế", "bag": "cặp; túi",
    "apple": "quả táo", "banana": "quả chuối", "orange": "quả cam; màu cam", "water": "nước", "bread": "bánh mì",
    "cat": "con mèo", "dog": "con chó", "bird": "con chim", "fish": "con cá", "horse": "con ngựa",
    "head": "đầu", "hand": "bàn tay", "eye": "mắt", "nose": "mũi", "mouth": "miệng",
    "beetle": "bọ cánh cứng", "any more": "nữa; thêm nữa", "ourselves": "chính chúng tôi; chính mình",
    "single": "một; đơn", "teenage": "tuổi thiếu niên", "towards": "về phía; hướng tới", "used to": "đã từng; thường",
    "good morning": "chào buổi sáng", "congratulations": "xin chúc mừng", "directions": "chỉ đường; hướng dẫn",
    "feelings": "cảm xúc", "opera": "nhạc kịch opera", "swollen": "sưng", "starving": "rất đói",
    "born": "được sinh ra", "shy": "nhút nhát", "easter": "Lễ Phục Sinh", "thanksgiving": "Lễ Tạ ơn",
    "grandparent": "ông hoặc bà", "mother-in-law": "mẹ chồng; mẹ vợ", "milkshake": "sữa lắc",
    "noodles": "mì; mì sợi", "curtains": "rèm cửa", "toothbrush": "bàn chải đánh răng",
    "app": "ứng dụng", "best": "tốt nhất", "girlfriend": "bạn gái", "no one": "không ai",
    "off": "ra; tách khỏi", "out of": "ra khỏi; hết", "fly": "bay", "whose": "của ai",
    "date": "ngày tháng", "jam": "mứt", "right": "đúng; bên phải", "light": "ánh sáng; nhẹ",
    "including": "bao gồm", "driving": "lái xe", "setting": "bối cảnh; cài đặt",
    "details": "chi tiết", "studies": "học; nghiên cứu", "decision": "quyết định",
    "examination": "bài thi; sự kiểm tra", "variety": "sự đa dạng", "winner": "người chiến thắng",
    "link": "liên kết", "jumper": "áo len", "explanation": "lời giải thích", "invention": "phát minh",
    "manager": "người quản lý", "difference": "sự khác nhau", "negative": "tiêu cực", "error": "lỗi",
    "unusual": "khác thường", "informal": "không chính thức", "cap": "mũ lưỡi trai", "leader": "người lãnh đạo",
    "flu": "bệnh cúm", "tortoise": "rùa cạn", "spoiled": "hư; được nuông chiều",
    "dressed": "đã mặc quần áo", "amazed": "kinh ngạc", "lost": "bị lạc; thất lạc", "based": "dựa trên",
    "digital": "kỹ thuật số", "technology": "công nghệ", "click": "cú nhấp chuột", "dot": "dấu chấm",
    "subscribe": "đăng ký theo dõi", "politics": "chính trị", "update": "bản cập nhật", "frank": "thẳng thắn",
    "kangaroo": "chuột túi", "panda": "gấu trúc", "parrot": "con vẹt", "penguin": "chim cánh cụt",
    "rabbit": "con thỏ", "snail": "ốc sên", "whale": "cá voi", "stripe": "sọc; đường kẻ",
    "backpack": "ba lô", "hoodie": "áo hoodie", "kit": "bộ dụng cụ", "purse": "ví; túi xách",
    "raincoat": "áo mưa", "tights": "quần tất", "wallet": "ví tiền", "helmet": "mũ bảo hiểm",
    "diploma": "bằng tốt nghiệp", "licence": "giấy phép", "textbook": "sách giáo khoa",
    "monthly": "hằng tháng", "noon": "buổi trưa", "walking": "đi bộ", "weekly": "hằng tuần",
    "barbecue": "tiệc nướng", "garlic": "tỏi", "melon": "dưa", "mushroom": "nấm",
    "omelette": "trứng tráng", "roast": "món nướng", "steak": "bít tết",
    "comb": "lược", "cushion": "gối tựa", "envelope": "phong bì", "shampoo": "dầu gội",
    "swing": "xích đu", "drawer": "ngăn kéo", "balcony": "ban công", "basement": "tầng hầm",
    "blanket": "chăn", "cave": "hang động", "fog": "sương mù", "pond": "ao",
    "stream": "suối", "thunderstorm": "giông bão", "fetch": "đi lấy", "of course": "tất nhiên",
    "postcard": "bưu thiếp", "sore": "đau", "whisper": "thì thầm", "whistle": "huýt sáo; còi",
    "afterwards": "sau đó", "alright": "ổn; được", "beside": "bên cạnh", "cabinet": "tủ",
    "crossing": "chỗ băng qua", "dive": "lặn", "each other": "lẫn nhau", "folder": "thư mục",
    "harbour": "cảng", "id": "giấy tờ tùy thân", "identification": "sự nhận dạng", "kids": "trẻ em",
    "litre": "lít", "lunchtime": "giờ ăn trưa", "minus": "trừ", "mug": "cốc",
    "nationality": "quốc tịch", "okay": "được; ổn", "pence": "xu Anh", "pity": "sự thương hại",
    "rap": "nhạc rap", "scooter": "xe tay ga", "shame": "sự xấu hổ", "slim": "mảnh mai",
    "vocabulary": "từ vựng", "wardrobe": "tủ quần áo", "awake": "thức", "cheque": "séc",
    "shopper": "người mua sắm", "blackboard": "bảng đen", "instructions": "hướng dẫn",
    "pupil": "học sinh", "chess": "cờ vua", "puzzle": "câu đố; trò ghép hình",
    "rocket": "tên lửa", "torch": "đèn pin", "tune": "giai điệu", "violin": "đàn vi-ô-lông",
    "volleyball": "bóng chuyền", "cricket": "môn cricket", "racket": "vợt", "riding": "cưỡi ngựa",
    "surf": "lướt sóng", "surfboard": "ván lướt sóng", "ambulance": "xe cứu thương",
    "motorway": "đường cao tốc", "aeroplane": "máy bay", "delay": "sự chậm trễ", "luggage": "hành lý",
    "roundabout": "vòng xuyến", "tram": "xe điện", "mechanic": "thợ máy", "occupation": "nghề nghiệp",
    "examination": "bài thi; sự kiểm tra", "timetable": "thời khóa biểu", "studies": "việc học",
    "holly": "cây nhựa ruồi", "exit": "lối ra", "eyes": "mắt", "call": "gọi điện",
    "friendly": "thân thiện", "help": "giúp đỡ", "meet": "gặp gỡ", "kind": "tốt bụng",
    "generous": "hào phóng", "live": "sống", "concert": "buổi hòa nhạc", "parade": "cuộc diễu hành",
    "television": "ti vi", "tradition": "truyền thống", "episode": "tập phim", "celebrate": "ăn mừng",
    "gift": "món quà", "holiday": "ngày nghỉ; ngày lễ", "toast": "bánh mì nướng",
    "spoiler": "người tiết lộ nội dung", "pyramid": "kim tự tháp", "quiz": "bài kiểm tra nhanh",
    "sport": "thể thao", "goal": "bàn thắng", "race": "cuộc đua", "score": "điểm số",
    "practice": "luyện tập", "film": "phim", "pool": "hồ bơi", "play": "chơi",
    "train": "tàu hỏa", "sail": "cánh buồm", "fan": "người hâm mộ", "prize": "giải thưởng",
    "fire": "lửa", "date": "ngày tháng", "spring": "mùa xuân", "bank": "ngân hàng; bờ sông",
    "anymore": "nữa", "awesome": "tuyệt vời", "pancake": "bánh kếp",
    "eighteenth": "thứ mười tám", "eleventh": "thứ mười một", "fourteenth": "thứ mười bốn",
}

CORE_WORDS = {
    "Colors": {
        "red": "màu đỏ", "blue": "màu xanh dương", "yellow": "màu vàng", "green": "màu xanh lá",
        "black": "màu đen", "white": "màu trắng", "orange": "màu cam", "purple": "màu tím",
        "pink": "màu hồng", "brown": "màu nâu", "grey": "màu xám", "violet": "màu tím",
    },
    "Numbers": {
        "zero": "số không", "one": "số một", "two": "số hai", "three": "số ba", "four": "số bốn",
        "five": "số năm", "six": "số sáu", "seven": "số bảy", "eight": "số tám", "nine": "số chín",
        "ten": "số mười", "eleven": "số mười một", "twelve": "số mười hai", "thirteen": "số mười ba",
        "fourteen": "số mười bốn", "fifteen": "số mười lăm", "sixteen": "số mười sáu",
        "seventeen": "số mười bảy", "eighteen": "số mười tám", "nineteen": "số mười chín",
        "twenty": "số hai mươi", "thirty": "số ba mươi", "forty": "số bốn mươi", "fifty": "số năm mươi",
        "sixty": "số sáu mươi", "seventy": "số bảy mươi", "eighty": "số tám mươi", "ninety": "số chín mươi",
        "hundred": "một trăm", "first": "thứ nhất", "second": "thứ hai", "third": "thứ ba",
        "fourth": "thứ tư", "fifth": "thứ năm", "sixth": "thứ sáu", "seventh": "thứ bảy",
        "eighth": "thứ tám", "ninth": "thứ chín", "tenth": "thứ mười",
    },
}
CORE_PRONUNCIATIONS = {
    "violet": ("/ˈvaɪələt/", "https://api.dictionaryapi.dev/media/pronunciations/en/violet-uk.mp3"),
    "sixth": ("/sɪksθ/", "https://api.dictionaryapi.dev/media/pronunciations/en/sixth-uk.mp3"),
    "ninth": ("/naɪnθ/", "https://api.dictionaryapi.dev/media/pronunciations/en/ninth-uk.mp3"),
    "tenth": ("/tenθ/", "https://api.dictionaryapi.dev/media/pronunciations/en/tenth-uk.mp3"),
}


def request(url: str, *, timeout: int = 10, retries: int = 2) -> bytes:
    last = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json,text/csv,*/*"})
            with urllib.request.urlopen(req, timeout=timeout) as response:
                return response.read()
        except Exception as exc:  # retry transient DNS, TLS, 429 and 5xx errors
            last = exc
            if attempt + 1 < retries:
                time.sleep(min(8, 0.8 * (2 ** attempt)))
    raise RuntimeError(f"GET failed for {url}: {last}")


def load_env() -> None:
    for path in (ROOT / ".env", ROOT / ".env.vocabulary.local"):
        if not path.is_file(): continue
        for line in path.read_text(encoding="utf-8-sig").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line: continue
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip("\\\"'"))


def download(url: str, dest: Path) -> Path | None:
    if dest.exists() and dest.stat().st_size:
        return dest
    try:
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(request(url))
        print(f"Downloaded {dest.relative_to(ROOT)} ({dest.stat().st_size:,} bytes)")
        return dest
    except Exception as exc:
        print(f"Source unavailable, will try other sources: {url} ({exc})")
        return None


def json_file(path: Path):
    try:
        return json.loads(path.read_text(encoding="utf-8-sig"))
    except Exception as exc:
        print(f"Cannot parse {path}: {exc}")
        return None


def text(value) -> str:
    if isinstance(value, (list, tuple)):
        return "; ".join(text(x) for x in value if text(x))
    if isinstance(value, dict):
        return text(value.get("text") or value.get("definition") or value.get("value") or "")
    return str(value or "").strip()


def norm_word(value: str) -> str:
    value = re.sub(r"\s*\([^)]*\)\s*$", "", str(value or "")).strip().lower()
    return value if re.fullmatch(r"[a-z][a-z -]{0,59}", value) else ""


def topic_for(word: str, definition: str = "", supplied: str = "") -> str:
    word_key = word.casefold().strip()
    if word_key in {"several", "no one", "pair"}:
        return "Other"
    if word_key in TOPIC_OVERRIDES:
        return TOPIC_OVERRIDES[word_key]
    supplied = supplied.replace("_", " ").strip()
    alias = TOPIC_ALIASES.get(supplied.casefold())
    if alias: return alias
    for topic in TOPICS:
        if supplied.lower() in (topic.lower(), topic.lower().replace(" and ", "_and_")) and topic not in {"Society", "Other"}:
            return topic
    if supplied.casefold() not in {"", "other"}:
        supplied_key = supplied.casefold().replace("_", " ")
        for topic, terms in TOPICS.items():
            if supplied_key in {term.casefold() for term in terms}:
                return topic
    word_haystack = word_key
    for topic, terms in TOPICS.items():
        if any(re.search(r"\b" + re.escape(term) + r"(?:s|es|ed|ing)?\b", word_haystack) for term in terms):
            return topic
    definition_haystack = str(definition or "").casefold()
    if re.search(r"\b(colou?r|shade|hue)\b", definition_haystack):
        return "Colors"
    scores = {}
    for topic, terms in TOPICS.items():
        if topic in {"Colors", "Numbers"}:
            continue
        score = sum(bool(re.search(r"\b" + re.escape(term) + r"(?:s|es|ed|ing)?\b", definition_haystack)) for term in terms)
        if score:
            scores[topic] = score
    if scores:
        return max(scores, key=scores.get)
    return "Other"


def grade_for(level: str, topic: str, word: str, pos: str = "", definition: str = "") -> int:
    haystack = f"{word} {definition}".lower()
    if level == "starters":
        if topic in {"Colors", "Animals", "School"} or word in {"zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"}: return 1
        if topic in {"Family", "Body and health", "Clothes", "Food", "Home", "Sports and hobbies"}: return 2
        return 3
    if level == "movers":
        if topic in {"Body and health", "Sports and hobbies", "Nature", "People and feelings"} or pos.lower().startswith("adjective"): return 5
        return 4
    if level in {"flyers", "ket"}:
        if topic in {"Travel", "Shopping and money", "People and feelings", "Communication", "Entertainment"} or "comparative" in haystack or (pos.lower().startswith("adjective") and (word.endswith(("er", "est")) or word.startswith(("more", "less")))): return 7
        return 6
    if level == "pet":
        if topic in {"Work", "School", "Travel"} or "career" in haystack: return 9
        return 8
    return 5 if level == "primary" else 7 if level == "secondary" else 9


def make_row(word, level, topic="Other", *, grade=None, cefr="", pos="", definition="", example="", ipa="", audio="", source="", source_url=""):
    word = norm_word(word)
    if not word: return None
    level = str(level or "").lower()
    if level not in LEVELS: return None
    topic = topic_for(word, definition, str(topic or ""))
    row_id = f"{re.sub(r'[^a-z0-9]+', '-', word).strip('-')}-{f'grade-{grade}' if grade else level}"
    return {
        "id": row_id, "word": word, "ipa": text(ipa), "audioUrl": text(audio) if text(audio).startswith("https://") else None,
        "type": pos_type(pos), "meaningVi": "", "definitionEn": text(definition),
        "exampleEn": text(example), "exampleVi": "", "level": level,
        "gradeGroup": "Tiểu học" if (grade and grade <= 5) or level in ("starters", "movers") else "THCS" if grade or level in ("flyers", "ket", "pet") else LEVELS[level],
        "grade": grade, "grades": [f"Lớp {grade}"] if grade else [], "cefr": text(cefr) or LEVELS[level], "topic": topic,
        "imageUrl": None, "emoji": EMOJI.get(topic, "📘"), "source": source,
        "sourceUrl": source_url, "sourceLicense": "CC BY-SA 4.0" if source.startswith("ozbonus") else "",
    }


def pos_type(value) -> str:
    val = text(value).lower()
    for prefix, label in (("noun", "n."), ("verb", "v."), ("adjective", "adj."), ("adverb", "adv."), ("preposition", "prep."), ("pronoun", "pron."), ("conjunction", "conj.")):
        if val.startswith(prefix): return label
    return val if val in {"n.", "v.", "adj.", "adv.", "prep.", "pron.", "conj."} else "other"


def short_vietnamese_glosses(rows: list[dict]) -> int:
    """Replace translated English definitions with concise Vietnamese headword glosses."""
    path = download(VI_DICTIONARY_URL, VI_DICTIONARY_PATH)
    if not path:
        print("Vietnamese dictionary unavailable; leaving current glosses in place.")
        return 0
    pos_aliases = {
        "n.": {"N", "noun", "n"}, "v.": {"V", "verb", "v"},
        "adj.": {"A", "adjective", "adj"}, "adv.": {"D", "adverb", "adv"},
        "prep.": {"E", "preposition", "prep"}, "pron.": {"P", "pronoun", "pron"},
        "conj.": {"C", "conjunction", "conj"}, "interj.": {"O", "interjection", "interj"},
    }
    connection = sqlite3.connect(f"file:{path.as_posix()}?mode=ro", uri=True)
    query = ("SELECT lower(w.word), d.pos, d.definition FROM words w "
             "JOIN word_definitions wd ON wd.word_id=w.id "
             "JOIN definitions d ON d.id=wd.definition_id "
             "WHERE w.lang_code='en' ORDER BY wd.id")
    count = 0
    try:
        lookup = {}
        for source_word, source_pos, source_gloss in connection.execute(query):
            lookup.setdefault(source_word, []).append((source_pos, source_gloss))
        for row in rows:
            word = text(row.get("word"))
            custom = CURATED_GLOSSES.get(word.casefold())
            candidates = lookup.get(word.casefold(), [])
            wanted_pos = pos_aliases.get(row.get("type", ""), set())
            matching = [(pos, gloss) for pos, gloss in candidates if not wanted_pos or str(pos).lower() in {x.lower() for x in wanted_pos}]
            candidates = matching or candidates
            clean_candidates = []
            for _, gloss in candidates:
                gloss = re.sub(r"\[[^\]]*\]", "", text(gloss))
                gloss = re.sub(r"\([^)]*\)", "", gloss)
                gloss = re.sub(r"^(?:Trong đời sống|Trong sử dụng khoa học|Trong sử dụng thông thường)\.\s*", "", gloss, flags=re.IGNORECASE)
                gloss = re.split(r"\s*;\s*|,\s*", gloss, maxsplit=1)[0]
                gloss = re.sub(r"[()]+", "", gloss)
                gloss = re.sub(r"\s+", " ", gloss).strip(" .;,:\t\r\n")
                if gloss and gloss.casefold() not in {x.casefold() for x in clean_candidates}:
                    clean_candidates.append(gloss)
            direct = next((gloss for gloss in clean_candidates if len(gloss) <= 70), "")
            if not direct and clean_candidates:
                direct = min(clean_candidates, key=len)
            meaning = custom or direct
            if meaning:
                row["meaningVi"] = meaning
                row["meaningSource"] = "Skypedia English–Vietnamese Dictionary; Ruby Academy reviewed glosses"
                row["meaningSourceUrl"] = "https://github.com/skypediacode/english-vietnamese-dictionary"
                row["meaningLicense"] = "CC BY-SA 4.0"
                count += 1
    finally:
        connection.close()
    return count


def load_yle(path: Path, level_hint: str = "") -> list[dict]:
    result = []
    with path.open(encoding="utf-8-sig", newline="") as file:
        reader = csv.DictReader(file)
        for raw in reader:
            fields = {str(k or "").strip().lower(): str(v or "").strip() for k, v in raw.items()}
            word = fields.get("british") or fields.get("britsh") or fields.get("british english") or fields.get("american") or fields.get("word")
            topic_key = next((key for key in YLE_TOPICS if fields.get(key, "").lower() in ("true", "1", "yes")), "")
            topic = YLE_TOPICS.get(topic_key, "Other")
            pos = next((k for k, v in fields.items() if k in {"noun", "verb", "adjective", "adverb", "preposition", "pronoun", "conjunction"} and v.lower() in ("true", "1", "yes")), "other")
            eligible_levels = [level_hint] if level_hint in LEVELS else [level for level in ("starters", "movers", "flyers", "ket", "pet") if fields.get(level, "").lower() in ("true", "1", "yes")]
            for level in eligible_levels:
                if level_hint or fields.get(level, "").lower() in ("true", "1", "yes"):
                    certificate = make_row(word, level, topic, cefr=LEVELS[level], pos=pos, source="ozbonus YLE CSV (CC BY-SA 4.0)", source_url=SOURCES_URLS["yle"])
                    if certificate: result.append(certificate)
                    grade = grade_for(level, topic, word or "", pos)
                    group = "primary" if grade <= 5 else "secondary"
                    row = make_row(word, group, topic, grade=grade, cefr=f"Grade {grade} · {LEVELS[level]}", pos=pos, source="ozbonus YLE CSV (CC BY-SA 4.0)", source_url=SOURCES_URLS["yle"])
                    if row: result.append(row)
    return result


def rows_from_json(payload, source: str, source_url: str) -> list[dict]:
    if isinstance(payload, dict):
        for key in ("words", "data", "items", "results", "entries"):
            if isinstance(payload.get(key), list): payload = payload[key]; break
        else:
            if payload and all(isinstance(value, (dict, str)) for value in payload.values()):
                payload = [({"word": key, **value} if isinstance(value, dict) else {"word": key, "definition": value}) for key, value in payload.items()]
            else: payload = [payload]
    if not isinstance(payload, list): return []
    rows = []
    for item in payload:
        if isinstance(item, str): item = {"word": item}
        if not isinstance(item, dict): continue
        if isinstance(item.get("value"), dict): item = {**item, **item["value"]}
        word = item.get("word") or item.get("headword") or item.get("term") or item.get("british") or item.get("word_form")
        cefr = text(item.get("cefr") or item.get("level") or item.get("difficulty") or item.get("CEFR"))
        match = re.search(r"\b(A1|A2|B1|B2|C1|C2)\b", cefr.upper())
        cefr = match.group(1) if match else ""
        definition = text(item.get("definition") or item.get("meaning") or item.get("english") or item.get("description"))
        examples = item.get("examples") if isinstance(item.get("examples"), list) else []
        example = text(item.get("example") or item.get("example_sentence") or item.get("sentence") or (examples[0] if examples else ""))
        pos = text(item.get("part_of_speech") or item.get("pos") or item.get("type"))
        phonetics = item.get("phonetics") if isinstance(item.get("phonetics"), dict) else {}
        ipa = text(item.get("ipa") or item.get("pronunciation") or item.get("phonetic") or item.get("phon_br") or item.get("phon_n_am") or phonetics.get("uk") or phonetics.get("us"))
        uk = item.get("uk") if isinstance(item.get("uk"), dict) else {}
        audio = text(item.get("audioUrl") or item.get("audio_url") or item.get("audio") or uk.get("mp3"))
        topic = text(item.get("topic") or item.get("category"))
        levels = []
        if isinstance(item.get("levels"), list): levels = [str(x).lower() for x in item["levels"]]
        elif isinstance(item.get("level"), list): levels = [str(x).lower() for x in item["level"]]
        for level in ("starters", "movers", "flyers"):
            if level in levels or str(item.get(level, "")).lower() in ("true", "1", "yes"):
                row = make_row(word, level, topic, cefr=LEVELS[level], pos=pos, definition=definition, example=example, ipa=ipa, audio=audio, source=source, source_url=source_url)
                if row: rows.append(row)
                grade = grade_for(level, topic, word or "", pos, definition)
                group = "primary" if grade <= 5 else "secondary"
                row = make_row(word, group, topic, grade=grade, cefr=f"Grade {grade} · {LEVELS[level]}", pos=pos, definition=definition, example=example, ipa=ipa, audio=audio, source=source, source_url=source_url)
                if row: rows.append(row)
        mapped = {"A1": ("primary", "movers"), "A2": ("secondary", "flyers"), "B1": ("secondary", "pet")}.get(cefr)
        if mapped:
            group, level = mapped
            grade = grade_for(level, topic, word or "", pos, definition)
            row = make_row(word, group, topic, grade=grade, cefr=f"Grade {grade} · {cefr}", pos=pos, definition=definition, example=example, ipa=ipa, audio=audio, source=source, source_url=source_url)
            if row: rows.append(row)
        if cefr == "A1":
            row = make_row(word, "movers", topic, cefr=LEVELS["movers"], pos=pos, definition=definition, example=example, ipa=ipa, audio=audio, source=source, source_url=source_url)
            if row: rows.append(row)
        if cefr == "A2":
            for level in ("flyers", "ket"):
                row = make_row(word, level, topic, cefr=LEVELS[level], pos=pos, definition=definition, example=example, ipa=ipa, audio=audio, source=source, source_url=source_url)
                if row: rows.append(row)
        if cefr == "B1":
            row = make_row(word, "pet", topic, cefr=LEVELS["pet"], pos=pos, definition=definition, example=example, ipa=ipa, audio=audio, source=source, source_url=source_url)
            if row: rows.append(row)
    return rows


def github_latest_yle() -> list[dict]:
    try:
        cached_csvs = sorted((SOURCES / "latest-yle").glob("*.csv"))
        if cached_csvs:
            cached_rows = []
            for dest in cached_csvs:
                stem = dest.stem.lower()
                hint = next((level for level in ("starters", "movers", "flyers", "ket", "pet") if level in stem), "")
                cached_rows.extend(load_yle(dest, hint))
            return cached_rows
        repo = json.loads(request("https://api.github.com/repos/ozbonus/cambridge-english-test-vocabulary").decode("utf-8"))
        branch = repo.get("default_branch", "main")
        tree_url = LATEST_YLE_API.replace("/git/trees/HEAD?", f"/git/trees/{branch}?")
        tree = json.loads(request(tree_url).decode("utf-8"))
        paths = [x["path"] for x in tree.get("tree", []) if x.get("path", "").lower().endswith(".csv") and "vocab" in x.get("path", "").lower()]
        rows = []
        for path in paths[:4]:
            url = f"https://raw.githubusercontent.com/ozbonus/cambridge-english-test-vocabulary/{branch}/" + urllib.parse.quote(path)
            dest = SOURCES / "latest-yle" / Path(path).name
            if download(url, dest):
                stem = Path(path).stem.lower()
                hint = next((level for level in ("starters", "movers", "flyers", "ket", "pet") if level in stem), "")
                rows.extend(load_yle(dest, hint))
        return rows
    except Exception as exc:
        print(f"Latest YLE repository unavailable: {exc}")
        return []


def read_cache() -> dict:
    try: return json.loads(CACHE_PATH.read_text(encoding="utf-8"))
    except (FileNotFoundError, json.JSONDecodeError): return {"dictionary": {}, "translation": {}, "images": {}}


def api_json(url: str):
    return json.loads(request(url).decode("utf-8"))


def dictionary(word: str) -> dict:
    try:
        payload = api_json("https://api.dictionaryapi.dev/api/v2/entries/en/" + urllib.parse.quote(word))
        if not isinstance(payload, list): return {}
        entries = payload
        ipa, audio, pos, definition, example = "", "", "", "", ""
        for entry in entries:
            for p in entry.get("phonetics", []):
                ipa = ipa or text(p.get("text"))
                candidate = p.get("audio")
                if candidate and ("-uk." in candidate or "-gb." in candidate): audio = candidate; break
                audio = audio or candidate or ""
            for meaning in entry.get("meanings", []):
                pos = pos or text(meaning.get("partOfSpeech"))
                for d in meaning.get("definitions", []):
                    definition = definition or text(d.get("definition"))
                    example = example or text(d.get("example"))
        return {"ipa": ipa, "audioUrl": audio, "type": pos_type(pos), "definitionEn": definition, "exampleEn": example}
    except Exception:
        return {}


def translate_pair(meaning: str, example: str) -> dict:
    if not meaning and not example: return {"meaningVi": "", "exampleVi": ""}
    joined = (meaning or "") + "\n" + (example or "")
    api_key = os.getenv("GEMINI_API_KEY")
    if api_key:
        prompt = "Translate each of these two English lines into natural, child-friendly Vietnamese. Return exactly two translated lines in the same order: " + joined
        model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{urllib.parse.quote(model)}:generateContent?key=" + urllib.parse.quote(api_key)
        body = json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode()
        req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json", "User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=15) as response: payload = json.load(response)
            translated = text(payload["candidates"][0]["content"]["parts"][0]["text"])
            lines = translated.splitlines()
            return {"meaningVi": lines[0].strip() if lines else "", "exampleVi": lines[1].strip() if len(lines) > 1 else ""}
        except Exception: pass
    try:
        params = urllib.parse.urlencode({"client": "gtx", "sl": "en", "tl": "vi", "dt": "t", "q": joined})
        payload = api_json("https://translate.googleapis.com/translate_a/single?" + params)
        translated = "".join(part[0] for part in payload[0] if part and part[0]).strip().splitlines()
        return {"meaningVi": translated[0].strip() if translated else "", "exampleVi": translated[1].strip() if len(translated) > 1 else ""}
    except Exception:
        return {"meaningVi": "", "exampleVi": ""}


def translate_batch(batch: list[tuple[str, dict]]) -> dict[str, dict]:
    """Translate up to 25 records in one LLM request; use the free endpoint otherwise."""
    api_key = os.getenv("GEMINI_API_KEY")
    openai_key = os.getenv("OPENAI_API_KEY")
    if (not api_key and not openai_key) or not batch:
        return {key: translate_pair(row.get("definitionEn", ""), row.get("exampleEn", "")) for key, row in batch}
    items = [{"meaningEn": row.get("definitionEn", ""), "exampleEn": row.get("exampleEn", "")} for _, row in batch]
    prompt = (
        "Translate the English meaning and example in each item into short, child-friendly Vietnamese. "
        "Return only a JSON array with the same number and order of items, each object having string keys "
        "meaningVi and exampleVi. Items: " + json.dumps(items, ensure_ascii=False)
    )
    if api_key:
        model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{urllib.parse.quote(model)}:generateContent?key=" + urllib.parse.quote(api_key)
        body = json.dumps({"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"responseMimeType": "application/json"}}).encode()
        headers = {"Content-Type": "application/json", "User-Agent": UA}
    else:
        model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
        url = "https://api.openai.com/v1/chat/completions"
        body = json.dumps({"model": model, "messages": [{"role": "user", "content": prompt}], "response_format": {"type": "json_object"}}).encode()
        headers = {"Content-Type": "application/json", "Authorization": "Bearer " + openai_key, "User-Agent": UA}
    try:
        req = urllib.request.Request(url, data=body, headers=headers)
        with urllib.request.urlopen(req, timeout=30) as response: payload = json.load(response)
        raw = payload["candidates"][0]["content"]["parts"][0]["text"] if api_key else payload["choices"][0]["message"]["content"]
        result = json.loads(raw)
        if isinstance(result, dict): result = result.get("items", [])
        if isinstance(result, list) and len(result) == len(batch):
            return {key: {"meaningVi": text(value.get("meaningVi")), "exampleVi": text(value.get("exampleVi"))} for (key, _), value in zip(batch, result) if isinstance(value, dict)}
    except Exception:
        pass
    return {key: translate_pair(row.get("definitionEn", ""), row.get("exampleEn", "")) for key, row in batch}


def image_query(row: dict) -> str:
    if row.get("type") in {"prep.", "conj.", "adv."} or row.get("topic") in {"Communication", "People and feelings"} and row.get("type") not in {"n.", "v."}:
        return ""
    word, kind = row.get("word", ""), row.get("type", "")
    if kind == "v.": return f"person {word} action"
    if kind == "n." and row.get("gradeGroup") == "Tiểu học": return f"{word} cartoon illustration"
    if kind == "n.": return word
    return ""


def image_key(row: dict) -> str:
    return "|".join((row.get("word", ""), row.get("gradeGroup", ""), row.get("type", "")))


def openverse(query_text: str) -> dict:
    query = urllib.parse.urlencode({"q": query_text, "page_size": 1, "mature": "false", "license_type": "all-cc"})
    try:
        payload = api_json("https://api.openverse.org/v1/images/?" + query)
        item = next((x for x in payload.get("results", []) if x.get("url") and x.get("license")), None)
        if not item: return unsplash_image(query_text)
        return {"imageUrl": item.get("thumbnail") or item.get("url"), "imageCredit": item.get("creator") or "", "imageSourceUrl": item.get("foreign_landing_url") or "", "imageLicense": item.get("license") or "", "imageLicenseUrl": item.get("license_url") or "", "imageProvider": "Openverse"}
    except Exception:
        return unsplash_image(query_text)


def unsplash_image(word: str) -> dict:
    key = os.getenv("UNSPLASH_ACCESS_KEY")
    if not key: return {}
    query = urllib.parse.urlencode({"query": word + " illustration", "per_page": 1, "client_id": key})
    try:
        payload = api_json("https://api.unsplash.com/search/photos?" + query)
        item = next(iter(payload.get("results", [])), None)
        if not item: return {}
        return {"imageUrl": item.get("urls", {}).get("small"), "imageCredit": item.get("user", {}).get("name", ""), "imageSourceUrl": item.get("links", {}).get("html", ""), "imageLicense": "Unsplash License", "imageLicenseUrl": "https://unsplash.com/license", "imageProvider": "Unsplash"}
    except Exception:
        return {}


def enrich(rows: list[dict], cache: dict, *, limit: int, dictionary_enabled: bool, images: bool, image_limit: int, translation_limit: int, translate_enabled: bool, percentage: int = 100):
    unique_words = list(dict.fromkeys(row["word"] for row in rows))
    missing = [word for word in unique_words if dictionary_enabled and not cache["dictionary"].get(word)]
    if percentage < 100: missing = missing[:math.ceil(len(missing) * percentage / 100)]
    if limit: missing = missing[:limit]
    for index, word in enumerate(missing, 1):
        cache["dictionary"][word] = dictionary(word)
        CACHE_PATH.write_text(json.dumps(cache, ensure_ascii=False), encoding="utf-8")
        print(f"Dictionary {index}/{len(missing)}; cached", flush=True)
        time.sleep(0.22)
    image_items = {}
    for row in rows:
        query = image_query(row)
        if query: image_items.setdefault(image_key(row), query)
    pending_images = [(key, query) for key, query in image_items.items() if not cache["images"].get(key)]
    if percentage < 100: pending_images = pending_images[:math.ceil(len(pending_images) * percentage / 100)]
    if images and image_limit: pending_images = pending_images[:image_limit]
    elif not images: pending_images = []
    for index, (key, query) in enumerate(pending_images, 1):
        cache["images"][key] = openverse(query)
        CACHE_PATH.write_text(json.dumps(cache, ensure_ascii=False), encoding="utf-8")
        print(f"Images {index}/{len(pending_images)}; cached", flush=True)
        time.sleep(0.45)
    for row in rows:
        found = cache["dictionary"].get(row["word"], {})
        for key in ("ipa", "audioUrl", "definitionEn", "exampleEn"):
            if not row.get(key) and found.get(key): row[key] = found[key]
        if not row.get("definitionEn"): row["definitionEn"] = f"The word {row['word']} is used in English."
        if not row.get("exampleEn"): row["exampleEn"] = f"I learned the word {row['word']} today."
    translatable = [row for row in rows if translate_enabled and ((not row.get("meaningVi") and row.get("definitionEn")) or (not row.get("exampleVi") and row.get("exampleEn")))]
    unique_translations = {}
    for row in translatable:
        key = row["word"] + "|" + row.get("definitionEn", "") + "|" + row.get("exampleEn", "")
        unique_translations.setdefault(key, row)
    pending_translations = [(key, row) for key, row in unique_translations.items() if not cache["translation"].get(key, {}).get("meaningVi") or not cache["translation"].get(key, {}).get("exampleVi")]
    if percentage < 100: pending_translations = pending_translations[:math.ceil(len(pending_translations) * percentage / 100)]
    if translation_limit: pending_translations = pending_translations[:translation_limit]
    for start in range(0, len(pending_translations), 25):
        batch = pending_translations[start:start + 25]
        cache["translation"].update(translate_batch(batch))
        CACHE_PATH.write_text(json.dumps(cache, ensure_ascii=False), encoding="utf-8")
        print(f"Translations {min(start + len(batch), len(pending_translations))}/{len(pending_translations)}; cached", flush=True)
        time.sleep(0.12)
    for row in translatable:
        key = row["word"] + "|" + row.get("definitionEn", "") + "|" + row.get("exampleEn", "")
        if key in cache["translation"]: row.update(cache["translation"][key])
    for row in rows:
        found = cache["dictionary"].get(row["word"], {})
        for key in ("ipa", "audioUrl", "definitionEn", "exampleEn"):
            if not row.get(key) and found.get(key): row[key] = found[key]
        if found.get("type") and row.get("type") == "other": row["type"] = found["type"]
        row.update(cache["images"].get(image_key(row), {}))
        row.setdefault("gradeGroup", "Tiểu học" if row.get("grade") and row["grade"] <= 5 else "THCS" if row.get("grade") else LEVELS.get(row.get("level"), ""))
        row.setdefault("imageUrl", None)
        if row.get("meaningVi") and row.get("definitionEn") and row["meaningVi"].strip().casefold() == row["definitionEn"].strip().casefold():
            row["meaningVi"] = ""
        if not row.get("exampleVi"): row["exampleVi"] = ""
    CACHE_PATH.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")


def dedupe(rows: list[dict]) -> list[dict]:
    rank = {"starters": 0, "movers": 1, "flyers": 2, "ket": 2, "pet": 3}
    level_preference = {"starters": 0, "primary": 1, "movers": 2, "flyers": 3, "ket": 4, "secondary": 5, "pet": 6}
    def rank_row(row):
        grade = row.get("grade")
        if grade is not None: return 0 if int(grade) <= 3 else 1 if int(grade) <= 5 else 2 if int(grade) <= 7 else 3
        if row.get("level") in rank: return rank[row["level"]]
        return {"primary": 1, "secondary": 3}.get(row.get("level"), 9)

    groups = {}
    for row in rows:
        word = norm_word(row.get("word"))
        if word: groups.setdefault(word, []).append(row)
    merged = []
    for word, candidates in groups.items():
        lowest_rank = min(rank_row(row) for row in candidates)
        lowest = [row for row in candidates if rank_row(row) == lowest_rank]
        lowest.sort(key=lambda row: level_preference.get(row.get("level"), 9))
        chosen = dict(lowest[0])
        grades = sorted({grade for row in lowest for grade in (row.get("grades") or ([f"Lớp {row['grade']}"] if row.get("grade") else []))}, key=lambda value: int(re.search(r"\d+", value).group()))
        levels = sorted({level for row in lowest for level in (row.get("levels") or [row.get("level")]) if level}, key=lambda value: level_preference.get(value, 9))
        chosen["id"] = f"{re.sub(r'[^a-z0-9]+', '-', word).strip('-')}-{chosen.get('level', 'primary')}"
        chosen["grades"] = grades
        chosen["grade"] = int(re.search(r"\d+", grades[0]).group()) if grades else None
        chosen["levels"] = levels
        chosen["gradeGroup"] = "Tiểu học" if any(int(re.search(r"\d+", grade).group()) <= 5 for grade in grades) or chosen.get("level") in ("starters", "movers") else "THCS" if grades or chosen.get("level") in ("flyers", "ket", "pet") else chosen.get("gradeGroup", "")
        structural = {"id", "level", "levels", "grade", "grades", "gradeGroup", "cefr", "topic"}
        for row in candidates:
            for field, value in row.items():
                if field in structural: continue
                if value not in (None, "", "other") and chosen.get(field) in (None, "", "other"):
                    chosen[field] = value
        merged.append(chosen)
    return sorted(merged, key=lambda row: (row.get("level", ""), row.get("grade") or 0, row.get("topic", ""), row.get("word", "")))


def normalize_grade_row(row: dict) -> dict:
    row = dict(row)
    topic = topic_for(row.get("word", ""), row.get("definitionEn", ""), row.get("topic", ""))
    row["topic"] = topic
    row["emoji"] = EMOJI.get(topic, row.get("emoji") or EMOJI["Other"])
    original_level = row.get("level", "")
    previous_levels = row.get("levels") or [original_level]
    grade = row.get("grade")
    if grade is None and row.get("grades"):
        match = re.search(r"\d+", str(row["grades"][0]))
        grade = int(match.group()) if match else None
    if grade is None: return row
    certificate = "starters" if int(grade) <= 3 else "movers" if int(grade) <= 5 else "flyers" if int(grade) <= 7 else "pet"
    grade = grade_for(certificate, topic, row.get("word", ""), row.get("type", ""), row.get("definitionEn", ""))
    group = "primary" if grade <= 5 else "secondary"
    row.update({"level": group, "levels": list(dict.fromkeys([*previous_levels, original_level, certificate, group])),
                "grade": grade, "grades": [f"Lớp {grade}"], "gradeGroup": "Tiểu học" if grade <= 5 else "THCS",
                "cefr": LEVELS[certificate], "topic": topic})
    return row


def has_required_vocabulary_fields(row: dict) -> bool:
    # Images are intentionally optional (emoji is the visual fallback); the displayed text and audio fields are required.
    required = ("word", "ipa", "audioUrl", "type", "meaningVi", "definitionEn", "exampleEn", "exampleVi", "level", "topic", "emoji")
    return all(text(row.get(field)) for field in required)


def main():
    load_env()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--limit", type=int, default=10, help="Dictionary lookups per run (0 = all missing words). Cache resumes next run.")
    parser.add_argument("--image-limit", type=int, default=10, help="Openverse lookups per run (0 = all missing words). Cache resumes next run.")
    parser.add_argument("--translation-limit", type=int, default=25, help="Translations per run (Gemini sends batches of 25). Cache resumes next run.")
    parser.add_argument("--percent", type=int, default=100, help="Process this percentage of the currently pending lookup list in each enrichment stage (1-100).")
    parser.add_argument("--skip-images", action="store_true")
    parser.add_argument("--skip-dictionary", action="store_true", help="Import sources without dictionary API calls; run again later to enrich in cached batches.")
    parser.add_argument("--no-translate", action="store_true")
    args = parser.parse_args()
    if not 1 <= args.percent <= 100: parser.error("--percent must be between 1 and 100")
    DATA.mkdir(parents=True, exist_ok=True); SOURCES.mkdir(parents=True, exist_ok=True)
    rows = []
    pdf_path = download(CAMBRIDGE_PDF_URL, SOURCES / "cambridge-yle-word-list-2025.pdf")
    if pdf_path:
        try:
            from pypdf import PdfReader  # optional; CSV already contains the official YLE-derived words
            pdf_text = "\n".join(page.extract_text() or "" for page in PdfReader(str(pdf_path)).pages)
            (SOURCES / "cambridge-yle-word-list-2025.txt").write_text(pdf_text, encoding="utf-8")
            print("Extracted Cambridge 2025 PDF text for local audit; categorized words come from the YLE CSV.")
        except ImportError:
            print("Cambridge PDF saved. Install pypdf to extract it; the YLE CSV is used for categorized words.")
        except Exception as exc:
            print(f"Could not extract Cambridge PDF text ({exc}); the YLE CSV is used for categorized words.")
    for name, url in SOURCES_URLS.items():
        dest = SOURCES / ("yle-vocabulary-dataset.csv" if name == "yle" else "full-word.json" if name == "oxford" else "winterdl-oxford-5000.json")
        path = download(url, dest)
        if not path: continue
        if name == "yle": rows.extend(load_yle(path))
        else: rows.extend(rows_from_json(json_file(path), "tyypgzl Oxford 5000" if name == "oxford" else "winterdl Oxford audio/definition", url))
    rows.extend(github_latest_yle())
    # Add a complete, reviewed foundation set even when a source categorizes numbers as generic words.
    by_word = {}
    for candidate in rows:
        by_word.setdefault(candidate.get("word", ""), candidate)
    core_rows = []
    for topic, words in CORE_WORDS.items():
        for word, meaning in words.items():
            source_row = by_word.get(word, {})
            fallback_ipa, fallback_audio = CORE_PRONUNCIATIONS.get(word, ("", ""))
            grade = 1
            example_en = f'The ball is {word}.' if topic == "Colors" else f'I know the number {word}.'
            example_vi = f"Quả bóng {meaning.removeprefix('màu ')}." if topic == "Colors" else f"Tôi biết {meaning}."
            row = make_row(word, "starters", topic, grade=grade, cefr="Pre A1", pos=source_row.get("type", "n."),
                           definition=source_row.get("definitionEn") or f"{word.capitalize()} is a basic English {topic.lower()} word.",
                           example=example_en, ipa=source_row.get("ipa") or fallback_ipa, audio=source_row.get("audioUrl") or fallback_audio,
                           source="Ruby Academy reviewed core vocabulary", source_url=CAMBRIDGE_PDF_URL)
            if row:
                row.update({"meaningVi": meaning, "exampleVi": example_vi, "type": source_row.get("type") or ("adj." if topic == "Colors" else "n."), "grade": grade, "grades": ["Lớp 1"], "gradeGroup": "Tiểu học", "levels": ["starters", "primary"], "topic": topic})
                core_rows.append(row)
    rows.extend(core_rows)
    try:
        existing = json.loads(OUT.read_text(encoding="utf-8"))
        if isinstance(existing, list): rows.extend(existing)
    except (FileNotFoundError, json.JSONDecodeError): pass
    print(f"Imported {len(rows):,} source rows before deduplication.")
    rows = dedupe([normalize_grade_row(row) for row in rows])
    cache = read_cache()
    enrich(rows, cache, limit=args.limit, dictionary_enabled=not args.skip_dictionary, images=not args.skip_images, image_limit=args.image_limit, translation_limit=args.translation_limit, translate_enabled=not args.no_translate, percentage=args.percent)
    gloss_count = short_vietnamese_glosses(rows)
    print(f"Replaced {gloss_count:,} definition translations with short Vietnamese word glosses.")
    # Keep the British Cambridge spelling in the beginner color set, avoiding gray/grey duplicates.
    rows = [row for row in rows if row.get("word") != "gray"]
    for row in rows:
        if row.get("word", "").casefold() in CURATED_GLOSSES:
            row["meaningVi"] = CURATED_GLOSSES[row["word"].casefold()]
        if row.get("word", "").casefold() in TYPE_OVERRIDES:
            row["type"] = TYPE_OVERRIDES[row["word"].casefold()]
        row["topic"] = topic_for(row.get("word", ""), row.get("definitionEn", ""), row.get("topic", ""))
        row["emoji"] = EMOJI.get(row["topic"], row.get("emoji") or EMOJI["Other"])
        row.setdefault("meaningSource", "Skypedia English–Vietnamese Dictionary; Ruby Academy reviewed glosses")
        row.setdefault("meaningSourceUrl", "https://github.com/skypediacode/english-vietnamese-dictionary")
        row.setdefault("meaningLicense", "CC BY-SA 4.0")
    for row in rows:
        if row.get("word") in {word for group in CORE_WORDS.values() for word in group}:
            group = next(topic for topic, words in CORE_WORDS.items() if row["word"] in words)
            row["meaningVi"] = CORE_WORDS[group][row["word"]]
            row["topic"] = group
            row["grade"] = 1
            row["grades"] = ["Lớp 1"]
            row["gradeGroup"] = "Tiểu học"
            row["level"] = "starters"
            row["levels"] = ["starters", "primary"]
            row["exampleEn"] = f'The ball is {row["word"]}.' if group == "Colors" else f'I know the number {row["word"]}.'
            row["exampleVi"] = f'Quả bóng {CORE_WORDS[group][row["word"]].removeprefix("màu ")}.' if group == "Colors" else f'Tôi biết {CORE_WORDS[group][row["word"]]}.'
    rows = dedupe(rows)
    before_complete_filter = len(rows)
    rows = [row for row in rows if has_required_vocabulary_fields(row)]
    print(f"Removed {before_complete_filter - len(rows):,} words missing required text/audio fields. Image URLs remain optional; emoji is the fallback.")
    OUT.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    module = DATA / "vocabulary.generated.mjs"
    module.write_text("// Generated by scripts/fetch_vocab.py\nexport const generatedVocabulary = " + json.dumps(rows, ensure_ascii=False, indent=2) + ";\n", encoding="utf-8")
    (DATA / "vocabulary-sources.txt").write_text(
        "Sources used by scripts/fetch_vocab.py\n"
        f"- Cambridge YLE CSV: {SOURCES_URLS['yle']} (repository marks it CC BY-SA 4.0).\n"
        f"- Cambridge official 2025 word-list PDF: {CAMBRIDGE_PDF_URL}.\n"
        f"- Latest Cambridge test vocabulary repository: https://github.com/ozbonus/cambridge-english-test-vocabulary\n"
        f"- Oxford word list JSON: {SOURCES_URLS['oxford']} (review upstream repository license before redistribution).\n"
        f"- Oxford audio/definition dataset: {SOURCES_URLS['audio_definition']} (review upstream repository license before redistribution).\n"
        f"- Concise Vietnamese word glosses: https://github.com/skypediacode/english-vietnamese-dictionary (CC BY-SA 4.0; database at {VI_DICTIONARY_URL}).\n"
        "- Pronunciation metadata: Free Dictionary API (dictionaryapi.dev).\n"
        "- Images: Openverse API results retain image credit, landing page, and per-image license. Openverse data is not endorsed or certified by Openverse.\n"
        "- If UNSPLASH_ACCESS_KEY is configured, Unsplash image URLs and creator credits are retained under its license.\n",
        encoding="utf-8",
    )
    print(f"Saved {len(rows):,} cards to {OUT}")
    print("Per group:")
    for group in sorted({(row.get("level"), row.get("grade")) for row in rows}, key=lambda value: (value[0] or "", value[1] or 0)):
        label = f"{group[0]} grade {group[1]}" if group[1] else str(group[0])
        print(f"  {label}: {sum(1 for row in rows if (row.get('level'), row.get('grade')) == group):,}")
    print("Source licenses and image credits are retained on each record. Review each source's license before publishing or redistributing its data/audio.")


if __name__ == "__main__":
    main()
