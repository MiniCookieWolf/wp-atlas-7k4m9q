# Turn a Comms subtitle into what the voice actor should say (Chatterbox Turbo input).
# - *stage directions* become Turbo paralinguistic tags when they describe a sound (sigh, chuckle, sniff, ...) and are
#   dropped when they describe a silent action (tilts her head, rubs her belly).
# - Abbreviations, numbers-with-units and symbols are spelled out the way a lecturer would read them.
import re

TAGS = [  # (pattern in the stage direction, tag)
    (r'\blaugh|\bgiggl', '[laugh]'),
    (r'\bchuckl|\bsnort|\bsmirk', '[chuckle]'),
    (r'\bclears? (her |his |their )?throat|\bahem', '[clear throat]'),
    (r'\bcough', '[cough]'),
    (r'\bsigh|\byawn|\bexhal|\binhales deeply|\bbreathes? (slowly|out)', '[sigh]'),
    (r'\bsniff|\bsneez|\bwrinkles (her|his) nose|\bnose twitch', '[sniff]'),
    (r'\bgasp|\bstartl|\bjolts?\b|\bflinch', '[gasp]'),
    (r'\bgroan|\bwinc|\bgrimac|\bhiss', '[groan]'),
    (r'\bshh|\bhush', '[shush]'),
]
MURMUR = r'\bmumbl|\bmurmur|\bmutter'

ROMAN = {'I': 'one', 'II': 'two', 'III': 'three', 'IV': 'four', 'V': 'five', 'VI': 'six', 'VII': 'seven',
         'VIII': 'eight', 'IX': 'nine', 'X': 'ten', 'XI': 'eleven', 'XII': 'twelve'}
DIGITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
          'thirteen']

WORDS = [  # whole-word replacements (case-sensitive)
    (r'\bpH\b', 'P H'), (r'\bmmHg\b', 'millimetres of mercury'), (r'\bBPM\b', 'beats per minute'),
    (r'\bBiconcave\b', 'Bi-concave'), (r'\bbiconcave\b', 'bi-concave'),
    (r'\bbpm\b', 'beats per minute'), (r'\bNREM\b', 'non-REM'), (r'\bREM\b', 'rem'), (r'\bATPase\b', 'A T P-ase'),
    (r'\bGABAergic\b', 'gaba-ergic'), (r'\bGABA\b', 'gaba'), (r'\bGLUT1\b', 'glute one'), (r'\bRBCs\b', 'red blood cells'),
    (r'\bRBC\b', 'red blood cell'), (r'\b3D\b', 'three-D'), (r'\bOMNI\b', 'Omni'), (r'\be\.g\.', 'for example'),
    (r'\bi\.e\.', 'that is'), (r'\bvs\.?', 'versus'), (r'\bμm\b', 'micrometres'), (r'\bµm\b', 'micrometres'),
    (r'\bmm\b', 'millimetres'), (r'\bcm\b', 'centimetres'), (r'\bml\b|\bmL\b', 'millilitres'),
    (r'°C', ' degrees Celsius'), (r'\bCO₂|\bCO2\b', 'C O two'), (r'\bO₂|\bO2\b', 'oxygen'), (r'\bH₂O\b', 'water'),
]
INITIALISMS = ['CSF', 'SA', 'AV', 'CCK', 'ADH', 'VLPO', 'GLP', 'GIP', 'NTS', 'SCN', 'MHC', 'PTH', 'EPO', 'IVC', 'VPL',
               'VPM', 'PR', 'GH', 'TMJ', 'ECG', 'EKG', 'DNA', 'RNA', 'ATP', 'CNS', 'PNS', 'GI', 'HCl', 'IgA', 'ACh']


def _num(n):
    return DIGITS[n] if 0 <= n < len(DIGITS) else str(n)


def stage_to_tags(stage):
    s = stage.lower()
    if re.search(MURMUR, s):
        return 'Mmm...'
    for pat, tag in TAGS:
        if re.search(pat, s):
            return tag
    return ''


def spoken(text, expression='warm'):
    """Returns (spoken_text, has_words). has_words False means the line is only non-verbal sound (or silence)."""
    t = text
    # stage directions -> tags
    t = re.sub(r'\*([^*]+)\*', lambda m: ' ' + stage_to_tags(m.group(1)) + ' ', t)
    t = re.sub(r'([A-Z]*\d+)\s*[–-]\s*([A-Z]*\d+)', r'\1 to \2', t)  # ranges: 11–16 Hz, CA1–CA3
    t = re.sub(r'/\s*min\b', ' per minute', t)
    t = re.sub(r'(\d)\s*m/s\b', r'\1 metres per second', t)
    t = re.sub(r'\bH\+\s*/\s*K\+', 'hydrogen-potassium', t)
    t = re.sub(r'\bCN ?(XII|XI|IX|X|VIII|VII|VI|V|IV|III|II|I)/(XII|XI|IX|X|VIII|VII|VI|V|IV|III|II|I)\b',
               lambda m: f'cranial nerves {ROMAN[m.group(1)]} and {ROMAN[m.group(2)]}', t)
    t = re.sub(r'\bHz\b', 'hertz', t)
    # cranial nerves, vertebrae, heart sounds, numbered labels
    t = re.sub(r'\bCN ?(XII|XI|IX|X|VIII|VII|VI|V|IV|III|II|I)\b', lambda m: 'cranial nerve ' + ROMAN[m.group(1)], t)
    t = re.sub(r'\b([CTLSVMPB]|CA)(\d{1,2})\b', lambda m: ' '.join(m.group(1)) + ' ' + _num(int(m.group(2))), t)
    for pat, rep in WORDS:
        t = re.sub(pat, rep, t)
    for ab in INITIALISMS:
        t = re.sub(r'\b' + ab + r'(s?)\b', lambda m, ab=ab: ' '.join(ab.upper()) + ("'s" if m.group(1) else ''), t)
    # symbols
    t = re.sub(r'(\d)\s*[–-]\s*(\d)', r'\1 to \2', t)
    t = re.sub(r'(\d)\s*%', r'\1 percent', t)
    t = t.replace('%', ' percent').replace('&', ' and ').replace('→', ' to ').replace('~', 'about ')
    t = t.replace('+', ' plus ').replace('×', ' times ').replace('’', "'").replace('/', ' or ')
    t = t.replace('—', ', ').replace('–', ', ')
    t = re.sub(r'\s+([,.!?;:])', r'\1', t)
    t = re.sub(r'([,.!?;:])(?=[A-Za-z])', r'\1 ', t)
    t = re.sub(r',\s*,', ',', t)
    t = re.sub(r'^\s*[,.;:]\s*', '', t)
    t = re.sub(r'\s+', ' ', t).strip()
    t = re.sub(r'\[clear throat\]\s*,?\s*ahem[,!]?\s*', '[clear throat] ', t, flags=re.I)
    words = re.sub(r'\[[a-z ]+\]', '', t).strip(' ,.;:')
    return t, bool(re.search(r'[A-Za-z]', words))


if __name__ == '__main__':
    import json, sys, io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    L = json.load(open('assets-src/voice/lines.json', encoding='utf-8'))
    for l in L:
        s, w = spoken(l['text'], l['expression'])
        if s != l['text'] and (len(sys.argv) < 2 or sys.argv[1] in l['text']):
            print(l['voice'], '|', l['text'][:120], '\n   ->', s[:140], '' if w else '  [NO WORDS]')


# --- character-aware delivery tags ------------------------------------------------------------------------------
# Turbo also understands delivery-style tags ([happy], [sarcastic], [surprised], [whispering], ...). They are added
# sparingly and only where they fit who is talking: OMNI stays a restrained, dry AI; Linda is warm, teasing, easily
# intrigued; Vixen is a tired, dry night-shift regular. Choices are deterministic per line (stable across reruns).
import zlib

STYLE = ('[happy]', '[sarcastic]', '[surprised]', '[whispering]')
OPENER = r"^(\[[a-z ]+\] )*(Wait|Whoa|Huh|Ooh|Oh|Oop|Hm+|Hmm|So that's|Odd|Weird|Funny|Really)\b"
OMNI_WIT = (r'impressed|appreciat|opinionated|no harm done|mildly|respectful|I promise|no joke|politely|naturally|'
            r'of course|unsurprisingly|try not to|kindly|thankfully|ambitious|bold choice|heroic|flattering|'
            r'tourist|sightseeing|for the record|underappreciated|Clearly they|apparently|I still advise|'
            r'reassuring|statistically|unless you enjoy|is not subtle|outsmart|^If you recall|smaller than a grain')
OMNI_BUMP = r'^(Gentle deflection|Contact|Bump|Scrape|Easy|Careful|Mind the)'
LINDA_JOKE = (r'opinions|Never fails|officially|I promise|no joke|stop churning|make up your mind|'
              r'Perks|polished, not padded|enthusiastic|rogue|beats cold coffee|wrong turn|cleaning crew')
LINDA_RELAX = r'^(\[[a-z ]+\] )*(Finally|Kicking back|Nice and relaxed|Quiet|Okay, stomach)'
# Vixen: dry, tired night-shift wolf. Wit is armour, so the default is dry, but she groans at pain and hunger, sighs
# at fatigue, lights up over a pint and laughs at her own jokes.
VIXEN_SOUND = ('[laugh]', '[chuckle]', '[sigh]', '[groan]', '[gasp]', '[cough]', '[clear throat]', '[sniff]')
VIXEN_PAIN = r'^(\[[a-z ]+\] )*(Ow|Ugh|Ouch)\b|heartburn|burning|cramp|throb|headache|sore|aches?\b|stiff'
VIXEN_HUNGRY = r'empty stomach|hungry|hollow and cranky|subway train|skipping dinner|Dinner soon|Churning'
VIXEN_SURPRISE = r"^(\[[a-z ]+\] )*(Whoa|Wait|Huh|Hey|Okay\. What|Did that)\b"
VIXEN_GLAD = r"Closest thing to home|Closing time's|I love that guy|It's family|pint|beer|Bitter\. Perfect|Smells like home|Best seat|living|Ahh|To surviving|First sip"
VIXEN_JOKE = (r'favorite|flash card|colleague|tin can|Pavlov|bouncing|bar stools|no extra charge|You\'re embarrassed|'
              r'seatbelt|Tough luck|regret|IDs at the door|doorman|smallest band|Free fact|pays the bills|The purple|'
              r'blank pages|biting back|own office|not my patience|thinner than my patience|bar towel|Rooting for|'
              r'drink if you were bigger|Must be Tuesday|Fries before beer|Classic me|Strict door|walk over my grave|'
              r'Ask my dentist|pulling faces|calls in sick|long few years|Respect the medulla|Running on fumes')
VIXEN_TIRED = r'still have to|shift|commute|long night|sleep|four hours|asleep|tired|on empty|ten whole|Long hallway'


def _pick(text, n):
    return zlib.crc32(text.encode()) % n


def _has_style(t):
    return any(s in t for s in STYLE)


def _prefix(t, tag):
    # Never stack two bracket tags back-to-back (e.g. "[happy] [sigh]"): Turbo turns stacked tags into harsh noise.
    if tag in t or re.match(r'^\s*\[[a-z ]+\]', t):
        return t
    return f'{tag} {t}'


def _suffix_first_sentence(t, tag):
    m = re.search(r'[.!?](\s|$)', t)
    if not m or m.end() >= len(t):
        return f'{t} {tag}'
    return t[:m.end()].rstrip() + f' {tag} ' + t[m.end():].lstrip()


def expressive(say, voice, expression, mode='aware', notice=False, contexts=()):
    t = say
    if notice:  # HUD notices (arrived, tap scan, milestones) stay plain and quick
        if voice == 'omni' and re.search(r'could not route|not mapped yet', t):
            return _prefix(t, '[sigh]') if _pick(t, 2) == 0 else t
        return t
    if expression == 'sleepy':
        return _prefix(t, '[whispering]')
    if voice == 'omni':
        if contexts and all(re.search(r'sleeping|nap_bench', c) for c in contexts):
            return _prefix(t, '[whispering]')  # keeps commentary to a respectful murmur while she sleeps
        if expression == 'alert' and re.search(OMNI_BUMP, t):
            return _prefix(t, '[clear throat]')
        if re.search(OMNI_WIT, t, re.I):
            return _prefix(t, '[sarcastic]')
        return t
    if voice == 'vixen':
        if expression == 'curious' and mode == 'aware' and re.search(r'\?$', t.strip()):
            return t  # a real question to OMNI: plain
        sound = next((s for s in VIXEN_SOUND if s in t), None)
        if re.search(VIXEN_PAIN, t, re.I) and not sound:
            return _prefix(t, '[groan]')
        if re.search(VIXEN_HUNGRY, t, re.I):
            return t if sound else _prefix(t, '[groan]')
        if re.search(VIXEN_SURPRISE, t):
            return _prefix(t, '[surprised]')
        if mode != 'aware' and re.search(VIXEN_GLAD, t):
            t = _prefix(t, '[happy]')
            return t if sound or _pick(t, 3) else _suffix_first_sentence(t, '[chuckle]')
        if re.search(VIXEN_JOKE, t, re.I) or 'Rumbler' in t:
            if sound:
                return _prefix(t, '[sarcastic]')
            return _suffix_first_sentence(_prefix(t, '[sarcastic]'), '[chuckle]')
        if re.search(VIXEN_TIRED, t, re.I):
            return t if sound else _prefix(t, '[sigh]')
        if sound:
            return t
        if mode == 'aware':
            return _prefix(t, '[sarcastic]') if _pick(t, 3) else t  # dry by default, sometimes just flat
        # unaware muttering to herself: half flat, the rest dry or worn out
        return [t, t, _prefix(t, '[sarcastic]'), _prefix(t, '[sigh]')][_pick(t, 4)]
    if voice == 'maris':
        if contexts and any('dive' in c or 'ocean_hunt' in c for c in contexts) and mode != 'aware':
            return _prefix(t, '[whispering]')
        sound = next((s for s in VIXEN_SOUND if s in t), None)
        if expression == 'teasing' or re.search(r'bite-sized|gobble|tiny pilot|tickl|haha|hehe', t, re.I):
            return t if sound else _suffix_first_sentence(t, '[chuckle]')
        if re.search(r'surf|waves|breath|sun|relax|stretch|quiet', t, re.I) and _pick(t, 3) == 0:
            return t if sound else _prefix(t, '[sigh]')
        return t
    # linda
    if re.search(OPENER, t):
        return _prefix(t, '[surprised]')
    if expression == 'teasing' or re.search(LINDA_JOKE, t, re.I):
        if '[' in t:  # a stage direction already gives the sound; just colour the delivery
            return _prefix(t, '[happy]')
        tag = '[laugh]' if (t.rstrip().endswith('!') and _pick(t, 3) == 0) else '[chuckle]'
        return _suffix_first_sentence(_prefix(t, '[happy]'), tag)
    if expression == 'warm':
        if re.search(LINDA_RELAX, t):
            return _prefix(t, '[sigh]') if '[sigh]' not in t else _prefix(t, '[happy]')
        return _prefix(t, '[happy]')
    if expression == 'curious':
        if t.rstrip().endswith('?') or (t.rstrip().endswith('!') and _pick(t, 2) == 0):
            return _prefix(t, '[surprised]')
        if mode == 'aware' and _pick(t, 3) == 0:
            return _prefix(t, '[happy]')
    return t
