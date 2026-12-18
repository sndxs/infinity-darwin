# Lists the text in a source file as dictionary keys for tools/lang/*.txt:
# string literals and template literals, with each ${...} turned into {0}, {1}...
# Keys already in the dictionaries are left out. Dev tool, not part of the game.
# Run: python tools/lang/extract.py src/scenes/encounter.js [min_letters]
import glob, os, re, sys
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
known = set()
for f in glob.glob(os.path.join(root, 'tools', 'lang', '*.txt')):
    for line in open(f, encoding='utf8'):
        if '|||' in line and not line.startswith('#'): known.add(line.split('|||')[0].strip())

def templ(body):
    out, n, i = '', 0, 0
    while i < len(body):
        if body.startswith('${', i):
            depth, j = 1, i + 2
            while j < len(body) and depth:
                depth += body[j] == '{'; depth -= body[j] == '}'; j += 1
            out += '{%d}' % n; n += 1; i = j
        else: out += body[i]; i += 1
    return out

src = open(os.path.join(root, sys.argv[1]), encoding='utf8').read()
src = re.sub(r'^\s*//.*$', '', src, flags=re.M)
minl = int(sys.argv[2]) if len(sys.argv) > 2 else 4
seen = []
for m in re.finditer(r"`((?:[^`\\]|\\.)*)`|'((?:[^'\\\n]|\\.)*)'|\"((?:[^\"\\\n]|\\.)*)\"", src):
    s = templ(m.group(1)) if m.group(1) is not None else (m.group(2) if m.group(2) is not None else m.group(3))
    s = s.replace("\\'", "'").replace('\\"', '"').replace('\\n', ' ')
    letters = re.sub(r'\{\d\}', '', s)
    if len(re.findall(r'[A-Za-z]', letters)) < minl or '/' in s and '.js' in s: continue
    if re.fullmatch(r'[a-z_]+(:[a-z_]+)?', s) or re.fullmatch(r'#[0-9a-fA-F]{3,6}', s): continue  # ids, colours
    if ' ' not in s and s.islower() and len(s) > 1 and '{' not in s: continue  # internal keys
    if s in known or s in seen: continue
    seen.append(s)
print('\n'.join(seen))
