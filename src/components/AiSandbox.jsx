import React, { useState } from 'react';
import {
  Brain, Cpu, Database, Bot, Zap, Sliders,
  AlertTriangle, CheckCircle2, Sparkles, BookOpen, ChevronDown, ChevronUp
} from 'lucide-react';
import IsometricCanvas from './IsometricCanvas';

export default function AiSandbox({ isDarkMode = true }) {
  const [modules, setModules] = useState({
    visionEncoder: true,
    kvCache: true,
    moeSparse: true,
    ragVectorDb: true,
    mcpTools: true,
    visualCritic: false
  });

  const [modelName, setModelName] = useState('my-llm-70b.internal');
  const [modelParamsB, setModelParamsB] = useState(70); // 7 | 70 | 405
  const [quant, setQuant] = useState('fp8'); // 'fp16' | 'fp8' | 'int4'
  const [gpuCount, setGpuCount] = useState(2); // 1 | 2 | 4 | 8 H100 (80GB each)
  const [contextK, setContextK] = useState(32); // 4K -> 128K tokens
  const [concurrency, setConcurrency] = useState(40); // concurrent requests
  const [showNotes, setShowNotes] = useState(true);

  const toggle = (k) => setModules(prev => ({ ...prev, [k]: !prev[k] }));

  // Realistic inference metrics calculation based on Params, Quantization & GPU Cluster
  // Note: MoE reduces active compute (FLOPs), NOT total weight VRAM (all experts stay in VRAM).
  // Note: KV Cache trades extra VRAM to avoid O(N^2) recomputation during Decode.
  const bytesPerParam = quant === 'fp16' ? 2.0 : quant === 'fp8' ? 1.0 : 0.55;
  const totalVramBudget = gpuCount * 80; // H100 80GB HBM3 each
  const baseWeightGb = Math.round(modelParamsB * bytesPerParam);
  const kvPerReqGb = (contextK / 32) * (modelParamsB / 70) * (modules.kvCache ? 0.85 : 0.12);
  const vramGb = Math.round(baseWeightGb + concurrency * kvPerReqGb * (modules.visionEncoder ? 1.15 : 1.0));
  const isOom = vramGb > totalVramBudget;

  let ttftMs = Math.round((60 + contextK * (modelParamsB / 70) * (modules.moeSparse ? 2.2 : 4.6)) / Math.sqrt(gpuCount) + (modules.ragVectorDb ? 28 : 0) + (modules.visionEncoder ? 45 : 0));
  let tokPerSec = Math.round((modules.kvCache ? 88 : 16) * (70 / Math.max(14, modelParamsB)) * (quant === 'int4' ? 1.35 : quant === 'fp8' ? 1.15 : 0.85) * Math.sqrt(gpuCount) * (modules.moeSparse ? 1.3 : 0.85) / (1 + concurrency / 180));
  if (isOom) {
    ttftMs += 1400;
    tokPerSec = Math.max(4, Math.round(tokPerSec * 0.25));
  }

  const hallucinationRisk =
    modules.ragVectorDb && modules.visualCritic
      ? 'VERY LOW'
      : modules.ragVectorDb || modules.mcpTools
        ? 'LOW'
        : 'HIGH (No Grounding)';

  const status = isOom
    ? `GPU VRAM OOM (>${totalVramBudget}GB)`
    : !modules.kvCache
      ? 'SLOW DECODE (NO KV CACHE)'
      : 'OPTIMAL INFERENCE';

  // Build Isometric nodes
  const nodes = [
    {
      id: 'input',
      name: modules.visionEncoder ? 'Text + Vision Input' : 'Text Prompt',
      type: 'client',
      x: 0,
      y: 190,
      status: 'active',
      desc: `${contextK}K ctx · ${concurrency} users`
    },
    {
      id: 'tok',
      name: modules.visionEncoder ? 'Multimodal ViT + BPE' : 'BPE Tokenizer',
      type: 'tokenizer',
      x: 130,
      y: 190,
      status: 'active',
      desc: modules.visionEncoder ? 'Text + 16x16 Patches' : 'Token IDs -> Vectors'
    },
    {
      id: 'attn',
      name: modelName || `${modelParamsB}B ${quant.toUpperCase()}`,
      type: 'attention',
      x: 280,
      y: 170,
      status: isOom ? 'overheat' : 'busy',
      desc: `${modelParamsB}B · ${quant.toUpperCase()}${modules.moeSparse ? ' MoE' : ''}`
    },
    {
      id: 'gpu',
      name: `${gpuCount}x H100 (${gpuCount > 1 ? 'NVLink' : 'Single'})`,
      type: 'gpu',
      x: 420,
      y: 230,
      status: isOom ? 'overheat' : 'active',
      desc: `${vramGb} / ${totalVramBudget} GB VRAM`
    }
  ];

  if (modules.kvCache) {
    nodes.push({
      id: 'kv',
      name: 'KV Cache (Paged)',
      type: 'cache',
      x: 270,
      y: 55,
      status: 'active',
      desc: `${tokPerSec} tok/s Decode`
    });
  }

  if (modules.ragVectorDb) {
    nodes.push({
      id: 'vdb',
      name: 'RAG Vector DB',
      type: 'vectordb',
      x: 140,
      y: 70,
      status: 'active',
      desc: 'Hybrid Search + Rerank'
    });
  }

  if (modules.mcpTools) {
    nodes.push({
      id: 'mcp',
      name: 'MCP Tool Router',
      type: 'agent',
      x: 430,
      y: 100,
      status: 'active',
      desc: 'Browser / Git / Blender'
    });
  }

  const traffic = [
    { from: 'input', to: 'tok', label: `${contextK}K Tokens`, active: true, color: '#38bdf8' },
    { from: 'tok', to: 'attn', label: 'Embeddings', active: true, color: '#818cf8' },
    { from: 'attn', to: 'gpu', label: isOom ? 'VRAM OVERFLOW!' : `${tokPerSec} tok/s`, active: true, color: isOom ? '#ef4444' : '#14b8a6' }
  ];

  if (modules.ragVectorDb) {
    traffic.push({ from: 'tok', to: 'vdb', label: 'Retrieve Top-K', active: true, color: '#d946ef' });
    traffic.push({ from: 'vdb', to: 'attn', label: 'Grounded Context', active: true, color: '#10b981' });
  }
  if (modules.kvCache) {
    traffic.push({ from: 'kv', to: 'attn', label: 'Reuse K,V Cache', active: true, color: '#f59e0b' });
  }
  if (modules.mcpTools) {
    traffic.push({ from: 'attn', to: 'mcp', label: modules.visualCritic ? 'MCP + Visual Critic' : 'Tool Calls', active: true, color: '#22d3ee' });
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Controls */}
      <div className={`p-5 rounded-2xl border space-y-5 ${
        isDarkMode ? 'bg-[#121722] border-[#1f293d]' : 'bg-white border-slate-200 shadow-sm'
      }`}>
        <h3 className="font-bold text-sm text-white flex items-center gap-2">
          <Brain className="w-4 h-4 text-indigo-400" />
          Custom Kiến Trúc AI / LLM
        </h3>

        {/* Model Endpoint, Size, Quantization & GPU Cluster Config */}
        <div className="space-y-2.5 p-3 rounded-xl bg-slate-900/70 border border-slate-800">
          <div>
            <label className="text-[10px] text-slate-400 block mb-1">Model Endpoint / Domain</label>
            <input
              value={modelName}
              onChange={e => setModelName(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#090e1a] border border-slate-700 text-xs font-mono text-white"
            />
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Params</label>
              <select
                value={modelParamsB}
                onChange={e => setModelParamsB(Number(e.target.value))}
                className="w-full px-1.5 py-1.5 rounded-lg bg-[#090e1a] border border-slate-700 text-[11px] font-mono text-white"
              >
                <option value={7}>7B (Lite)</option>
                <option value={70}>70B (Pro)</option>
                <option value={405}>405B (Ultra)</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Quant</label>
              <select
                value={quant}
                onChange={e => setQuant(e.target.value)}
                className="w-full px-1.5 py-1.5 rounded-lg bg-[#090e1a] border border-slate-700 text-[11px] font-mono text-white"
              >
                <option value="fp16">FP16</option>
                <option value="fp8">FP8</option>
                <option value="int4">INT4</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">H100 GPUs</label>
              <select
                value={gpuCount}
                onChange={e => setGpuCount(Number(e.target.value))}
                className="w-full px-1.5 py-1.5 rounded-lg bg-[#090e1a] border border-slate-700 text-[11px] font-mono text-white"
              >
                <option value={1}>1x (80GB)</option>
                <option value={2}>2x (160GB)</option>
                <option value={4}>4x (320GB)</option>
                <option value={8}>8x (640GB)</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono mb-1">
              <span className="text-slate-400">Context Window</span>
              <span className="text-indigo-300 font-bold">{contextK}K tokens</span>
            </div>
            <input
              type="range"
              min="4"
              max="128"
              step="4"
              value={contextK}
              onChange={e => setContextK(Number(e.target.value))}
              className="w-full accent-indigo-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono mb-1">
              <span className="text-slate-400">Concurrent Users</span>
              <span className="text-cyan-300 font-bold">{concurrency} reqs</span>
            </div>
            <input
              type="range"
              min="10"
              max="260"
              step="10"
              value={concurrency}
              onChange={e => setConcurrency(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </div>
        </div>

        {/* Toggle AI Layers */}
        <div className="space-y-2">
          <p className="text-[10px] font-mono uppercase tracking-wider text-indigo-400 font-bold">
            Bật / Tắt các tầng của Model & Agent
          </p>
          {[
            { k: 'visionEncoder', label: 'Multimodal Vision (ViT)', desc: 'Đọc ảnh/video patches', icon: Sparkles },
            { k: 'kvCache', label: 'KV Cache (PagedAttention)', desc: 'Đổi thêm VRAM lấy tốc độ sinh chữ 5x', icon: Zap },
            { k: 'moeSparse', label: 'MoE Sparse Routing', desc: 'Giảm FLOPs tính toán (vẫn giữ đủ Weights)', icon: Cpu },
            { k: 'ragVectorDb', label: 'RAG Vector Database', desc: 'Giảm ảo giác (Hallucination)', icon: Database },
            { k: 'mcpTools', label: 'MCP Tool Router', desc: 'Nối Browser / Git / Blender', icon: Bot },
            { k: 'visualCritic', label: 'Visual Critic Loop', desc: 'Tự chụp ảnh & sửa UI/3D', icon: Sliders }
          ].map(item => {
            const Icon = item.icon;
            const on = modules[item.k];
            return (
              <button
                key={item.k}
                onClick={() => toggle(item.k)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-left transition ${
                  on
                    ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-100'
                    : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 text-indigo-400 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold">{item.label}</div>
                    <div className="text-[10px] text-slate-400">{item.desc}</div>
                  </div>
                </div>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${on ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-500'}`}>
                  {on ? 'ON' : 'OFF'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Canvas + Live AI Telemetry */}
      <div className="lg:col-span-2 space-y-4">
        <IsometricCanvas
          nodes={nodes}
          traffic={traffic}
          metrics={{
            ttft: `${ttftMs}ms`,
            decode: `${tokPerSec} tok/s`,
            vram: `${vramGb}/${totalVramBudget}GB`,
            hallucination: hallucinationRisk
          }}
          isDarkMode={isDarkMode}
          heroVisual="/visuals/hero-ai-transformer.jpg"
        />

        <div className={`p-4 rounded-2xl border flex items-start gap-3 ${
          isOom
            ? 'bg-rose-500/10 border-rose-500/40 text-rose-200'
            : !modules.kvCache
              ? 'bg-amber-500/10 border-amber-500/40 text-amber-200'
              : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
        }`}>
          {isOom || !modules.kvCache ? (
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <div className="text-xs font-mono font-bold uppercase tracking-wider">{status}</div>
            <p className="text-xs leading-relaxed opacity-95">
              {isOom
                ? `Cụm ${gpuCount}x H100 (${totalVramBudget}GB VRAM) bị tràn bộ nhớ (${vramGb}GB) cho model ${modelParamsB}B (${quant.toUpperCase()}) với Context ${contextK}K × ${concurrency} users! Hãy tăng số GPU, chuyển sang FP8/INT4 hoặc giảm Context/Concurrency.`
                : !modules.kvCache
                  ? 'Đang tắt KV Cache: mỗi chữ sinh ra phải tính lại toàn bộ ma trận Attention từ đầu khiến tốc độ tụt còn ~16 tok/s.'
                  : `Hệ thống AI đạt trạng thái tối ưu: TTFT ${ttftMs}ms, tốc độ sinh ${tokPerSec} tok/s, mức độ tin cậy ${hallucinationRisk}.`}
            </p>
          </div>
        </div>

        {/* LLM Fundamentals, Production Serving & AI Data Center Notes */}
        <div className={`rounded-2xl border overflow-hidden ${
          isDarkMode ? 'bg-[#121722] border-[#1f293d]' : 'bg-white border-slate-200'
        }`}>
          <button
            type="button"
            onClick={() => setShowNotes(s => !s)}
            className="w-full px-4 py-3 flex items-center justify-between text-xs font-mono font-bold text-indigo-300 hover:bg-slate-800/40 transition"
          >
            <span className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-400" />
              Ghi chú Chuyên sâu: Cấu tạo LLM, Thực tế hóa, AI Data Center &amp; Tối ưu
            </span>
            {showNotes ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showNotes && (
            <div className="px-4 pb-4 pt-2 grid grid-cols-1 md:grid-cols-2 gap-2.5 border-t border-slate-800/80 text-[11px] leading-relaxed">
              <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1">
                <div className="font-mono font-bold text-sky-300">1. Mô hình LLM cơ bản gồm gì?</div>
                <p className="text-slate-300">
                  <code>Tokenizer/ViT → Embedding + RoPE → N tầng [Multi-Head Attention + FFN/MoE] → Softmax Sampling</code>.
                  Gồm 2 pha: <strong>Prefill</strong> (đọc toàn bộ prompt song song — nghẽn Compute) và <strong>Decode</strong> (sinh từng token nối tiếp — nghẽn băng thông VRAM).
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1">
                <div className="font-mono font-bold text-amber-300">2. Thực tế hóa (Production) cần thêm gì &amp; vì sao?</div>
                <p className="text-slate-300">
                  Cần <strong>vLLM/SGLang</strong> (Continuous Batching + PagedAttention chống phân mảnh VRAM), <strong>tách cụm Prefill/Decode</strong> (tránh prompt dài làm lag user khác), <strong>Prefix-Aware Router</strong>, <strong>RAG</strong> (giảm ảo giác), <strong>Rate Limit &amp; Safety Guardrails</strong>.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1">
                <div className="font-mono font-bold text-emerald-300">3. 1 AI Data Center cần gì &amp; thiết kế ra sao?</div>
                <p className="text-slate-300">
                  <strong>GPU Pods</strong> (8x H100/B200 nối <strong>NVLink 900GB/s+</strong> cho Tensor Parallelism) + <strong>InfiniBand/RoCE 400–800G</strong> (mạng RDMA liên node không nghẽn) + <strong>Parallel NVMe Storage</strong> (nạp weights hàng trăm GB) + <strong>Điện 80–120 kW/rack &amp; Liquid Cooling</strong> (làm mát chất lỏng trực tiếp).
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1">
                <div className="font-mono font-bold text-purple-300">4. Các cách tối ưu sống còn (giảm 5–10x chi phí)</div>
                <p className="text-slate-300">
                  <strong>Quantization (FP8/INT4)</strong> giảm 2–4x VRAM; <strong>Prefix KV Caching</strong> tái dùng System Prompt (-70% TTFT); <strong>Speculative Decoding</strong> dùng model nhỏ đoán trước 5 token tăng tốc 2–3x; <strong>Model Routing</strong> đẩy câu dễ sang model nhẹ.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-indigo-950/50 border border-indigo-500/35 space-y-1 md:col-span-2">
                <div className="font-mono font-bold text-cyan-300">5. Khác biệt: Gọi LLM API thuần vs Dùng Agent có sẵn (Antigravity / Claude Code / ChatGPT)</div>
                <p className="text-slate-300">
                  <strong>LLM API thuần (Stateless):</strong> Bạn gửi 1 HTTP request (prompt) → nhận text/JSON trả về; không tự nhớ lịch sử, không tự mở file hay chạy lệnh — đổi lại <strong>rẻ, nhanh, kiểm soát 100%</strong> khi tích hợp vào sản phẩm SaaS.{' '}
                  <strong>Agent có sẵn (Agent Harness):</strong> Là lớp khung bọc quanh API gồm <em>Memory/Compaction + Tool/MCP Executor + Retry Loop + Guardrails</em> để tự làm việc nhiều bước (code → chạy test → chụp ảnh → tự sửa).
                  <span className="block mt-1 text-indigo-300 font-mono text-[10px]">
                    Từ khóa research: Stateless LLM API vs Agent Harness · Tool Calling · Context Compaction · vLLM PagedAttention · Tensor Parallelism · NVLink vs InfiniBand RDMA
                  </span>
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
