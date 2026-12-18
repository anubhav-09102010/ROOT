# Waste knowledge

## Phase 1 · Identify and sort

ROOT uses reviewed guidance for household sorting. It asks about material and condition when a bin request is ambiguous and remembers the item for the next answer. It checks special handling before ordinary sorting, distinguishes food residue from clean packaging, and treats bonded materials and detachable parts separately.

India’s four-stream rules apply to the Indian household examples. A dry-waste classification does not establish that a collector recycles that material or accepts that shape. ROOT directs users to their local authority or collector for that decision.

## Sources

- For India’s requirements, use the [2026 Solid Waste Management Rules](https://swm.cpcb.gov.in/images/solid-waste-management-rules-2026.pdf#page=84) and the [CPCB portal](https://swmp.cpcb.gov.in/en).
- For material preparation and common sorting exceptions, use the [US EPA recycling questions](https://www.epa.gov/recycle/frequent-questions-recycling). Use local collection guidance for collection decisions.
- For background on sorting technology and packaging design, read or listen to the [Ellen MacArthur Foundation’s sorting episode](https://www.ellenmacarthurfoundation.org/podcasts/ep-196-holygrail-see-it-sort-it-scale-it) and [The Guardian’s reporting on mixed packaging](https://www.theguardian.com/sustainable-business/2014/nov/18/online-shopping-holidays-packaging-waste-recycling).

## Verification

Run `node test.cjs` from the repository root. The sorting cases cover incomplete descriptions, clean materials, food residue, bonded layers, removable lids, broken glass, batteries, sanitary waste and food scraps. They also verify that a stock request still works after an unfinished sorting question.

The guidance is kept in editable rules with source links. The tests use original synthetic examples. Reference articles are linked for reading, with technical claims paraphrased and fiction reserved for storytelling.

## Phase 2 · Explain how to dispose of an item

Disposal replies provide a preparation step, a handover or verification route, and a source. The new cases cover the four Indian household streams, common dry materials, bonded packaging, textiles, separately collected batteries and electronics, and how to ask about a separate construction-debris route.

- Use the [Solid Waste Management Rules, 2026](https://swm.cpcb.gov.in/images/solid-waste-management-rules-2026.pdf#page=84) for segregation and handover. The local body determines collection schedules and authorised collectors.
- Use the [CPCB e-waste FAQ](https://eprewaste.cpcb.gov.in/assets/PDF/faqewaste.pdf#page=2) for registered e-waste routes and the [Battery Waste Management Rules](https://eprbattery.cpcb.gov.in/upload/adminDoc/Battery-WasteManagementRules-2022.pdf#page=30) for separate battery collection.
- Use the [US EPA recycling questions](https://www.epa.gov/recycle/frequent-questions-recycling) for material preparation. ROOT refers users to the applicable local authority for acceptance and handover.

The disposal tests verify preparation instructions, source links, and confirmation of local acceptance. The answer can direct a user to a municipal corporation, ward sanitation office, or gram panchayat. ROOT does not look up live facility locations or schedules.

## Phase 3 · Recognise waste requiring special care

Special-care guidance takes priority when a disposal question also names ordinary packaging. ROOT recognises common misspellings of battery, paint, and laptop. It distinguishes loose batteries from devices with installed batteries, points damaged batteries to manufacturer instructions, and holds unknown contents for review. Follow-up requests to reuse the item retain its special-care context. Ordinary art supplies and inventory categories are covered by regression tests.

- The [official definition of household special-care waste](https://swm.cpcb.gov.in/images/solid-waste-management-rules-2026.pdf#page=82) names discarded paint containers, pesticides, specific lamps, expired medicines, broken mercury thermometers, batteries, and used sharps.
- The [CPCB e-waste guidance](https://eprewaste.cpcb.gov.in/assets/PDF/faqewaste.pdf#page=2) and [Battery Waste Management Rules](https://eprbattery.cpcb.gov.in/upload/adminDoc/Battery-WasteManagementRules-2022.pdf#page=30) cover separate device and battery collection routes.
- The US EPA guidance on [damaged batteries](https://www.epa.gov/recycle/used-household-batteries) and [household hazardous waste](https://www.epa.gov/hw/household-hazardous-waste-hhw) supports handling precautions. Follow the relevant local authority or manufacturer for handover.

Run `node test.cjs` for source, recognition, mixed-material, and unsafe-reuse checks. The examples use synthetic chat messages and records.

## Phase 4 · Suggest and save practical reuse

ROOT suggests desk and workshop uses for clean, intact food jars, clean dry cardboard boxes, and clean, intact rigid plastic tubs. Say “another idea” to see a different suggestion. Say “save it for reuse” and confirm the material and condition to save it as a usable leftover.

ROOT moves a matching purchase or waste record instead of creating a second record. It checks for an existing leftover in the active place when preparing the confirmation and again before writing. If several distinct candidates match, choose the intended item in Inventory. Unsafe or damaged items stay out of the reuse workflow.

The regression cases cover repeated saves for all three items, a record added while confirmation is pending, a damaged tub, and moving existing records from stock or waste.

## Phase 5 · Prevent waste before a purchase

Ask “Should I buy drawer dividers for my craft drawer?” or “Do we need to buy menu signs for our café counter?” ROOT checks stock and saved leftovers in the active place first. It describes why a suggested alternative might fit and gives the user a practical fit check. It excludes unsuitable leftover records and avoids offering craft scraps for food contact. For food packaging, see [FSSAI’s requirements](https://fssai.gov.in/upload/uploadfiles/files/Compendium_Packaging_Labelling_Regulations_28_01_2022.pdf#page=2).

The tests cover craft and café scenarios, direct food contact, exact quantities, unsafe or unavailable records, and place isolation.

## Recycling learning library

Open **Recycling learning library** inside ROOT to read five short lessons with dated source notes. Each lesson includes an expandable follow-up. The lessons cover waste volumes, prevention, what happens after collection, checking local disposal rules in India, and home composting.

Choose **Download offline lessons** to save a standalone HTML file. Its lesson text and follow-ups are built in. Source pages, reports, and media open online. The chat prompts use the same local lesson data.

Core references include the [World Bank What a Waste report](https://www.worldbank.org/en/publication/what-a-waste), [India’s Solid Waste Management Rules](https://swm.cpcb.gov.in/images/solid-waste-management-rules-2026.pdf#page=84), and the US EPA’s [waste prevention](https://www.epa.gov/climate-change/what-you-can-do-about-climate-change-waste), [recycling system](https://www.epa.gov/circulareconomy/us-recycling-system), and [home composting](https://www.epa.gov/recycle/composting-home) guides.

## Interactive recycling quizzes

Say or type **Quiz me**, or use the button in the learning library. Each round has three questions drawn from nine written prompts on sorting, safe reuse, disposal and composting. Choose an answer by clicking its button, saying its number, or typing its text. Each answer gets an explanation and a source link. The score counts correct first attempts. A practice retry does not change the score, and a skipped question counts as unanswered. New rounds move through the question bank before cycling back.

## Practical evaluation

Run `node waste-knowledge-tests.cjs` with Node.js from the repository root. It runs 1,000 scenario cases in five sets of 200. The cases progress from everyday sorting to follow-up questions, reuse and purchasing decisions, applied lessons, and quiz scoring followed by a real disposal question. The test bank combines practical case templates with phrasing, quantity, inventory and answer variations.

To check the served release, pass a saved copy of its HTML as the first argument. The runner executes the app’s chat rules with synthetic inventory. It checks the offline lesson document without opening external source links or calling the hosted chat provider.

## Conversational waste coaching

On a hosted installation, open-ended waste questions and eligible follow-ups go to the same conversational model for both typing and speech. For example, ask about fabric offcuts and plywood together, then add that the plywood pieces are palm-sized. ROOT passes recent hosted turns so the next reply can adapt to the new constraint. Stock, confirmed changes, quizzes, and specific safety or disposal guidance use the app’s local rules. If the provider is unavailable, ROOT displays the saved reply and a status message.

The browser handles speech input and playback. ROOT keeps the microphone permission for the active session. If the selected voice fails, it retries playback with an alternate or default voice. If playback still fails, it resumes listening so the user can continue by speaking.

### ROOT voice

On the hosted site, the default **ROOT voice** uses one consistent synthetic English voice through Groq Orpheus. The server keeps the API key private. Speech mode asks for shorter, conversational answers, and the player groups longer replies around sentence boundaries. Voice settings still allow a browser voice. Quota or playback errors fall back to browser speech and preserve the active microphone session.

The voice persona uses an existing synthetic voice with ROOT’s own delivery guidance and original examples of clear spoken English. The app has no separately trained vocal model or literature corpus.

### Hands-free inventory commands

Say **“voice commands”** for examples. **“Filter to leftovers”**, **“search inventory for soap”**, and **“filter by category Studio Paper”** apply the same filters as the inventory controls. **“Clear inventory filters”** resets the view. **“File notebook under Studio Paper”** asks for confirmation before saving a category correction. **“Save a glass jar for reuse”** uses the same confirmed workflow as the reuse suggestions.

**“Scan a QR code”** opens the scanner and starts the camera workflow. Your browser may ask you to allow camera access. **“Open delivery import”** opens the import controls for choosing a local CSV or JSON file. **“Review imported deliveries”** filters the inventory to saved Amazon India imports in the active place.
