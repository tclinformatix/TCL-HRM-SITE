import os
import re
import json

# Actions this scan will record. Anything not listed is dropped silently, so a verb missing
# here does not appear in permission_mapping.json and reads as a page that needs no
# permission — which is how `disburse` went unmapped while three viewsets enforced it.
#
# The authority is HRM's `manage_permissions/constants.py` ACTION_LABELS. `Action.name`
# stopped being a `choices` field, so this is no longer generated from anything; when a new
# verb is added there, add it here too.
VALID_ACTIONS = {
    'assign', 'view', 'pending_request', 'create', 'calculate', 'update', 'delete', 
    'export', 'import', 'approve', 'finalize', 'mark-as-pay', 'disburse', 'reject', 'analysis', 
    'generate', 'preview', 'reverse', 'return-item', 'excel_export', 'bulk_upload', 
    'override', 'export-system-generated', 'view_salary_appraisals', 'view_salary_requests', 
    'lock_unlock_attendance', 'create_hrm_user', 'location-permission', 'audit-view', 
    'account_code_edit', 'audit-view-model', 'submit', 'resubmit', 'remove', 'cancel', 
    'publish', 're-draft', 'revise', 'freeze', 'baseline', 'sync-actuals', 'simulate', 
    'close', 'run', 'verify', 'post', 'release', 'allocate', 'reschedule',
    'grant-all', 'revoke-all'
}

# Resolve paths relative to the script location
script_dir = os.path.dirname(os.path.abspath(__file__))
workspace_root = os.path.dirname(script_dir)
frontend_src = os.path.join(workspace_root, 'src')
json_output_file = os.path.join(workspace_root, 'permission_mapping.json')
md_output_file = os.path.join(workspace_root, 'permission_mapping.md')

extracted_permissions = {}

def extract_func_calls(content, func_name):
    calls = []
    idx = 0
    while True:
        pos = content.find(func_name, idx)
        if pos == -1:
            break
        # Boundary checks
        if pos > 0 and (content[pos-1].isalnum() or content[pos-1] == '_'):
            idx = pos + len(func_name)
            continue
        end_pos = pos + len(func_name)
        if end_pos < len(content) and (content[end_pos].isalnum() or content[end_pos] == '_'):
            idx = end_pos
            continue
        
        # Find opening paren
        start_paren = content.find("(", pos)
        if start_paren == -1 or (start_paren - pos) > 30:
            idx = pos + len(func_name)
            continue
        
        # Match closing paren
        paren_count = 1
        curr = start_paren + 1
        while curr < len(content) and paren_count > 0:
            if content[curr] == '(':
                paren_count += 1
            elif content[curr] == ')':
                paren_count -= 1
            curr += 1
        if paren_count == 0:
            args_str = content[start_paren+1 : curr-1]
            calls.append(args_str)
            idx = curr
        else:
            idx = pos + len(func_name)
    return calls

def find_variable_string_value(var_name, text):
    if not var_name or not var_name.isidentifier():
        return None
    patterns = [
        r'(?:const|let|var)\s+' + re.escape(var_name) + r'\s*=\s*[\'"]([^\'"]+)[\'"]',
        re.escape(var_name) + r'\s*:\s*[\'"]([^\'"]+)[\'"]',
        r'[\'"]?' + re.escape(var_name) + r'[\'"]?\s*=\s*[\'"]([^\'"]+)[\'"]'
    ]
    for pattern in patterns:
        match = re.search(pattern, text)
        if match:
            return match.group(1)
    return None

def find_variable_array_value(var_name, text):
    if not var_name or not var_name.isidentifier():
        return None
    patterns = [
        r'(?:const|let|var)\s+' + re.escape(var_name) + r'(?:\s*:\s*[^\s=]+)?\s*=\s*(?:useMemo\s*\(\s*\(\s*\)\s*=>\s*)?\[([^\]]*)\]',
        re.escape(var_name) + r'\s*:\s*\[([^\]]*)\]'
    ]
    for pattern in patterns:
        match = re.search(pattern, text, re.DOTALL)
        if match:
            arr_str = match.group(1)
            return re.findall(r'[\'"]([^\'"]+)[\'"]', arr_str)
    return None

def add_permission(feature, action, filepath):
    rel_path = os.path.relpath(filepath, frontend_src).replace('\\', '/')
    
    if feature not in extracted_permissions:
        extracted_permissions[feature] = {}
    if action not in extracted_permissions[feature]:
        extracted_permissions[feature][action] = []
    if rel_path not in extracted_permissions[feature][action]:
        extracted_permissions[feature][action].append(rel_path)

print(f"Scanning React codebase at: {frontend_src}...")

# Traverse directory
for root, dirs, files in os.walk(frontend_src):
    for file in files:
        if file.endswith(('.js', '.jsx', '.ts', '.tsx')):
            filepath = os.path.join(root, file)
            try:
                with open(filepath, 'r', encoding='utf-8') as f:
                    content = f.read()
            except Exception:
                continue

            # 1. Parse useModulePermissions
            if 'useModulePermissions' in content:
                for args_str in extract_func_calls(content, 'useModulePermissions'):
                    parts = args_str.split(',', 1)
                    feat_arg = parts[0].strip()
                    act_arg = parts[1].strip() if len(parts) > 1 else ''
                    
                    feature_name = None
                    if (feat_arg.startswith("'") and feat_arg.endswith("'")) or (feat_arg.startswith('"') and feat_arg.endswith('"')):
                        feature_name = feat_arg[1:-1]
                    else:
                        feature_name = find_variable_string_value(feat_arg, content)
                        
                    if not feature_name:
                        continue
                        
                    actions = []
                    if not act_arg:
                        actions = ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']
                    elif act_arg.startswith('[') and act_arg.endswith(']'):
                        actions = re.findall(r'[\'"]([^\'"]+)[\'"]', act_arg)
                    else:
                        resolved_arr = find_variable_array_value(act_arg, content)
                        if resolved_arr:
                            actions = resolved_arr
                        else:
                            actions = ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']
                            
                    for act in actions:
                        if act in VALID_ACTIONS:
                            add_permission(feature_name, act, filepath)

            # 2. Parse usePagePermissions
            if 'usePagePermissions' in content:
                for args_str in extract_func_calls(content, 'usePagePermissions'):
                    parts = args_str.split(',', 1)
                    feat_arg = parts[0].strip()
                    act_arg = parts[1].strip() if len(parts) > 1 else ''
                    
                    feature_name = None
                    if (feat_arg.startswith("'") and feat_arg.endswith("'")) or (feat_arg.startswith('"') and feat_arg.endswith('"')):
                        feature_name = feat_arg[1:-1]
                    else:
                        feature_name = find_variable_string_value(feat_arg, content)
                        
                    if not feature_name:
                        continue
                        
                    actions = []
                    if not act_arg:
                        actions = ['view', 'create', 'update', 'delete']
                    elif act_arg.startswith('[') and act_arg.endswith(']'):
                        actions = re.findall(r'[\'"]([^\'"]+)[\'"]', act_arg)
                    else:
                        resolved_arr = find_variable_array_value(act_arg, content)
                        if resolved_arr:
                            actions = resolved_arr
                        else:
                            actions = ['view', 'create', 'update', 'delete']
                            
                    for act in actions:
                        if act in VALID_ACTIONS:
                            add_permission(feature_name, act, filepath)

            # 3. Parse useBulkPagePermissions
            if 'useBulkPagePermissions' in content:
                for args_str in extract_func_calls(content, 'useBulkPagePermissions'):
                    arg = args_str.split(',')[0].strip()
                    config_str = ""
                    if arg.startswith('{') and arg.endswith('}'):
                        config_str = arg
                    else:
                        pattern = r'(?:const|let|var|const\s+config\s*=)\s+' + re.escape(arg) + r'\s*=\s*(?:useMemo\s*\(\s*\(\s*\)\s*=>\s*)?(\{.*?\})'
                        match = re.search(pattern, content, re.DOTALL)
                        if match:
                            config_str = match.group(1)
                    
                    if config_str:
                        matches = re.findall(r'[\'"]([^\'"]+)[\'"]\s*:\s*\[([^\]]*)\]', config_str)
                        for feat, acts_str in matches:
                            acts = re.findall(r'[\'"]([^\'"]+)[\'"]', acts_str)
                            for act in acts:
                                if act in VALID_ACTIONS:
                                    add_permission(feat, act, filepath)

            # 4. Parse PageAccessGuard
            if 'PageAccessGuard' in content:
                idx = 0
                while True:
                    pos = content.find('<PageAccessGuard', idx)
                    if pos == -1:
                        break
                    end_tag = content.find('>', pos)
                    if end_tag == -1:
                        idx = pos + 16
                        continue
                    tag_content = content[pos:end_tag]
                    
                    feat_match = re.search(r'featureName\s*=\s*(?:\{([^}]+)\}|[\'"]([^\'"]+)[\'"])', tag_content)
                    feature_name = None
                    if feat_match:
                        if feat_match.group(2):
                            feature_name = feat_match.group(2)
                        elif feat_match.group(1):
                            feature_name = find_variable_string_value(feat_match.group(1).strip(), content)
                    
                    act_match = re.search(r'requiredAction\s*=\s*(?:\{([^}]+)\}|[\'"]([^\'"]+)[\'"])', tag_content)
                    required_action = 'view'
                    if act_match:
                        if act_match.group(2):
                            required_action = act_match.group(2)
                        elif act_match.group(1):
                            res_act = find_variable_string_value(act_match.group(1).strip(), content)
                            if res_act:
                                required_action = res_act
                                
                    if feature_name and required_action in VALID_ACTIONS:
                        add_permission(feature_name, required_action, filepath)
                        
                    idx = end_tag + 1

# Output mapping JSON
sorted_output = {}
for feat in sorted(extracted_permissions.keys()):
    sorted_output[feat] = {}
    for act in sorted(extracted_permissions[feat].keys()):
        sorted_output[feat][act] = sorted(extracted_permissions[feat][act])

with open(json_output_file, 'w', encoding='utf-8') as f:
    json.dump(sorted_output, f, indent=4)

print(f"1. Raw JSON saved to: {json_output_file}")

# Group features by module for Markdown Report
module_groups = {}
for feature, actions in sorted_output.items():
    modules = {}
    for act, files in actions.items():
        for filepath in files:
            parts = filepath.split('/')
            if len(parts) > 2 and parts[0] == 'app' and parts[1] == '(admin)':
                mod = parts[2]
            elif len(parts) > 1 and parts[0] == 'app':
                mod = parts[1]
            else:
                mod = 'shared'
            modules[mod] = modules.get(mod, 0) + 1
            
    primary_module = max(modules, key=modules.get) if modules else 'other'
    primary_module = primary_module.replace('-', ' ').title()
    
    if primary_module not in module_groups:
        module_groups[primary_module] = []
    module_groups[primary_module].append((feature, actions))

# Generate markdown report
md_lines = []
md_lines.append("# Frontend Permissions Mapping Report")
md_lines.append("")
md_lines.append("This document list the permissions (features and actions) checked across the frontend React codebase. It aggregates checks from `useModulePermissions`, `usePagePermissions`, `useBulkPagePermissions`, and `PageAccessGuard`.")
md_lines.append("")
md_lines.append("> [blank]")
md_lines.append("> Dynamic actions are filtered against the system's valid action list. Default action arrays are resolved based on hook behaviors.")
md_lines.append("")

# Table of Contents
md_lines.append("## Modules Overview")
md_lines.append("")
for mod in sorted(module_groups.keys()):
    count = len(module_groups[mod])
    anchor = mod.lower().replace(' ', '-')
    md_lines.append(f"- [{mod}](#{anchor}) ({count} features)")
md_lines.append("")

# Generate sections for each module
workspace_root_url = workspace_root.replace('\\', '/')
for mod in sorted(module_groups.keys()):
    md_lines.append(f"## {mod}")
    md_lines.append("")
    md_lines.append("| Feature Name | Actions Checked | Code References |")
    md_lines.append("| :--- | :--- | :--- |")
    
    for feature, actions in sorted(module_groups[mod], key=lambda x: x[0]):
        act_rows = []
        for act in sorted(actions.keys()):
            files_links = []
            for filepath in actions[act]:
                basename = os.path.basename(filepath)
                # Link to file locally
                link = f"[{basename}](file:///{workspace_root_url}/src/{filepath})"
                files_links.append(link)
            act_rows.append(f"`{act}`: {', '.join(files_links)}")
            
        actions_str = "<br>".join(act_rows)
        md_lines.append(f"| **{feature}** | {actions_str} | Checked in {sum(len(f) for f in actions.values())} place(s) |")
    md_lines.append("")

with open(md_output_file, 'w', encoding='utf-8') as f:
    f.write("\n".join(md_lines))

print(f"2. Markdown Report saved to: {md_output_file}")
print(f"Total features extracted: {len(sorted_output)}")
