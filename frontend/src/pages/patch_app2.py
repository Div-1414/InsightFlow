import re

file_path = r'frontend/src/App.js'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

import_marker = "const PlatformTickets = lazy(() => import('./pages/PlatformTickets'));"
new_import = import_marker + "\nconst PlatformSeatManagement = lazy(() => import('./pages/PlatformSeatManagement'));"
if "PlatformSeatManagement" not in content:
    content = content.replace(import_marker, new_import)

route_marker = "                    <Route path=\"support-tickets\""
new_route = "                    <Route path=\"seat-requests\"    element={withSuspense(PlatformSeatManagement)} />\n" + route_marker
if "seat-requests" not in content:
    content = content.replace(route_marker, new_route)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("App.js patched")
