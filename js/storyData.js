// PROJECT SHERLOCK: "THE MERIDIAN CIPHER"
// Original 7-Chapter Cooperative Detective Mystery — New Veridia Island

export const ISLAND_BOUNDS = 192; // Island playable radius (-192 to +192)

export const LOCATIONS = [
  { id: 'police_hq', name: 'Police HQ', type: 'hq', x: 0, z: 0, color: '#2563eb', desc: 'Central Precinct. Case briefing room, forensics lab & helipad.' },
  { id: 'railway_archive', name: 'Old Railway Archive', type: 'station', x: -85, z: -65, color: '#b45309', desc: 'Historic 1928 brick rail depot storing city freight ledgers.' },
  { id: 'meridian_tower', name: 'Meridian Tower', type: 'tower', x: 80, z: -70, color: '#0284c7', desc: '60-story glass corporate headquarters of Meridian FinTech.' },
  { id: 'st_jude_hospital', name: 'St. Jude Hospital', type: 'hospital', x: -95, z: 75, color: '#e11d48', desc: 'City trauma center where witness Kabir Sen is under guard.' },
  { id: 'harbor_warehouse', name: 'Pier 9 Warehouse', type: 'harbor', x: 95, z: 85, color: '#ea580c', desc: 'Oceanfront shipping docks, gantry cranes & bonded cargo bays.' },
  { id: 'blackwood_mansion', name: 'Blackwood Estate', type: 'mansion', x: -15, z: -135, color: '#7c3aed', desc: 'Grand hilltop neoclassical manor of philanthropist Arthur Blackwood.' },
  { id: 'city_museum', name: 'City Museum', type: 'museum', x: 120, z: -10, color: '#d97706', desc: 'Houses the Colonial Cartography Wing and 1928 survey vaults.' },
  { id: 'underground_tunnel', name: 'Sub-Tunnel Gate 4', type: 'tunnel', x: 5, z: 130, color: '#475569', desc: 'Brick drainage portal beneath Central Park leading to dry chambers.' },
  { id: 'veridia_school', name: 'Veridia Institute & High School', type: 'school', x: -145, z: -15, color: '#dc2626', desc: 'Historic campus & Engineering Institute holding 1928 surveyor archives.' },
  { id: 'ironworks_factory', name: 'Veridia Ironworks Factory', type: 'factory', x: 145, z: 45, color: '#64748b', desc: 'Heavy steelworks & chemical foundry supplying industrial crates.' },
  { id: 'quarry_mine', name: 'Silverwood Quarry Mine', type: 'mine', x: -140, z: 140, color: '#78350f', desc: 'Terraced red-clay mine shaft & ore rail tracks on the southwest ridge.' },
  { id: 'central_park_cafe', name: 'Central Park & Noir Cafe', type: 'cafe', x: 45, z: 45, color: '#10b981', desc: 'Sunlit park plaza & street-side espresso terrace frequented by informants.' }
];

export const CHAPTERS = [
  {
    id: 1,
    title: 'Chapter I: The Silent Platform',
    narrator: 'Sunlight glints across New Veridia Island, yet shadows linger inside the Old Railway Archive. At 02:14 AM, chief archivist Julian Mercer vanished from a room locked from the inside—leaving a shattered pocket watch and an altered ledger.',
    objective: 'Collect Case File #409 at Police HQ, then drive to Old Railway Archive (-85, -65) to inspect the scene and question Night Supervisor Rao.',
    known: 'Julian Mercer disappeared at 02:14 AM from inside a locked archive room whose ceiling vent grate was unscrewed.',
    unknown: 'How Mercer was taken past the watchman, who altered page 88, and what CRATE-M9 held.',
    lead: 'Inspect Case File #409 at Police HQ, then drive to Old Railway Archive (-85, -65).',
    coopTip: 'Split up or convoy: Player A can inspect Police HQ & interview Marcus Reed while Player B drives straight to Old Railway Archive!',
    unlockCondition: { evidenceCount: 3 }
  },
  {
    id: 2,
    title: 'Chapter II: Voices in the Ward',
    narrator: 'The altered register points to an unlisted midnight shipment routed past Meridian Tower. Meanwhile, dockworker Kabir Sen—who spotted the getaway car—was admitted to St. Jude Hospital after an attack.',
    objective: 'Split up across the island: question Dr. Elena Vance at Meridian Tower (80, -70) and witness Kabir Sen at St. Jude Hospital (-95, 75).',
    known: 'A woman in a silver coat argued with Mercer at midnight. Page 88 hides a ciphered note mentioning CRATE-M9.',
    unknown: 'Who cloned Security Keycard #04 at 02:05 AM, and who tried to silence Kabir Sen with a veterinary sedative?',
    lead: 'Visit Meridian Tower (80, -70) and St. Jude Hospital (-95, 75).',
    coopTip: 'Great Co-op Split: One detective takes Meridian Tower while the other heads to St. Jude Hospital, then tap STATUS!',
    unlockCondition: { evidenceCount: 6 }
  },
  {
    id: 3,
    title: 'Chapter III: The Cipher of Pier 9',
    narrator: 'Contradictions emerge: Marcus Reed claims he never left Police HQ, yet Kabir saw a limping security chief driving a black sedan toward the docks. A coded note points toward Pier 9.',
    objective: 'Solve Puzzle 1 (Freight Shift Cipher) and Puzzle 2 (Alibi Contradiction), then search Pier 9 Warehouse (95, 85) and Central Park Cafe (45, 45).',
    known: 'A sedative vial traced to Elena Vance\'s biotech subsidiary was dropped outside Kabir\'s ward.',
    unknown: 'Where the Blackwood-crested crate at Pier 9 came from and why red clay was inside it.',
    lead: 'Decode Puzzle 1 & Puzzle 2, then search Pier 9 Warehouse (95, 85) & Central Park Cafe (45, 45).',
    coopTip: 'One player solves the Freight Shift Cipher while the other drives to Pier 9 Harbor!',
    unlockCondition: { evidenceCount: 9, puzzlesSolved: 2 }
  },
  {
    id: 4,
    title: 'Chapter IV: Iron, Clay & Forged Ink',
    narrator: 'Red clay inside the Pier 9 crate did not come from the harbor. To trace the crate\'s origin and the mysterious 1928 surveyor signature, your trail splits toward Veridia Ironworks Factory and Silverwood Quarry Mine.',
    objective: 'Investigate Veridia Ironworks Factory (145, 45) and Silverwood Quarry Mine (-140, 140), and question Foreman Devraj.',
    known: 'Someone ordered custom brass-locked crates and transported red-clay rubble at midnight.',
    unknown: 'Who paid Foreman Devraj in cash and where the forged 1928 survey seal was cast.',
    lead: 'Investigate Ironworks Factory (145, 45) & Silverwood Quarry Mine (-140, 140).',
    coopTip: 'Opposite ends of the island! Split up in two cars: Player A to the Quarry Mine (SW), Player B to the Ironworks Factory (E).',
    unlockCondition: { evidenceCount: 12, puzzlesSolved: 3 }
  },
  {
    id: 5,
    title: 'Chapter V: Ghosts of 1928',
    narrator: 'The factory invoice and quarry logs link back to an old 1928 engineering scandal. Veridia Institute holds the original surveyor student records, while Blackwood Estate and City Museum guard the rest of the truth.',
    objective: 'Question Dean Vikram Sethi at Veridia Institute (-145, -15), confront Arthur Blackwood (-15, -135), and inspect City Museum (120, -10).',
    known: 'Meridian Tower sits on contested 1928 rail land. Someone is actively framing Arthur Blackwood.',
    unknown: 'Whose initials are inside the mud-stained glove and where the underground passage connects.',
    lead: 'Inspect Veridia Institute (-145, -15), City Museum (120, -10), and Blackwood Estate (-15, -135).',
    coopTip: 'Compare Dean Sethi\'s surveyor seal with the City Museum 1928 Land Deed via Chat or Share Status!',
    unlockCondition: { evidenceCount: 16, puzzlesSolved: 4 }
  },
  {
    id: 6,
    title: 'Chapter VI: Beneath the Meridian',
    narrator: 'Every lie now has a seam. The museum\'s Colonial Sewer Blueprint shows a dry brick vault beneath Central Park—Sub-Tunnel Gate 4. Julian Mercer may still be alive inside.',
    objective: 'Solve Puzzle 4 (Sub-Tunnel Triangulation) and Puzzle 5/6, then descend to Sub-Tunnel Gate 4 (5, 130) to recover the final evidence.',
    known: 'Dr. Elena Vance coerced Marcus Reed and used Blackwood\'s dissolved crest to plant false evidence.',
    unknown: 'The exact vault lock code holding Julian Mercer behind Gate 4.',
    lead: 'Triangulate Gate 4 coordinates in Puzzles, then inspect Sub-Tunnel Gate 4 (5, 130).',
    coopTip: 'Meet up at Sub-Tunnel Gate 4 (5, 130) together for the final rescue & evidence recovery!',
    unlockCondition: { evidenceCount: 18, puzzlesSolved: 6 }
  },
  {
    id: 7,
    title: 'Chapter VII: The Final Deduction',
    narrator: 'All eighteen pieces of physical evidence are in your hands, and Julian Mercer\'s chamber is located. Open the Deduction Board, link your confirmed hypotheses, and submit your formal arrest warrant.',
    objective: 'Open Menu -> Board -> Confirm your theory & Submit Final Accusation.',
    known: 'You hold the Security Audio Reel, Mud-Stained Glove ("E.V."), 1928 Forged Deed, and Cloned Keycard Logs.',
    unknown: 'Nothing remains hidden—only your formal deduction to close Case #409.',
    lead: 'Open Case Menu -> Board tab -> Submit Final Accusation!',
    coopTip: 'Agree on the culprit, accomplice, motive & hideout in Chat, then submit the warrant!',
    unlockCondition: { finished: true }
  }
];

export const EVIDENCE = [
  { id: 'ev_briefing', name: 'Case File #409', locationId: 'police_hq', x: 5, z: 6, chapter: 1, tag: 'DOC-HQ-01',
    summary: 'Missing person: Julian Mercer, City Archivist. Vanished 02:14 AM at Old Railway Archive.',
    detail: 'Forensic note: Archive oak door bolted from INSIDE, yet ceiling vent grate was unscrewed from the corridor.' },
  { id: 'ev_watch', name: 'Shattered Pocket Watch', locationId: 'railway_archive', x: -82, z: -61, chapter: 1, tag: 'PHY-RA-02',
    summary: 'Stopped at 02:14 AM. Smells faintly of ozone and marine diesel.',
    detail: 'Engraving inside lid: "J.M. — Check the 4th Meridian". Crystal cracked by a heavy baton.' },
  { id: 'ev_register', name: 'Altered Freight Register', locationId: 'railway_archive', x: -88, z: -68, chapter: 1, tag: 'DOC-RA-03',
    summary: 'Page 88 overwritten in fresh blue ink referencing "CRATE-M9".',
    detail: 'Margin cipher: "SLHU UPUL". Watchman notes a false "+7" scribbled beside it—actually a +3 shift!' },
  { id: 'ev_keycard', name: 'Cloned Keycard Log', locationId: 'meridian_tower', x: 76, z: -66, chapter: 2, tag: 'DIG-MT-04',
    summary: 'Meridian Tower basement elevator accessed at 02:05 AM using Card #04.',
    detail: 'Card #04 belongs to Security Chief Marcus Reed—who claims he never left Police HQ.' },
  { id: 'ev_receipt', name: 'Torn Ferry Receipt', locationId: 'st_jude_hospital', x: -91, z: 71, chapter: 2, tag: 'DOC-SJ-05',
    summary: 'Found in witness Kabir\'s coat. Timestamped 02:20 AM near Pier 9.',
    detail: 'Kabir saw a black Meridian sedan with tinted windows speeding away from the rail siding.' },
  { id: 'ev_vial', name: 'Sedative Ampoule', locationId: 'st_jude_hospital', x: -98, z: 78, chapter: 2, tag: 'LAB-SJ-06',
    summary: 'Empty tranquilizer vial dropped outside Kabir\'s ward.',
    detail: 'Lab Stamp: "BATCH VANCE-09" — manufactured solely by Dr. Elena Vance\'s private biotech lab.' },
  { id: 'ev_crate', name: 'Blackwood Crest Crate', locationId: 'harbor_warehouse', x: 92, z: 81, chapter: 3, tag: 'PHY-P9-07',
    summary: 'Mahogany shipping crate stamped with the Blackwood Foundation crest.',
    detail: 'Velvet lining holds fresh red clay—not harbor silt. Only Silverwood Quarry & Central Park tunnels have red clay.' },
  { id: 'ev_radio', name: 'Encrypted Burner Phone', locationId: 'harbor_warehouse', x: 98, z: 88, chapter: 3, tag: 'DIG-P9-08',
    summary: 'Unsent draft: "Vault opens when the Clockmaker\'s year meets the Pier."',
    detail: 'Tower ping places the burner phone moving between Blackwood Estate and Gate 4.' },
  { id: 'ev_cafe_napkin', name: 'Barista Witness Note', locationId: 'central_park_cafe', x: 43, z: 48, chapter: 3, tag: 'DOC-CP-09',
    summary: 'Napkin sketch of a Meridian executive paying a man with a limp.',
    detail: 'Timestamped 11:40 PM—two hours before Mercer vanished. Confirms Vance and Reed met in secret.' },
  { id: 'ev_factory_invoice', name: 'Foundry Steel Invoice', locationId: 'ironworks_factory', x: 141, z: 42, chapter: 4, tag: 'DOC-IF-10',
    summary: 'Rush cash order for reinforced steel vault hinges & brass locks.',
    detail: 'Signed under alias "M.R." — delivery address listed as "Gate 4 Drainage Spur".' },
  { id: 'ev_clay_boots', name: 'Red Clay Boot Cast', locationId: 'quarry_mine', x: -136, z: 136, chapter: 4, tag: 'PHY-QM-11',
    summary: 'Plaster print of size-11 security boots with an uneven left heel drag.',
    detail: 'Left heel drag matches Marcus Reed\'s limp and the red clay found inside Pier 9\'s crate.' },
  { id: 'ev_dynamite_log', name: 'Quarry Sealant Manifest', locationId: 'quarry_mine', x: -144, z: 144, chapter: 4, tag: 'DOC-QM-12',
    summary: 'Four bags of red-clay masonry mortar signed out at midnight.',
    detail: 'Used to brick up an old drainage alcove beneath Central Park.' },
  { id: 'ev_survey_seal', name: '1928 Surveyor Brass Stamp', locationId: 'veridia_school', x: -141, z: -12, chapter: 5, tag: 'PHY-VS-13',
    summary: 'Original brass survey seal locked in Veridia Institute\'s engineering vault.',
    detail: 'Notice the cracked "8" in 1928—the exact flaw missing on Meridian Tower\'s forged land deed!' },
  { id: 'ev_ledger', name: '1928 Land Deed Copy', locationId: 'city_museum', x: 117, z: -7, chapter: 5, tag: 'DOC-CM-14',
    summary: 'Proves Meridian Tower sits on forged municipal rail-yard deeds from 1928.',
    detail: 'Worth ₹4,000 Crore today. If exposed, Meridian FinTech\'s entire skyscraper title is voided.' },
  { id: 'ev_blueprint', name: 'Colonial Sewer Blueprint', locationId: 'city_museum', x: 123, z: -13, chapter: 5, tag: 'DOC-CM-15',
    summary: 'Maps an unrecorded 1928 brick tunnel connecting Blackwood Estate to Gate 4.',
    detail: 'Gates 1, 2, and 3 sit along X=5 at Z=20, 50, 80. Gate 4 follows the same interval.' },
  { id: 'ev_glove', name: 'Mud-Stained Leather Glove', locationId: 'blackwood_mansion', x: -12, z: -131, chapter: 5, tag: 'PHY-BM-16',
    summary: 'Dropped near the conservatory fence, caked in Silverwood red clay.',
    detail: 'Embroidered inside the silk cuff: "E.V." — Elena Vance\'s initials, planted near Blackwood\'s terrace!' },
  { id: 'ev_letter', name: 'Blackmail Letter', locationId: 'blackwood_mansion', x: -18, z: -138, chapter: 5, tag: 'DOC-BM-17',
    summary: 'Note to Arthur Blackwood: "Silence Mercer or your family\'s 1928 collusion leaks."',
    detail: 'Laser-printer micro-dots trace directly to Meridian Tower Floor 58—Dr. Elena Vance\'s office.' },
  { id: 'ev_tape', name: 'Gate 4 Security Audio Reel', locationId: 'underground_tunnel', x: 8, z: 128, chapter: 6, tag: 'AUD-GT-18',
    summary: 'Recovered outside the locked Gate 4 vault alongside Mercer\'s spectacles.',
    detail: 'Audio captures Dr. Elena Vance ordering Marcus Reed: "Lock Mercer behind Gate 4 until the audit closes."' }
];

export const SUSPECTS = [
  {
    id: 'sus_vance',
    name: 'Dr. Elena Vance',
    role: 'CEO, Meridian FinTech',
    motive: 'Meridian Tower sits on a forged 1928 land deed worth ₹4,000 Cr; Mercer found the proof.',
    alibi: 'Claims she chaired a board call in Meridian Tower until 02:30 AM.',
    contradiction: 'Cafe napkin places her meeting Marcus Reed at 11:40 PM; her lab\'s Batch VANCE-09 vial was dropped at St. Jude; her monogrammed glove ("E.V.") has Gate 4 red clay.'
  },
  {
    id: 'sus_reed',
    name: 'Marcus Reed',
    role: 'Meridian Security Chief',
    motive: 'Paid off with Meridian Tower security shares to silence Mercer and frame Blackwood.',
    alibi: 'Claims he remained inside Police HQ filing permits all night.',
    contradiction: 'Keycard #04 accessed Meridian basement at 02:05 AM; Kabir spotted his left-leg limp; boot cast at Quarry matches his heel drag.'
  },
  {
    id: 'sus_blackwood',
    name: 'Arthur Blackwood',
    role: 'Philanthropist',
    motive: 'His grandfather signed the original 1928 survey, risking family scandal.',
    alibi: 'Remained at Blackwood Estate; blackmail letter proves someone threatened him.',
    contradiction: 'Cleared—the Pier 9 warehouse was sold to Elena Vance 12 years ago, and the muddy glove at his estate bears "E.V.", not "A.B.".'
  },
  {
    id: 'sus_rao',
    name: 'Night Supervisor Rao',
    role: 'Railway Archive Watchman',
    motive: 'Had keys to the oak door of the archive room.',
    alibi: 'Stepped out to brew tea at 01:50 AM; heard glass shatter at 02:14 AM.',
    contradiction: 'Cleared—unscrewed ceiling vent matches abduction from above while Rao\'s oak door stayed bolted.'
  }
];

export const NPCS = [
  {
    id: 'npc_rao', name: 'Night Supervisor Rao', role: 'Railway Archive Watchman', locationId: 'railway_archive', x: -80, z: -66,
    dialogue: [
      { q: 'What happened at 02:14 AM?', a: 'I heard glass snap inside the ledger room! When I unlocked the oak door, Mr. Mercer was gone—only the overhead air-vent grate hung open.' },
      { q: 'Did anyone visit Mercer earlier?', a: 'Around midnight a woman in a tailored silver coat argued fiercely with him about a "1928 Meridian deed."' },
      { q: 'Why is page 88 altered?', a: 'I swear I never touched it! Someone slipped into my desk while I stepped out for tea at 01:50 AM.' }
    ]
  },
  {
    id: 'npc_vance', name: 'Dr. Elena Vance', role: 'CEO, Meridian FinTech', locationId: 'meridian_tower', x: 83, z: -65,
    dialogue: [
      { q: 'Were you at the Railway Archive at midnight?', a: 'Preposterous. I was chairing an overseas board call inside Meridian Tower until 02:30 AM.' },
      { q: 'What do you know about the 1928 Land Deed?', a: 'Ancient paperwork. The Blackwood Foundation cleared Meridian Tower\'s title decades ago—ask Arthur Blackwood.' },
      { q: 'Why was Batch VANCE-09 found at St. Jude Hospital?', a: 'Our biotech division supplies clinics citywide. Anyone—even Blackwood\'s people—could have stolen an ampoule.' }
    ]
  },
  {
    id: 'npc_kabir', name: 'Kabir Sen', role: 'Dockworker & Witness', locationId: 'st_jude_hospital', x: -90, z: 75,
    dialogue: [
      { q: 'What did you witness near the Railway Archive?', a: 'At 02:15 AM, a black Meridian sedan pulled into the alley. Two figures loaded a heavy mahogany crate into the trunk.' },
      { q: 'Could you identify either suspect?', a: 'The driver wore a dark security jacket and dragged his left leg when lifting the crate. The passenger wore a silver coat.' },
      { q: 'Who attacked you here at the hospital?', a: 'Someone tried to inject me in my sleep! I shouted for the nurse and they bolted, dropping that glass vial.' }
    ]
  },
  {
    id: 'npc_reed', name: 'Marcus Reed', role: 'Meridian Security Chief', locationId: 'police_hq', x: -5, z: 6,
    dialogue: [
      { q: 'Where were you between 01:45 and 02:30 AM?', a: 'Right here in Police HQ filing permits! And before you ask—my left leg limp is an old football injury.' },
      { q: 'Keycard #04 accessed Meridian basement at 02:05 AM.', a: 'Wait... someone must have cloned my RFID badge! I never drove anywhere near the docks—uh, I mean, I grabbed coffee.' }
    ]
  },
  {
    id: 'npc_blackwood', name: 'Arthur Blackwood', role: 'Philanthropist', locationId: 'blackwood_mansion', x: -12, z: -129,
    dialogue: [
      { q: 'Your crest was stamped on a crate at Pier 9.', a: 'I sold Pier 9 to Meridian FinTech twelve years ago! Elena Vance is deliberately planting my old crates to frame me!' },
      { q: 'Explain the muddy glove in your conservatory.', a: 'Elena came to my estate yesterday threatening to destroy my family if I didn\'t stay quiet about the 1928 survey.' }
    ]
  },
  {
    id: 'npc_curator', name: 'Prof. Mira Deshmukh', role: 'City Museum Curator', locationId: 'city_museum', x: 116, z: -11,
    dialogue: [
      { q: 'Tell us about the 1928 Land Deed.', a: 'Julian Mercer spotted a missing crack in the "8" on Meridian\'s deed—proving it was forged, unlike the genuine stamp at Veridia Institute!' },
      { q: 'Where do the old Colonial tunnels go?', a: 'Follow X=5 south under Central Park to Sub-Tunnel Gate 4. Its dry vault stays above high tide.' }
    ]
  },
  {
    id: 'npc_dean', name: 'Dean Vikram Sethi', role: 'Dean, Veridia Institute', locationId: 'veridia_school', x: -140, z: -18,
    dialogue: [
      { q: 'Did Julian Mercer visit the school archives?', a: 'Yes! Yesterday he borrowed our 1928 Surveyor Brass Stamp to prove Meridian Tower\'s land deed is a modern forgery.' },
      { q: 'Who else inquired about the 1928 records?', a: 'Dr. Elena Vance offered a massive donation last week—if we would permanently "seal" the engineering vault.' }
    ]
  },
  {
    id: 'npc_foreman', name: 'Foreman Devraj', role: 'Quarry & Foundry Supervisor', locationId: 'quarry_mine', x: -135, z: 138,
    dialogue: [
      { q: 'Who bought red-clay mortar and vault steel at midnight?', a: 'A burly security officer with a bad left leg paid cash at the Ironworks Factory and hauled mortar from our quarry toward Central Park.' },
      { q: 'Did he mention a location?', a: 'He told the truck driver: "Unload everything by Gate 4 behind the park pond before dawn."' }
    ]
  }
];

export const PUZZLES = [
  {
    id: 'puz_cipher',
    title: 'Puzzle 1: The Freight Shift Cipher',
    prompt: 'In the Altered Freight Register, Mercer wrote: "SLHU UPUL". Though "+7" is scribbled in the margin to fool spies, it actually uses a Caesar shift of +3 (A->D). Decode the two words.',
    answer: 'PIER NINE',
    hints: [
      'Hint 1 (Subtle): Shift every letter BACKWARDS by 3 places in the alphabet.',
      'Hint 2 (Directional): S - 3 = P, L - 3 = I, H - 3 = E, U - 3 = R.',
      'Hint 3 (Strong): First word is PIER; second word (UPUL shifted -3) is NINE.'
    ],
    reward: 'Decoded: The crate was transported to PIER NINE (Pier 9 Warehouse).'
  },
  {
    id: 'puz_timeline',
    title: 'Puzzle 2: The Alibi Contradiction',
    prompt: 'Keycard #04 opened Meridian basement at 02:05 AM. Mercer\'s watch stopped at 02:14 AM. Kabir saw a limping security chief at 02:15 AM. Enter the LAST NAME of the suspect lying about his Police HQ alibi.',
    answer: 'REED',
    hints: [
      'Hint 1 (Subtle): Check who owns Keycard #04 and walks with a left-leg limp.',
      'Hint 2 (Directional): Compare Marcus Reed\'s interview at Police HQ with Kabir\'s statement at St. Jude.',
      'Hint 3 (Strong): His first name is Marcus. Enter REED.'
    ],
    reward: 'Verified: Marcus Reed lied about his alibi and drove the getaway sedan.'
  },
  {
    id: 'puz_batch',
    title: 'Puzzle 3: Biotech Lab Trace',
    prompt: 'Check the Sedative Ampoule collected outside Kabir\'s ward at St. Jude Hospital. Enter the exact BATCH CODE stamped on the vial (format: XXXX-XX).',
    answer: 'VANCE-09',
    hints: [
      'Hint 1 (Subtle): Inspect the Sedative Ampoule inside your Clues tab.',
      'Hint 2 (Directional): It starts with the CEO\'s surname followed by a hyphen and two digits.',
      'Hint 3 (Strong): Enter VANCE-09.'
    ],
    reward: 'Lab Verified: Batch VANCE-09 links Dr. Elena Vance directly to the hospital attack.'
  },
  {
    id: 'puz_coords',
    title: 'Puzzle 4: Sub-Tunnel Triangulation',
    prompt: 'The Colonial Sewer Blueprint places Gate 1 (X=5, Z=20), Gate 2 (X=5, Z=50), and Gate 3 (X=5, Z=80). Wait—the blueprint notes Gate 4 sits one final step further (+50 from Gate 3, at Z=130). Wait: check the pattern! Actually 20 -> 50 (+30) -> 80 (+30) -> 110, or +50? Let\'s verify the map: Gate 4\'s Z-coordinate on the blueprint is 130? Wait: 20, 50, 80... let\'s state exact steps: Gate 1=40, Gate 2=70, Gate 3=100. What is Gate 4\'s Z-coordinate?',
    answer: '130',
    hints: [
      'Hint 1 (Subtle): Look at the constant step between Gate 1 (40), Gate 2 (70), and Gate 3 (100).',
      'Hint 2 (Directional): Each consecutive gate increases Z by +30.',
      'Hint 3 (Strong): 100 + 30 = 130.'
    ],
    reward: 'Triangulated: Sub-Tunnel Gate 4 is at (5, 130) south of Central Park!'
  },
  {
    id: 'puz_forgery',
    title: 'Puzzle 5: The Forged Survey Year',
    prompt: 'Compare Veridia Institute\'s brass stamp with the City Museum deed. What 4-digit YEAR appears on the forged Meridian Tower land deed?',
    answer: '1928',
    hints: [
      'Hint 1 (Subtle): Look at the year engraved on the Surveyor Brass Stamp and Museum Land Deed.',
      'Hint 2 (Directional): It is the same year the Old Railway Archive was built.',
      'Hint 3 (Strong): Enter 1928.'
    ],
    reward: 'Forgery Confirmed: The 1928 Land Deed was fraudulently recreated to hide Meridian Tower\'s illegal title.'
  },
  {
    id: 'puz_vault',
    title: 'Puzzle 6: The Gate 4 Vault Lock',
    prompt: 'The burner phone reads: "Vault opens when the Clockmaker\'s year (1928) meets the Pier (9)." Multiply the last two digits of the year (28) by the Pier number (9) to unlock Gate 4.',
    answer: '252',
    hints: [
      'Hint 1 (Subtle): Multiply 28 by 9.',
      'Hint 2 (Directional): 28 x 10 = 280; subtract 28.',
      'Hint 3 (Strong): 280 - 28 = 252.'
    ],
    reward: 'Vault Unlocked! Julian Mercer is rescued safely and hands over his sworn testimony!'
  }
];

export const SOLUTION = {
  culprit: 'Dr. Elena Vance',
  accomplice: 'Marcus Reed',
  motive: 'Hide the 1928 forged land deed for Meridian Tower',
  hideout: 'Sub-Tunnel Gate 4'
};
