import React, { useState, useRef, useEffect } from 'react';
import {
  Server, Database, HardDrive, Cpu, Shield, Globe,
  Layers, MessageSquare, Cloud, Activity, AlertTriangle,
  Zap, RotateCcw, ZoomIn, ZoomOut, Sliders,
  Network, Wifi, ShieldAlert, Brain, Boxes, Bot,
  Move, X, Copy, Check, Search, Play, Square
} from 'lucide-react';
import { NODE_KNOWLEDGE } from '../utils/nodeKnowledge';
import MathText from './MathText';

/**
 * 🎨 2.5D ISOMETRIC ARCHITECTURE CANVAS (V2 — Interactive Drag/Pan + 3-Layer Z-Order + Deep-Dive)
 * - Layer 1: Connection Tracks & Animated Flow Pulses
 * - Layer 2: Depth-sorted 2.5D Isometric Nodes (draggable!)
 * - Layer 3: Foreground Traffic Badges & Node Labels (NEVER occluded by 3D blocks!)
 */

function toIso(x, y, z = 0) {
  const angle = Math.PI / 6;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const isoX = (x - y) * cos;
  const isoY = (x + y) * sin - z;
  return { x: isoX + 460, y: isoY + 120 };
}

export default function IsometricCanvas({
  nodes = [],
  traffic = [],
  topologyEdges = [],
  metrics = {},
  isChaosMode = false,
  chaosNodes = {},
  onToggleChaosNode = () => {},
  isDarkMode = true,
  heroVisual = null,
  cycleMode = 'roundtrip', // 'roundtrip' (REQ -> RES) | 'pipeline' (forward-only for AI/LLM stages)
  externalCycleState = null,
  hideCycleControls = false,
  onNodeClickOverride = null,
  highlightedNodeId = null
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [nodeOffsets, setNodeOffsets] = useState({});
  const [selectedNode, setSelectedNode] = useState(null);
  const [copiedKw, setCopiedKw] = useState(null);

  // Full Request -> Response 1-Cycle Animation State
  const [isCyclePlaying, setIsCyclePlaying] = useState(false);
  const [cycleSpeed, setCycleSpeed] = useState(1); // 0.5 | 1 | 1.5 | 2
  const [cycleState, setCycleState] = useState(null); // { hopIndex, totalHops, phase: 'REQ'|'RES'|'ERR'|'DONE', fromId, toId, label, progress, color }

  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const didDragRef = useRef(false);
  const speedRef = useRef(1);

  useEffect(() => {
    speedRef.current = cycleSpeed;
  }, [cycleSpeed]);

  // Reset custom offsets & cycle animation when switching lessons/steps
  const nodeSig = nodes.map(n => n.id).join(',');
  useEffect(() => {
    setNodeOffsets({});
    setSelectedNode(null);
    setIsCyclePlaying(false);
    setCycleState(null);
  }, [nodeSig]);

  // Build ordered Request -> Response hops from current traffic edges
  const buildCycleHops = () => {
    const validEdges = traffic.filter(t => t.active !== false);
    if (validEdges.length === 0) return [];
    const hops = [];

    // Phase 1: Forward Request / Pipeline hops
    for (const edge of validEdges) {
      const severed = !!(chaosNodes[edge.from] || chaosNodes[edge.to]);
      hops.push({
        phase: severed ? 'ERR' : (cycleMode === 'pipeline' ? 'FLOW' : 'REQ'),
        fromId: edge.from,
        toId: edge.to,
        edgeFrom: edge.from,
        edgeTo: edge.to,
        reverse: false,
        label: severed ? `DROP / 503 (${edge.label || 'Timeout'})` : `${cycleMode === 'pipeline' ? 'FLOW' : 'REQ'}: ${edge.label || 'Forward'}`,
        color: severed ? '#ef4444' : (edge.color || '#38bdf8')
      });
      if (severed) return hops; // Stop cycle at broken link
    }

    // In one-way pipeline mode (e.g. LLM Transformer stages), DO NOT falsely reverse back through Tokenizer!
    if (cycleMode === 'pipeline') return hops;

    // Phase 2: Return Response hops (reverse order for Web/Network roundtrip)
    for (let i = validEdges.length - 1; i >= 0; i--) {
      const edge = validEdges[i];
      if (edge.plane === 'control') continue; // Control plane pushes don't return user HTTP payload
      hops.push({
        phase: 'RES',
        fromId: edge.to,
        toId: edge.from,
        edgeFrom: edge.from,
        edgeTo: edge.to,
        reverse: true,
        label: `RES: Reply / 200 OK`,
        color: '#10b981'
      });
    }
    return hops;
  };

  useEffect(() => {
    if (!isCyclePlaying) return;
    const hops = buildCycleHops();
    if (hops.length === 0) {
      setIsCyclePlaying(false);
      return;
    }

    let rafId = 0;
    let hopIdx = 0;
    let progress = 0;
    let lastTs = performance.now();
    const baseHopMs = 1100;

    const tick = (now) => {
      const dt = Math.min(64, now - lastTs);
      lastTs = now;
      progress = Math.min(1, progress + (dt * speedRef.current) / baseHopMs);
      const cur = hops[hopIdx];

      setCycleState({
        ...cur,
        hopIndex: hopIdx,
        totalHops: hops.length,
        progress
      });

      if (progress >= 1) {
        if (hopIdx + 1 < hops.length) {
          hopIdx++;
          progress = 0;
          rafId = requestAnimationFrame(tick);
        } else {
          setCycleState(prev => prev ? { ...prev, phase: cur.phase === 'ERR' ? 'ERR' : 'DONE', progress: 1 } : null);
          setIsCyclePlaying(false);
        }
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isCyclePlaying, nodeSig, JSON.stringify(chaosNodes), traffic.length]);

  const getNodePoint = (node) => {
    const base = toIso(node.x, node.y);
    const off = nodeOffsets[node.id] || { dx: 0, dy: 0 };
    return { x: base.x + off.dx, y: base.y + off.dy };
  };

  const clientToSvgDelta = (dxPx, dyPx) => {
    const svg = svgRef.current;
    if (!svg) return { dx: dxPx, dy: dyPx };
    const rect = svg.getBoundingClientRect();
    const scaleX = 920 / Math.max(1, rect.width);
    const scaleY = 520 / Math.max(1, rect.height);
    return { dx: (dxPx * scaleX) / zoom, dy: (dyPx * scaleY) / zoom };
  };

  const handleSvgPointerDown = (e) => {
    if (e.button !== 0) return;
    didDragRef.current = false;
    dragRef.current = {
      type: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y
    };
  };

  const handleNodePointerDown = (e, node) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    didDragRef.current = false;
    const curOff = nodeOffsets[node.id] || { dx: 0, dy: 0 };
    dragRef.current = {
      type: 'node',
      nodeId: node.id,
      startX: e.clientX,
      startY: e.clientY,
      origDx: curOff.dx,
      origDy: curOff.dy
    };
  };

  const handlePointerMove = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const rawDx = e.clientX - d.startX;
    const rawDy = e.clientY - d.startY;
    if (Math.hypot(rawDx, rawDy) > 4) {
      didDragRef.current = true;
    }
    if (!didDragRef.current) return;

    if (d.type === 'node') {
      const { dx, dy } = clientToSvgDelta(rawDx, rawDy);
      setNodeOffsets(prev => ({
        ...prev,
        [d.nodeId]: { dx: d.origDx + dx, dy: d.origDy + dy }
      }));
    } else if (d.type === 'pan') {
      const { dx, dy } = clientToSvgDelta(rawDx, rawDy);
      setPan({ x: d.origPanX + dx, y: d.origPanY + dy });
    }
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setNodeOffsets({});
  };

  const getNodeIcon = (type) => {
    switch (type) {
      case 'client': return Globe;
      case 'dns': return Cloud;
      case 'lb': return Layers;
      case 'app': return Server;
      case 'cache': return Zap;
      case 'db': return Database;
      case 'queue': return MessageSquare;
      case 'service': return Cpu;
      case 'auth': return Shield;
      case 'control-plane': return Sliders;
      case 'router': return Wifi;
      case 'switch': return Network;
      case 'firewall': return ShieldAlert;
      case 'tokenizer': return Boxes;
      case 'attention': return Brain;
      case 'gpu': return Cpu;
      case 'vectordb': return Database;
      case 'agent': return Bot;
      default: return HardDrive;
    }
  };

  const getNodeColors = (type, isDead, isOverheated) => {
    if (isDead) {
      return {
        top: isDarkMode ? '#2d1519' : '#fee2e2',
        left: isDarkMode ? '#1f0d10' : '#fca5a5',
        right: isDarkMode ? '#17090b' : '#ef4444',
        border: '#ef4444',
        text: 'text-rose-400'
      };
    }
    if (isOverheated) {
      return {
        top: isDarkMode ? '#3b180d' : '#ffedd5',
        left: isDarkMode ? '#291008' : '#fdba74',
        right: isDarkMode ? '#1e0b05' : '#f97316',
        border: '#f97316',
        text: 'text-orange-400'
      };
    }

    switch (type) {
      case 'client':
        return { top: isDarkMode ? '#132338' : '#e0f2fe', left: isDarkMode ? '#0d1827' : '#bae6fd', right: isDarkMode ? '#08101a' : '#7dd3fc', border: '#38bdf8', text: 'text-sky-400' };
      case 'cache':
        return { top: isDarkMode ? '#281c0b' : '#fef3c7', left: isDarkMode ? '#1b1307' : '#fde68a', right: isDarkMode ? '#110c04' : '#fcd34d', border: '#f59e0b', text: 'text-amber-400' };
      case 'db':
        return { top: isDarkMode ? '#0d2822' : '#d1fae5', left: isDarkMode ? '#091c18' : '#a7f3d0', right: isDarkMode ? '#061310' : '#6ee7b7', border: '#10b981', text: 'text-emerald-400' };
      case 'queue':
        return { top: isDarkMode ? '#231433' : '#f3e8ff', left: isDarkMode ? '#180d24' : '#e9d5ff', right: isDarkMode ? '#100818' : '#d8b4fe', border: '#a855f7', text: 'text-purple-400' };
      case 'auth':
        return { top: isDarkMode ? '#162038' : '#e0e7ff', left: isDarkMode ? '#0f1628' : '#c7d2fe', right: isDarkMode ? '#0a0f1c' : '#a5b4fc', border: '#6366f1', text: 'text-indigo-400' };
      case 'control-plane':
        return { top: isDarkMode ? '#0f2733' : '#cffafe', left: isDarkMode ? '#0a1b24' : '#a5f3fc', right: isDarkMode ? '#061218' : '#67e8f9', border: '#06b6d4', text: 'text-cyan-400' };
      case 'router':
      case 'switch':
        return { top: isDarkMode ? '#1e1638' : '#ede9fe', left: isDarkMode ? '#151029' : '#ddd6fe', right: isDarkMode ? '#0e0a1c' : '#c4b5fd', border: '#a855f7', text: 'text-purple-300' };
      case 'firewall':
        return { top: isDarkMode ? '#2f1512' : '#ffedd5', left: isDarkMode ? '#210e0c' : '#fed7aa', right: isDarkMode ? '#160908' : '#fdba74', border: '#f97316', text: 'text-orange-400' };
      case 'tokenizer':
      case 'attention':
        return { top: isDarkMode ? '#161b3a' : '#e0e7ff', left: isDarkMode ? '#0f132b' : '#c7d2fe', right: isDarkMode ? '#090c1d' : '#a5b4fc', border: '#818cf8', text: 'text-indigo-300' };
      case 'gpu':
        return { top: isDarkMode ? '#102a2a' : '#ccfbf1', left: isDarkMode ? '#0b1e1e' : '#99f6e4', right: isDarkMode ? '#071414' : '#5eead4', border: '#14b8a6', text: 'text-teal-300' };
      case 'vectordb':
        return { top: isDarkMode ? '#1f1636' : '#fae8ff', left: isDarkMode ? '#160f26' : '#f5d0fe', right: isDarkMode ? '#0f0a1a' : '#f0abfc', border: '#d946ef', text: 'text-fuchsia-300' };
      case 'agent':
        return { top: isDarkMode ? '#0d2638' : '#e0f2fe', left: isDarkMode ? '#091b29' : '#bae6fd', right: isDarkMode ? '#05121c' : '#7dd3fc', border: '#38bdf8', text: 'text-sky-300' };
      default:
        return { top: isDarkMode ? '#1a2333' : '#f1f5f9', left: isDarkMode ? '#131924' : '#e2e8f0', right: isDarkMode ? '#0d111a' : '#cbd5e1', border: '#64748b', text: 'text-slate-300' };
    }
  };

  // Precompute projected & dragged points
  const positionedNodes = nodes
    .map(n => ({ ...n, pt: getNodePoint(n) }))
    .sort((a, b) => a.pt.y - b.pt.y);

  const pointMap = new Map(positionedNodes.map(n => [n.id, n.pt]));

  const activeEdgeKeys = new Set();
  for (const t of traffic) {
    activeEdgeKeys.add(`${t.from}->${t.to}`);
    activeEdgeKeys.add(`${t.to}->${t.from}`);
  }

  // Structural background edges connecting nodes that exist in this step but aren't carrying active traffic yet
  const passiveLinks = topologyEdges
    .filter(e => !activeEdgeKeys.has(`${e.from}->${e.to}`))
    .map((e, idx) => {
      const p1 = pointMap.get(e.from);
      const p2 = pointMap.get(e.to);
      if (!p1 || !p2) return null;
      const ctrlX = (p1.x + p2.x) / 2;
      const ctrlY = (p1.y + p2.y) / 2 - 22;
      const pathD = `M ${p1.x} ${p1.y} Q ${ctrlX} ${ctrlY} ${p2.x} ${p2.y}`;
      return { idx, pathD };
    })
    .filter(Boolean);

  const computedTraffic = traffic
    .map((t, idx) => {
      const p1 = pointMap.get(t.from);
      const p2 = pointMap.get(t.to);
      if (!p1 || !p2) return null;
      const ctrlX = (p1.x + p2.x) / 2;
      const ctrlY = (p1.y + p2.y) / 2 - 22;
      const pathD = `M ${p1.x} ${p1.y} Q ${ctrlX} ${ctrlY} ${p2.x} ${p2.y}`;
      // Exact geometric midpoint on the quadratic Bezier curve at t = 0.5
      const labelX = 0.25 * p1.x + 0.5 * ctrlX + 0.25 * p2.x;
      const labelY = 0.25 * p1.y + 0.5 * ctrlY + 0.25 * p2.y;
      const isSevered = !!(chaosNodes[t.from] || chaosNodes[t.to]);
      const labelText = isSevered ? 'LINK SEVERED' : t.label;
      return { ...t, idx, p1, p2, labelX, labelY, pathD, isSevered, labelText };
    })
    .filter(Boolean);

  const selectedKnowledge = selectedNode ? (NODE_KNOWLEDGE[selectedNode.type] || NODE_KNOWLEDGE.app) : null;

  const copyKeyword = (kw) => {
    navigator.clipboard?.writeText(kw).catch(() => {});
    setCopiedKw(kw);
    setTimeout(() => setCopiedKw(null), 1500);
  };

  return (
    <div
      className={`relative w-full h-[540px] rounded-2xl border overflow-hidden transition-colors ${
        isDarkMode
          ? 'bg-[#0d121d] border-[#1e293b] bg-isometric-grid-dark'
          : 'bg-[#faf8f5] border-[#e2e8f0] bg-isometric-grid-light'
      }`}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      {/* Subtle Nano Banana Atmospheric Backdrop */}
      {heroVisual && isDarkMode && (
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.14] bg-cover bg-center mix-blend-screen"
          style={{ backgroundImage: `url(${heroVisual})` }}
        />
      )}

      {/* Top HUD: Real-time Metric Indicators */}
      <div className="absolute top-4 left-4 right-40 z-20 flex flex-wrap gap-2 pointer-events-none">
        {Object.entries(metrics).map(([key, val]) => (
          <div
            key={key}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono backdrop-blur-md shadow-sm flex items-center gap-1.5 ${
              isDarkMode
                ? 'bg-slate-900/85 border-slate-700/60 text-slate-200'
                : 'bg-white/90 border-slate-200 text-slate-800'
            }`}
          >
            <Activity className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
            <span className="text-slate-400 uppercase text-[10px]">{key}:</span>
            <span className="font-bold text-amber-400">{val}</span>
          </div>
        ))}
      </div>

      {/* Top Right: Simulate Cycle + Zoom & Reset Layout Controls */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 bg-slate-900/85 backdrop-blur-md border border-slate-700/60 p-1.5 rounded-xl">
        {!hideCycleControls && (
          <>
            <button
              onClick={() => {
                if (isCyclePlaying) {
                  setIsCyclePlaying(false);
                  setCycleState(null);
                } else {
                  setCycleState(null);
                  setIsCyclePlaying(true);
                }
              }}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold flex items-center gap-1.5 transition border ${
                isCyclePlaying
                  ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                  : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
              }`}
              title={cycleMode === 'pipeline' ? 'Chạy hoạt ảnh luồng xử lý 1 chiều của tầng AI/LLM' : 'Chạy hoạt ảnh 1 chu kỳ đầy đủ: Request đi từ đầu đến cuối rồi Response quay ngược lại'}
            >
              {isCyclePlaying ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
              <span>{isCyclePlaying ? 'Dừng' : (cycleMode === 'pipeline' ? 'Giả lập Luồng' : 'Giả lập Req↔Res')}</span>
            </button>

            {/* Animation Speed Selector (live adjustable without resetting cycle) */}
            <select
              value={cycleSpeed}
              onChange={e => setCycleSpeed(Number(e.target.value))}
              className="bg-slate-800/90 text-cyan-300 border border-slate-700 rounded-lg px-1.5 py-1.5 text-[11px] font-mono font-bold cursor-pointer focus:outline-none focus:border-cyan-400"
              title="Chỉnh tốc độ animation gói tin"
            >
              <option value={0.5}>0.5x</option>
              <option value={1}>1x</option>
              <option value={1.5}>1.5x</option>
              <option value={2}>2x</option>
            </select>
          </>
        )}

        <button
          onClick={() => setZoom(z => Math.max(0.65, Number((z - 0.1).toFixed(2))))}
          className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition border-l border-slate-700 ml-0.5"
          title="Thu nhỏ"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="text-xs font-mono text-slate-300 px-1">{Math.round(zoom * 100)}%</span>
        <button
          onClick={() => setZoom(z => Math.min(1.5, Number((z + 0.1).toFixed(2))))}
          className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          title="Phóng to"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={resetView}
          className="p-1.5 text-slate-400 hover:text-cyan-300 rounded-lg hover:bg-slate-800 transition border-l border-slate-700 ml-1"
          title="Đặt lại vị trí node, pan và zoom"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Interactive Hint Pill (Bottom Left when no Node Inspector or Cycle Badge open) */}
      {!selectedNode && !isChaosMode && !(externalCycleState || cycleState) && (
        <div className="absolute bottom-3 left-4 z-20 flex items-center gap-2 bg-slate-900/80 border border-slate-700/60 text-slate-300 px-3 py-1.5 rounded-xl text-[11px] font-mono backdrop-blur-md pointer-events-none">
          <Move className="w-3.5 h-3.5 text-cyan-400" />
          <span>Kéo node để giãn · Kéo nền để Pan · Click node để mổ xẻ kiến trúc bên trong</span>
        </div>
      )}

      {/* Chaos Monkey Mode Hint Badge */}
      {isChaosMode && (
        <div className="absolute bottom-3 left-4 z-20 flex items-center gap-2 bg-rose-500/15 border border-rose-500/40 text-rose-300 px-3 py-1.5 rounded-xl text-xs font-mono animate-pulse">
          <AlertTriangle className="w-4 h-4 text-rose-400" />
          <span>CHAOS MODE ON: Click vào bất kỳ node nào để đánh sập hoặc khôi phục!</span>
        </div>
      )}

      {/* Live Cycle Progress Badge (Bottom Right) */}
      {(externalCycleState || cycleState) && (() => {
        const activeCycle = externalCycleState || cycleState;
        return (
          <div className={`absolute bottom-3 right-4 z-30 px-3 py-2 rounded-xl border text-[11px] font-mono backdrop-blur-md shadow-xl flex items-center gap-2 max-w-[380px] ${
            activeCycle.phase === 'ERR'
              ? 'bg-rose-950/90 border-rose-500/60 text-rose-200'
              : activeCycle.phase === 'RES' || activeCycle.phase === 'DONE'
                ? 'bg-emerald-950/90 border-emerald-500/60 text-emerald-200'
                : 'bg-sky-950/90 border-sky-500/60 text-sky-200'
          }`}>
            <span className="px-1.5 py-0.5 rounded bg-black/35 font-bold shrink-0">
              {activeCycle.phase === 'DONE'
                ? 'DONE'
                : `${activeCycle.phase} ${activeCycle.hopIndex + 1}/${activeCycle.totalHops}`}
            </span>
            <span className="truncate">
              {activeCycle.phase === 'DONE'
                ? 'Hoàn tất 1 chu kỳ hoạt động!'
                : `${nodes.find(n => n.id === activeCycle.fromId)?.name || activeCycle.fromId} → ${nodes.find(n => n.id === activeCycle.toId)?.name || activeCycle.toId}`}
            </span>
          </div>
        );
      })()}

      {/* Node Deep-Dive & Internal Architecture Drill-Down Card */}
      {selectedNode && selectedKnowledge && (
        <div className="absolute top-14 bottom-3 left-3 right-3 md:right-auto md:w-[460px] z-30 p-4 rounded-2xl bg-[#0b1222]/96 border border-cyan-500/50 shadow-2xl backdrop-blur-md flex flex-col overflow-hidden">
          <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-800 shrink-0">
            <div>
              <div className="text-sm font-bold text-white flex items-center gap-2">
                <span>{selectedNode.name}</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 uppercase">
                  {selectedNode.type}
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-400 mt-0.5">{selectedNode.desc}</div>
            </div>
            <button
              onClick={() => setSelectedNode(null)}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              title="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="overflow-y-auto pr-1 pt-2.5 space-y-3 flex-1">
            {/* Runtime & I/O Contract */}
            {(selectedKnowledge.runtime || selectedKnowledge.ioShape) && (
              <div className="grid grid-cols-1 gap-1.5 text-[10px] font-mono">
                {selectedKnowledge.runtime && (
                  <div className="px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 text-indigo-300">
                    <span className="text-slate-400">Nơi thực thi: </span>{selectedKnowledge.runtime}
                  </div>
                )}
                {selectedKnowledge.ioShape && (
                  <div className="px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 text-emerald-300">
                    <span className="text-slate-400">I/O Shape: </span>{selectedKnowledge.ioShape}
                  </div>
                )}
              </div>
            )}

            <p className="text-xs text-slate-200 leading-relaxed">
              <strong className="text-cyan-300">Vai trò:</strong> {selectedKnowledge.role}
            </p>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              <strong className="text-amber-300">Vì sao cần:</strong> {selectedKnowledge.why}
            </p>

            {/* Internal Component Architecture Sub-Pipeline */}
            {Array.isArray(selectedKnowledge.internals) && selectedKnowledge.internals.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-bold flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  Kiến trúc chi tiết bên trong khối này:
                </div>
                <div className="space-y-1.5">
                  {selectedKnowledge.internals.map((stage, sIdx) => (
                    <div key={sIdx} className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800/90 space-y-1">
                      <div className="text-[11px] font-bold text-white"><MathText text={stage.name} /></div>
                      <p className="text-[11px] text-slate-300 leading-relaxed"><MathText text={stage.detail} /></p>
                      {stage.io && (
                        <div className="text-[10px] font-mono text-amber-300 bg-black/40 px-2 py-1 rounded border border-slate-800">
                          <MathText text={stage.io} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-1 pb-1">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1">
                <Search className="w-3 h-3 text-cyan-400" />
                Từ khóa để research sâu hơn (click để copy):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedKnowledge.keywords.map(kw => (
                  <button
                    key={kw}
                    onClick={() => copyKeyword(kw)}
                    className="text-[10px] font-mono px-2 py-1 rounded-lg bg-slate-800/90 hover:bg-cyan-500/20 border border-slate-700 hover:border-cyan-400/50 text-cyan-200 flex items-center gap-1 transition"
                  >
                    {copiedKw === kw ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 opacity-60" />}
                    <span>{kw}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Interactive Isometric SVG Stage */}
      <svg
        ref={svgRef}
        className="w-full h-full cursor-grab active:cursor-grabbing select-none touch-none"
        viewBox="0 0 920 520"
        onPointerDown={handleSvgPointerDown}
      >
        <defs>
          <filter id="glow-amber" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="glow-cyan" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="glow-rose" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g transform={`translate(${460 + pan.x}, ${260 + pan.y}) scale(${zoom}) translate(-460, -260)`}>
          {/* LAYER 0: Passive Structural Topology Links (keeps idle nodes visibly connected to the system) */}
          {passiveLinks.map(l => (
            <path
              key={`passive-${l.idx}`}
              d={l.pathD}
              fill="none"
              stroke={isDarkMode ? '#334155' : '#cbd5e1'}
              strokeWidth="1.6"
              strokeDasharray="3 5"
              opacity="0.65"
            />
          ))}

          {/* LAYER 1: Traffic Connection Lines & Animated Flow Pulses ONLY */}
          {computedTraffic.map(t => (
            <g key={`track-${t.idx}`}>
              <path
                d={t.pathD}
                fill="none"
                stroke={t.isSevered ? '#475569' : (isDarkMode ? '#24324a' : '#cbd5e1')}
                strokeWidth={t.isSevered ? 1.5 : 2.5}
                strokeDasharray={t.isSevered ? '4 4' : 'none'}
              />
              {!t.isSevered && t.active && (
                <path
                  d={t.pathD}
                  fill="none"
                  stroke={t.color || '#f59e0b'}
                  strokeWidth={t.plane === 'control' ? '2' : '2.6'}
                  strokeDasharray={t.plane === 'control' ? '4 6' : '8 6'}
                  className="animate-flow-dash"
                  filter={t.color === '#06b6d4' ? 'url(#glow-cyan)' : 'url(#glow-amber)'}
                />
              )}
            </g>
          ))}

          {/* LAYER 2: Depth-Sorted 2.5D Isometric Node Blocks (Draggable!) */}
          {positionedNodes.map(node => {
            const pt = node.pt;
            const isDead = chaosNodes[node.id] || node.status === 'dead';
            const isOverheated = node.status === 'overheat';
            const isSelected = selectedNode?.id === node.id || highlightedNodeId === node.id;
            const isCycleHighlight = !!(
              cycleState &&
              cycleState.phase !== 'DONE' &&
              (cycleState.fromId === node.id || cycleState.toId === node.id)
            );
            const colors = getNodeColors(node.type, isDead, isOverheated);
            const IconComponent = getNodeIcon(node.type);

            const W = 64;
            const H = 34;
            const D = 28;

            return (
              <g
                key={node.id}
                transform={`translate(${pt.x}, ${pt.y})`}
                className={`cursor-move ${isOverheated ? 'animate-overheat' : ''}`}
                onPointerDown={(e) => handleNodePointerDown(e, node)}
                onClick={(e) => {
                  e.stopPropagation();
                  if (didDragRef.current) return;
                  if (onNodeClickOverride && onNodeClickOverride(node)) return;
                  if (isChaosMode) {
                    onToggleChaosNode(node.id);
                  } else {
                    setSelectedNode(prev => (prev?.id === node.id ? null : node));
                  }
                }}
              >
                {/* Left Extrusion Face */}
                <polygon
                  points={`-${W},0 0,${H} 0,${H + D} -${W},${D}`}
                  fill={colors.left}
                  stroke={isSelected ? '#ffffff' : colors.border}
                  strokeWidth={isSelected ? '1.8' : '1'}
                />
                {/* Right Extrusion Face */}
                <polygon
                  points={`0,${H} ${W},0 ${W},${D} 0,${H + D}`}
                  fill={colors.right}
                  stroke={isSelected ? '#ffffff' : colors.border}
                  strokeWidth={isSelected ? '1.8' : '1'}
                />
                {/* Top Face */}
                <polygon
                  points={`0,-${H} ${W},0 0,${H} -${W},0`}
                  fill={colors.top}
                  stroke={isSelected || isCycleHighlight ? '#ffffff' : colors.border}
                  strokeWidth={isSelected || isCycleHighlight ? '2.5' : '1.5'}
                  filter={isDead ? 'url(#glow-rose)' : (isCycleHighlight ? 'url(#glow-cyan)' : undefined)}
                />

                {/* Centered Icon */}
                <foreignObject x="-14" y="-16" width="28" height="28" className="pointer-events-none">
                  <div className="w-full h-full flex items-center justify-center">
                    <IconComponent className={`w-5 h-5 ${colors.text}`} />
                  </div>
                </foreignObject>

                {isChaosMode && (
                  <circle
                    cx="0"
                    cy="0"
                    r="24"
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                    className="animate-spin"
                    style={{ animationDuration: '6s' }}
                  />
                )}
              </g>
            );
          })}

          {/* LAYER 3 (FOREGROUND): All Node Labels & Traffic Badges rendered ON TOP — NEVER occluded by 3D blocks! */}
          {positionedNodes.map(node => {
            const pt = node.pt;
            const isDead = chaosNodes[node.id] || node.status === 'dead';
            const isOverheated = node.status === 'overheat';
            const subText = isDead ? '● CRASHED' : (isOverheated ? '🔥 OVERLOAD' : node.desc);
            const labelW = Math.max(108, Math.max(node.name.length, String(subText || '').length) * 6.4 + 18);

            return (
              <g key={`lbl-${node.id}`} transform={`translate(${pt.x}, ${pt.y + 68})`} className="pointer-events-none">
                <rect
                  x={-labelW / 2}
                  y="-6"
                  width={labelW}
                  height="32"
                  rx="7"
                  fill={isDarkMode ? 'rgba(9, 14, 26, 0.86)' : 'rgba(255, 255, 255, 0.92)'}
                  stroke={isDead ? 'rgba(239,68,68,0.6)' : 'rgba(148,163,184,0.22)'}
                  strokeWidth="1"
                />
                <text
                  x="0"
                  y="7"
                  textAnchor="middle"
                  fill={isDarkMode ? '#f1f5f9' : '#0f172a'}
                  fontSize="10.5"
                  fontWeight="700"
                  fontFamily="Inter, system-ui, sans-serif"
                >
                  {node.name}
                </text>
                <text
                  x="0"
                  y="20"
                  textAnchor="middle"
                  fill={isDead ? '#f87171' : (isOverheated ? '#fb923c' : '#94a3b8')}
                  fontSize="9"
                  fontFamily="JetBrains Mono, ui-monospace, monospace"
                  fontWeight="600"
                >
                  {subText}
                </text>
              </g>
            );
          })}

          {computedTraffic.map(t => {
            if (!t.labelText) return null;
            const pillW = Math.max(82, t.labelText.length * 5.9 + 18);
            return (
              <g key={`tlbl-${t.idx}`} transform={`translate(${t.labelX}, ${t.labelY})`} className="pointer-events-none">
                <rect
                  x={-pillW / 2}
                  y="-9.5"
                  width={pillW}
                  height="19"
                  rx="9.5"
                  fill={isDarkMode ? 'rgba(11, 18, 34, 0.94)' : '#ffffff'}
                  stroke={t.isSevered ? '#ef4444' : (t.color || '#f59e0b')}
                  strokeWidth="1.2"
                />
                <text
                  x="0"
                  y="3"
                  textAnchor="middle"
                  fill={t.isSevered ? '#fca5a5' : (isDarkMode ? '#f8fafc' : '#1e293b')}
                  fontSize="9"
                  fontFamily="JetBrains Mono, ui-monospace, monospace"
                  fontWeight="700"
                >
                  {t.labelText}
                </text>
              </g>
            );
          })}

          {/* LAYER 4 (LIVE PACKET ORB): Animated Cycle Orb travelling along Bezier curve */}
          {(externalCycleState || cycleState) && (externalCycleState || cycleState).phase !== 'DONE' && (() => {
            const activeCycle = externalCycleState || cycleState;
            const pA = pointMap.get(activeCycle.edgeFrom);
            const pB = pointMap.get(activeCycle.edgeTo);
            if (!pA || !pB) return null;
            const ctrlX = (pA.x + pB.x) / 2;
            const ctrlY = (pA.y + pB.y) / 2 - 22;
            const evalBez = (u) => {
              const t = activeCycle.reverse ? (1 - u) : u;
              const inv = 1 - t;
              return {
                x: inv * inv * pA.x + 2 * inv * t * ctrlX + t * t * pB.x,
                y: inv * inv * pA.y + 2 * inv * t * ctrlY + t * t * pB.y
              };
            };
            const head = evalBez(activeCycle.progress);
            const trail1 = evalBez(Math.max(0, activeCycle.progress - 0.06));
            const trail2 = evalBez(Math.max(0, activeCycle.progress - 0.12));
            const pillW = Math.max(70, activeCycle.label.length * 5.6 + 16);

            return (
              <g className="pointer-events-none">
                <circle cx={trail2.x} cy={trail2.y} r="3.5" fill={activeCycle.color} opacity="0.35" />
                <circle cx={trail1.x} cy={trail1.y} r="5" fill={activeCycle.color} opacity="0.65" />
                <circle
                  cx={head.x}
                  cy={head.y}
                  r="8.5"
                  fill={activeCycle.color}
                  stroke="#ffffff"
                  strokeWidth="2"
                  filter="url(#glow-cyan)"
                />
                <g transform={`translate(${head.x}, ${head.y - 20})`}>
                  <rect
                    x={-pillW / 2}
                    y="-9"
                    width={pillW}
                    height="18"
                    rx="9"
                    fill="#091020"
                    stroke={activeCycle.color}
                    strokeWidth="1.5"
                  />
                  <text
                    x="0"
                    y="3"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="8.5"
                    fontFamily="JetBrains Mono, ui-monospace, monospace"
                    fontWeight="800"
                  >
                    {activeCycle.label}
                  </text>
                </g>
              </g>
            );
          })()}
        </g>
      </svg>
    </div>
  );
}
