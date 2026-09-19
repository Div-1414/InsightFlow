import re

file_path = r'frontend/src/pages/UserManagement.js'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

import_pattern = r"import { Dropdown, Modal, Button } from 'react-bootstrap';"
content = content.replace(import_pattern, "import { Dropdown, Modal, Button, Accordion } from 'react-bootstrap';")

old_accordion = '''                                    <div className="accordion" id="permissionsAccordion">
                                        {PERMISSION_GROUPS.map((group, idx) => (
                                            <div className={ccordion-item } key={group.key}>
                                                <h2 className="accordion-header">
                                                    <button className={ccordion-button collapsed fw-semibold } type="button" data-bs-toggle="collapse" data-bs-target={#collapse}>
                                                        {group.title}
                                                    </button>
                                                </h2>
                                                <div id={collapse} className="accordion-collapse collapse" data-bs-parent="#permissionsAccordion">
                                                    <div className="accordion-body">
                                                        {group.perms.map(p => (
                                                            <div className="form-check form-switch mb-2" key={p.id}>
                                                                <input 
                                                                    className="form-check-input" 
                                                                    type="checkbox" 
                                                                    id={p.id}
                                                                    checked={formData.permissions[p.id] || false}
                                                                    onChange={() => handleTogglePermission(p.id)}
                                                                />
                                                                <label className="form-check-label" htmlFor={p.id}>{p.label}</label>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>'''

new_accordion = '''                                    <Accordion>
                                        {PERMISSION_GROUPS.map((group, idx) => (
                                            <Accordion.Item eventKey={String(idx)} key={group.key} className={darkMode ? 'bg-dark text-white border-secondary' : ''}>
                                                <Accordion.Header className={darkMode ? 'bg-dark-subtle text-white fw-semibold' : 'fw-semibold'}>
                                                    {group.title}
                                                </Accordion.Header>
                                                <Accordion.Body>
                                                    {group.perms.map(p => (
                                                        <div className="form-check form-switch mb-2" key={p.id}>
                                                            <input 
                                                                className="form-check-input" 
                                                                type="checkbox" 
                                                                id={p.id}
                                                                checked={formData.permissions[p.id] || false}
                                                                onChange={() => handleTogglePermission(p.id)}
                                                            />
                                                            <label className="form-check-label" htmlFor={p.id}>{p.label}</label>
                                                        </div>
                                                    ))}
                                                </Accordion.Body>
                                            </Accordion.Item>
                                        ))}
                                    </Accordion>'''

content = content.replace(old_accordion, new_accordion)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
