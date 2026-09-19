file_path = r'frontend/src/pages/PlatformSeatManagement.js'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('axios.get(/accounts/system-settings/),', 'axios.get(${API_URL}/accounts/system-settings/),')
content = content.replace('axios.get(/accounts/employee-seat-requests/)', 'axios.get(${API_URL}/accounts/employee-seat-requests/)')
content = content.replace('axios.put(/accounts/system-settings//, {', 'axios.put(${API_URL}/accounts/system-settings//, {')
content = content.replace('axios.post(/accounts/system-settings/, {', 'axios.post(${API_URL}/accounts/system-settings/, {')
content = content.replace('axios.post(/accounts/employee-seat-requests///);', 'axios.post(${API_URL}/accounts/employee-seat-requests///);')

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Backticks patched simply")
