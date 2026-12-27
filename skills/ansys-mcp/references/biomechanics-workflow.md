# Biomechanics & Medical FEA Guide (Shoulder / Long Bone & Skull)

Use this guide when running orthopedic, cranial, or general biomechanical finite-element simulations through `ansys-mapdl` and `ansys-mechanical`.

## 1. Reference Anatomical Material Properties & Literature Sources

Use consistent structural units **`mm - tonne - s - N - MPa`** (lengths in `mm`, forces in `N`, moments in `N*mm`, moduli and stresses in `MPa`).

| Tissue / Structure | Typical Elastic Modulus $E$ | Poisson $\nu$ | Primary Literature Reference |
|---|---|---|---|
| Cortical long bone (humerus / femur) | `16,000–17,000 MPa` (Sawbones 4th-gen cortical: `16,700 MPa` comp., `16,000 MPa` tens.) | `0.26–0.30` | Dunlap et al., *Ann. Biomed. Eng.* 2008 (`10.1007/s10439-008-9568-y`); Cristofolini et al., *J. Biomech.* 1996 |
| Cranial outer / inner cortical tables | `13,000–18,000 MPa` (nominal `15,000 MPa`, $t \approx 1.0\text{–}2.0\text{ mm}$) | `0.22` | McElhaney et al., *J. Biomech.* 1970; Motherway et al., *J. Biomech.* 2009 (`10.1016/j.jbiomech.2009.05.030`) |
| Cranial diploë (trabecular core) | `300–1,000 MPa` (nominal `500 MPa`, $t \approx 2.0\text{–}4.0\text{ mm}$) | `0.25` | McElhaney et al. 1970; Motherway et al. 2009 |
| Heterogeneous QCT bone mapping | Site-specific power law $E = c \rho^b$ | `0.30` | Morgan, Bayraktar & Keaveny, *J. Biomech.* 2003 (`10.1016/S0021-9290(03)00058-X`) |
| Glenohumeral (shoulder) joint loads | ADLs up to `100–150% BW`; elevation peaks up to `238% BW` | — | Bergmann et al., *J. Biomech.* 2007 & 2011 (`OrthoLoad`) |

## 2. Element & Modeling Rules for Biological Structures

1. **Always use quadratic tetrahedra (`SOLID187`) or quadratic hexahedra (`SOLID186`) for 3D bone**:
   - Never use linear 4-node tetrahedra for cortical stress evaluation (severe shear locking).
   - Verified on Ansys 2026 R1: 3,518 unstructured `SOLID187` elements on a 3-layer cranial spherical vault matched the exact 6×6 multi-layer Lamé elasticity solution to **0.002% in displacement** and **0.16%–0.27% across the 44× cortical/diploë stress jump**.
2. **When layered shells (`SHELL181`) vs 3D solids (`SOLID186`/`SOLID187`) matter in cranial bone**:
   - Under global distributed bending or intracranial pressure, layered `SHELL181` captures first-order transverse shear through the soft diploë core accurately (verified `+0.019%` deflection error and `<0.8%` across the 30× stress jump in 3-point bending).
   - Under **concentrated impactors or local indentation**, 3D solids are mandatory: verified `SOLID186` revealed **+16.3% additional deflection** from local transverse pinching of the soft diploë core ($E_f/E_c = 30$) that shell theory neglects.
3. **Physiological load transfer with `RBE3`**:
   - Avoid applying point forces to single bone nodes (artificial stress singularity). Distribute joint forces and torques (e.g., OrthoLoad 6-component glenohumeral load) across an anatomical surface patch using `RBE3` coupled to a `MASS21` pilot node, and verify all 6 reaction components with `FSUM` at the distal constraint.
4. **Querying stresses on `SOLID186` / `SOLID187`**:
   - Always issue `NSLE,S,CORNER` before `*GET,NODE,n,S,...` because MAPDL stores nodal stresses at corner nodes only (querying midside nodes triggers `MapdlCommandIgnoredError`).

## 3. Patient-Specific CT-to-FEA Pipeline

1. **Segmentation (upstream of Ansys)**: segment DICOM CT in 3D Slicer / Mimics / Simpleware; for skull models, preserve cortical-vs-diploë distinction (either segmented layers or HU-based heterogeneous mapping). Export watertight `.stl` or `.step`.
2. **Import & Volumetric Meshing**: import geometry via `ansys-mechanical` MCP (or SpaceClaim/Mechanical batch), generate quadratic `SOLID187` mesh, define Named Selections (joint contact surface, muscle insertion footprints, distal resection/foramen magnum constraints), and export `.cdb` if mapping HU externally.
3. **Heterogeneous Material Mapping**: map QCT Hounsfield units onto `.cdb` elements via Bonemat (`bonemat.org`) or a Python script applying Morgan et al. (2003) power-law modulus binning (`100–500` `MP,EX` bins), then load into `ansys-mapdl` via `CDREAD` / `resume_model`.
4. **Contact & Nonlinearity**: model glenohumeral cartilage/implant or rigid cranial impactor contact with `CONTA174` / `TARGE170` (`NLGEOM,ON`, augmented Lagrange), and place `run_location` on a data drive with ample free space (large 3D sparse solves generate tens of GB of temporary files).

## 4. Verified Biomechanics Benchmarks on Ansys 2026 R1

| Benchmark | Model & Mesh | Key Solved vs Analytical | Max Error |
|---|---|---|---|
| **Humeral diaphysis** (combined OrthoLoad shoulder load: `Fz=-800 N`, `Fx=150 N`, `Tz=10 N*m`) | Hollow cortical tube ($R_i=6.5, R_o=11, L=200\text{ mm}$, $E=16.7\text{ GPa}$), `SOLID186` (960 elem) + `RBE3` | $u_x=2.3934$ vs $2.4036\text{ mm}$; $\theta_z=0.8571^\circ$ vs $0.8563^\circ$; $\sigma_{\text{vM}}=21.84$ vs $21.73\text{ MPa}$ | `< 0.5%` (reactions `< 0.00001%`) |
| **Cranial vault 3-layer sphere** ($p_i=0.10\text{ MPa}$) | Inner/diploë/outer ($15 / 0.5 / 15\text{ GPa}$), unstructured `SOLID187` (3,518 elem) | $u_r=0.0053158$ vs $0.0053157\text{ mm}$; 44× interface hoop jump `1.2752 -> 0.02883 MPa` | `<= 0.27%` (reactions `-0.00002%`) |
| **Cranial 3-layer sandwich 3-point bending** ($L=40\text{ mm}, F=-100\text{ N}$) | `1.5/3.0/1.5 mm` ($15/0.5/15\text{ GPa}$), `SHELL181` (320 elem) vs `SOLID186` (640 elem) | `SHELL181` $u_z=-0.12632$ vs $-0.12629\text{ mm}$ (`+0.019%`); `SOLID186` captures `+16.3%` local core pinching | `0.019%` (`SHELL181`), `<0.8%` stress jump |
