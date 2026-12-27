# PyMechanical MCP Workflow (`ansys-mechanical`)

## 1. Static Toolset Overview (28 Tools)

`ansys-mechanical` is started with `--static-tools` by default so all 28 tools are immediately visible to the agent:

- **Discovery & lifecycle**: `check_mechanical_installed`, `check_mechanical_status`, `list_mechanical_instances`, `launch_mechanical`, `connect_to_mechanical`, `disconnect_from_mechanical`, `get_guidelines_for`
- **Project & files**: `open_project`, `save_project`, `clear_mechanical`, `list_files`, `upload_file`, `download_file`, `download_project`
- **Safe read-only inspection**: `get_model_info`, `find_objects`, `describe_api`, `get_mechanical_logs`
- **Safe staged mutation**: `check_script`, `preview_property_change`, `apply_property_change`
- **Scripting, solving & post-processing**: `run_python_script`, `run_python_code`, `solve_analysis`, `get_results_summary`, `export_results`, `create_custom_plot`, `screenshot`

## 2. Standard Session Lifecycle

1. **Preflight**: call `check_mechanical_installed` or `list_mechanical_instances`.
2. **Launch or attach**:
   - Headless batch session (recommended default):
     ```json
     { "batch": true, "version": "261" }
     ```
     (Adjust `"version"` to match the installed Ansys release such as `"251"`, `"252"`, `"261"`, or omit to let PyMechanical select the newest version.)
   - Attach to a GUI Mechanical started with gRPC (`AnsysWBU.exe -DSApplet -AppModeMech -grpc <port>`): use `connect_to_mechanical`.
3. **Inspect before editing**:
   - Call `get_model_info` first for a high-level summary (geometry body counts, materials, mesh, unit system, analyses).
   - Use `find_objects` (filter by `category`, `name_contains`, `parent_id`) and `describe_api` to verify exact property names instead of guessing ACT APIs.
   - Validate property mutations with `preview_property_change` before calling `apply_property_change`.
   - Compile-check non-trivial scripts with `check_script` before calling `run_python_script`.
4. **Teardown (critical)**:
   - Always call `disconnect_from_mechanical` with **empty arguments `{}`**.
   - **Never pass extra keys** such as `{"exit_instance": true}` — Pydantic rejects unknown arguments (`additionalProperties: false`) and the failed call leaves `AnsysWBU.exe` running as an orphan.
   - When called with `{}`, `disconnect_from_mechanical` automatically shuts down an instance started by `launch_mechanical` and only detaches from an externally attached instance.

## 3. Verified Ansys 2026 R1 Mechanical Quirks

1. **Return value from `run_python_script`**:
   - Return data via the **last expression** in the script (e.g., `json.dumps(info, ensure_ascii=True)`), not `print()`.
   - Keep the returned string **pure ASCII** (`ensure_ascii=True`). Returning raw non-ASCII characters (such as Chinese text) from `run_python_script` can trigger encoding errors in the MCP transport.
2. **Version and Unit System APIs**:
   - Product version: `str(ExtAPI.DataModel.Project.ProductVersion)` (e.g. `"2026 R1"`). `ExtAPI.Application.Version` does **not** exist.
   - Active unit system:
     - `str(ExtAPI.Application.ActiveUnitSystem)` (**works**, e.g. `"StandardMKS"`).
     - `str(ExtAPI.DataModel.Project.UnitSystem)` (**works**, e.g. `"StandardMKS"`).
     - `ExtAPI.Application.UnitSystem` raises `AttributeError` on 2026 R1. Do not use it.
3. **Localized OS / UI Tree Names**:
   - On non-English Windows hosts (e.g. Simplified Chinese), default tree names in `get_model_info` are localized (e.g. `project.name = "项目"`, `model.name = "模型"`). Avoid hardcoding English display names like `"Model"` or `"Project"` in scripts; navigate via object properties (`ExtAPI.DataModel.Project.Model`, `Model.Geometry`, `Model.Mesh`, `Model.Analyses`) or `find_objects(category=...)`.
4. **Empty Project Benign Warning in `get_model_info`**:
   - On a brand-new empty project, `collection_info.named_selections.error` reports `'NoneType' object has no attribute 'Children'` because no Named Selections folder exists yet. This is normal on an empty model.
5. **Distinguish `run_python_script` vs `run_python_code`**:
   - `run_python_script` runs inside Mechanical's ACT scripting engine (`ExtAPI`, `Model`, `DataModel`, `Tree`).
   - `run_python_code` runs in the outer persistent Python process (`mechanical` PyMechanical client object).
