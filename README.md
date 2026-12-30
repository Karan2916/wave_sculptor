# WaveSculptor

WaveSculptor is a browser-based audio filtering playground. Load a WAV file to
view its waveform, apply a sixth-order low-pass filter, and play the original
or filtered audio. Audio decoding, filtering, and playback use the browser's
Web Audio APIs; files are not uploaded to a backend.

## Run locally

Requirements: Node.js and npm.

From the repository root:

```bash
npm install
npm run dev
```

Open `http://localhost:9002`, select a WAV file, and use **Apply 6th-Order
Filter** to create the filtered waveform. The development server's port is
configured in `package.json`.

Create and run a production build with:

```bash
npm run build
npm run start
```

The app requires a browser with Web Audio API support. Only WAV files are
accepted by the current upload interface.
