# acordeo — React
Mobile-first Romanian ChordPro library.
## Local development
npm install
npm run dev
## Build and Vercel
npm run build. Vercel: Vite framework, output dist.
## Adding songs on GitHub Mobile
Create a folder in songs/ with the song ID; add a default.txt file with:
```
{ Titlu; Subtitlu; C; }
INTRO
C - Dm - Am/C - G/B
VERSE
[C]Text [Dm9]text
TRANSPOSE +2
CHORUS
[C]Text
VIDEO: https://www.youtube.com/watch?v=...
```
Add the song entry to songs/catalog.json (copy an existing entry). For another arrangement, add a new .txt file with { Arrangement; Key } and a corresponding entry under arrangements. Optional composer and year can be added to the JSON. Videos are read from VIDEO: lines. The catalog contains examples, not the user's 500-song library.
List data is localStorage; exported full links encode snapshots and are portable between devices, no database. Short IDs are local. 

## Deployment
Use a private GitHub repository named acordeo. Import it into Vercel and select Vite. Build command: npm run build; output directory: dist. The repo contains vercel.json with these settings. Every production-branch commit can trigger deployment. Keep source and lyrics rights in mind before making the website public. 
PDF export is generated in the browser using jsPDF and DejaVu Sans (license in assets). Individual downloads reflect the selected arrangement, transposition, chord display mode, color and font size; list downloads use the Clasic arrangement when available, otherwise the first arrangement, in original keys.

## Planning Center import

Open the deployment at /#import. The example runs without credentials. For a live connection, configure these sensitive server variables in Vercel for the trusted deployment and redeploy. Never prefix them with VITE_ or put them in the repository.

- PCO_APP_ID and PCO_SECRET come from a personal access token at https://api.planningcenteronline.com/oauth/applications for a user with Services song access. The importer sends GET requests only. The token itself inherits the user's permissions.
- ACORDEO_IMPORT_KEY is a separate random password (at least 32 characters). Enter only this password in Acordeo. Anyone with it can read the song library and publish approved arrangements on production. Use a password manager and rotate it to revoke access.

Search or filter the library, select a song, and review an arrangement. The importer preserves inline ChordPro and converts chord rows above lyrics using their character positions (8-column tab stops). Check converted rows against the original and adjust the editable text if needed. Other editor text can be corrected manually before export. Empty charts and attachments are skipped. Check the key, original text and preview, especially custom directives. Title matches require choosing an existing song or confirming a different one. On production, use “Aprobă și publică” to publish the reviewed arrangement. The optional JSON download is a private backup.

Connect a private Vercel Blob store with BLOB_READ_WRITE_TOKEN. The live catalog combines the Git songs with approved entries at acordeo/approved-v1.json. The production API validates the selected Services arrangement, checks duplicates and uses conditional writes. Preview and demo cannot publish via the API. Only approve content you may share publicly. The importer confirms each write by reading the public catalog and links to /#arr=ID. Never apply the JSON backup to Git for a song already published via Blob.

For offline imports only, run `node apply-import.mjs /path/to/acordeo-10-20.json` at the repository root with Node 22 or later. This checks the current catalog again, creates one text chart and updates songs/catalog.json. Review songs/ before committing. Only publish material you have permission to share. No automatic uploads or overwrites. Run `node --test *.test.mjs` and `npm run build` to check changes.

## Editing published songs

Open /#import and use the import key with “Editează cântări publicate”. Select a song and arrangement. Titles belong to the whole song. Video URLs and ChordPro text belong to one arrangement. Save updates the existing entry in Blob or overlays its repository version with the same file identifier. A revision check prevents stale edits. A stored override takes priority over future changes to that repository chart. Clearing either optional field removes it. No changes are sent to Planning Center.
