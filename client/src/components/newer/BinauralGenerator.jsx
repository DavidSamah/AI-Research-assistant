import { useEffect, useRef, useState } from "react";
import "./BinauralGenerator.css";

function BinauralGenerator() {
  const audioCtxRef = useRef(null);
  const leftOscRef = useRef(null);
  const rightOscRef = useRef(null);
  const leftPannerRef = useRef(null);
  const rightPannerRef = useRef(null);
  const gainRef = useRef(null);

  const [baseFreq, setBaseFreq] = useState(220);
  const [beatFreq, setBeatFreq] = useState(4);
  const [volume, setVolume] = useState(0.2);
  const [running, setRunning] = useState(false);

  // Create and start oscillators
  const start = async () => {
    if (running) return;

    // Some browsers require a user gesture to start AudioContext
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }

    const ctx = audioCtxRef.current;

    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch (e) {
        console.warn("AudioContext resume failed:", e);
      }
    }

    // Gain for volume control
    const gain = ctx.createGain();
    gain.gain.value = Math.max(0, Math.min(1, volume));
    gain.connect(ctx.destination);
    gainRef.current = gain;

    // Left channel oscillator (base frequency)
    const leftOsc = ctx.createOscillator();
    leftOsc.type = "sine";
    leftOsc.frequency.value = baseFreq;

    const leftPanner = ctx.createStereoPanner();
    leftPanner.pan.value = -1; // left

    leftOsc.connect(leftPanner);
    leftPanner.connect(gain);

    // Right channel oscillator (base + beat frequency)
    const rightOsc = ctx.createOscillator();
    rightOsc.type = "sine";
    rightOsc.frequency.value = baseFreq + beatFreq;

    const rightPanner = ctx.createStereoPanner();
    rightPanner.pan.value = 1; // right

    rightOsc.connect(rightPanner);
    rightPanner.connect(gain);

    leftOsc.start();
    rightOsc.start();

    leftOscRef.current = leftOsc;
    rightOscRef.current = rightOsc;
    leftPannerRef.current = leftPanner;
    rightPannerRef.current = rightPanner;

    setRunning(true);
  };

  // Stop and clean up
  const stop = () => {
    if (!running) return;

    try {
      if (leftOscRef.current) {
        leftOscRef.current.stop();
        leftOscRef.current.disconnect();
      }
      if (rightOscRef.current) {
        rightOscRef.current.stop();
        rightOscRef.current.disconnect();
      }
      if (leftPannerRef.current) leftPannerRef.current.disconnect();
      if (rightPannerRef.current) rightPannerRef.current.disconnect();
      if (gainRef.current) gainRef.current.disconnect();

      // Close the audio context to free resources (optional)
      if (audioCtxRef.current) {
        try {
          audioCtxRef.current.close();
        } catch (e) {
          // ignore
        }
        audioCtxRef.current = null;
      }

    } catch (e) {
      console.warn("Error while stopping audio:", e);
    }

    leftOscRef.current = null;
    rightOscRef.current = null;
    leftPannerRef.current = null;
    rightPannerRef.current = null;
    gainRef.current = null;

    setRunning(false);
  };

  // Update oscillator frequencies/volume live
  useEffect(() => {
    if (leftOscRef.current && audioCtxRef.current) {
      leftOscRef.current.frequency.setValueAtTime(baseFreq, audioCtxRef.current.currentTime);
    }
    if (rightOscRef.current && audioCtxRef.current) {
      rightOscRef.current.frequency.setValueAtTime(baseFreq + beatFreq, audioCtxRef.current.currentTime);
    }
    if (gainRef.current && audioCtxRef.current) {
      gainRef.current.gain.setValueAtTime(volume, audioCtxRef.current.currentTime);
    }
  }, [baseFreq, beatFreq, volume]);

  return (
    <div className="binaural-generator card">
      <h3>Binaural Beat Generator</h3>

      <div className="control-row">
        <label>Base Frequency: {baseFreq.toFixed(1)} Hz</label>
        <input
          type="range"
          min="40"
          max="1000"
          step="0.1"
          value={baseFreq}
          onChange={(e) => setBaseFreq(parseFloat(e.target.value))}
        />
      </div>

      <div className="control-row">
        <label>Beat Frequency (difference): {beatFreq.toFixed(2)} Hz</label>
        <input
          type="range"
          min="0.1"
          max="40"
          step="0.1"
          value={beatFreq}
          onChange={(e) => setBeatFreq(parseFloat(e.target.value))}
        />
      </div>

      <div className="control-row">
        <label>Volume: {(volume * 100).toFixed(0)}%</label>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={(e) => setVolume(parseFloat(e.target.value))}
        />
      </div>

      <div className="button-row">
        <button onClick={start} disabled={running}>Start</button>
        <button onClick={stop} disabled={!running}>Stop</button>
      </div>

      <p className="hint">Tip: Use headphones for the binaural beat effect. The right ear hears base + beat frequency.</p>
    </div>
  );
}

export default BinauralGenerator;
