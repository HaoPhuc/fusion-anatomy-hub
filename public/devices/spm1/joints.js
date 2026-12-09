// The Install reference: one entry per physical vacuum joint, keyed to the drawn pieces (device.js) and to the sheets
// in parts.js (SUBDOCS). A joint lists its kit once, with the quantity for that one joint, so a kit adds up by joint and
// never by how many pieces or meshes draw it. Each kit item names the drawn sub-part it is counted from as
// [part, piece, sub-part]; where one drawn sub-part holds the hardware of several joints ("3 DN40 gaskets"), each joint
// takes its share, and the shares add up to the drawn count (review-panel/install-check checks this).
// Every sheet is reference material: nothing here is an approved procedure. What a bench needs that no source gives
// (as-fitted hardware, tightening, leak acceptance) is listed under `gaps` and shows as "Awaiting owner data".
// Loaded as a classic script, like parts.js.
(function (root) {
  const RELEASE = {
    config: 'SPM1 as drawn in this model',
    rev: 'Reference R1',
    date: '2026-12-09',
    status: 'Reference only',
    statusNote: 'For identifying joints and checking a kit. Not an approved procedure: tightening, as-fitted hardware and leak acceptance await the owner’s data.',
  };

  // Navigation groups, not an order of work: no assembly or service procedure is published.
  const GROUPS = [
    { id: 'vessel', name: 'Vessel joints', size: 'DN160CF' },
    { id: 'lateral', name: 'Lateral ports', size: 'DN100CF and DN63CF' },
    { id: 'ports', name: 'Top and bottom ports', size: 'DN40CF and DN63CF' },
    { id: 'stack', name: 'Gauge and gas stack', size: 'DN40CF and KF16' },
    { id: 'pumping', name: 'Pumping line', size: 'KF40' },
  ];

  // What a field sheet needs and no source gives, by kind of joint.
  const GAPS = {
    CF: [
      ['As-fitted hardware', 'Thread, length and grade of the bolts and nuts actually fitted, and any washers.'],
      ['Tightening', 'Method and tool; if torque applies, its value, unit, stages, pattern and tolerance, with their source. The model’s star numbering is illustrative.'],
      ['Seal and cleanliness', 'Gasket identity, and the cleaning and inspection the knife edges and gasket need.'],
      ['Leak acceptance', 'Test method, instrument, conditions, measured quantity and unit, dwell and pass limit.'],
    ],
    KF: [
      ['As-fitted hardware', 'Make and size of the clamp and centring ring actually fitted.'],
      ['O-ring', 'Material, and when an O-ring is replaced.'],
      ['Leak acceptance', 'Test method, instrument, conditions, measured quantity and unit, dwell and pass limit.'],
    ],
  };

  // A kit item: the sheet it is documented on, the quantity for this one joint, fitted hardware or single-use, the
  // drawn sub-part it is counted from, and the sheet rows that size it.
  const item = (doc, qty, kind, from, rows) => ({ doc, qty, kind, from, rows });
  const CF_BOLT_ROWS = ['Holes they pass', 'Thread', 'Length', 'Spanner'];
  const TAPPED_ROWS = ['Holes', 'Thread', 'Length', 'Spanner'];
  const cfKit = (dn, part, piece, gasketSub, boltsPiece, nutsPiece, n, bolts = `${n} bolts`, nuts = `${n} nuts`) => [
    item(`gasket-${dn}`, 1, 'single-use', [part, piece, gasketSub], ['Outside diameter', 'Inside diameter', 'Thickness']),
    item(`bolts-${dn}`, n, 'fitted', [boltsPiece[0], boltsPiece[1], bolts], CF_BOLT_ROWS),
    item(`nuts-${dn}`, n, 'fitted', [nutsPiece[0], nutsPiece[1], nuts], ['Thread', 'Spanner']),
  ];
  const kfKit = (size, ringFrom, clampFrom) => [
    item(`kf-ring-${size}`, 1, 'fitted', ringFrom, ['O-ring']),
    item('kf-clamp', 1, 'fitted', clampFrom, ['Grips', 'Tightened by']),
  ];

  // A vessel joint: two quarters' DN160CF flanges and one gasket. The bolts are drawn on one flange (their heads on that
  // side) and the nuts on the other.
  const vessel = (id, a, b, side) => {
    const joint = `${a}–${b.toLowerCase()} joint`;
    return {
      id, group: 'vessel', kind: 'CF', size: 'DN160CF', name: `${a}–${b.toLowerCase()} vessel joint`, side,
      ends: [`${a} quarter’s DN160CF flange`, `${b} quarter’s DN160CF flange`],
      heads: `the ${a.toLowerCase()} quarter`,
      show: ['gaskets', joint],
      pieces: [['joints', `${joint}, ${a.toLowerCase()} side`], ['joints', `${joint}, ${b.toLowerCase()} side`], ['gaskets', joint]],
      kit: cfKit(160, 'gaskets', joint, 'OFHC copper gasket', ['joints', `${joint}, ${a.toLowerCase()} side`], ['joints', `${joint}, ${b.toLowerCase()} side`], 20),
      tags: ['S1', 'S4', 'S6', 'S9'],
    };
  };
  // A port closed by a flange on a DN100CF, DN63CF or DN40CF port, its hardware drawn on the closing part's piece.
  const portJoint = (o) => ({
    kind: 'CF', heads: o.heads || 'the port’s flange', show: [o.part, o.piece],
    kit: cfKit(o.dn, o.part, o.piece, o.gasket || 'Copper gasket', [o.part, o.piece], [o.part, o.piece], o.n, o.bolts, o.nuts),
    ...o,
  });

  const JOINTS = [
    vessel('vessel-rb', 'Right', 'Back', 'Back right corner'),
    vessel('vessel-bl', 'Back', 'Left', 'Back left corner'),
    vessel('vessel-lf', 'Left', 'Front', 'Front left corner'),
    vessel('vessel-fr', 'Front', 'Right', 'Front right corner'),

    portJoint({ id: 'lateral-back', group: 'lateral', size: 'DN100CF', name: 'Back port to back viewport', side: 'Back',
      ends: ['Back port’s DN100CF flange', 'Back viewport (spectrometer)'], part: 'viewport', piece: 'Back viewport (spectrometer)', dn: 100, n: 16,
      pieces: [['lateral', 'Back port'], ['viewport', 'Back viewport (spectrometer)']],
      note: 'Which viewport serves the spectrometer is not published; the drawing puts it here (assumed).', tags: ['S1', 'S9', 'assumed'] }),
    portJoint({ id: 'lateral-left', group: 'lateral', size: 'DN100CF', name: 'Left port to left viewport', side: 'Left',
      ends: ['Left port’s DN100CF flange', 'Left viewport (webcam)'], part: 'viewport', piece: 'Left viewport (webcam)', dn: 100, n: 16,
      pieces: [['lateral', 'Left port'], ['viewport', 'Left viewport (webcam)']],
      note: 'Which viewport the webcam looks through is not published; the drawing puts it here (assumed).', tags: ['S1', 'S9', 'assumed'] }),
    portJoint({ id: 'lateral-front', group: 'lateral', size: 'DN100CF', name: 'Front port to zero-length reducer', side: 'Front',
      ends: ['Front port’s DN100CF flange', 'Zero-length reducer, DN100CF to DN63CF'], part: 'viewport', piece: 'Front viewport (eyes)', dn: 100, n: 16,
      pieces: [['lateral', 'Front port'], ['viewport', 'Front viewport (eyes)']],
      note: 'The reducer is seen in the photos; its make is not published.', tags: ['S9', 'photo'] }),
    portJoint({ id: 'lateral-front-63', group: 'lateral', size: 'DN63CF', name: 'Reducer to front DN63CF viewport', side: 'Front',
      ends: ['Zero-length reducer’s DN63CF face', 'DN63CF viewport'], part: 'viewport', piece: 'Front viewport (eyes)', dn: 63, n: 8,
      gasket: 'DN63CF copper gasket', heads: 'the viewport’s flange', pieces: [['viewport', 'Front viewport (eyes)']],
      kit: [
        item('gasket-63', 1, 'single-use', ['viewport', 'Front viewport (eyes)', 'DN63CF copper gasket'], ['Outside diameter', 'Inside diameter', 'Thickness']),
        item('bolts-tapped-63', 8, 'fitted', ['viewport', 'Front viewport (eyes)', '8 bolts into the reducer'], TAPPED_ROWS),
      ],
      note: 'The bolts go into the reducer’s tapped holes: there are no nuts on this joint.', tags: ['S9', 'photo'] }),
    portJoint({ id: 'lateral-pump', group: 'lateral', size: 'DN100CF', name: 'Pump port to KF40 reducer', side: 'Right',
      ends: ['Right (pump) port’s DN100CF flange', 'Zero-length reducer with KF40 stub'], part: 'pumpPort', piece: 'Pump port', dn: 100, n: 16,
      pieces: [['lateral', 'Right (pump) port'], ['pumpPort', 'Pump port']], tags: ['S1', 'S9', 'photo'] }),

    portJoint({ id: 'port-laser', group: 'ports', size: 'DN40CF', name: 'Front top port to laser window', side: 'Front, on top',
      ends: ['Front top port’s DN40CF flange', 'Laser diagnostics window'], part: 'laser', piece: 'Laser diagnostics window', dn: 40, n: 6,
      pieces: [['diagPorts', 'Front top port'], ['laser', 'Laser diagnostics window']], tags: ['S9', 'photo'] }),
    portJoint({ id: 'port-probe', group: 'ports', size: 'DN40CF', name: 'Left top port to Langmuir probe', side: 'Left, on top',
      ends: ['Left top port’s DN40CF flange', 'Bellows linear feedthrough'], part: 'probe', piece: 'Langmuir probe (option)', dn: 40, n: 6,
      pieces: [['diagPorts', 'Left top port'], ['probe', 'Langmuir probe (option)']], option: true,
      note: 'The probe is an option, and its port is not published; the drawing puts it here (assumed).', tags: ['S9', 'assumed'] }),
    portJoint({ id: 'port-electrode-a', group: 'ports', size: 'DN40CF', name: 'Front bottom port to electrode A', side: 'Front, underneath',
      ends: ['Front bottom port’s DN40CF flange', 'HV feedthrough of electrode A'], part: 'electrode', piece: 'Electrode A (front)', dn: 40, n: 6,
      pieces: [['diagPorts', 'Front bottom port'], ['electrode', 'Electrode A (front)']], tags: ['S9', 'photo'] }),
    portJoint({ id: 'port-electrode-b', group: 'ports', size: 'DN40CF', name: 'Left bottom port to electrode B', side: 'Left, underneath',
      ends: ['Left bottom port’s DN40CF flange', 'HV feedthrough of electrode B'], part: 'electrode', piece: 'Electrode B (left)', dn: 40, n: 6,
      pieces: [['diagPorts', 'Left bottom port'], ['electrode', 'Electrode B (left)']], tags: ['S9', 'photo'] }),
    portJoint({ id: 'port-stack', group: 'ports', size: 'DN63CF', name: 'Back top port to stack reducer', side: 'Back, on top',
      ends: ['Back top gauge port’s DN63CF flange', 'DN63 to DN40 reducer flange'], part: 'stack', piece: 'Gauge and gas stack', dn: 63, n: 8,
      pieces: [['diagPorts', 'Back top gauge port (DN63)'], ['stack', 'Gauge and gas stack']], tags: ['S9', 'photo'] }),

    portJoint({ id: 'stack-cross', group: 'stack', size: 'DN40CF', name: 'Stack reducer to four-way cross', side: 'Back, on top',
      ends: ['DN63 to DN40 reducer’s DN40 face', 'Four-way cross, bottom arm'], part: 'stack', piece: 'Gauge and gas stack', dn: 40, n: 6, heads: 'the cross’s flange',
      pieces: [['stack', 'Gauge and gas stack']],
      kit: [
        item('gasket-40', 1, 'single-use', ['stack', 'Gauge and gas stack', '3 DN40 gaskets'], ['Outside diameter', 'Inside diameter', 'Thickness']),
        item('bolts-tapped', 6, 'fitted', ['stack', 'Gauge and gas stack', '6 bolts into the reducer'], TAPPED_ROWS),
      ],
      note: 'The bolts go into the reducer’s tapped holes: there are no nuts on this joint.', tags: ['S9', 'photo'] }),
    portJoint({ id: 'stack-blank', group: 'stack', size: 'DN40CF', name: 'Cross to blank flange', side: 'Back, on top',
      ends: ['Four-way cross, side arm', 'DN40 blank flange'], part: 'stack', piece: 'Gauge and gas stack', dn: 40, n: 6, gasket: '3 DN40 gaskets',
      bolts: '6 bolts on the blank', nuts: '6 nuts on the blank', pieces: [['stack', 'Gauge and gas stack']], tags: ['S9', 'photo'] }),
    portJoint({ id: 'stack-adaptor', group: 'stack', size: 'DN40CF', name: 'Cross to KF16 adaptor', side: 'Back, on top',
      ends: ['Four-way cross, top arm', 'DN40 to KF16 adaptor flange'], part: 'stack', piece: 'Gauge and gas stack', dn: 40, n: 6, gasket: '3 DN40 gaskets',
      bolts: '6 bolts on the adaptor', nuts: '6 nuts on the adaptor', pieces: [['stack', 'Gauge and gas stack']], tags: ['S9', 'photo'] }),
    portJoint({ id: 'stack-needle', group: 'stack', size: 'DN40CF', name: 'Cross to needle valve', side: 'Back, on top',
      ends: ['Four-way cross, side arm', 'Needle valve’s DN40 inlet flange'], part: 'needle', piece: 'Needle valve', dn: 40, n: 6,
      pieces: [['stack', 'Gauge and gas stack'], ['needle', 'Needle valve']], tags: ['S9', 'photo'] }),
    {
      id: 'stack-gauge', group: 'stack', kind: 'KF', size: 'KF16', name: 'KF16 adaptor to vacuum gauge', side: 'Back, on top',
      ends: ['DN40 to KF16 adaptor’s KF16 stub', 'Vacuum gauge’s KF16 flange'], show: ['gauge', 'Vacuum gauge'],
      pieces: [['stack', 'Gauge and gas stack'], ['gauge', 'Vacuum gauge']],
      kit: kfKit(16, ['gauge', 'Vacuum gauge', 'KF16 centring ring and O-ring'], ['gauge', 'Vacuum gauge', 'KF16 clamp']),
      tags: ['S6', 'S11', 'photo'],
    },

    {
      id: 'kf-pump-port', group: 'pumping', kind: 'KF', size: 'KF40', name: 'Pump port reducer to bellows hose', side: 'Right',
      ends: ['Reducer’s KF40 stub', 'Bellows hose’s KF40 end flange'], show: ['pumpPort', 'Pump port'],
      pieces: [['pumpPort', 'Pump port'], ['hose', 'Bellows hose']],
      kit: kfKit(40, ['pumpPort', 'Pump port', 'KF40 centring ring and O-ring'], ['pumpPort', 'Pump port', 'KF40 clamp with wing nut']),
      tags: ['S6', 'S11', 'photo'],
    },
    {
      id: 'kf-pump-inlet', group: 'pumping', kind: 'KF', size: 'KF40', name: 'Bellows hose to pump inlet', side: 'Under the table, on the shelf',
      ends: ['Bellows hose’s KF40 end flange', 'Pump’s KF40 inlet port'], show: ['pump', 'Rotary vane pump'],
      pieces: [['hose', 'Bellows hose'], ['pump', 'Rotary vane pump']],
      kit: kfKit(40, ['pump', 'Rotary vane pump', 'KF40 centring ring and O-ring'], ['pump', 'Rotary vane pump', 'KF40 clamp']),
      note: 'The pump’s inlet size is not published; the drawing gives it KF40 to match the hose (assumed).', tags: ['S6', 'S11', 'assumed'] },
  ];
  for (const j of JOINTS) { j.gaps = GAPS[j.kind]; delete j.part; delete j.piece; delete j.dn; delete j.n; delete j.gasket; delete j.bolts; delete j.nuts; }

  root.SPM1_JOINTS = { RELEASE, GROUPS, JOINTS };
})(typeof window !== 'undefined' ? window : globalThis);
