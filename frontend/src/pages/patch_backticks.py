file_path = r'frontend/src/pages/PlatformSeatManagement.js'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

import re
content = re.sub(r'axios\.get\(\$\{API_URL\}(.*?)\)', r'axios.get(${API_URL}\1)', content)
content = re.sub(r'axios\.put\(\$\{API_URL\}(.*?)\s*,', r'axios.put(${API_URL}\1,', content)
content = re.sub(r'axios\.post\(\$\{API_URL\}(.*?)\s*,', r'axios.post(${API_URL}\1,', content)
content = re.sub(r'axios\.post\(\$\{API_URL\}(.*?)\)', r'axios.post(${API_URL}\1)', content)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Backticks patched")
