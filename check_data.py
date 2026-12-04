import json
import re

with open('public/items-data.js', 'r', encoding='utf-8') as f:
    content = f.read()

json_str = content.replace('window.CATALOG_DATA = ', '').strip()

# Find the end of the main JSON object
depth = 0
in_string = False
escape = False
end_pos = 0
for i, ch in enumerate(json_str):
    if escape:
        escape = False
        continue
    if ch == '\\':
        escape = True
        continue
    if ch == '"' and not escape:
        in_string = not in_string
        continue
    if in_string:
        continue
    if ch == '{':
        depth += 1
    elif ch == '}':
        depth -= 1
        if depth == 0:
            end_pos = i + 1
            break

data = json.loads(json_str[:end_pos])
monsters = [i for i in data['items'] if i['category'] == 'monsters']
m = monsters[0]
print('Keys:', list(m.keys()))
print()
print('Weaknesses:', json.dumps(m.get('weaknesses'), ensure_ascii=False)[:800])
print()
print('Locations:', json.dumps(m.get('locations'), ensure_ascii=False)[:800])
print()
print('CarvesByRank:', json.dumps(m.get('carvesByRank'), ensure_ascii=False)[:800])
print()
print('PartBreaksByRank:', json.dumps(m.get('partBreaksByRank'), ensure_ascii=False)[:800])
print()
print('RewardsByRank:', json.dumps(m.get('rewardsByRank'), ensure_ascii=False)[:800])