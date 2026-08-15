from accounts.models import EmailTemplate
import re

for t in EmailTemplate.objects.all():
    changed = False
    body = t.body
    
    if 'Analytics Only' in body or 'Analytics Only' in t.subject:
        print(f"Skipping Analytics Only template: {t.name}")
        continue
        
    new_body = re.sub(r'\bInventory Plan\b', 'InsightFlow Core', body)
    new_body = re.sub(r'\bInventory\b(?=\s+Plan|\s+Tier|$|.)', 'InsightFlow Core', new_body) # Be careful with just 'Inventory'
    
    new_body = re.sub(r'\bBusiness Suite Plan\b', 'InsightFlow Business Suite', new_body)
    new_body = re.sub(r'\bBusiness Suite\b', 'InsightFlow Business Suite', new_body)
    
    new_body = re.sub(r'\bTrial Plan\b', 'Business Suite Trial', new_body)
    new_body = re.sub(r'\bTrial\b', 'Business Suite Trial', new_body)
    
    if new_body != body:
        t.body = new_body
        changed = True
        
    new_subject = re.sub(r'\bInventory Plan\b', 'InsightFlow Core', t.subject)
    new_subject = re.sub(r'\bBusiness Suite Plan\b', 'InsightFlow Business Suite', new_subject)
    new_subject = re.sub(r'\bTrial Plan\b', 'Business Suite Trial', new_subject)
    
    if new_subject != t.subject:
        t.subject = new_subject
        changed = True
        
    if changed:
        t.save()
        print(f"Updated {t.name}")
