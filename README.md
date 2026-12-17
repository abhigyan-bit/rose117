# Rose117

A 3D rose made from 22,186 "I love you" phrases in 117 languages.

## Run on macOS or Windows

### 1. Install Node.js

Install Node.js LTS (version 20 or newer) from https://nodejs.org/.

### 2. Download the project

Click **Code → Download ZIP** on GitHub and extract it, or clone it:

```bash
git clone https://github.com/abhigyan-bit/rose117.git
cd rose117
```

### 3. Install dependencies

Open Terminal (macOS) or PowerShell (Windows) in the project folder:

```bash
npm install
```

### 4. Run the website

```bash
npm run dev
```

Open the local URL shown in the terminal (usually http://localhost:5173).

### 5. Build for production

```bash
npm run build
```

The production files are created in the `dist` folder.

## Optional: export video or still images

The `npm run render` and `npm run stills` commands additionally require Google Chrome (or Chromium) and FFmpeg installed and available on your computer.

If the browser is not detected automatically, set `CHROME_PATH` to its executable path.

**macOS (zsh):**
```bash
export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
npm run render
```

**Windows PowerShell:**
```powershell
$env:CHROME_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
npm run render
```

The website itself does not require Chrome automation or FFmpeg; those are only needed for video/still export.
