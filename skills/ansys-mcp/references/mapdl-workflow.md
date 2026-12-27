# PyMAPDL MCP Workflow (`ansys-mapdl`)

## 1. Tool Inventory and Dynamic Loading

Before a MAPDL session is active, `ansys-mapdl` exposes 5 base tools:

- `check_mapdl_installed` — confirms local MAPDL executable paths (`ansys261.exe`, `ansys252.exe`, etc.).
- `list_mapdl_instances` — lists running gRPC MAPDL instances.
- `launch_mapdl_session` — launches a new MAPDL gRPC instance and connects to it.
- `connect_to_mapdl` — attaches to an existing gRPC MAPDL instance (`ip`, `port`).
- `get_guidelines_for` — built-in server guidance.

Immediately after `launch_mapdl_session` or `connect_to_mapdl` succeeds, PyMAPDL MCP emits `tools/list_changed` and exposes 11 additional session tools (16 total):

- Inspection: `check_mapdl_status`, `screenshot`, `custom_plot`
- Execution: `run_mapdl_command`, `run_multiple_mapdl_commands`, `run_python_code`
- Files & results: `upload_file`, `download_file`, `resume_model`, `open_results`
- Teardown: `disconnect_from_mapdl`

## 2. Standard Session Lifecycle

1. **Preflight**: call `check_mapdl_installed` (first run) or `list_mapdl_instances` (when attaching).
2. **Launch with an isolated ASCII working directory** (on a data drive with ample free space for large 3D solves):
   ```json
   {
     "nproc": 1,
     "run_location": "D:\\ansys_runs\\case_name"
   }
   ```
   Increase `nproc` only when mesh size warrants it and HPC license capacity permits. If the launching client strips environment variables, pass `exec_file` explicitly or ensure `AWP_ROOT<ver>` is present in the server env.
3. **Build and solve**:
   - **Always execute `VMESH` and `SOLVE` via `run_multiple_mapdl_commands`** (`commands: [...]`), not `run_python_code`. In `ansys-common-mcp`, `PersistentPythonSession` stops reading stdout after ~1.2 s of idle silence during blocking calls.
   - Use `run_python_code` for quick numerical summaries or reading APDL parameters (`mapdl.parameters[...]`) already extracted via APDL `*GET`/`*VGET`/`*VSCFUN`. Avoid slow per-node gRPC `mapdl.get` loops in Python.
4. **Verify status**: `check_mapdl_status` returns structured JSON plus a viewport PNG. Before running `SOLVE`, `post_processing.error` reporting that `file.rst` is not available is normal and not a fault.
5. **Teardown**: call `disconnect_from_mapdl` with **empty arguments `{}`** (`additionalProperties: false`). For sessions started by `launch_mapdl_session`, this cleanly shuts down the MAPDL process.

## 3. Modeling, Meshing, and Verification Discipline

### Element selection (choose the simplest valid idealization)
- **Slender members**: `BEAM188` (2-node 3D Timoshenko beam; set `KEYOPT,1,3,2` for quadratic shape functions) with `SECTYPE` / `SECDATA`; refine along the span (e.g., 10–20 elements) and account for shear deformation when $L/h < 10$.
- **Thin-walled plates/shells**: `SHELL181` (4-node) or `SHELL281` (8-node) with `SECTYPE,id,SHELL` + `SECDATA,thickness` (supports multi-layer composite/sandwich layups).
- **Axisymmetric / 2D plane**: `PLANE182` / `PLANE183` with `KEYOPT(3)` set explicitly (`0` plane stress, `1` axisymmetric around global Y with $X \ge 0$, `2` plane strain, `3` plane stress with thickness).
- **3D solids**:
  - Mapped hex meshes: `SOLID185` (set `KEYOPT,id,2,2` enhanced strain for bending-dominated models to avoid shear locking and under-predicted surface bending stress) or quadratic `SOLID186`.
  - Free tet meshes on complex geometry: quadratic `SOLID187` (`MSHAPE,1,3D` + `MSHKEY,0`); avoid linear tetrahedra for stress accuracy.
- **Surface-to-surface contact**: `TARGE170` (target, stiffer/coarser side) + `CONTA174` (contact, softer/finer side) sharing a real constant set; inspect initial contact status (`CNCHECK`) before solving.

### Post-solve verification checklist (with verified APDL gotchas)
1. **Unit consistency**: verify geometry, `MP,EX`, `SECDATA`, pressures, and forces share one consistent unit system.
2. **Equilibrium check (`FSUM` vs `RF` sign convention)**: in `/POST1`, select constrained nodes (`NSEL,S,...`) and run `FSUM`. Note that `FSUM` sums internal element nodal forces (`= -R`), whereas nodal reaction forces `RF` report external reactions (`+R`). Magnitudes must balance applied loads and moments within numerical tolerance.
3. **Quadratic element nodal stress rule (`SOLID186` / `SOLID187`)**: always issue `NSLE,S,CORNER` before `*GET,NODE,n,S,...`. MAPDL stores nodal stresses on corner nodes only; querying a midside node raises `MapdlCommandIgnoredError`.
4. **3D clamped-root Saint-Venant corner effect**: in 3D solid cantilevers (`SOLID185`/`SOLID186`), clamping all three DOFs ($U_x=U_y=U_z=0$) at $x=0$ suppresses transverse Poisson contraction, making tip deflection ~0.4–0.5% stiffer than 1D beam theory and slightly elevating raw corner stresses at the wall. Verify nominal bending stress $Mc/I$ outside the root boundary layer (e.g., $x \ge 0.2L$) or via linear extrapolation to $x=0$.
5. **Solver diagnostics**: inspect output for `*** ERROR ***`, large pivot ratios, rigid-body motion warnings, or unconverged substeps before reporting numbers.
