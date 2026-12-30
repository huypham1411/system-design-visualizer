import React, { useState, useEffect, useRef } from 'react';
import {
  Play, Pause, SkipBack, SkipForward, RotateCcw,
  ArrowRight, Cpu, Layers, Sparkles, CheckCircle2, Info
} from 'lucide-react';
import IsometricCanvas from './IsometricCanvas';
import { E2E_FLOWS } from '../data/e2eFlows';
import { useI18n } from '../i18n/index.jsx';

/**
 * 🔄 STANDALONE END-TO-END FULL SYSTEM CYCLE SIMULATOR
 * ============================================================================
 * Mô phỏng độc lập 1 chu kỳ hoạt động KHÉP KÍN & XUYÊN SUỐT của cả hệ thống
 * (từ điểm khởi phát -> đi qua từng tầng -> phản hồi/vòng lặp khép kín)
 * kèm Live Payload / Tensor Inspector và Drill-Down kiến trúc nội bộ từng khối.
 */
export default function EndToEndSimulator({ isDarkMode = true }) {
  const { t, localizeE2EFlow } = useI18n();
  const [selectedFlowId, setSelectedFlowId] = useState(E2E_FLOWS[0].id);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [hopIndex, setHopIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  const flow = localizeE2EFlow(E2E_FLOWS.find(f => f.id === selectedFlowId) || E2E_FLOWS[0]);
  const hops = flow.hops;
  const currentHop = hops[hopIndex] || hops[0];

  const speedRef = useRef(speed);
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  const hopIdxRef = useRef(hopIndex);
  useEffect(() => {
    hopIdxRef.current = hopIndex;
  }, [hopIndex]);

  // Reset when switching E2E system
  const handleSelectFlow = (id) => {
    setSelectedFlowId(id);
    setHopIndex(0);
    setProgress(0);
    setIsPlaying(true);
  };

  // Smooth requestAnimationFrame loop driving the orb through every hop
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let localHop = hopIdxRef.current;
    let localProg = progress >= 1 ? 0 : progress;
    let lastTs = performance.now();
    const baseHopMs = 1800; // deliberate pace so learners can read payloads clearly

    const tick = (now) => {
      const dt = Math.min(64, now - lastTs);
      lastTs = now;
      localProg = Math.min(1, localProg + (dt * speedRef.current) / baseHopMs);
      setProgress(localProg);

      if (localProg >= 1) {
        if (localHop + 1 < hops.length) {
          localHop += 1;
          localProg = 0;
          setHopIndex(localHop);
          setProgress(0);
          rafId = requestAnimationFrame(tick);
        } else {
          // Completed full closed cycle
          setIsPlaying(false);
        }
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, selectedFlowId, hops.length]);

  const handleStepBack = () => {
    setIsPlaying(false);
    setHopIndex(i => Math.max(0, i - 1));
    setProgress(0.5);
  };

  const handleStepNext = () => {
    setIsPlaying(false);
    setHopIndex(i => Math.min(hops.length - 1, i + 1));
    setProgress(0.5);
  };

  const handleRestart = () => {
    setHopIndex(0);
    setProgress(0);
    setIsPlaying(true);
  };

  const handleJumpHop = (idx) => {
    setIsPlaying(false);
    setHopIndex(idx);
    setProgress(0.55);
  };

  const externalCycleState = currentHop
    ? {
        ...currentHop,
        hopIndex,
        totalHops: hops.length,
        progress,
        phase: !isPlaying && hopIndex === hops.length - 1 && progress >= 1 ? 'DONE' : currentHop.phase
      }
    : null;

  const fromNode = flow.nodes.find(n => n.id === currentHop?.fromId);
  const toNode = flow.nodes.find(n => n.id === currentHop?.toId);

  return (
    <div className="space-y-5">
      {/* 1. Header & System Selector */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/40">
                END-TO-END CLOSED CYCLE
              </span>
              <span className="text-xs font-mono text-slate-400">
                {t('e2eTagline')}
              </span>
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">{flow.title}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{flow.subtitle}</p>
          </div>
        </div>

        {/* 4 Closed-Loop System Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2.5">
          {E2E_FLOWS.map(rawItem => {
            const item = localizeE2EFlow(rawItem);
            const active = item.id === flow.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelectFlow(item.id)}
                className={`p-3 rounded-xl border text-left transition ${
                  active
                    ? 'bg-indigo-500/15 border-indigo-400/60 shadow-lg'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span
                    className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border"
                    style={{
                      color: item.accent,
                      borderColor: `${item.accent}55`,
                      backgroundColor: `${item.accent}18`
                    }}
                  >
                    {item.badge}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">{item.hops.length} {t('e2eHopsUnit')}</span>
                </div>
                <div className={`text-xs font-bold leading-snug ${active ? 'text-white' : 'text-slate-300'}`}>
                  {item.title}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Playback & Speed Control Bar */}
      <div className={`p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
        isDarkMode ? 'bg-[#121722] border-[#1f293d]' : 'bg-white border-slate-200'
      }`}>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (!isPlaying && hopIndex === hops.length - 1 && progress >= 1) {
                handleRestart();
              } else {
                setIsPlaying(p => !p);
              }
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-2 border transition ${
              isPlaying
                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                : 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 hover:bg-emerald-500/30'
            }`}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isPlaying ? t('e2ePause') : (hopIndex === hops.length - 1 && progress >= 1 ? t('e2eReplay') : t('e2eResume'))}</span>
          </button>

          <button
            onClick={handleStepBack}
            disabled={hopIndex === 0}
            className="p-2 rounded-xl border border-slate-700 bg-slate-800/70 hover:bg-slate-700 text-slate-200 disabled:opacity-40 transition"
            title={t('e2eBackTitle')}
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            onClick={handleStepNext}
            disabled={hopIndex >= hops.length - 1}
            className="p-2 rounded-xl border border-slate-700 bg-slate-800/70 hover:bg-slate-700 text-slate-200 disabled:opacity-40 transition"
            title={t('e2eNextTitle')}
          >
            <SkipForward className="w-4 h-4" />
          </button>

          <button
            onClick={handleRestart}
            className="p-2 rounded-xl border border-slate-700 bg-slate-800/70 hover:bg-slate-700 text-slate-200 transition"
            title={t('e2eRestartTitle')}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Speed Selector */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-slate-400">{t('e2eSpeed')}:</span>
          <div className="flex items-center rounded-xl border border-slate-700/80 bg-slate-900/90 p-0.5">
            {[0.5, 1, 1.5, 2].map(spd => (
              <button
                key={spd}
                onClick={() => setSpeed(spd)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold transition ${
                  speed === spd
                    ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Interactive Full-System 2.5D Canvas */}
      <IsometricCanvas
        nodes={flow.nodes}
        traffic={flow.traffic}
        metrics={{
          hop: `${hopIndex + 1} / ${hops.length}`,
          phase: currentHop?.phase || '-',
          speed: `${speed}x`,
          mode: 'CLOSED LOOP'
        }}
        isDarkMode={isDarkMode}
        heroVisual={flow.heroVisual}
        externalCycleState={externalCycleState}
        hideCycleControls={true}
      />

      {/* 4. Interactive Hop Timeline Pills */}
      <div className="flex flex-wrap gap-1.5">
        {hops.map((h, idx) => {
          const isCurrent = idx === hopIndex;
          const isDone = idx < hopIndex;
          return (
            <button
              key={idx}
              onClick={() => handleJumpHop(idx)}
              className={`px-2.5 py-1.5 rounded-lg text-[10px] font-mono font-bold border flex items-center gap-1.5 transition ${
                isCurrent
                  ? 'bg-indigo-500/25 border-indigo-400 text-white shadow'
                  : isDone
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <span className="opacity-70">{idx + 1}.</span>
              <span>{h.phase}</span>
            </button>
          );
        })}
      </div>

      {/* 5. Live Packet / Tensor Inspector */}
      {currentHop && (
        <div className={`p-5 rounded-2xl border space-y-4 ${
          isDarkMode ? 'bg-[#121722] border-[#1f293d]' : 'bg-white border-slate-200 shadow-sm'
        }`}>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-700/50">
            <div className="flex items-center gap-2.5">
              <span
                className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg border"
                style={{
                  color: currentHop.color,
                  borderColor: `${currentHop.color}66`,
                  backgroundColor: `${currentHop.color}1a`
                }}
              >
                {t('e2eHopsUnit').toUpperCase()} {hopIndex + 1}/{hops.length} · {currentHop.phase}
              </span>
              <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                <span>{fromNode?.name || currentHop.fromId}</span>
                <ArrowRight className="w-4 h-4 text-cyan-400" />
                <span>{toNode?.name || currentHop.toId}</span>
              </div>
            </div>
            <span className="text-xs font-mono text-cyan-300">{currentHop.label}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-slate-900/75 border border-slate-800 space-y-1">
              <div className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold">
                {t('e2eInput')}
              </div>
              <div className="text-xs font-mono text-slate-200 break-words">{currentHop.payloadIn}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/75 border border-slate-800 space-y-1">
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
                {t('e2eOutput')}
              </div>
              <div className="text-xs font-mono text-emerald-200 break-words">{currentHop.payloadOut}</div>
            </div>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            {currentHop.detail}
          </p>

          {/* Key Architectural Truth Callout */}
          <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-start gap-2.5 text-xs text-indigo-200">
            <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-indigo-300">{t('e2eKeyFact')}</strong> {flow.keyFact}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
