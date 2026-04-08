import React, { useState, useRef, useEffect, useCallback } from 'react';
import './App.css';

const TOTAL_DURATION = 30;

const LABELS = [
  { name: 'Speech',   color: '#185FA5', bg: '#E6F1FB', text: '#0C447C' },
  { name: 'Music',    color: '#1D9E75', bg: '#E1F5EE', text: '#085041' },
  { name: 'Noise',    color: '#BA7517', bg: '#FAEEDA', text: '#633806' },
  { name: 'Silence',  color: '#888780', bg: '#F1EFE8', text: '#444441' },
  { name: 'Laughter', color: '#D4537E', bg: '#FBEAF0', text: '#4B1528' },
];

interface Label { name: string; color: string; bg: string; text: string; }

interface Segment {
  id: number;
  file: string;
  start: number;
  end: number;
  label: Label;
  annotated_at: string;
}

let _id = 1;

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const waveformRef = useRef<HTMLDivElement>(null);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [activeLabel, setActiveLabel] = useState<Label>(LABELS[0]);
  const [selecting, setSelecting] = useState(false);
  const [selStart, setSelStart] = useState(0);
  const [selEnd, setSelEnd] = useState(0);
  const [playTime, setPlayTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const playRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const drawWaveform = useCallback(() => {
    const canvas = canvasRef.current;
    const container = waveformRef.current;
    if (!canvas || !container) return;
    canvas.width = container.offsetWidth * 2;
    canvas.height = 160;
    canvas.style.width = container.offsetWidth + 'px';
    canvas.style.height = '80px';
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(136,135,128,0.5)';
    ctx.lineWidth = 1.5;
    const rng = (s: number) => { const x = Math.sin(s) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i < 180; i++) {
      const x = (i / 180) * W;
      const amp = (0.2 + rng(i * 7.3 + 1) * 0.5 + rng(i * 2.1) * 0.3) * (H / 2);
      ctx.beginPath();
      ctx.moveTo(x, H / 2 - amp);
      ctx.lineTo(x, H / 2 + amp);
      ctx.stroke();
    }
  }, []);

  useEffect(() => {
    drawWaveform();
    window.addEventListener('resize', drawWaveform);
    return () => window.removeEventListener('resize', drawWaveform);
  }, [drawWaveform]);

  const pxToTime = (px: number) => {
    const w = waveformRef.current?.offsetWidth || 1;
    return Math.max(0, Math.min(TOTAL_DURATION, (px / w) * TOTAL_DURATION));
  };

  const timeToPct = (t: number) => `${(t / TOTAL_DURATION * 100).toFixed(2)}%`;
  const fmtTime = (t: number) => `${t.toFixed(2)}s`;

  const handleMouseDown = (e: React.MouseEvent) => {
    const rect = waveformRef.current!.getBoundingClientRect();
    const t = pxToTime(e.clientX - rect.left);
    setSelStart(t); setSelEnd(t); setSelecting(true);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!selecting) return;
    const rect = waveformRef.current!.getBoundingClientRect();
    setSelEnd(pxToTime(e.clientX - rect.left));
  };

  const handleMouseUp = () => {
    if (!selecting) return;
    setSelecting(false);
    const a = Math.min(selStart, selEnd), b = Math.max(selStart, selEnd);
    if (b - a < 0.3) return;
    setSegments(prev => [...prev, {
      id: _id++, file: 'demo.wav', start: a, end: b,
      label: activeLabel, annotated_at: new Date().toISOString()
    }]);
  };

  const togglePlay = () => {
    if (playing) {
      clearInterval(playRef.current!);
      setPlaying(false);
    } else {
      setPlaying(true);
      playRef.current = setInterval(() => {
        setPlayTime(t => {
          if (t >= TOTAL_DURATION) { clearInterval(playRef.current!); setPlaying(false); return 0; }
          return t + 0.1;
        });
      }, 100);
    }
  };

  const exportData = segments.map(s => ({
    id: s.id, file: s.file,
    start: parseFloat(s.start.toFixed(3)),
    end: parseFloat(s.end.toFixed(3)),
    duration: parseFloat((s.end - s.start).toFixed(3)),
    label: s.label.name, annotated_at: s.annotated_at
  }));

  const downloadJSON = () => {
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'audio_annotations.json'; a.click();
    URL.revokeObjectURL(url);
  };

  const selA = Math.min(selStart, selEnd), selB = Math.max(selStart, selEnd);
  const totalLabeled = segments.reduce((acc, s) => acc + (s.end - s.start), 0);

  return (
    <div className="app">
      <header className="topbar">
        <div className="logo">Audio <span className="accent">Labeler</span></div>
        <div className="topbar-actions">
          <button className="btn" onClick={() => setSegments([])}>Clear all</button>
          <button className="btn btn-primary" onClick={downloadJSON}>Export JSON</button>
        </div>
      </header>

      <div className="stats-row">
        {[
          { val: segments.length, lbl: 'Segments' },
          { val: totalLabeled.toFixed(1) + 's', lbl: 'Total labeled' },
          { val: Math.round((totalLabeled / TOTAL_DURATION) * 100) + '%', lbl: 'Coverage' },
          { val: 'demo.wav', lbl: 'File' },
        ].map((s, i) => (
          <div key={i} className="stat-card">
            <div className="stat-val">{s.val}</div>
            <div className="stat-lbl">{s.lbl}</div>
          </div>
        ))}
      </div>

      <div className="waveform-card">
        <div className="waveform-header">
          <span className="section-label">Waveform — drag to create a segment</span>
          <div className="playback-controls">
            <button className="btn-play" onClick={togglePlay}>{playing ? '⏸' : '▶'}</button>
            <span className="time-display">{playTime.toFixed(2)} / {TOTAL_DURATION.toFixed(2)}</span>
          </div>
        </div>
        <div
          ref={waveformRef}
          className="waveform-container"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <canvas ref={canvasRef} className="waveform-canvas" />
          {segments.map(s => (
            <div key={s.id} className="region" style={{
              left: timeToPct(s.start), width: timeToPct(s.end - s.start),
              background: s.label.color, borderColor: s.label.color
            }}>
              <span className="region-label" style={{ color: s.label.bg }}>{s.label.name}</span>
            </div>
          ))}
          {selecting && selB - selA > 0.2 && (
            <div className="selection-ghost" style={{ left: timeToPct(selA), width: timeToPct(selB - selA) }} />
          )}
          <div className="playhead" style={{ left: timeToPct(playTime) }} />
        </div>
        <div className="timeline">
          {[0, 5, 10, 15, 20, 25, 30].map(t => <span key={t}>{t}s</span>)}
        </div>
      </div>

      <div className="label-toolbar">
        {LABELS.map(l => (
          <button
            key={l.name}
            className={`label-btn ${activeLabel.name === l.name ? 'active' : ''}`}
            style={{
              borderColor: l.color,
              color: activeLabel.name === l.name ? 'white' : l.color,
              background: activeLabel.name === l.name ? l.color : 'transparent',
            }}
            onClick={() => setActiveLabel(l)}
          >{l.name}</button>
        ))}
      </div>
      <p className="hint">Select a label above, then drag on the waveform to annotate.</p>

      {segments.length > 0 && (
        <div className="labels-table">
          <div className="table-header">
            <span>#</span><span>Start</span><span>End</span><span>Label</span><span>Duration</span><span></span>
          </div>
          {segments.map((s, i) => (
            <div key={s.id} className="table-row">
              <span className="muted">{i + 1}</span>
              <span className="mono">{fmtTime(s.start)}</span>
              <span className="mono">{fmtTime(s.end)}</span>
              <span>
                <span className="badge" style={{ background: s.label.bg, color: s.label.text }}>
                  <span className="color-dot" style={{ background: s.label.color }} />
                  {s.label.name}
                </span>
              </span>
              <span className="mono">{fmtTime(s.end - s.start)}</span>
              <button className="btn-del" onClick={() => setSegments(prev => prev.filter(x => x.id !== s.id))}>✕</button>
            </div>
          ))}
        </div>
      )}

      <div className="export-section">
        <div className="export-header">
          <span className="export-title">Annotation export (JSON)</span>
          <button className="btn" onClick={() => navigator.clipboard.writeText(JSON.stringify(exportData, null, 2))}>Copy</button>
        </div>
        <pre className="export-json">
          {segments.length === 0 ? '// drag on the waveform to start annotating' : JSON.stringify(exportData, null, 2)}
        </pre>
      </div>
    </div>
  );
}
