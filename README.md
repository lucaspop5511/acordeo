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
