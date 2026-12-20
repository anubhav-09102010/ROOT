# ROOT

ROOT helps you track supplies, set usable leftovers aside, and learn how to sort waste. Open the [live sample workspace](https://root-ds8b.onrender.com/?demo=1) to try the current app with example stock. Open [your own workspace](https://root-ds8b.onrender.com/) to start with your inventory. The two workspaces use separate browser storage.

## Quick start

1. In the sample workspace, ask “Do we have any Dove soap?” ROOT should find three units.
2. Ask “How can I reuse a clean plastic ice cream tub?” and then “Save it for reuse.” Confirm the move and check **Usable leftover** in Inventory.
3. Ask “What arrived from Amazon today?” ROOT should find the example delivery of two Classmate notebooks.
4. Choose **Talk to Root** to try the workflow by voice. Wait for the listening prompt between questions, then say “Stop listening” to finish.

Run `npm start` with Node.js 22 and open `http://127.0.0.1:8787/?demo=1` to use the sample workspace locally. Run `npm test` for the inventory, conversation, waste guidance, and hosted API regression suites. No package installation or API key is needed for either command. Render’s free service can [take time to start after inactivity](https://render.com/docs/free#spinning-down-on-idle). The local server avoids that wait.

For offline text chat, inventory, and recycling lessons, extract the package and open `index.html` in a stable folder. Use `index.html?demo=1` for the sample workspace, or launch the local Node server and open the demo URL above. Camera access, QR decoding, and file watching depend on browser capabilities. Unfamiliar barcode lookups use the Node server and an internet connection. Live hosted chat and ROOT voice also need a configured Groq key and available provider quota.

Browser storage belongs to the profile and origin you use. In file mode, keep the app at a stable location. Change places using the header button. Each place has its own records and category corrections. Known QR labels and delivery duplicate checks are shared across places within each workspace.

## Permissions and local data

- **Voice** requests microphone access when you start a voice session. Your browser’s speech service may process audio. ROOT sends reply text to Groq to produce hosted voice playback. Say “Stop listening” to release the microphone.
- **QR scanning** requests camera access when you choose **Start camera**. QR images and frames are decoded in your browser. Online product lookups send the barcode digits to Open Food Facts through ROOT.
- **Saved data** includes inventory, catalogues, filing corrections, and conversation history if you enable it. Use **Remove** for an inventory unit, **Clear catalogue** for the current place’s bulk catalogue, and **Learning log** to manage corrections and optional history. Clearing site storage in your browser removes stored data for both workspaces on that origin. Export any catalogue you want to keep first.
- **Waste guidance** uses the linked sources and asks you to check local acceptance. Material type and condition can change the appropriate route. [Waste Knowledge](Waste%20Knowledge.md) lists the references.

## Natural conversation

Open the sample workspace and type your own words or select **Talk to Root**. Try the following ten turns in sequence. A fresh sample workspace includes two orange juices bought yesterday and three Pepsi units bought today.

1. Hi.
2. Do we have anything to drink?
3. Which one did I buy yesterday?
4. I finished one.
5. Yes.
6. How many now?
7. Do we have soap?
8. Just Dove.
9. How do you know?
10. Thanks.

Try “Actually, make it two” before approval or “Undo that” after marking an item used. Undo applies to the most recent conversational usage or reuse stage change for five minutes while the same records remain available. A pending edit needs an explicit confirmation within one minute. New chat clears the conversation context and visible messages. Saved stock and optional history are separate. Change history settings under Learning log. Context is scoped to the current place and resets after five minutes of inactivity.

The lightweight language engine retrieves similar example requests with word and word-pair weights. It uses deterministic commands for edits, filters current records and uses the existing waste guide. It has limited coverage outside these tasks. Browser voice may need network access. Use Interrupt during playback to start listening again. This build does not listen continuously over its own voice.

Run `node conversation-tests.cjs --no-report` to repeat the 50 scenarios in isolated simulated sessions. Browser microphone recognition and voice output quality also need a live trial.

## Catalogue and learning

Open **Bulk catalogue** in the sample workspace and import `sample-catalogue.csv`. It contains 90 sample products across bathrooms, gardens, garages, malls, cafés, and restaurants. Use **Export CSV** to save the results. To try automatic filing, first make a few categories for the sample workspace. Open **Learning log** to inspect category feedback.

Try putting Tools in both Gardening and Garage, then classify a trowel and a spanner. Try Coffee, Takeaway and Equipment in Café with coffee beans, a coffee cup and a coffee grinder. Any category can have custom examples. Familiar product phrases provide extra context. The classifier cannot infer every personal naming scheme.

### Learning log

Review suggestions or select a different destination. Exact choices are remembered locally. ROOT looks at products needing help, with unfiled products first and frequent ones prioritised. If a method for a category has at least four distinct reviewed examples and fewer than half agree, that method starts asking for review. Further feedback can restore automatic filing. Past judgments are kept separately from product vocabulary. Blank labels, model guesses and repeated memory lookups do not count as successful predictions. Reviews can be selective, so agreement is not overall accuracy.

Preferences and feedback are separate for each place. Conversation history is optional and off by default. It stores the last 30 exchanges locally for review. It does not retrain a language model. The app keeps up to 600 recent category reviews per place. Memory controls can change or forget learned labels and clear the history. Existing manual record assignments, material corrections and category definitions are separate. The browser may remove site data. The app does not crawl websites, self-train in the background or require any paid API.

### Bulk catalogue

Use Bulk catalogue to import CSV or JSON. The file sample-catalogue.csv contains the example rows. For personal use, first create your own matching sections and categories. Include name and optionally sku, brand, quantity and section. A section, when supplied, limits classification to an existing section with the same name. Leave it blank for matches across all categories in this place. Quantity defaults to one if omitted. Keep the same unit for quantities that will be added. Each row is counted separately. This is a product catalogue, separate from manual inventory, Amazon purchases and their quantities.

The limit is 100,000 rows or 20 MB, whichever comes first. The browser keeps one catalogue per place in IndexedDB where supported. If storage fails, export before leaving. Importing a new file replaces that place’s catalogue after confirmation. Export includes all rows, predictions, reasons and match strength. Keep the original file as a backup. The export is not a full backup of learned preferences or personal inventory.

Run node test.cjs for deterministic tests. Add --bench to generate a 100,000-row synthetic CSV in memory from the 90 known domain examples with distinct model numbers. It tests the parser and matching load, not market-wide accuracy or live rendering performance. The test harness simulates the page and local storage. Real browser quotas, IndexedDB persistence, voice permissions, camera input and real-world data require device-level verification.

## Your categories

Each place starts without inventory categories. Open Categories and type a section name such as Kitchen, then enter Beverage, Freeze items, Snacks in the categories field. Create them together. A single category can also have example products. These are optional and especially useful for personal names. For example, you could call a category Morning essentials and give it examples such as coffee, oats and tea.

You can also type "Create section Kitchen with Beverage, Freeze items, Snacks". Try "Add two orange juices", "Add one frozen pizza" or "Add one packet of chips". Confirm the suggested categories. Say "Show items in Kitchen" or "Show items in Snacks" to check available stock. To specify a destination, try "Add one cookie to Snacks". When two categories have the same name, use the full path, such as "Kitchen > Snacks".

For manual entry, type in Add to see a live suggestion. Choose New category while adding a product to create a category without losing the name or quantity. In Inventory you can filter by section, category or Unfiled. Use an item's category selector to teach ROOT your preferred destination. Editing a category keeps its ID, so explicit assignments and lessons follow its new name. Removing a category keeps every product and reevaluates matches for the remaining categories. An unused section disappears with its last category.

ROOT compares category names with the product, familiar word associations, example phrases and previous choices in the selected place. It never adds a category on its own. Unclear matches prompt a question in chat or stay unfiled for later review. Existing inventory and new QR or order entries use the same matching rules. This local matcher has limited vocabulary. Personal names may need examples or corrections. It uses no paid API.

## Free browser mode

Choose Talk to Root once and allow microphone access. Try Chrome or Edge if the embedded browser cannot start recognition. Browser and operating system support varies. Speech recognition can depend on online services, and audio may go to the browser provider. Root keeps the conversation in page memory. Saved records and learned categories persist in local storage.

1. Say “Create place Demo”. Then “Add three Dove soaps” and “Yes”.
2. Ask “Do we have soaps in stock?” Then “Mark one Dove soap as used” and “Yes”. Ask again.
3. Say “I finished an ice cream tub. What should I do?” Then “It is plastic”, “Yes”, “Save it for reuse”, and “Yes” when prompted.
4. Say “Open inventory”, then “Close”. Try “How does recycling work?”, “Quiz me”, “Repeat that” and “Stop listening”.

This English assistant uses local intent rules, material guidance and inventory queries. It listens again after each spoken answer. Choose Interrupt to skip playback. Browser privacy prompts, selecting files and some complex edits still need clicks. Recognition pauses after silence, leaving the page or an error. The speech transcript can be wrong. Check the confirmation before approving an action.

## Material and handling checks

Open the main app for your own inventory or the sample workspace for example units. They use separate storage keys. Reload the same URL in the same browser profile to see previous entries. Clearing browser data removes local records. Keep using the original location if it already holds your stock.

- Try “Classify a plastic tube” to inspect a prediction without saving anything.
- Type “Add two bottles”. Reply “Glass”, then “yes”. ROOT stores two glass units. The next plain bottle still needs its own material.
- Try “Add one Nimbo token”. Reply “Metal”, then “yes”. Ask “Classify a large Nimbo token”. Switch places and compare the result.
- For a batch, say “Add two notebooks and one steel bottle”. Check the categories before you confirm. Type “cancel” to discard the request.
- Use “Add waste cardboard box” or “Add leftover cotton cloth” to save directly to those stages.
- For a form, select Add, enter product and quantity, review the suggested destination, then select Save to inventory. The camera and file import tools remain available.
- In Inventory, choose Check material to see uncertain products. Expand Handling to correct the material type. A correction for a named item applies to matching items in that place, including existing stock. Forget correction returns those records to automatic classification. Generic items and mixed assemblies can be labelled one unit at a time.

### How the local model works

ROOT builds a weighted nearest-example index from hand-labelled product examples when the page opens. It normalises Unicode, handles common plurals and compares single words and adjacent word pairs. Inverse document frequency gives uncommon matches more weight. Duplicate examples are removed, conflicting labels are rejected, and examples are retrieved through a word index. The category explanation is shown with the inventory entry.

Safety checks run first. Weak matches, competing material signals and packaging without a clear material can go to Needs review. ROOT saves a category with each inventory record. An explicit user correction is an additional local example, never an automatic label inferred from an earlier guess. Corrections can apply to the same name with small variations such as size. ROOT does not train a language model or send examples to a service. The category engine and typed inventory work without a network or API key.

Categories describe inventory. They do not establish whether an item is safe to reuse, accepted by a particular collector or suitable for recycling. Check the material, condition and local guidance before acting. Product names are an imperfect signal and a wrong guess is possible. The labelled examples are project examples, not an official product database.

### Evaluation

Run `npm test` from this folder. The inventory suite includes 31 personal filing examples and 60 material classification regressions, plus confirmations, place isolation, failed writes, simulated voice, QR payloads and synthetic delivery records. Some examples were used when refining the rules. These tests do not estimate classification accuracy on real purchases.

## Evidence and tests

Expand Learn how recycling works for the source collection, including India’s national sorting guidance, global reports, a podcast and a documentary. Local collection rules can differ. The material guide is curated, has limited examples and is not a newly trained model. Run `node test.cjs` from this folder to exercise the simulated speech lifecycle, example conversations, inventory and import logic. Live microphone recognition, real delivery emails and camera hardware require separate device testing.

## Amazon India delivery feed

Open index.html, choose Scan and expand Amazon India. Try the demo first. It adds two glass jars and a towel. The cancelled laptop stays out. Filter Inventory by “Sample delivery” to find the demo items. Use scan on the sample QR in this folder to test adding a sample Dove soap.

## Flipkart delivery import

Open **Add → Import from other shopping apps** and choose **Flipkart**. Enter a delivered order item by hand or select **Choose CSV or JSON**. Review the rows and the inventory place before choosing **Confirm import**. To import several items at once, use a CSV with these columns or a JSON array of objects with the same fields.

```csv
orderId,name,quantity,status,deliveryDate
EXAMPLE-001,Cotton cleaning cloth,2,Delivered,2026-12-18
```

Use **Delivered**, **Returned**, or **Cancelled** for status. The optional dates use YYYY-MM-DD. For changes to an existing order, supply the same order reference and product name with the cumulative quantity for that status. For example, submitting a returned total of 1 twice records one return. Cancelled rows leave inventory alone, and ROOT only automatically returns linked units that are still in stock. The order reference distinguishes imports within the selected retailer. Use a stable alias if you prefer to redact it. For actual delivery dates, ask ROOT “What arrived from Flipkart today?” using the dates entered in the import.

This importer accepts order details you provide. Copy details from an order page or invoice into the form or template, and use a confirmed delivery status from the order itself. Inventory stores the product details and a derived duplicate key. The import does not require a shopping password or mailbox access.

## Local files

Use Import for a one-off file, or Watch file for a selected local or synced file in a compatible browser. Keep the tab open. A browser may pause checks in the background. Watching ends on reload. Inventory stays in this browser profile at this location. The sample CSV uses the required columns. Optional columns include brand, purchaseDate and deliveryDate. Use YYYY-MM-DD dates. The email connector does not infer purchase dates. ROOT distinguishes the date entered from the transaction date. A JSON array of the same fields works too. Quantities must be integers from 1 to 100.

### Delivery quantities and returns

In **Add → Amazon India**, import a CSV or JSON file with `orderId`, `name`, `quantity` and `status`. Use the same order ID and product name in updates. Give the cumulative quantity for each status. For example, a `Delivered` total changing from 2 to 3 adds one unit. A separate `Returned` total of 1 marks one linked in-stock unit **Returned to retailer**. Repeating either total leaves inventory unchanged.

Only linked in-stock units can be returned automatically. ROOT keeps used units, removed units and older imports intact. Lower delivery totals or a return that exceeds the available linked units prompt a manual check. Cancelled and refunded rows do not change stock. The sample button uses a separate duplicate check.

The optional Gmail connector exports delivery notices only. Use an explicit return row in a CSV or JSON feed to record a return. Newly processed orders deduplicate between a standard Amazon order number and the connector’s hashed ID when the product name matches. Keep the original feed format for older imports because they may lack the link between those IDs.

## Optional private Gmail connector

This experimental connector reads delivery notices in Gmail. It does not sign in to Amazon or access your shopping session. Skip setup if you prefer file imports. Never give Root an account password. Google asks for read access to your mailbox, which is broader than the query. Drive access is scoped to files used by this script. The resulting private file includes names, counts, delivery status and hashed order IDs. Keep it private.

1. In your own account create a private project at https://script.google.com/ and paste the contents of AmazonIndia.gs into Code.gs.
2. In Project Settings show the appsscript.json manifest and replace its contents with the included appsscript.json. Save. If using a custom Google Cloud project, enable Gmail and Drive APIs there.
3. Review the code and permissions before running syncRootDeliveries. Only proceed if you accept those permissions. Inspect ROOT-Amazon-India.json in My Drive before using it. Compare against actual purchases. An empty list means no supported delivery was found.
4. For ongoing updates add a time-driven trigger for syncRootDeliveries, for example once daily. Use a local copy synced by Google Drive for desktop with Watch file. Without desktop sync, download and import the updated JSON when needed.
5. To stop both sides, choose **Stop watching** in ROOT and run `pauseRootDeliverySync` in Apps Script. Once the pause completes, scheduled calls exit before reading Gmail or updating the Drive feed. Run `resumeRootDeliverySync` to enable future updates again. To remove ongoing access entirely, delete the time-driven trigger and revoke the script's access in your Google account. Manage the private feed separately.

## Coverage and limitations

The script considers up to 100 recent matching emails from the last 30 days. It checks Amazon.in sender and DKIM header patterns, an English Delivered subject, a single order number and a plainly labelled product or a quoted title. It skips many ambiguous messages, HTML-only notices and truncated titles. Missing quantities default to one. Sender checks are heuristics, not proof of purchase. Only synthetic examples have been tested. The feed is a rolling view. Missing rows do not change previously saved stock. For split shipments with separate quantities, review the totals and use the cumulative quantity in a file.

The QR reader uses browser detection when available. Otherwise it asks before downloading jsQR 1.4.0 from jsDelivr into a sandboxed frame. Labels with a JSON name and optional size work directly. You can also match unknown labels to products already in your inventory.

### Product code lookup

Open **Add → Look up a product code** and enter the digits under a barcode, including any leading zeros. For a QR with an unfamiliar GTIN, choose **Look up online** after scanning. Compare the preview with the physical package, then choose **Confirm and add one** or **Wrong match**. The confirmation adds one unit to the active place and selected inventory stage.

Online lookup uses the ROOT Node server (`npm start` and open `http://127.0.0.1:8787` locally). It needs no API key. ROOT requests one read-only record by GTIN and sends only the digits to [Open Food Facts](https://openfoodfacts.github.io/openfoodfacts-server/api/). The catalogue is community-maintained under the [Open Database License](https://world.openfoodfacts.org/terms-of-use). It covers packaged foods, including products sold in India, with gaps for regional brands and non-food items. ROOT does not download or redistribute a copy of the catalogue. If the code has no match or the connection is unavailable, use the existing product-name form to enter the item directly.

The optional browser speech engine and QR fallback may need a network. The experimental local WebRTC relay stays inactive unless you separately configure an OpenAI API key. The public server disables that relay.

## Hosted conversation

Run `node voice-server.cjs` with Node.js 22 or newer and open `http://127.0.0.1:8787/`. To enable hosted replies, set `GROQ_API_KEY` in the server environment to a Groq Free Plan key before starting. The UI shows when open-ended chat is enabled. In that mode, eligible chat messages and up to three recent hosted exchanges are sent to Groq. ROOT handles recognisable inventory requests, confirmations and curated waste guidance locally. Each browser origin has its own locally saved inventory.

For a judging link, deploy the same command on a Node host that provides public HTTPS. Set `ROOT_PUBLIC_ORIGIN` to the HTTPS origin shown to judges and put `GROQ_API_KEY` in the host's secret settings. The server listens on the host's `PORT` and disables the local WebRTC relay in public mode. Use the Groq Free Plan and check the model limits for the account. ROOT also caps requests per server process at eight per minute and 80 per rolling day. Open-ended questions fall back to local chat if no key is set or the provider times out, errors or reaches its quota.

Run `node hosted-chat-tests.cjs` for the mocked provider and HTTP route checks, and `node test.cjs` for the chat, voice and inventory regressions.
