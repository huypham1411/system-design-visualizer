import React, { useState, useEffect, useRef } from 'react';
import {
  Plus, Cable, MousePointer, Play, Square, Trash2, RotateCcw,
  AlertTriangle, CheckCircle2, Lightbulb, Sparkles, ArrowRight, Wrench
} from 'lucide-react';
import IsometricCanvas from './IsometricCanvas';
import MathText from './MathText';
import {
  BUILDER_PALETTE,
  BUILDER_PRESETS,
  validateUserArchitecture
} from '../utils/architectureValidator';

const GROUPS = ['Web & Cloud', 'Networking (Cisco)', 'AI & LLM'];

/**
 * 🔌 CISCO-STYLE FREE-FORM ARCHITECTURE BUILDER & FLOW VALIDATOR
 * ============================================================================
 * Cho phép người dùng tự thêm các block có tên, kéo thả vị trí, nối dây có hướng
 * và bấm "Chạy thử & Kiểm định" để phát hiện lỗi thiết kế + xem đề xuất sửa chi tiết.
 */
export default function ArchitectureBuilder({ isDarkMode = true }) {
  const [paletteGroup, setPaletteGroup] = useState('AI & LLM');
  const [nodes, setNodes] = useState(BUILDER_PRESETS[2].nodes); // Start with demo bad/editable or preset
  const [links, setLinks] = useState(BUILDER_PRESETS[2].links);

  const [toolMode, setToolMode] = useState('connect'); // 'inspect' | 'connect'
  const [connectFromId, setConnectFromId] = useState(null);
  const [wireLabel, setWireLabel] = useState('Data Flow');

  // Validation & Animation Playback State
  const [validation, setValidation] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [hopIndex, setHopIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  const speedRef = useRef(speed);
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  const idCounter = useRef(20);

  // Add a new block from palette onto canvas
  const handleAddBlock = (template) => {
    const idx = nodes.length;
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const newId = `u_${++idCounter.current}`;
    const newNode = {
      id: newId,
      kind: template.kind,
      roleTag: template.roleTag,
      name: template.name,
      type: template.type,
      desc: template.desc,
      x: 20 + col * 135,
      y: 95 + row * 125
    };
    setNodes(prev => [...prev, newNode]);
    setValidation(null);
    setIsPlaying(false);
  };

  // Load preset
  const handleLoadPreset = (preset) => {
    setNodes(preset.nodes.map(n => ({ ...n })));
    setLinks(preset.links.map(l => ({ ...l })));
    setConnectFromId(null);
    setValidation(null);
    setIsPlaying(false);
    setHopIndex(0);
    setProgress(0);
  };

  // Clear canvas
  const handleClear = () => {
    setNodes([]);
    setLinks([]);
    setConnectFromId(null);
    setValidation(null);
    setIsPlaying(false);
  };

  // Handle node click on canvas when in Connect mode
  const handleCanvasNodeClick = (node) => {
    if (toolMode !== 'connect') return false; // let canvas open drill-down inspector
    if (!connectFromId) {
      setConnectFromId(node.id);
      return true;
    }
    if (connectFromId === node.id) {
      setConnectFromId(null);
      return true;
    }
    // Prevent duplicate identical link
    const exists = links.some(l => l.from === connectFromId && l.to === node.id);
    if (!exists) {
      const newLink = {
        id: `l_${++idCounter.current}`,
        from: connectFromId,
        to: node.id,
        label: wireLabel.trim() || 'Flow'
      };
      setLinks(prev => [...prev, newLink]);
      setValidation(null);
      setIsPlaying(false);
    }
    setConnectFromId(null);
    return true;
  };

  const handleRemoveNode = (id) => {
    setNodes(prev => prev.filter(n => n.id !== id));
    setLinks(prev => prev.filter(l => l.from !== id && l.to !== id));
    if (connectFromId === id) setConnectFromId(null);
    setValidation(null);
    setIsPlaying(false);
  };

  const handleRemoveLink = (id) => {
    setLinks(prev => prev.filter(l => l.id !== id));
    setValidation(null);
    setIsPlaying(false);
  };

  // Run Validation & Start Simulation Playback
  const handleRunAndValidate = () => {
    const result = validateUserArchitecture(nodes, links);
    setValidation(result);
    setHopIndex(0);
    setProgress(0);
    if (result.simulationHops.length > 0) {
      setIsPlaying(true);
    } else {
      setIsPlaying(false);
    }
  };

  // Animation loop driving orb along validated hops
  useEffect(() => {
    if (!isPlaying || !validation || validation.simulationHops.length === 0) return;
    let rafId = 0;
    let localHop = 0;
    let localProg = 0;
    let lastTs = performance.now();
    const hops = validation.simulationHops;
    const baseHopMs = 1250;

    const tick = (now) => {
      const dt = Math.min(64, now - lastTs);
      lastTs = now;
      localProg = Math.min(1, localProg + (dt * speedRef.current) / baseHopMs);
      setHopIndex(localHop);
      setProgress(localProg);

      if (localProg >= 1) {
        if (localHop + 1 < hops.length) {
          localHop += 1;
          localProg = 0;
          rafId = requestAnimationFrame(tick);
        } else {
          setIsPlaying(false);
        }
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, validation]);

  const badLinkIds = new Set((validation?.errors || []).filter(e => e.linkId).map(e => e.linkId));
  const orphanNodeIds = new Set((validation?.errors || []).filter(e => e.nodeId).map(e => e.nodeId));

  const canvasNodes = nodes.map(n => ({
    ...n,
    status: orphanNodeIds.has(n.id) ? 'overheat' : (connectFromId === n.id ? 'busy' : 'active')
  }));

  const canvasTraffic = links.map(l => ({
    from: l.from,
    to: l.to,
    label: l.label,
    active: true,
    color: badLinkIds.has(l.id) ? '#ef4444' : '#38bdf8'
  }));

  const currentSimHop = validation?.simulationHops?.[hopIndex] || null;
  const externalCycleState = validation && currentSimHop
    ? {
        ...currentSimHop,
        hopIndex,
        totalHops: validation.simulationHops.length,
        progress,
        phase: !isPlaying && hopIndex === validation.simulationHops.length - 1 && progress >= 1
          ? (currentSimHop.phase === 'ERR' ? 'ERR' : 'DONE')
          : currentSimHop.phase
      }
    : null;

  const filteredPalette = BUILDER_PALETTE.filter(p => p.group === paletteGroup);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* LEFT PANEL: Component Palette & Presets */}
      <div className={`lg:col-span-4 p-4 rounded-2xl border space-y-4 ${
        isDarkMode ? 'bg-[#121722] border-[#1f293d]' : 'bg-white border-slate-200 shadow-sm'
      }`}>
        <div>
          <h3 className="font-bold text-sm text-white flex items-center gap-2">
            <Wrench className="w-4 h-4 text-cyan-400" />
            Kho Block Kiến Trúc (Click để thêm)
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Tự chọn khối, kéo thả vị trí và nối dây như Cisco Packet Tracer, sau đó chạy kiểm định luồng.
          </p>
        </div>

        {/* Group Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {GROUPS.map(g => (
            <button
              key={g}
              onClick={() => setPaletteGroup(g)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border transition ${
                paletteGroup === g
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        {/* Palette Blocks */}
        <div className="grid grid-cols-2 gap-2 max-h-[260px] overflow-y-auto pr-1">
          {filteredPalette.map(item => (
            <button
              key={item.kind}
              onClick={() => handleAddBlock(item)}
              className="p-2.5 rounded-xl bg-slate-900/75 hover:bg-cyan-500/15 border border-slate-800 hover:border-cyan-400/50 text-left transition group"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-bold text-slate-100 group-hover:text-cyan-200 truncate">
                  {item.name}
                </span>
                <Plus className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              </div>
              <div className="text-[10px] font-mono text-slate-400 truncate mt-0.5">{item.desc}</div>
            </button>
          ))}
        </div>

        {/* Quick Presets */}
        <div className="pt-2 border-t border-slate-800 space-y-2">
          <div className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold">
            Nạp nhanh mẫu để thử nghiệm:
          </div>
          <div className="space-y-1.5">
            {BUILDER_PRESETS.map(pr => (
              <button
                key={pr.id}
                onClick={() => handleLoadPreset(pr)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900/70 hover:bg-slate-800 border border-slate-800 hover:border-slate-600 text-left text-xs text-slate-200 flex items-center justify-between transition"
              >
                <span>{pr.name}</span>
                <span className="text-[10px] font-mono text-slate-400">{pr.nodes.length} khối</span>
              </button>
            ))}
          </div>
        </div>

        {/* Active Wires List */}
        <div className="pt-2 border-t border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">
              Danh sách dây nối ({links.length})
            </span>
            {nodes.length > 0 && (
              <button
                onClick={handleClear}
                className="text-[10px] font-mono text-rose-400 hover:text-rose-300 flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" /> Xóa hết
              </button>
            )}
          </div>
          <div className="space-y-1 max-h-[160px] overflow-y-auto pr-1">
            {links.length === 0 ? (
              <div className="text-[11px] text-slate-500 italic">Chưa có dây nối nào.</div>
            ) : (
              links.map(l => {
                const s = nodes.find(n => n.id === l.from);
                const d = nodes.find(n => n.id === l.to);
                const isBad = badLinkIds.has(l.id);
                return (
                  <div
                    key={l.id}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-mono flex items-center justify-between gap-2 ${
                      isBad
                        ? 'bg-rose-500/15 border-rose-500/50 text-rose-200'
                        : 'bg-slate-900/70 border-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="truncate">
                      {s?.name || l.from} → {d?.name || l.to}
                    </span>
                    <button
                      onClick={() => handleRemoveLink(l.id)}
                      className="text-slate-500 hover:text-rose-400 shrink-0"
                      title="Xóa dây nối"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: Builder Toolbar + 2.5D Canvas + Diagnostics */}
      <div className="lg:col-span-8 space-y-4">
        {/* Interactive Builder Toolbar */}
        <div className={`p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2.5 ${
          isDarkMode ? 'bg-[#121722] border-[#1f293d]' : 'bg-white border-slate-200'
        }`}>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => { setToolMode('connect'); setConnectFromId(null); }}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 border transition ${
                toolMode === 'connect'
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                  : 'bg-slate-900/70 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Cable className="w-3.5 h-3.5" />
              <span>Nối dây (Connect)</span>
            </button>

            <button
              onClick={() => { setToolMode('inspect'); setConnectFromId(null); }}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 border transition ${
                toolMode === 'inspect'
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                  : 'bg-slate-900/70 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              <MousePointer className="w-3.5 h-3.5" />
              <span>Xem chi tiết khối</span>
            </button>

            {toolMode === 'connect' && (
              <input
                value={wireLabel}
                onChange={e => setWireLabel(e.target.value)}
                placeholder="Nhãn dây nối..."
                className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-white w-36"
              />
            )}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={speed}
              onChange={e => setSpeed(Number(e.target.value))}
              className="bg-slate-900 text-cyan-300 border border-slate-700 rounded-xl px-2 py-1.5 text-xs font-mono font-bold"
            >
              <option value={0.5}>0.5x</option>
              <option value={1}>1x</option>
              <option value={1.5}>1.5x</option>
              <option value={2}>2x</option>
            </select>

            <button
              onClick={handleRunAndValidate}
              className="px-4 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-2 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/60 text-emerald-200 transition shadow"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Chạy Thử &amp; Kiểm Định</span>
            </button>
          </div>
        </div>

        {/* Connect Helper Banner */}
        {toolMode === 'connect' && (
          <div className="px-3.5 py-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-xs font-mono text-cyan-200 flex items-center justify-between">
            <span>
              {connectFromId
                ? `🔌 Đang chọn nguồn: "${nodes.find(n => n.id === connectFromId)?.name}" → Hãy click vào khối ĐÍCH trên bản vẽ để nối dây!`
                : '🔌 Chế độ Nối dây: Click khối NGUỒN rồi click khối ĐÍCH trên sơ đồ 3D (vẫn kéo thả di chuyển khối bình thường).'}
            </span>
            {connectFromId && (
              <button onClick={() => setConnectFromId(null)} className="text-[11px] underline text-slate-300">
                Hủy chọn
              </button>
            )}
          </div>
        )}

        {/* 2.5D Interactive Canvas */}
        <IsometricCanvas
          nodes={canvasNodes}
          traffic={canvasTraffic}
          metrics={{
            blocks: `${nodes.length} khối`,
            wires: `${links.length} dây`,
            verdict: validation ? (validation.valid ? 'VALID PASS' : `${validation.errors.length} LỖI`) : 'CHƯA KIỂM ĐỊNH'
          }}
          isDarkMode={isDarkMode}
          externalCycleState={externalCycleState}
          hideCycleControls={true}
          onNodeClickOverride={toolMode === 'connect' ? handleCanvasNodeClick : null}
          highlightedNodeId={connectFromId}
        />

        {/* Quick Node Pills (Delete individual nodes easily) */}
        {nodes.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {nodes.map(n => (
              <span
                key={n.id}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono flex items-center gap-1.5 ${
                  orphanNodeIds.has(n.id)
                    ? 'bg-amber-500/15 border-amber-500/50 text-amber-200'
                    : 'bg-slate-900/70 border-slate-800 text-slate-300'
                }`}
              >
                <span>{n.name}</span>
                <button
                  onClick={() => handleRemoveNode(n.id)}
                  className="text-slate-500 hover:text-rose-400"
                  title={`Xóa khối ${n.name}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Validation Report & Fix Suggestions */}
        {validation && (
          <div className="space-y-3">
            {validation.valid ? (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-xs font-mono font-bold uppercase tracking-wider">
                    KIẾN TRÚC HỢP LỆ — LUỒNG DỮ LIỆU CHẠY THÔNG SUỐT!
                  </div>
                  <p className="text-xs opacity-90">
                    Toàn bộ {nodes.length} khối và {links.length} đường truyền bạn tự thiết kế đều tuân thủ đúng quy chuẩn kỹ thuật Web / Networking / AI.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/50 text-rose-200 flex items-center gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
                  <div className="text-xs font-mono font-bold">
                    PHÁT HIỆN {validation.errors.length} LỖI KIẾN TRÚC — LUỒNG ĐÃ DỪNG TẠI ĐIỂM SAI!
                  </div>
                </div>

                {validation.errors.map((err, idx) => (
                  <div key={idx} className="p-4 rounded-2xl bg-[#15121d] border border-rose-500/40 space-y-2">
                    <div className="text-xs font-bold text-rose-300 flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/20 font-mono text-[10px]">LỖI #{idx + 1}</span>
                      <span>{err.title}</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      <strong className="text-rose-300">Lý do sai:</strong> <MathText text={err.reason} />
                    </p>
                    <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 leading-relaxed">
                      <strong className="text-emerald-300">Đề xuất hướng sửa:</strong> <MathText text={err.suggestion} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Production Best-Practice Warnings */}
            {validation.warnings.length > 0 && (
              <div className="space-y-2">
                {validation.warnings.map((w, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 text-amber-200 flex items-start gap-2.5 text-xs">
                    <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-amber-300">{w.title}</div>
                      <div className="opacity-90 mt-0.5">{w.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
