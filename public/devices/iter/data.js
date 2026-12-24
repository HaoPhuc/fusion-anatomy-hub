// Public evidence for ITER. A drawing choice is never a measured machine dimension.
// Two generations of numbers exist: the 2001 Final Design Report, which published figures with coordinates,
// and the machine being built. Rows from 2001 say so.
(function (root) {
  const FDR = 'https://www.fusion.qst.go.jp/ITER/FDR/PDD/', IO = 'ITER Organization', read = '2026-12-22';
  const src = [
    ['S1', 'Handbook 6.1', 'ITER Engineering Basis Handbook, vol. 2, ch. 6.1: Magnet systems', 'EUROfusion consortium, G. Federici (ed.)', 'https://www.iter.org/sites/default/files/media/2026-08/ch6.1_vol2_fully_assembled_emi_2.pdf', '2026-08', 'Magnets as built: pp. 6–8 TF coils and supports, 11–12 PF coils, 13–17 central solenoid, 17–18 correction coils, 21–25 feeders, 29–33 in-vessel coils.'],
    ['S2', 'FDR 2.1 magnets', 'Plant Description Document, ch. 2.1: Magnets', 'ITER Joint Central Team', FDR + 'PDD_2_01_Magnets.pdf', '2001-07', '2001 design. Conductor currents, turns and jacket sizes (tables 2.1.1 and 2.1.3), coil sections and support sketches.'],
    ['S3', 'iter.org magnets', 'Magnets', IO, 'https://www.iter.org/machine/magnets', 'Undated page', 'Headline sizes, masses, energies and peak fields of all magnets.'],
    ['S4', 'Magnet lessons', 'Large Magnet Structures for Fusion Technology: Lessons from ITER', 'N. Mitchell, arXiv', 'https://arxiv.org/pdf/2608.27230', '2026', 'Radial plate size and the tie plates of the central solenoid.'],
    ['S5', 'FDR 1 overview', 'Plant Description Document, ch. 1: Plant overview', 'ITER Joint Central Team', FDR + 'PDD_1_Intro.pdf', '2001-07', '2001 design. Plasma parameters in table 1.2.1-1; machine and plasma cross-sections in figures 1.2.1-1 and 1.2.1-5, used to trace outlines.'],
    ['S6', 'FDR requirements', 'Design Requirements and Guidelines, Level 1', 'ITER Joint Central Team', 'https://www.fusion.qst.go.jp/ITER/FDR/DRG1.pdf', '2001-07', '2001 design. Radius and height of selected points in table 1.34-2, port use in table 1.12-1, plasma volumes in table 1.3.'],
    ['S7', 'Gravity supports', 'More than just pedestals', 'ITER Newsline', 'https://www.iter.org/node/20687/more-just-pedestals', '2020-09-28', 'Height, plates and bolts of the magnet gravity supports.'],
    ['S8', 'Coil positions', 'TokaMaker example: ITER coil geometry', 'OpenFUSIONToolkit, a third party', 'https://raw.githubusercontent.com/OpenFUSIONToolkit/OpenFUSIONToolkit/main/src/examples/TokaMaker/ITER/ITER_geom.json', 'Undated, read 2026-12-22', 'Centre, width and height of the solenoid modules, PF coils and vertical stability coils in an equilibrium model. Not an ITER document.'],
    ['S9', 'Ring force', 'Six packed and stacked', 'ITER Newsline', 'https://www.iter.org/node/20687/six-packed-and-stacked', '2020-06-02', 'Material and radial force of the pre-compression rings.'],
    ['S10', 'Ring size', 'Six of nine completed', 'ITER Newsline', 'https://www.iter.org/node/20687/six-nine-completed', '2020-02-03', 'Inner diameter and mass of the pre-compression rings.'],
    ['S11', 'iter.org vessel', 'Vacuum Vessel', IO, 'https://www.iter.org/machine/vacuum-vessel', 'Undated page', 'Size, mass, volume, ports, in-wall shielding and thermal shield.'],
    ['S12', 'FDR 2.2 vessel', 'Plant Description Document, ch. 2.2: Vacuum vessel', 'ITER Joint Central Team', FDR + 'PDD_2_02_Vacuum%20Vessel.pdf', '2001-07', '2001 design. Shell and rib plates, port openings (table 2.2-2) and the dimensioned section in figure 2.2-3.'],
    ['S13', 'Upper cylinder', 'Moving inside to move forward', 'ITER Newsline', 'https://www.iter.org/node/20687/moving-inside-move-forward', '2026-12-15', 'Height, diameter, mass and ports of the upper cryostat cylinder.'],
    ['S14', 'iter.org cryostat', 'Cryostat', IO, 'https://www.iter.org/machine/cryostat', 'Undated page', 'Internal diameter, mass, volume and vacuum of the cryostat.'],
    ['S15', 'FDR 2.5 heating', 'Plant Description Document, ch. 2.5: Additional heating and current drive', 'ITER Joint Central Team', FDR + 'PDD_2_05_H&CD.pdf', '2001-07', '2001 design. Beam geometry in table 2.5.1-1 and launcher layouts.'],
    ['S16', 'Cryostat build', 'Site fabrication: cryostat', IO, 'https://www.iter.org/construction/SiteFabricationCryostat', 'Undated page', 'Overall size, wall range, sections and segments of the cryostat.'],
    ['S17', 'Blanket rows', 'The ITER Blanket System Design Challenge', 'R. Raffray et al., IAEA FEC', 'https://conferences.iaea.org/event/10/contributions/675/attachments/195/206/IAEA_2012_Raffray_final.pdf', '2012', 'Row numbering on slide 4, module size range and attachments.'],
    ['S18', 'FDR 2.3 blanket', 'Plant Description Document, ch. 2.3: Blanket', 'ITER Joint Central Team', FDR + 'PDD_2_03_Blanket.pdf', '2001-07', '2001 design. Module depth, first-wall thickness, toroidal layout and flexible supports.'],
    ['S19', 'iter.org blanket', 'Blanket', IO, 'https://www.iter.org/machine/blanket', 'Undated page', 'Number, size, mass, area and cooling of the blanket modules.'],
    ['S20', 'Divertor build', 'Manufacturing of the ITER tungsten divertor', 'T. Hirai, ITER Organization, IAEA', 'https://conferences.iaea.org/event/394/contributions/37590/attachments/21392/36860/Takeshi_Hirai.pdf', '2025-10-30', 'Cassette size and mass on slide 3, bevel on slide 4, monoblock size and gaps on slide 5.'],
    ['S21', 'Outer target units', 'Technology and Manufacturing of Plasma Facing Components', 'K. Ezato, QST, ITER International School', 'https://www.iter.org/sites/default/files/education/%5B4-3%5D1901%20IIS%20PFC%20Ezato.pdf', '2019', 'Units per outer target on slide 6 and blocks per full-length prototype on slide 14.'],
    ['S22', 'Tungsten R&D', 'Development of Tungsten Monoblock Technology for ITER Full-Tungsten Divertor in Japan', 'Y. Seki et al., IAEA FEC', 'https://conferences.iaea.org/event/46/contributions/8520/attachments/3777/4560/FIP_1-1.pdf', '2014', 'Heat loads, water conditions and the eleven units of a half-target.'],
    ['S23', 'Outer target prototype', 'Development of ITER divertor outer vertical target, paper 3283', 'Fukuda et al., QST, IAEA FEC', 'https://conferences.iaea.org/event/392/papers/35981/files/13663-Manuscript_FEC2025_3283_Fukuda_r0.pdf', '2025', 'Cooling tube, swirl tape diameter, block gap and support legs.'],
    ['S24', 'Tungsten qualification', 'Full-tungsten divertor qualification', 'JAEA, Plasma Conference', 'https://www.jspf.or.jp/PLASMA2014/PLACON2014/pdf/S6-5.pdf', '2014', 'Tube diameters 15 and 12 mm and the copper interlayer.'],
    ['S25', 'iter.org divertor', 'Divertor', IO, 'https://www.iter.org/machine/divertor', 'Undated page', 'Role, cassette parts, heat flux and mass.'],
    ['S26', 'Handbook 4', 'ITER Engineering Basis Handbook, vol. 1, ch. 4: Role and distinctive features', 'EUROfusion consortium, G. Federici (ed.)', 'https://www.iter.org/sites/default/files/media/2026-01/vol.1_ch.04_role_and_distinctive_feature_dv4qgd_v2_0.pdf', '2026-01', 'Goals and phases on pp. 23–24, plasma values in table 4.5, heating in table 4.9, pumping on p. 59.'],
    ['S27', 'Swirl tape model', 'Divertor cooling model with a swirl tape', 'S. El-Morshedy and A. Hassanein, Fusion Engineering and Design', 'https://engineering.purdue.edu/CMUXE/Publications/AH/FED09-AH.pdf', '2009', 'Tape thickness 1 mm and twist ratio 2 as model inputs. Not a drawing of the ITER tape.'],
    ['S28', 'Handbook 7.1', 'ITER Engineering Basis Handbook, vol. 1, ch. 7.1: Design evolution', 'EUROfusion consortium, G. Federici (ed.)', 'https://www.iter.org/sites/default/files/media/2026-05/ch7.1_combined_files.pdf', '2026-05', 'Changes since 2001 on p. 40 (lower ports, supports, bellows, cryostat shield) and the 2024 baseline on pp. 58–62.'],
    ['S29', 'New baseline plan', 'New ITER baseline research plan', 'ITER Organization, IAEA', 'https://conferences.iaea.org/event/381/contributions/32158/attachments/18229/30839/%5BIAEA%20LPO2024%5D%20New%20ITER%20baseline%20research%20plan_IDM_SHKIM.pdf', '2024-10', 'Heating power and launchers in each operating phase.'],
    ['S30', 'iter.org heating', 'External heating systems', IO, 'https://www.iter.org/machine/supporting-systems/external-heating-systems', 'Undated page', 'Beam energy, beam power and gyrotron units.'],
    ['S31', 'FDR 2.7 pumping', 'Plant Description Document, ch. 2.7: Vacuum pumping and fuelling', 'ITER Joint Central Team', FDR + 'PDD_2_07_VPF.pdf', '2001-07', '2001 design. Torus cryopumps at divertor level.'],
    ['S32', 'FDR 2.8 cryostat', 'Plant Description Document, ch. 2.8: Cryostat and thermal shields', 'ITER Joint Central Team', FDR + 'PDD_2_08_Cryostat.pdf', '2001-07', '2001 design. Cryostat levels in figure 2.8-1, shield areas in table 2.8-1 and the inboard clearance on p. 14.'],
    ['S33', 'Shield design', 'Status of Design and R&D Activities for ITER Thermal Shield, ITR/P1-41', 'IAEA FEC', 'https://www-pub.iaea.org/MTCD/meetings/PDFplus/2010/cn180/cn180_papers/itr_p1-41.pdf', '2010', 'Panel thickness on p. 5 and cooling tubes on p. 2.'],
    ['S34', 'Seventh module', 'A tight squeeze', 'ITER Newsline', 'https://www.iter.org/node/20687/tight-squeeze', '2026-11-27', 'Contents and mass of a sector module, and how many are in the pit.'],
    ['S35', 'Assembly log', 'Tokamak assembly', IO, 'https://www.iter.org/project/tokamak-assembly', 'Read 2026-12-22', 'Dates of the module lifts, vessel supports and shield panels.'],
    ['S36', 'Correction coils', 'R&D of the ITER Correction Coil magnet system in China, ITR/P1-52', 'J. Wei et al., IAEA FEC', 'https://www-pub.iaea.org/MTCD/meetings/PDFplus/2010/cn180/cn180_papers/itr_p1-52.pdf', '2010', 'Turns, current and peak field of the correction coils.'],
    ['S37', 'FDR 2.4 divertor', 'Plant Description Document, ch. 2.4: Divertor', 'ITER Joint Central Team', FDR + 'PDD_2_04_Divertor%20doc.pdf', '2001-07', '2001 design. Cassette section in figure 2.4-1a and target angles in section 2.4.2.'],
    ['S38', 'Port plugs', 'US ITER port integration fact sheet', 'US ITER', 'https://usiter.ornl.gov/wp-content/uploads/2026/05/PORT-Fact-Sheet-Port-Integration-2026-May.pdf', '2026-05', 'Mass limits of upper and equatorial port plugs.'],
    ['S39', 'Largest PF coil', 'Europe delivers ITER’s final Poloidal Field coil', 'Fusion for Energy', 'https://fusionforenergy.europa.eu/news/europe-delivers-iters-final-poloidal-field-magnet/', '2024', 'Diameter and mass of PF3.'],
    ['S40', 'Baseline briefing', 'Baseline press conference summary', IO, 'https://iter.org/sites/default/files/media/2024-07/baseline_press_conference_summary_july-2024_b.pdf', '2024-07', 'Dates of the operating phases.'],
    ['S41', 'Lawson data', 'Continuing progress toward fusion energy breakeven and gain as measured against the Lawson criteria', 'S. E. Wurzel and S. C. Hsu', 'https://arxiv.org/abs/2505.03834', '2025', 'Projected values for ITER and values reached by earlier machines, Tables I and II.', '2026-12-24'],
  ];
  const SOURCES = src.map(([id, short, title, who, url, date, gives, accessed = read]) => ({ id, short, title, who, url, date, gives, accessed }));
  const GROUPS = [{ id: 'inside', name: 'Plasma and in-vessel' }, { id: 'boundary', name: 'Vacuum vessel' }, { id: 'field', name: 'Magnets' }, { id: 'outside', name: 'Cryostat and heating' }];
  const a = 'assumed', d = 'derived', u = 'awaiting', ph = 'photo';
  const PARTS = [], SUBMAP = {}, SUBDOCS = {};
  const part = (id, name, group, count, color, what, specs, know, basis = 'photo', countNote) => PARTS.push({ id, name, group, count, color, what, specs, know, basis, connects: [], ...(countNote ? { countNote } : {}) });
  const sheet = (id, sub, rows, note) => { const key = id + '|' + sub; SUBMAP[key] = key; SUBDOCS[key] = { title: sub, rows, note }; };

  // ---------- Plasma and in-vessel ----------
  part('plasma', 'Plasma', 'inside', 1, '#f6509e', 'The plasma is the burning core of the machine. ITER is built to release ten times more fusion power than the heating power put into it.', [
    ['Major radius', '6.2 m', 'S5'], ['Minor radius', '2.0 m', 'S5'], ['Elongation at the edge', '1.85', ['S5', 'S6']], ['Triangularity at the edge', '0.48 to 0.49', ['S5', 'S6']],
    ['Plasma current', '15 MA', ['S5', 'S26']], ['Field at 6.2 m', '5.3 T', ['S5', 'S26']], ['Volume, 2001', '831 to 837 m³', ['S5', 'S6']], ['Goal', '500 MW at Q ≥ 10 for 300 s or more', 'S26'], ['Projected triple product', '7.4 × 10²¹ keV s m⁻³ at 20 keV', 'S41'], ['Deuterium–tritium start', '2039, planned', 'S40'], ['Glow colour', 'Pink, as an illustration', a],
  ], 'No plasma has been made in ITER yet. Research operation is planned from 2034. The drawn shape is a smooth D with the published numbers, so the sharp X-point is missing.', 'spec');
  sheet('plasma', 'Plasma boundary', [['Aspect ratio', '6.2 ÷ 2.0 = 3.1', d], ['Drawn height', '2 × 2.0 m × 1.85 = 7.4 m', d], ['Drawn volume', '842 m³', d], ['X-point, 2001 figure', 'R 5.07 m, 3.37 m below mid-plane', [ph, 'S5']]], 'The height of the plasma centre, 0.3 m above the coil mid-plane, was read off the 2001 cross-section.');

  part('blanket', 'Blanket', 'inside', 440, '#6b7f95', 'The blanket lines the vessel. It takes the heat of the plasma and stops most neutrons before they reach the vessel and the magnets.', [
    ['Modules', '440', ['S19', 'S26']], ['Rows', '18: 1–6 inboard, 7–10 top, 11–18 outboard', 'S17'], ['Covered area', 'About 600 m²', 'S19'], ['Module size', 'About 1 × 1.5 m', 'S19'], ['Module mass', 'Up to 4.6 t', 'S19'],
    ['Heat to remove', 'Up to 736 MW', ['S19', 'S17']], ['Cooling water', '4 MPa, 70 °C', 'S19'], ['First-wall line', 'Read off a 2001 figure', [ph, 'S5']], ['Modules per row, current design', null, u],
  ], 'The 2024 baseline changed the first-wall armour from beryllium to tungsten. Splitting the traced wall into 6, 4 and 8 rows gives heights near the published 0.85 to 1.24 m.', 'photo', '440 modules are in the machine. 434 are drawn in nine groups, because the number of modules in each row is not public.');
  sheet('blanket', 'First-wall panels', [['Armour', 'Tungsten', ['S26', 'S28']], ['Heat sink', 'Copper alloy, CuCrZr', 'S26'], ['Thickness, 2001', '81 mm', 'S18'], ['Shaping and fingers', 'Omitted', a]], 'Each panel can be taken off its shield block. The real panels are shaped so that no edge faces the plasma directly.');
  sheet('blanket', 'Shield blocks', [['Material, 2001', 'Steel, 316L(N)-IG', 'S18'], ['Module depth, 2001', '450 mm', 'S18'], ['Depth drawn', '450 mm; 360 mm outboard; 200 mm in row 11', a], ['Toroidal width drawn', '20° inboard, 10° outboard', 'S18'], ['Water channels', 'Omitted', a]], 'The angular widths follow the 2001 layout. Rows 14 and 15 sit between the equatorial ports. The real blocks have cut-outs for the in-vessel coils. Here the outboard blocks are thinner instead.');
  sheet('blanket', 'Flexible supports', [['Fixings per block', '4', ['S19', 'S18']], ['Material, 2001', 'Titanium alloy cartridge, Inconel bolt', 'S18'], ['Drawn size', '110 mm across', a]], 'The supports carry pull and push but bend sideways when the block warms up. They show when the blanket is inspected.');

  part('divertor', 'Divertor', 'inside', 54, '#4e6a86', 'The divertor is the exhaust of the machine. Its targets catch the particles and heat that leave the plasma at the bottom, and gas is pumped away below them.', [
    ['Cassettes', '54', ['S20', 'S25']], ['Cassette size', '3.6 m long, 2.5 m high', 'S20'], ['Cassette mass', '8.2 t', 'S20'], ['Mass, other public figure', 'About 10 t', 'S25'], ['Steady heat flux', '10 MW/m²', ['S25', 'S22']], ['Slow transients', '20 MW/m²', ['S25', 'S22']],
    ['Cooling water', '4 MPa, 70 °C', ['S22', 'S26']], ['Units per outer target', '22', ['S21', 'S22']], ['Units per inner target', null, u], ['Section drawn', 'Read off 2001 figures', [ph, 'S5', 'S37']],
  ], 'Every cassette covers 360° ÷ 54 = 6.67°. Three cassettes fit between neighbouring toroidal field coils. The sources disagree on the mass.', 'photo');
  sheet('divertor', 'Cassette body', [['Installed through', '3 of the 9 lower ports', 'S28'], ['Gap to the vessel drawn', 'About 0.1 m', a], ['Water channels', 'Omitted', a]], 'Robots push each cassette in through a lower port and slide it along toroidal rails to its place. The rails and locking parts are not drawn.');
  sheet('divertor', 'Target supports', [['Material', 'Steel', 'S20'], ['Thickness drawn', '94 mm', a]], 'Legs on every plasma-facing unit are pinned to this structure. The legs are not drawn.');
  sheet('divertor', 'Dome tiles', [['Armour', 'Flat tungsten tiles', 'S20'], ['Tile size', 'About 25 × 25 × 8 mm', 'S20'], ['Tile joints', 'Omitted', a]], 'The dome shields the pumping opening below it from the plasma.');
  sheet('divertor', 'Dome heat sink', [['Cooling type', 'Hypervapotron: a finned, water-cooled plate', 'S20'], ['Drawn thickness', '56 mm', a]], 'The fins and channels are not drawn.');
  sheet('divertor', 'Inner target rows', [['Rows drawn', '16', a], ['Fit at the inner strike point', '474 mm ÷ 28 mm ≈ 16.9', d], ['Official number', null, u]], 'As many 28 mm rows were drawn as fit. The blocks are shown as plain strips.');
  sheet('divertor', 'Tungsten monoblocks', [['Block size', 'About 28 × 26 × 12 mm', 'S20'], ['Blocks per unit', '145 in the full-length prototype', 'S21'], ['Gap between blocks', '0.4 ± 0.1 mm', ['S20', 'S23']], ['Unit length drawn', '145 × 12.4 mm ≈ 1.80 m', d], ['Tungsten above the copper', '7 mm', a], ['Front bevel', 'About 0.5 mm, omitted', 'S20']], 'Pick a row on an outer target to open one unit. Half of the lower 60 blocks is cut away. One source gives the block height as 28 mm.');
  sheet('divertor', 'Copper interlayer', [['Material', 'Pure copper', 'S24'], ['Thickness', 'About 1 mm', 'S24']], 'Soft copper takes up the difference in expansion between tungsten and the tube.');
  sheet('divertor', 'Cooling tube', [['Material', 'CuCrZr alloy', ['S24', 'S23']], ['Outside / inside', '15 / 12 mm', ['S24', 'S23']], ['Water speed in tests', '10 m/s', 'S21']], 'The tube runs through all the blocks of a unit and bends with the upper baffle.');
  sheet('divertor', 'Swirl tape', [['Width', '11.9 mm', 'S23'], ['Place', 'Straight part only', 'S20'], ['Thickness and twist', '1 mm, half a turn in 24 mm', 'S27'], ['Length drawn', '48 blocks, 0.6 m', a]], 'The twisted tape makes the water spin and cool better. Its thickness and twist come from a calculation, not from an ITER drawing.');

  part('ivc', 'In-vessel coils', 'inside', 29, '#b8653f', 'These water-cooled copper coils sit behind the blanket. They keep the plasma at the right height and calm bursts at its edge.', [
    ['Edge (ELM) coils', '27: three in each of nine sectors', ['S1', 'S3']], ['Vertical stability (VS) coils', '2 rings', ['S1', 'S3']], ['Turns', '6 per ELM coil, 4 per VS coil', 'S1'], ['Conductor', '59 mm across, mineral insulated', 'S1'], ['VS ring positions', 'From an equilibrium model', 'S8'], ['ELM coil corners', null, u],
  ], 'The VS rings carry current in opposite directions, which pushes the plasma up or down.', 'assumed');
  sheet('ivc', 'ELM turns', [['Shape', 'Window frame with six turns', 'S1'], ['Drawn outline', 'Fitted around the ports; two are narrower beside the neutral beams', a], ['Drawn section', '62 × 360 mm, one band', a]], 'The six turns are shown as one band.');
  sheet('ivc', 'VS turns', [['Conductor', 'Copper tube in a steel jacket', 'S1'], ['Copper wall', '6.05 mm', 'S1'], ['Peak current per turn', '60 kA', 'S1']], 'Four conductors run side by side round the machine.');

  // ---------- Vacuum vessel ----------
  part('vessel', 'Vacuum vessel', 'boundary', 9, '#9babbc', 'The vessel is a double-walled steel ring. It holds the vacuum around the plasma, is the first safety barrier, and carries the blanket and divertor.', [
    ['Outside diameter', '19.4 m', 'S11'], ['Height', '11.4 m', 'S11'], ['Mass', 'About 5,200 t', 'S11'], ['With blanket and divertor', 'About 8,500 t', 'S11'], ['Interior volume', '1,400 m³', 'S11'], ['Sectors', '9 of 40°', ['S12', 'S35']], ['Openings', '44', 'S11'],
    ['Sector mass', 'About 440 t', 'S35'], ['Wall contour', 'Read off a 2001 figure, about ± 0.05 m', [ph, 'S12']], ['Sector number at each angle', null, u],
  ], 'Seven of nine sector modules were in the pit by the end of November 2026. The last two are expected by early spring 2027.', 'photo');
  sheet('vessel', 'Outer shell', [['Plate, 2001', '60 mm', 'S12'], ['Material, 2001', 'Steel, 316L(N)-IG', 'S12'], ['Total wall, 2001', '0.34 m inboard, 0.75 m outboard', 'S12']], 'The straight inboard wall starts 3.23 m from the machine axis.');
  sheet('vessel', 'Inner shell', [['Plate, 2001', '60 mm', 'S12'], ['Ribs between shells, 2001', '40 mm, omitted', 'S12']], 'Rails and fixings for the blanket and divertor are not drawn.');
  sheet('vessel', 'In-wall shielding', [['Blocks', 'About 9,000', 'S11'], ['Filled space', 'About 55 %', 'S11'], ['Heaviest block', 'Up to 500 kg', 'S11'], ['Drawn', 'Larger groups of blocks', a]], 'Steel blocks between the shells, some with boron, stop neutrons. Water flows around them.');
  sheet('vessel', 'Vessel supports', [['Number', '9, one below the lower port of each sector', ['S35', 'S28']], ['Size', 'Schematic', a]], 'The supports slide, so the vessel can grow outward when it warms. The 2001 design used flexible plates on the coils instead. The shape drawn is schematic.');

  part('ports', 'Ports', 'boundary', 44, '#6f8597', 'Openings in the vessel give access for heating, measurement, pumping and robots. Ducts carry them out to the cryostat wall.', [
    ['Openings', '44', 'S11'], ['Upper', '18', 'S12'], ['Equatorial', '17', 'S12'], ['Lower', '9 large', 'S28'], ['Sum', '18 + 17 + 9 = 44', d], ['Upper opening, 2001', 'Up to 1.15 m wide, 1.16 m high', 'S12'], ['Equatorial opening, 2001', '1.75 × 2.2 m', 'S12'], ['Lower opening, 2001', 'Up to 1.39 m wide, 2.18 m high', 'S12'],
    ['Heaviest plugs', '25 t upper, 48 t equatorial', 'S38'], ['Port 1 at which angle', null, u],
  ], 'The design had 18 lower ports in 2001. Half of them were later removed or replaced by small welded ports.', 'photo', '44 openings are in the vessel. 41 have a port duct drawn here; the other 3 are the beam openings, listed under Heating.');
  sheet('ports', 'Port stub and extension', [['Sizes', '2001 design', 'S12'], ['Upper tilt', 'About 11° up', [ph, 'S12']], ['Wall drawn', '80 mm, single', a]], 'Most extensions now have a single wall. The lower ports slope down before they level out.');
  sheet('ports', 'Port plug', [['Contents', 'Diagnostics or test equipment', 'S38'], ['Shape', 'Plain block', a]], 'The plug fills the hole in the blanket and shields the area behind it. Real plugs are full of labyrinths for light, cables and water.');
  sheet('ports', 'Cryostat duct', [['Heights at the wall, 2001', 'Table 1.34-2', 'S6'], ['Width drawn', '2.2 m', a]], 'The duct spans the vacuum between vessel and cryostat.');
  sheet('ports', 'Bellows', [['Current type', 'Double-layer metal bellows', 'S28'], ['Folds drawn', 'Five', a]], 'The bellows let the vessel and cryostat move separately without breaking the vacuum.');

  part('vvts', 'Vessel thermal shield', 'boundary', 9, '#b9c6d2', 'A cold, silvered steel skin between the warm vessel and the very cold magnets. It catches heat that would otherwise reach the coils.', [
    ['Temperature', '80 to 100 K', 'S11'], ['Surface', 'Silver-coated or polished steel', 'S11'], ['Panels', '27: three per sector', ['S35', 'S34']], ['Shield area, all shields', 'About 5,000 m²', 'S11'], ['Inboard gap from vessel to coils, 2001', '144 mm', 'S32'], ['Outboard contour', null, u],
  ], 'Its cooling pipes had to be replaced after stress corrosion cracks were found in 2022.', 'assumed');
  sheet('vvts', 'Inboard panel', [['Thickness', '20 mm', 'S33'], ['Width', '40° in one piece', 'S35'], ['Cooling tubes', '13.5 mm across, omitted', 'S33']], 'The panel was drawn half-way between the vessel and the coils.');
  sheet('vvts', 'Outboard panels', [['Width drawn', 'Two halves of 20°', d], ['Port shrouds', 'Omitted', a]], 'Two halves close around the vessel sector on the assembly tool.');

  part('cryopumps', 'Torus cryopumps', 'boundary', 6, '#7a9aa0', 'These pumps freeze exhaust gas onto very cold surfaces. They empty the vessel and carry away helium ash.', [['Number', '6', 'S26'], ['Level', 'Lower ports', ['S26', 'S31']], ['Which lower ports', null, u], ['Pump size', null, u]], 'Six of the nine lower ports are drawn with a pump, and three stay free for the robots that install cassettes.', 'assumed');
  sheet('cryopumps', 'Pump housing', [['Size', 'Schematic, 1.24 m across', a]], 'The housing sits in the lower port duct.');
  sheet('cryopumps', 'Pump flange', [['Size', 'Schematic', a]], 'The plate closes the port around the pump.');
  sheet('cryopumps', 'Cryopanels', [['Number and shape', 'Schematic', a], ['Principle', 'Gas sticks to the cold panels', 'S31']], 'The pumps are warmed in turn to release the gas they have caught.');
  sheet('cryopumps', 'Inlet valve', [['Shape', 'Schematic disc', a]], 'The valve closes while a pump is being warmed.');

  // ---------- Magnets ----------
  part('tf', 'Toroidal field coils', 'field', 18, '#357695', 'Eighteen D-shaped superconducting coils surround the vessel. Together they make the strong field that runs the long way round the machine.', [
    ['Coils', '18', ['S1', 'S3']], ['Peak field at the conductor', '11.8 T', 'S3'], ['Mass of one coil', '330 t', 'S3'], ['Size', '9 × 17 m', 'S3'], ['Stored energy, all coils', '41 GJ', 'S3'], ['Current per turn, 2001', '68 kA', 'S2'], ['Turns per coil, 2001', '134', 'S2'], ['Superconductor', 'Nb₃Sn', ['S1', 'S2']],
    ['Outline', 'Read off a 2001 figure, about ± 0.1 m', [ph, 'S5']], ['Inboard face to the vessel, 2001', 'R 3.085 m', 'S6'], ['Angle of coil 1', null, u],
  ], 'The straight inner legs press against each other like the stones of an arch, 2 mm apart on average before cooling.', 'photo');
  sheet('tf', 'Case U-section', [['Material', 'Austenitic steel', 'S1'], ['Side plates', 'Tapered at the inner leg', ['S1', 'S2']], ['Half width outboard, 2001', '516 mm', 'S6'], ['Weld lines', 'Omitted', a]], 'The case resists the magnetic forces. The inner leg is a wedge of 20°.');
  sheet('tf', 'Case cover plate', [['Function', 'Closes the case after the winding is in', 'S1'], ['Side drawn', 'One side of the coil', a]], 'The real case has two U-sections and two closure plates, joined by long welds.');
  sheet('tf', 'Radial plates', [['Number', '7 double pancakes, one plate each', 'S1'], ['Largest plate', '13.8 × 8.7 m, 112 mm thick', 'S4'], ['Outer plates', 'Shallower, 12 turns instead of 22', [ph, 'S2']]], 'Steel plates with grooves on both faces hold the conductor, so each turn passes its force to the plate.');
  sheet('tf', 'Conductor turns', [['Jacket, 2001', '43.4 mm round steel tube', 'S2'], ['Inside', 'Cable with a central helium channel', 'S2'], ['Shown', 'One face of each plate', a]], 'The rings show how the conductor lies in its groove. The real turns form a spiral.');
  sheet('tf', 'Ring flanges', [['Function', 'Take the pull of the pre-compression rings', 'S1'], ['Shape', 'Schematic', a]], 'The studs between ring and flange are not drawn.');
  sheet('tf', 'Intercoil structures', [['Places', 'Four around the outside', 'S2'], ['Position', 'Read off a 2001 figure', [ph, 'S5']], ['Joints', 'Omitted', a]], 'These panels lock neighbouring coils together against twisting forces.');
  sheet('tf', 'Gravity support', [['Flexible plates', '21, each 30 mm thick', ['S1', 'S2']], ['Height', '2.65 m', 'S7'], ['Position, 2001', 'R about 10.65 m', [ph, 'S5']], ['Plate width', 'Schematic', a]], 'The stack bends as the coil shrinks on cooling and still carries its weight.');

  part('pf', 'Poloidal field coils', 'field', 6, '#7f8fc0', 'Six ring coils outside the toroidal field coils shape the plasma and keep it in place.', [
    ['Coils', '6', ['S1', 'S3']], ['Superconductor', 'Nb–Ti', ['S1', 'S3']], ['Peak field', '6 T', 'S3'], ['Stored energy', '4 GJ', 'S3'], ['Largest coil', 'PF3: 24.7 m, 384 t', 'S39'], ['Positions and sections', 'From an equilibrium model', 'S8'], ['Positions in an ITER document', null, u],
  ], 'The coordinates come from a third-party model. They agree with the 2001 machine section to about 0.15 m.', 'spec');
  sheet('pf', 'Double pancakes', [['Per coil', '6 to 9', 'S1'], ['Number drawn per coil', '8, 6, 8, 8, 8, 9', a], ['Current per turn, 2001', '45 kA', 'S2']], 'Each double pancake is wound with two conductors in hand.');
  sheet('pf', 'Clamps', [['PF1 and PF6', '9 clamps', 'S1'], ['PF2 to PF5', '18 clamps', 'S1'], ['Shape', 'Schematic', a]], 'Clamps hold each ring to the toroidal field coil cases and let it shrink on cooling.');

  part('cs', 'Central solenoid', 'field', 7, '#ab5736', 'A stack of superconducting modules in the middle of the machine. Changing its current drives the plasma current, like the primary coil of a transformer.', [
    ['Modules', '6', ['S1', 'S3']], ['Coil stack height', '13 m', 'S3'], ['With structure', '18 m', 'S3'], ['Diameter', 'About 4 m', 'S3'], ['Mass', '1,000 t', 'S3'], ['Peak field', '13 T', 'S3'], ['Stored energy', '6.4 GJ', 'S3'], ['Superconductor', 'Nb₃Sn', 'S3'], ['Module positions', 'From an equilibrium model', 'S8'],
  ], 'The modules push apart with great force when their currents oppose, so tie plates squeeze the stack.', 'spec', 'Six modules and the structure that clamps them are drawn as seven pieces.');
  sheet('cs', 'Six-pancake units', [['Per module', '6', 'S1'], ['Turns per pancake', '14', 'S1']], 'Conductor length in one module is about 5.9 km.');
  sheet('cs', 'Four-pancake unit', [['Per module', '1', 'S1'], ['Pancakes in a module', '6 × 6 + 4 = 40', ['S1', d]], ['Place in the stack', 'Middle', a]], 'Which unit is the short one is not stated in the sources read here.');
  sheet('cs', 'Tie plates', [['Inner plates', '9', ['S1', 'S4']], ['Outer plates', '18', ['S1', 'S4']], ['Section', 'Schematic', a]], 'The plates run the full height, inside and outside the coils.');
  sheet('cs', 'Key blocks', [['Sets', '9 upper and 9 lower', 'S1'], ['Shape', 'Schematic', a]], 'The blocks spread the squeeze of the tie plates over the coils.');
  sheet('cs', 'End supports', [['Function', 'Stand and centre the stack', 'S1'], ['Shape', 'Schematic', a]], 'The solenoid stands on its lower support. In the 2001 design it hung from the coils.');

  part('cc', 'Correction coils', 'field', 18, '#c2753d', 'These slim coils cancel small errors in the field that come from tolerances in the big magnets.', [
    ['Coils', '18: six top, six side, six bottom', ['S1', 'S3']], ['Superconductor', 'Nb–Ti', 'S1'], ['Current per turn', '10 kA', ['S3', 'S36']], ['Side coil size', '7.2 × 8.4 m', 'S1'], ['Side coil curve', '11.287 m radius', 'S1'], ['Radius and height of the top and bottom coils', null, u],
  ], 'Opposite coils in a set carry opposite currents.', 'assumed');
  sheet('cc', 'Coil case', [['Material', '20 mm steel, 316LN', 'S1'], ['Section', '144 mm wide, 233 mm tall; side coils 164 × 144 mm', 'S36'], ['Corners', 'Schematic', a]], 'The top and bottom coils were drawn in the space between the neighbouring ring coils.');
  sheet('cc', 'Winding', [['Top and bottom', '32 turns', ['S1', 'S36']], ['Side', '20 turns', ['S1', 'S36']]], 'The winding fills the case.');

  part('pcr', 'Pre-compression rings', 'field', 6, '#d59a48', 'Strong glass-fibre rings pull the toroidal field coils inward at the top and bottom, which keeps them pressed together.', [
    ['Rings', '3 on top, 3 below', ['S1', 'S9']], ['Inner diameter', '5 m', 'S10'], ['Mass of one ring', 'About 3 t', 'S10'], ['Force on each coil', '7,000 t inward, all rings', 'S9'], ['Ring section', null, u],
  ], 'Ten rings were made: six to install, three spares stored below the machine, and one more spare for the top.', 'assumed');
  sheet('pcr', 'Glass-fibre ring', [['Material', 'Glass-fibre composite', ['S1', 'S10']], ['Drawn section', '280 × 270 mm', a]], 'Glass fibre is strong and does not conduct, so no currents flow in the rings.');

  // ---------- Cryostat and heating ----------
  part('heating', 'Heating', 'outside', 9, '#aa8045', 'Three systems heat the plasma: beams of fast atoms, and two kinds of radio waves.', [
    ['Neutral beams', '33 MW, two injectors', ['S26', 'S30']], ['Electron cyclotron', '60 to 67 MW at 170 GHz', ['S26', 'S29']], ['Ion cyclotron', '10 to 20 MW', ['S26', 'S29']], ['Total', '103 MW: 60 + 10 + 33', 'S28'], ['Beam energy', '1 MeV', 'S30'], ['Port of each launcher, current design', null, u],
  ], 'The values are for deuterium–tritium operation. The first research phase uses waves only.', 'assumed');
  sheet('heating', 'Antenna plug', [['Port', 'One equatorial port', 'S29'], ['Port chosen here', 'Number 13 in 2001, at a drawn angle', ['S6', a]]], 'The plug carries the antenna and shields the port.');
  sheet('heating', 'Current straps', [['Number drawn', '8', a]], 'Radio-frequency current in the straps launches a wave that heats the ions.');
  sheet('heating', 'Faraday screen', [['Bars drawn', '22', a]], 'The bars protect the straps and let only the useful wave through.');
  sheet('heating', 'Launcher plug', [['Launchers', 'One or two equatorial, three or four upper', 'S29'], ['Drawn', 'One equatorial, four upper', a]], 'Waves from gyrotrons arrive through waveguides.');
  sheet('heating', 'Front shield', [['Openings', 'Three, schematic', a]], 'The shield blocks neutrons and lets the wave beams pass.');
  sheet('heating', 'Steering mirrors', [['Steering, 2001', 'Toroidal at the equatorial launcher', 'S15'], ['Shape', 'Schematic', a]], 'Mirrors aim the beams at the right place in the plasma. The steering direction was changed after 2001.');
  sheet('heating', 'Beam openings', [['Steering, 2001', 'Poloidal at the upper launchers', 'S15'], ['Shape', 'Schematic', a]], 'The upper launchers aim at small regions where instabilities grow.');
  sheet('heating', 'Beam duct', [['Closest approach to the axis, 2001', '5.30 m', 'S15'], ['Duct exit, 2001', '582 × 1,360 mm', 'S15'], ['Downward tilt', 'Omitted', a], ['Third duct', 'Reserved for a later injector', ['S15', 'S29']]], 'The beams enter at a slant, along the plasma current. The injectors outside the cryostat are not drawn.');
  sheet('heating', 'Duct flange', [['Shape', 'Schematic', a]], 'The injector would join here.');

  part('cryostat', 'Cryostat', 'outside', 4, '#a3afba', 'A steel vacuum tank around the whole machine. The vacuum inside keeps heat away from the cold magnets.', [
    ['Size', '29 × 29 m', 'S16'], ['Internal diameter', '28 m', 'S14'], ['Mass', '3,850 t', 'S14'], ['Volume', '16,000 m³', 'S14'], ['Pressure', '10⁻⁴ Pa', 'S14'], ['Sections', '4', ['S16', 'S14']], ['Upper cylinder', '8.6 m high, 18 port openings', 'S13'], ['Heights of the other sections', null, u],
  ], 'The base and lower cylinder have been in the pit since 2020. The upper cylinder is expected to go in around 2030.', 'assumed');
  sheet('cryostat', 'Cryostat wall', [['Wall', '25 to 200 mm', 'S16'], ['Drawn', '100 mm', a], ['Overall height drawn', '29.0 m', ['S16', a]], ['Lower step', 'Shape of the 2001 design', [ph, 'S32']]], 'Only the bore, the total height and the upper cylinder are published sizes. The other levels are drawing choices.');
  sheet('cryostat', 'Pedestal ring and flanges', [['Function', 'The ring carries the magnet supports', 'S1'], ['Section', 'Schematic', a]], 'The sections are welded together on site, about 390 m of weld in all.');
  sheet('cryostat', 'Lid ribs', [['Number and size', 'Schematic', a]], 'Ribs stiffen the domed lid against the outside air pressure.');

  part('cts', 'Cryostat thermal shield', 'outside', 2, '#c3ced8', 'A cold skin inside the cryostat wall. It keeps the warmth of the wall away from the magnets.', [['Temperature', '80 to 100 K', 'S11'], ['Current design', 'Stands by itself, tied to the vessel shield', 'S28'], ['Panel layout', null, u], ['Shape', 'Schematic cylinder and roof', a]], 'In the 2001 design this shield hung on the cryostat wall.', 'assumed');
  sheet('cts', 'Shield panels', [['Thickness drawn', '30 mm', a], ['Gap to the wall drawn', '0.45 m', a]], 'Openings line up with the ports.');

  const JOINS = [
    ['plasma', 'divertor', 'Field lines guide escaping particles onto the targets.', ['S25']],
    ['plasma', 'blanket', 'The first wall takes radiation and neutrons across a gap.', ['S19']],
    ['plasma', 'heating', 'Beams and waves carry energy into the plasma.', ['S26']],
    ['plasma', 'cs', 'The changing field of the solenoid drives the plasma current without contact.', ['S3']],
    ['plasma', 'tf', 'The toroidal field holds charged particles on closed paths.', ['S3']],
    ['plasma', 'pf', 'The ring coils shape and position the plasma.', ['S3']],
    ['blanket', 'vessel', 'Four flexible supports bolt each shield block to the inner shell.', ['S19', 'S18']],
    ['divertor', 'vessel', 'Cassettes sit on toroidal rails on the vessel floor.', ['S20', 'S37']],
    ['ivc', 'vessel', 'Brackets hold the coils to rails welded on the inner wall.', ['S1']],
    ['ivc', 'blanket', 'The coils run behind the blanket modules.', ['S1']],
    ['ports', 'vessel', 'Extensions are welded to the port stubs in the pit.', ['S12', 'S35']],
    ['ports', 'cryostat', 'Metal bellows close the gap between port duct and cryostat.', ['S28']],
    ['heating', 'ports', 'Launchers replace the plugs of their ports.', ['S26', 'S15']],
    ['heating', 'vessel', 'The beam ducts pass through three slanted openings.', ['S12', 'S15']],
    ['cryopumps', 'ports', 'The pumps sit at the level of the lower ports.', ['S26', 'S31']],
    ['vvts', 'tf', 'The shield is fixed to the toroidal field coils.', ['S32']],
    ['vvts', 'vessel', 'It surrounds the vessel without touching it.', ['S11', 'S32']],
    ['vvts', 'cts', 'The central cryostat shield is attached to the vessel shield.', ['S28']],
    ['tf', 'pf', 'Clamps and flexible plates hold the rings to the coil cases.', ['S1']],
    ['tf', 'cc', 'The correction coils are clamped to the coil cases.', ['S1']],
    ['tf', 'pcr', 'The rings pull the coil flanges inward.', ['S1', 'S9']],
    ['tf', 'cs', 'The solenoid stands in the bore formed by the inner legs.', ['S1']],
    ['tf', 'cryostat', 'Each coil stands on a gravity support on the pedestal ring.', ['S1', 'S7']],
    ['cts', 'cryostat', 'The shield stands inside the cryostat wall.', ['S28']],
  ];
  const byId = new Map(PARTS.map((p) => [p.id, p]));
  for (const [x, y] of JOINS) { byId.get(x).connects.push(y); byId.get(y).connects.push(x); }

  const ORDER = {
    divertor: { tag: a, steps: [
      { subs: ['Dome tiles', 'Dome heat sink'], say: 'Lift the dome off the cassette body' },
      { subs: ['Tungsten monoblocks', 'Inner target rows'], say: 'Take the plasma-facing units off both targets' },
      { subs: ['Target supports'], say: 'Lift the steel target supports' },
      { subs: ['Cassette body'], say: 'The cassette body is left' },
    ] },
    blanket: { tag: ['S19', d], steps: [
      { subs: ['First-wall panels'], say: 'Take the first-wall panels off their shield blocks' },
      { subs: ['Shield blocks'], say: 'Unbolt the shield blocks from their four supports' },
    ] },
    tf: { tag: a, steps: [
      { subs: ['Case cover plate'], say: 'Open the case' },
      { subs: ['Radial plates', 'Conductor turns'], say: 'Slide out the seven double pancakes' },
      { subs: ['Gravity support'], say: 'Lower the gravity support' },
    ] },
    vessel: { tag: a, steps: [
      { subs: ['Outer shell'], say: 'Move the outer shell away' },
      { subs: ['In-wall shielding'], say: 'Take out the shielding blocks' },
      { subs: ['Vessel supports'], say: 'Lower the supports' },
    ] },
    ports: { tag: a, steps: [
      { subs: ['Bellows', 'Cryostat duct'], say: 'Withdraw the duct and its bellows' },
      { subs: ['Port plug'], say: 'Pull the plug out along the port' },
    ] },
    cs: { tag: a, steps: [
      { subs: ['End supports'], say: 'Take off the end supports' },
      { subs: ['Key blocks'], say: 'Release the key blocks' },
      { subs: ['Six-pancake units', 'Four-pancake unit'], say: 'Separate the winding units of each module' },
    ] },
  };
  const GLOSSARY = [
    ['Tokamak', 'A ring-shaped machine that holds plasma with strong magnets and a current in the plasma.'],
    ['Divertor', 'The exhaust at the bottom of the plasma, where heat and particles are collected.'],
    ['Blanket', 'The layer of modules that lines the vessel and absorbs neutrons and heat.'],
    ['Toroidal', 'The long way round the ring.'],
    ['Poloidal', 'The short way round the ring, around the cross-section of the plasma.'],
    ['Superconductor', 'A material that carries current without resistance when it is very cold.'],
    ['Pancake', 'A flat, spiral layer of a coil winding.'],
    ['Cryostat', 'A vacuum tank that keeps cold parts cold.'],
    ['Neutron', 'A particle without charge that carries most of the energy of the fusion reaction.'],
    ['ELM', 'Edge localised mode: a short burst of energy from the edge of the plasma.'],
    ['Inboard', 'On the side closest to the central axis.'],
    ['Outboard', 'On the side furthest from the central axis.'],
    ['Gyrotron', 'A tube that makes powerful microwaves.'],
    ['Bellows', 'A folded metal wall that can stretch.', /\bbellows\b/i],
  ].map(([term, def, match]) => ({ id: term.toLowerCase(), term, def, match: match || new RegExp('\\b' + term + 's?\\b', 'i') }));
  const NOT_DRAWN = [
    ['Magnet feeders', '31 feeders bring current and helium to the coils. Their routes are not public in detail.', 'S1'],
    ['Neutral beam injectors', 'They stand outside the cryostat. No overall size was found in an open source.', 'S15'],
    ['Diagnostics and test blanket modules', 'The current list of ports is not public in full.', 'S38'],
    ['Small lower ports and extra pumping ducts', 'They replaced removed lower ports. Their positions are not given.', 'S28'],
    ['Cooling pipes and manifolds', 'Left out to keep the parts readable.', 'S18'],
    ['Cassette rails and locks', 'Their shapes are not in the figures used.', 'S37'],
    ['Concrete bioshield and tokamak pit', 'They surround the cryostat.', 'S32'],
  ];
  const VESSEL_VIEW = { label: 'Cryostat', parts: ['cryostat', 'cts'] };
  const HEAD = {
    place: 'Under assembly in Saint-Paul-lez-Durance, France',
    about: 'ITER is an international tokamak that should show a burning plasma: one heated mostly by its own fusion reactions. This page shows how the machine fits together. Shapes were traced from the published 2001 design and checked against current sizes. Azimuths are drawing choices.',
    tags: ['Tokamak', 'Superconducting', 'Under assembly'],
  };
  const HEADCARDS = [['plasma', 'Major radius', 'Major radius'], ['plasma', 'Plasma current', 'Plasma current'], ['tf', 'Peak field at the conductor', 'TF coil peak field'], ['cryostat', 'Size', 'Cryostat']];
  // Words people type that the page does not use.
  const ALIASES = { tf: 'TF toroidal coil magnet', pf: 'PF poloidal ring coil magnet', cs: 'CS solenoid magnet', cc: 'CC magnet', pcr: 'PCR', divertor: 'PFU plasma-facing unit exhaust', blanket: 'FW first wall', vessel: 'VV', heating: 'ECRH ICRH NBI EC IC NB antenna', ivc: 'ELM VS coil', vvts: 'VVTS', cts: 'CTS', cryopumps: 'vacuum pump' };
  // Triple product at the centre of the plasma against ion temperature. ITER's point is a projection.
  const LAWSON = {
    lead: 'A power plant needs hot, dense plasma that keeps its heat. The chart combines the three in one number, the triple product. ITER has not run yet, so its point is a projection.',
    t: [.1, 100], n: [1e16, 1e23],
    // Checked with the Bosch and Hale D-T reactivity: 12 T² / (<σv> E_alpha - 4 C_B √T), clean uniform plasma, equal temperatures.
    curve: { name: 'Ignition line, D-T', label: ['D-T ignition', 1.9, 2.4e22], what: 'Our own calculation for a clean, uniform plasma. Lowest at 3.0 × 10²¹ near 14 keV', tag: d,
      points: [[4.6, 3.64e22], [5, 1.64e22], [6, 7.55e21], [7, 5.26e21], [8, 4.24e21], [10, 3.35e21], [12, 3.04e21], [14, 2.95e21], [17, 3.04e21], [20, 3.28e21], [25, 3.9e21], [30, 4.74e21], [40, 7.03e21], [50, 1.02e22], [70, 1.94e22], [100, 4.22e22]] },
    points: [
      { name: 'ITER', label: 'ITER, projected', what: 'projected for 2039, not achieved', t: 20, n: 7.4e21, tag: 'S41', kind: 'own', projected: true, at: [0, -16, 'middle'] },
      { name: 'JET', what: '1991, tokamak', t: 18.6, n: 6.1e20, tag: 'S41', kind: 'ref', at: [-9, 4, 'end'] },
      { name: 'TFTR', what: '1995, tokamak', t: 43, n: 7.9e20, tag: 'S41', kind: 'ref', at: [0, 17, 'middle'] },
      { name: 'W7-X', what: '2017, stellarator', t: 3.5, n: 6.2e19, tag: 'S41', kind: 'ref' },
      { name: 'T-3', what: '1969, early tokamak', t: .3, n: 2.0e16, tag: 'S41', kind: 'ref' },
    ],
    notes: [
      ['ITER’s point uses projected values: an ion temperature of 20 keV, a density of 1 × 10²⁰ m⁻³ and an energy confinement time of 3.7 s.', ['S41']],
      ['The point lies above our ignition line, but ITER is not designed to ignite. It is the projected peak, and the line leaves out impurities and profiles. The source gives ITER a range, and its lower end is the goal of ten times more fusion power than heating power.', ['S41', 'S26']],
      ['The first operation with deuterium and tritium is planned for 2039.', ['S40']],
    ],
  };
  // Install lists only interfaces whose connecting piece is drawn. The page counts the pieces in the model.
  // A set names one or more equal interfaces: [name, start of the piece labels, kit if it differs].
  // A kit line is [title, part, sub-part, fixed count if the piece belongs to another part].
  const bolts = ['Fasteners', 'Type, thread, grade and torque'], weld = ['Fixing', 'Bolted or welded, and how it is locked'], leak = ['Acceptance', 'Leak test and acceptance criteria'], seal = ['Seal', 'Seal type and replacement criteria'], lift = ['Handling', 'Lifting points, tools and clearances'];
  const INSTALL = {
    status: 'Reference only', rev: 'Study R1', date: '2026-12-24', config: 'ITER study model',
    note: 'The shapes of these joints are schematic. Sources show where the parts meet, and the quantities are counts from this model. Rails, brackets and correction coil clamps are not drawn, so they are not listed. Use the sheets to identify parts. They are not installation instructions.',
    groups: [
      { id: 'clamp', part: 'pf', name: 'Ring coil clamps', size: 'Clamp set', ends: ['Poloidal field coil', 'Toroidal field coil cases'], tag: 'S1', note: 'Clamps and flexible plates hold the ring to the coil cases.',
        sets: ['PF1', 'PF2', 'PF3', 'PF4', 'PF5', 'PF6'].map((n) => [n, n]), kit: [['Clamp', 'pf', 'Clamps']], gaps: [bolts, ['Clearance', 'Gap for shrinkage on cooling'], lift] },
      { id: 'support', part: 'tf', name: 'Coil gravity supports', size: 'Flexible plate stack', ends: ['Toroidal field coil case', 'Pedestal ring of the cryostat'], tag: ['S1', 'S7'], note: 'Each coil stands on one support. The stack bends when the coil shrinks.',
        sets: [['All coils', 'Coil']], kit: [['Gravity support', 'tf', 'Gravity support']], gaps: [bolts, ['Alignment', 'Position tolerance and shims'], lift] },
      { id: 'ring', part: 'pcr', name: 'Pre-compression rings', size: 'Ring and flange', ends: ['Glass-fibre rings', 'Flanges on the coil cases'], tag: ['S1', 'S9'], note: 'The rings pull the coil flanges inward. The studs between them are not drawn.',
        sets: [['Upper rings', 'Upper ring'], ['Lower rings', 'Lower ring']], kit: [['Glass-fibre ring', 'pcr', 'Glass-fibre ring'], ['Coil flange', 'tf', 'Ring flanges', 18]], gaps: [['Studs', 'Number, size and tension'], lift] },
      { id: 'stack', part: 'cs', name: 'Central solenoid stack', size: 'Compression structure', ends: ['Stack of six modules', 'Tie plates'], tag: 'S1', note: 'Tie plates and key blocks squeeze the six modules together.',
        sets: [['Compression structure', 'Pre-compression structure']], kit: [['Tie plate, inner or outer', 'cs', 'Tie plates'], ['Key block', 'cs', 'Key blocks'], ['End support', 'cs', 'End supports']], gaps: [['Pre-load', 'Force and tightening sequence'], bolts, lift] },
      { id: 'vessel', part: 'vessel', name: 'Vessel supports', size: 'Sliding support', ends: ['Vacuum vessel sector', 'Support below the lower port'], tag: ['S35', 'S28'], note: 'One support stands below the lower port of each sector. It slides when the vessel warms.',
        sets: [['All sectors', 'Sector']], kit: [['Support', 'vessel', 'Vessel supports']], gaps: [weld, ['Bearing', 'Sliding surface and travel'], lift] },
      { id: 'panel', part: 'blanket', name: 'Blanket modules', size: 'First wall and shield block', ends: ['Shield block', 'Inner shell of the vessel'], tag: ['S19', 'S18'], note: 'Four flexible supports hold each shield block. Each first-wall panel sits on its shield block.',
        sets: [['Shield blocks to vessel', 'Modules', [['Flexible support', 'blanket', 'Flexible supports'], ['Shield block', 'blanket', 'Shield blocks']]], ['First wall to shield blocks', 'Modules', [['First-wall panel', 'blanket', 'First-wall panels']], ['First-wall panel', 'Shield block']]],
        gaps: [bolts, ['Water', 'Cooling connections and test pressure'], ['Remote handling', 'Tool and access path']] },
      { id: 'bellows', part: 'ports', name: 'Port bellows', size: 'Metal bellows', ends: ['Port duct', 'Cryostat wall'], tag: 'S28', note: 'Metal bellows close the gap between the port duct and the cryostat.',
        sets: [['Upper ports', 'Upper'], ['Equatorial ports', 'Equatorial'], ['Lower ports', 'Lower']], kit: [['Bellows', 'ports', 'Bellows']], gaps: [weld, ['Travel', 'Allowed movement and cycles'], leak] },
      { id: 'plug', part: 'ports', name: 'Port plugs', size: 'Port closure', ends: ['Port stub and extension', 'Port plug'], tag: ['S38', a], note: 'The plug closes the port. The shape and closure plate are drawing choices.',
        sets: [['Upper ports', 'Upper'], ['Equatorial ports', 'Equatorial'], ['Lower ports', 'Lower']], kit: [['Port plug', 'ports', 'Port plug']], gaps: [seal, bolts, leak, lift] },
      { id: 'heating', part: 'heating', name: 'Heating systems', size: 'Plug or duct flange', ends: ['Port extension', 'Launcher or antenna plug'], tag: ['S26', 'S15'], note: 'A launcher or antenna takes the place of the port plug.',
        sets: [['Ion cyclotron antenna', 'Ion cyclotron', [['Antenna plug', 'heating', 'Antenna plug']]], ['Equatorial launcher', 'Equatorial electron', [['Launcher plug', 'heating', 'Launcher plug']]], ['Upper launchers', 'Upper electron', [['Launcher plug', 'heating', 'Launcher plug']]], ['Neutral beam ducts', 'Neutral beam', [['Duct flange', 'heating', 'Duct flange']], ['Beam duct', 'Beam line, not drawn']]],
        gaps: [seal, bolts, ['Supplies', 'Water, power and vacuum connections'], leak] },
      { id: 'pump', part: 'cryopumps', name: 'Torus cryopumps', size: 'Pump flange', ends: ['Lower port', 'Pump flange'], tag: ['S26', a], note: 'Each pump sits in a lower port. The flange is a drawing choice.',
        sets: [['All pumps', 'Pump']], kit: [['Pump flange', 'cryopumps', 'Pump flange']], gaps: [seal, bolts, ['Supplies', 'Helium connections'], leak] },
    ],
  };
  root.MACHINE_DOCS = { INSTALL, LAWSON, ALIASES, VESSEL_VIEW, HEAD, HEADCARDS, SOURCES, GROUPS, PARTS, JOINS, ORDER, SUBMAP, SUBDOCS, GLOSSARY, NOT_DRAWN };
})(globalThis);
