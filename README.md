# ROOT
Waste Management ai

### Product code lookup

Open **Add → Look up a product code** and enter the digits under a barcode, including any leading zeros. For a QR with an unfamiliar GTIN, choose **Look up online** after scanning. Compare the preview with the physical package, then choose **Confirm and add one** or **Wrong match**. The confirmation adds one unit to the active place and selected inventory stage.

Online lookup uses the ROOT Node server (`npm start` and open `http://127.0.0.1:8787` locally). It needs no API key. ROOT requests one read-only record by GTIN and sends only the digits to [Open Food Facts](https://openfoodfacts.github.io/openfoodfacts-server/api/). The catalogue is community-maintained under the [Open Database License](https://world.openfoodfacts.org/terms-of-use). It covers packaged foods, including products sold in India, with gaps for regional brands and non-food items. ROOT does not download or redistribute a copy of the catalogue. If the code has no match or the connection is unavailable, use the existing product-name form to enter the item directly.
