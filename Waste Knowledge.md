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
