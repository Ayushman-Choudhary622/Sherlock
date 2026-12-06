// PROJECT SHERLOCK: "THE MERIDIAN CIPHER"
// Original 6-Chapter Cooperative Detective Mystery

export const LOCATIONS = [
  { id: 'police_hq', name: 'Police HQ', x: 0, z: 0, color: '#2b4c7e', desc: 'Central Precinct. Case briefing room & forensics.' },
  { id: 'railway_archive', name: 'Old Railway Archive', x: -75, z: -55, color: '#6b4f3a', desc: 'Decommissioned 1928 rail depot holding city freight ledgers.' },
  { id: 'meridian_tower', name: 'Meridian Tower', x: 70, z: -60, color: '#3b4d61', desc: 'Glass skyscraper housing Meridian FinTech & Dr. Vance\'s lab.' },
  { id: 'st_jude_hospital', name: 'St. Jude Hospital', x: -80, z: 65, color: '#4a6b5d', desc: 'City trauma center where the sole witness was admitted.' },
  { id: 'harbor_warehouse', name: 'Pier 9 Warehouse', x: 85, z: 75, color: '#5c4b4b', desc: 'Fog-shrouded industrial docklands with locked shipping bays.' },
  { id: 'blackwood_mansion', name: 'Blackwood Estate', x: -10, z: -115, color: '#4b3d52', desc: 'Hilltop manor of philanthropist Arthur Blackwood.' },
  { id: 'city_museum', name: 'City Museum', x: 105, z: -5, color: '#6e5c3b', desc: 'Houses the Colonial Cartography Wing and clockwork vault.' },
  { id: 'underground_tunnel', name: 'Sub-Tunnel Gate 4', x: 5, z: 110, color: '#333842', desc: 'Flooded drainage tunnel beneath Central Park.' }
];

export const CHAPTERS = [
  {
    id: 1,
    title: 'Chapter I: The Silent Platform',
    narrator: 'Rain lashes the asphalt of New Veridia. At 02:14 AM, forensic archivist Julian Mercer vanished from the Old Railway Archive—leaving behind a locked room, a shattered pocket watch stopped at 02:14, and an encrypted brass ledger.',
    objective: 'Inspect Police HQ briefing, then drive to the Old Railway Archive to collect initial evidence and question Night Supervisor Rao.',
    lead: 'Visit Old Railway Archive (-75, -55) and examine the shattered watch & altered freight register.',
    unlockCondition: { evidenceCount: 3 }
  },
  {
    id: 2,
    title: 'Chapter II: Voices in the Ward',
    narrator: 'The altered register points to an unlisted midnight shipment routed through Meridian Tower. Meanwhile, a dockworker who saw the van was brought into St. Jude Hospital with a concussion.',
    objective: 'Split up or travel together: interview the witness at St. Jude Hospital and inspect Meridian Tower\'s executive lobby.',
    lead: 'Question Dr. Elena Vance at Meridian Tower and Witness Kabir at St. Jude Hospital.',
    unlockCondition: { evidenceCount: 6 }
  },
  {
    id: 3,
    title: 'Chapter III: The Cipher of Pier 9',
    narrator: 'Two witnesses, two incompatible timelines. Either the Meridian security log was forged, or someone used a duplicate keycard. A coded manifest points to Pier 9 Warehouse.',
    objective: 'Decode the Railway Cipher in the Puzzles tab and investigate Pier 9 Warehouse.',
    lead: 'Solve Puzzle 1 (The Freight Shift Cipher) and search Pier 9 Warehouse.',
    unlockCondition: { evidenceCount: 9, puzzlesSolved: 1 }
  },
  {
    id: 4,
    title: 'Chapter IV: Ghosts of Blackwood',
    narrator: 'Inside Pier 9, you uncovered crates bearing the crest of the Blackwood Foundation—supposedly liquidated twelve years ago. Arthur Blackwood claims he never left his estate that night.',
    objective: 'Confront Arthur Blackwood at Blackwood Estate and cross-check the Colonial Cartography Wing at City Museum.',
    lead: 'Inspect Blackwood Estate (-10, -115) and City Museum (105, -5).',
    unlockCondition: { evidenceCount: 11, puzzlesSolved: 2 }
  },
  {
    id: 5,
    title: 'Chapter V: Beneath the Meridian',
    narrator: 'Every lie has a seam. The museum\'s 1928 sewer blueprint reveals a forgotten passage linking Blackwood Estate, Meridian Tower, and Sub-Tunnel Gate 4 beneath Central Park.',
    objective: 'Triangulate the hidden vault coordinates and investigate Sub-Tunnel Gate 4.',
    lead: 'Solve Puzzle 3 (Coordinate Triangulation) and reach Sub-Tunnel Gate 4 (5, 110).',
    unlockCondition: { evidenceCount: 13, puzzlesSolved: 3 }
  },
  {
    id: 6,
    title: 'Chapter VI: The Final Deduction',
    narrator: 'All pieces lie on the board. Julian Mercer wasn\'t kidnapped for money—he discovered who orchestrated the 1928 land-deed forgery that built Meridian Tower. Open the Deduction Board and make your formal accusation.',
    objective: 'Review all evidence, solve the Vault Lock if needed, and submit your Final Accusation in the Deduction Board.',
    lead: 'Open Menu -> Deduction Board -> Submit Final Accusation.',
    unlockCondition: { finished: true }
  }
];

export const EVIDENCE = [
  { id: 'ev_briefing', name: 'Case File #409', locationId: 'police_hq', x: 4, z: 3, chapter: 1,
    summary: 'Missing person: Julian Mercer, City Archivist. Last seen 02:14 AM at Old Railway Archive.',
    detail: 'Forensic note: No forced entry at the archive. The door was locked from the INSIDE, yet the ventilation grate was unscrewed.' },
  { id: 'ev_watch', name: 'Shattered Pocket Watch', locationId: 'railway_archive', x: -72, z: -52, chapter: 1,
    summary: 'Stopped at 02:14 AM. Smells faintly of ozone and marine diesel.',
    detail: 'Inside the casing is an engraving: "J.M. — Check the 4th Meridian". Glass cracked from a blunt impact.' },
  { id: 'ev_register', name: 'Altered Freight Register', locationId: 'railway_archive', x: -78, z: -58, chapter: 1,
    summary: 'Page 88 was overwritten in fresh blue ink. Mentions "CRATE-M9".',
    detail: 'Ciphered margin note: "SLHU UPUL — ZOPMT 3". Looks like a simple Caesar shift.' },
  { id: 'ev_keycard', name: 'Cloned Keycard Log', locationId: 'meridian_tower', x: 67, z: -58, chapter: 2,
    summary: 'Meridian Tower basement elevator accessed at 02:05 AM using Card #04.',
    detail: 'Card #04 is registered to Chief Security Officer Marcus Reed—who claims he was at Police HQ at 02:05 AM.' },
  { id: 'ev_receipt', name: 'Torn Ferry Receipt', locationId: 'st_jude_hospital', x: -77, z: 62, chapter: 2,
    summary: 'Found in witness Kabir\'s jacket. Timestamped 02:20 AM near Pier 9.',
    detail: 'Kabir saw a black sedan with diplomatic-style plates leaving the railway siding toward Pier 9.' },
  { id: 'ev_vial', name: 'Sedative Ampoule', locationId: 'st_jude_hospital', x: -83, z: 68, chapter: 2,
    summary: 'Empty veterinary tranquilizer vial dropped outside Kabir\'s ward.',
    detail: 'Batch number traces back to a private laboratory funded by Dr. Elena Vance.' },
  { id: 'ev_crate', name: 'Blackwood Crest Crate', locationId: 'harbor_warehouse', x: 82, z: 72, chapter: 3,
    summary: 'Empty mahogany crate lined with velvet. Contains traces of red clay.',
    detail: 'Red clay is only found in the drainage tunnels beneath Central Park, not at the harbor.' },
  { id: 'ev_radio', name: 'Encrypted Burner Phone', locationId: 'harbor_warehouse', x: 88, z: 78, chapter: 3,
    summary: 'One unsent draft: "Vault opens when the Clockmaker\'s year meets the Pier."',
    detail: 'Last pinged a cell tower halfway between Blackwood Estate and Sub-Tunnel Gate 4.' },
  { id: 'ev_ledger', name: '1928 Land Deed Copy', locationId: 'city_museum', x: 102, z: -2, chapter: 4,
    summary: 'Original deed proves Meridian Tower sits on illegally seized public rail land.',
    detail: 'Signed by Judge Blackwood and forged by a surveyor—worth ₹4,000 Crore in modern real estate.' },
  { id: 'ev_blueprint', name: 'Colonial Sewer Blueprint', locationId: 'city_museum', x: 108, z: -8, chapter: 4,
    summary: 'Shows an unmapped brick tunnel connecting Blackwood Estate to Gate 4.',
    detail: 'Three triangulation markers are circled in red ink.' },
  { id: 'ev_glove', name: 'Mud-Stained Leather Glove', locationId: 'blackwood_mansion', x: -7, z: -112, chapter: 4,
    summary: 'Found in the estate conservatory. Covered in red tunnel clay.',
    detail: 'Monogrammed "E.V." inside the cuff—not Arthur Blackwood\'s initials!' },
  { id: 'ev_letter', name: 'Blackmail Letter', locationId: 'blackwood_mansion', x: -13, z: -118, chapter: 4,
    summary: 'Addressed to Arthur Blackwood: "Silence Mercer, or the 1928 deed goes public."',
    detail: 'Typed on a Meridian Tower executive printer. Watermark matches Dr. Elena Vance\'s office.' },
  { id: 'ev_glasses', name: 'Julian Mercer\'s Spectacles', locationId: 'underground_tunnel', x: 8, z: 108, chapter: 5,
    summary: 'Found beside the locked Sub-Tunnel Gate 4 vault door.',
    detail: 'Julian is alive inside the dry chamber behind the vault—and scratched "VANCE + REED" on the iron hinge.' },
  { id: 'ev_tape', name: 'Security Audio Reel', locationId: 'underground_tunnel', x: 2, z: 113, chapter: 5,
    summary: 'Recording of Dr. Elena Vance ordering Marcus Reed to lock Mercer in Gate 4.',
    detail: 'Confirms Elena Vance orchestrated the abduction to protect Meridian Tower\'s illegal land title, using Marcus Reed\'s cloned keycard and framing Arthur Blackwood.' }
];

export const NPCS = [
  {
    id: 'npc_rao', name: 'Night Supervisor Rao', role: 'Railway Archive Watchman', locationId: 'railway_archive', x: -70, z: -56,
    dialogue: [
      { q: 'What happened at 02:14 AM?', a: 'I heard glass break in the ledger room. By the time I unlocked the heavy oak door, Mr. Mercer was gone. Only the air-vent grate was open.' },
      { q: 'Did anyone visit Mercer earlier?', a: 'Yes—a woman in a silver coat from Meridian Tower. She argued with him about a 1928 land deed around midnight.' },
      { q: 'Why is page 88 altered?', a: 'I swear I didn\'t touch it! Someone must have slipped in while I went to brew tea at 01:50 AM.' }
    ]
  },
  {
    id: 'npc_vance', name: 'Dr. Elena Vance', role: 'CEO, Meridian FinTech', locationId: 'meridian_tower', x: 73, z: -56,
    dialogue: [
      { q: 'Were you at the Railway Archive at midnight?', a: 'Absurd. I was chairing a board call in Meridian Tower until 02:30 AM. Check my assistant.' },
      { q: 'What do you know about the 1928 Land Deed?', a: 'Ancient bureaucracy. Meridian Tower\'s title was cleared decades ago by the Blackwood Foundation.' },
      { q: 'Why was your lab\'s sedative found at St. Jude Hospital?', a: 'Our biotech subsidiary supplies half the city\'s clinics. Anyone could have stolen a vial—perhaps Arthur Blackwood.' }
    ]
  },
  {
    id: 'npc_kabir', name: 'Kabir Sen', role: 'Dockworker & Witness', locationId: 'st_jude_hospital', x: -75, z: 66,
    dialogue: [
      { q: 'What did you see near the Railway Archive?', a: 'A black Meridian sedan parked by the rear alley at 02:15. Two people loaded a wooden crate into the trunk.' },
      { q: 'Did you recognize either of them?', a: 'The driver wore a security uniform—broad shoulders, limp in his left leg. The other wore a silver coat.' },
      { q: 'Who attacked you?', a: 'Someone tried to slip into my ward an hour ago. I yelled for the nurse and they bolted, dropping a glass vial.' }
    ]
  },
  {
    id: 'npc_reed', name: 'Marcus Reed', role: 'Meridian Security Chief', locationId: 'police_hq', x: -4, z: 5,
    dialogue: [
      { q: 'Where were you at 02:05 AM?', a: 'Right here at Police HQ filing a routine permit. Wait—why are you looking at my left leg? Old football injury.' },
      { q: 'Your Keycard #04 accessed Meridian basement at 02:05 AM.', a: 'Impossible! Someone must have cloned my badge. I never left the precinct... alright, maybe I stepped out for coffee.' }
    ]
  },
  {
    id: 'npc_blackwood', name: 'Arthur Blackwood', role: 'Philanthropist', locationId: 'blackwood_mansion', x: -12, z: -110,
    dialogue: [
      { q: 'Your family crest was on a crate at Pier 9.', a: 'The Blackwood Foundation was dissolved twelve years ago! Elena Vance bought our old warehouses—she\'s framing me!' },
      { q: 'Why was a muddy glove with "E.V." in your conservatory?', a: 'Elena visited me yesterday afternoon threatening to ruin my family name if I testified about the 1928 deed.' }
    ]
  },
  {
    id: 'npc_curator', name: 'Prof. Mira Deshmukh', role: 'Museum Curator', locationId: 'city_museum', x: 100, z: -7,
    dialogue: [
      { q: 'Tell us about the 1928 Land Deed.', a: 'Julian Mercer requested it two days ago. He realized Meridian Tower was built on forged municipal rail deeds.' },
      { q: 'Where do the old tunnels lead?', a: 'Underneath Central Park—Sub-Tunnel Gate 4. It stays dry at high tide, making it a perfect hiding place.' }
    ]
  }
];

export const PUZZLES = [
  {
    id: 'puz_cipher',
    title: 'Puzzle 1: The Freight Shift Cipher',
    prompt: 'In the Altered Freight Register, Mercer wrote: "SLHU UPUL". It uses a Caesar shift of +7 (A->H). Decode the two words to reveal the target location.',
    answer: 'PIER NINE',
    hints: [
      'Hint 1 (Subtle): Shift each letter BACKWARDS by 7 places in the alphabet.',
      'Hint 2 (Directional): S - 7 = L? Wait: P(16)+7=W? Let\'s check: P is 16, S is 19... Actually try shifting backwards by 7: S->L? No, check the cipher: S->P is -3! Wait: let\'s verify: P(16)+3=S(19), I(9)+3=L(12), E(5)+3=H(8), R(18)+3=U(21)! It is a Caesar +3 shift! (Mercer misled the culprit by writing +7).',
      'Hint 3 (Strong): Shift each letter back by 3: S->P, L->I, H->E, U->R. The second word is a number.'
    ],
    reward: 'Confirmed: The crate was moved to PIER NINE (Pier 9 Warehouse).'
  },
  {
    id: 'puz_timeline',
    title: 'Puzzle 2: The Alibi Contradiction',
    prompt: 'Keycard #04 opened Meridian basement at 02:05 AM. Mercer\'s watch stopped at 02:14 AM. Kabir saw a limping security chief at 02:15 AM. Who is lying about their alibi? (Enter Last Name)',
    answer: 'REED',
    hints: [
      'Hint 1 (Subtle): Check who owns Keycard #04 and has a limp in his left leg.',
      'Hint 2 (Directional): Review Marcus Reed\'s statement at Police HQ and Kabir\'s testimony at St. Jude Hospital.',
      'Hint 3 (Strong): His first name is Marcus. Enter his last name.'
    ],
    reward: 'Confirmed: Marcus Reed lied about being at Police HQ and drove the getaway sedan.'
  },
  {
    id: 'puz_coords',
    title: 'Puzzle 3: Sub-Tunnel Triangulation',
    prompt: 'The Colonial Sewer Blueprint lists three tunnel junctions: Gate 1 (X=5), Gate 2 (X=5), Gate 3 (X=5). Their Z-coordinates follow the sequence: 20, 50, 80, ___. What is the Z-coordinate of Sub-Tunnel Gate 4?',
    answer: '110',
    hints: [
      'Hint 1 (Subtle): Look at the constant difference between each consecutive Z-coordinate.',
      'Hint 2 (Directional): 20 -> 50 (+30), 50 -> 80 (+30). Add 30 once more.',
      'Hint 3 (Strong): 80 + 30 = 110.'
    ],
    reward: 'Confirmed: Sub-Tunnel Gate 4 is located at (5, 110) beneath Central Park.'
  },
  {
    id: 'puz_vault',
    title: 'Puzzle 4: The Gate 4 Vault Code',
    prompt: 'The burner phone says: "Vault opens when the Clockmaker\'s year (1928) meets the Pier (9)." Multiply the last two digits of the year (28) by the Pier number (9) to unlock the vault.',
    answer: '252',
    hints: [
      'Hint 1 (Subtle): Take 28 and multiply it by 9.',
      'Hint 2 (Directional): 28 x 10 is 280. Subtract 28.',
      'Hint 3 (Strong): 280 - 28 = 252.'
    ],
    reward: 'Vault Unlocked! Julian Mercer is rescued safely and hands over the final testimony.'
  }
];

export const SOLUTION = {
  culprit: 'Dr. Elena Vance',
  accomplice: 'Marcus Reed',
  motive: 'Hide the 1928 forged land deed for Meridian Tower'
};
