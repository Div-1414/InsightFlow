import re

file_path = r'frontend/src/App.js'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Add import
import_marker = r"const PlatformTickets = lazy(() => import('./pages/PlatformTickets'));"
new_import = import_marker + "\nconst PlatformSeatManagement = lazy(() => import('./pages/PlatformSeatManagement'));"
content = content.replace(import_marker, new_import)

# Add route
route_marker = r"<Route path=\"support-tickets\"  element={withSuspense(PlatformTickets)} />"
new_route = route_marker + "\n                    <Route path=\"seat-requests\"    element={withSuspense(PlatformSeatManagement)} />"
content = content.replace(route_marker, new_route)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("App.js patched")
