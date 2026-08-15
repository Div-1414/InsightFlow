from accounts.models import EmailTemplate
import re

for t in EmailTemplate.objects.all():
    changed = False
    
    if t.body_html:
        new_html = re.sub(r'\bInventory Plan\b', 'InsightFlow Core', t.body_html)
        new_html = re.sub(r'\bInventory\b(?=\s+Plan|\s+Tier|$|.)', 'InsightFlow Core', new_html)
        new_html = re.sub(r'\bBusiness Suite Plan\b', 'InsightFlow Business Suite', new_html)
        new_html = re.sub(r'\bBusiness Suite\b', 'InsightFlow Business Suite', new_html)
        new_html = re.sub(r'\bTrial Plan\b', 'Business Suite Trial', new_html)
        new_html = re.sub(r'\bTrial\b(?=\s+Plan|\s+Tier|$|.)', 'Business Suite Trial', new_html)
        
        if new_html != t.body_html:
            t.body_html = new_html
            changed = True
            
    if t.body_text:
        new_text = re.sub(r'\bInventory Plan\b', 'InsightFlow Core', t.body_text)
        new_text = re.sub(r'\bInventory\b(?=\s+Plan|\s+Tier|$|.)', 'InsightFlow Core', new_text)
        new_text = re.sub(r'\bBusiness Suite Plan\b', 'InsightFlow Business Suite', new_text)
        new_text = re.sub(r'\bBusiness Suite\b', 'InsightFlow Business Suite', new_text)
        new_text = re.sub(r'\bTrial Plan\b', 'Business Suite Trial', new_text)
        new_text = re.sub(r'\bTrial\b(?=\s+Plan|\s+Tier|$|.)', 'Business Suite Trial', new_text)
        
        if new_text != t.body_text:
            t.body_text = new_text
            changed = True

    if t.subject:
        new_sub = re.sub(r'\bInventory Plan\b', 'InsightFlow Core', t.subject)
        new_sub = re.sub(r'\bBusiness Suite Plan\b', 'InsightFlow Business Suite', new_sub)
        new_sub = re.sub(r'\bTrial Plan\b', 'Business Suite Trial', new_sub)
        if new_sub != t.subject:
            t.subject = new_sub
            changed = True
            
    if changed:
        t.save()
        print(f"Updated {t.template_type}")
