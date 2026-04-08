# Audio Segment Labeler

A browser-based audio annotation tool for labeling segments of audio files with category tags — built for AI training data pipelines.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript) ![License](https://img.shields.io/badge/license-MIT-green)

## Overview

Audio Segment Labeler lets annotators visually select time regions on a waveform and assign semantic labels. The output JSON is ready for speech/audio model training pipelines.

## Features

- **Interactive waveform** — click and drag to create labeled segments
- **5 label categories** — Speech, Music, Noise, Silence, Laughter (fully customizable)
- **Visual region overlay** — color-coded segments rendered on the waveform
- **Playhead simulation** — visual playback indicator across the timeline
- **Annotation table** — list view with start, end, duration per segment
- **JSON export** — download structured annotation data for model training
- **Coverage stats** — tracks total labeled duration and % coverage

## Export Format

```json
[
  {
    "id": 1,
    "file": "demo.wav",
    "start": 2.45,
    "end": 8.12,
    "duration": 5.67,
    "label": "Speech",
    "annotated_at": "2025-04-08T10:00:00.000Z"
  }
]
```

## Tech Stack

- **React 18** with **TypeScript**
- **HTML5 Canvas** for waveform rendering
- **CSS** custom design system (no UI library)

## Getting Started

```bash
git clone https://github.com/Amankumarsingh23/audio-segment-labeler
cd audio-segment-labeler
npm install
npm start
```

## Use Cases

- Speech/audio model training data preparation
- Podcast segmentation and indexing
- Multi-modal AI dataset annotation
- Audio quality review pipelines

## License

MIT
