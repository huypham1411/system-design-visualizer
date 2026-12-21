/**
 * 🛡️ ARCHITECTURE FLOW VALIDATOR (CISCO-STYLE BUILDER)
 * ============================================================================
 * Kiểm định đồ thị kiến trúc do người dùng tự kéo thả & nối dây.
 * Phát hiện lỗi thiết kế thực tế (Web, Networking, AI/LLM), giải thích rõ
 * nguyên nhân kỹ thuật, đề xuất hướng sửa cụ thể và trả về danh sách chặng
 * để chạy animation mô phỏng (hoặc dừng ngay tại điểm lỗi).
 */

export const BUILDER_PALETTE = [
  // Group 1: Web & Cloud
  { kind: 'client', group: 'Web & Cloud', name: 'Web Client', type: 'client', desc: 'Browser / Mobile App', roleTag: 'entry' },
  { kind: 'dns', group: 'Web & Cloud', name: 'DNS Resolver', type: 'dns', desc: 'UDP :53 Domain -> IP', roleTag: 'dns' },
  { kind: 'lb', group: 'Web & Cloud', name: 'Load Balancer', type: 'lb', desc: 'TLS 1.3 + L7 Proxy', roleTag: 'lb' },
  { kind: 'auth', group: 'Web & Cloud', name: 'Auth / Guard', type: 'auth', desc: 'JWT / Rate Limit / Safety', roleTag: 'auth' },
  { kind: 'api', group: 'Web & Cloud', name: 'API Server', type: 'app', desc: 'Stateless Backend', roleTag: 'api' },
  { kind: 'cache', group: 'Web & Cloud', name: 'Redis Cache', type: 'cache', desc: 'RAM Cache (0.2ms)', roleTag: 'cache' },
  { kind: 'queue', group: 'Web & Cloud', name: 'Kafka Queue', type: 'queue', desc: 'Async Message Buffer', roleTag: 'queue' },
  { kind: 'db', group: 'Web & Cloud', name: 'PostgreSQL DB', type: 'db', desc: 'Primary ACID Storage', roleTag: 'db' },

  // Group 2: Networking (Cisco Style)
  { kind: 'pc', group: 'Networking (Cisco)', name: 'PC Host (LAN)', type: 'client', desc: '192.168.1.10 /24', roleTag: 'pc' },
  { kind: 'switch', group: 'Networking (Cisco)', name: 'L2 Switch', type: 'switch', desc: 'MAC CAM Table (VLAN)', roleTag: 'switch' },
  { kind: 'router', group: 'Networking (Cisco)', name: 'Router / NAT', type: 'router', desc: 'GW .1 · SNAT -> Public', roleTag: 'router' },
  { kind: 'firewall', group: 'Networking (Cisco)', name: 'Edge Firewall', type: 'firewall', desc: 'Stateful ACL :443', roleTag: 'firewall' },
  { kind: 'internet', group: 'Networking (Cisco)', name: 'Internet Server', type: 'app', desc: '93.184.216.34 :443', roleTag: 'internet' },

  // Group 3: AI & LLM Pipeline
  { kind: 'prompt', group: 'AI & LLM', name: 'User Prompt', type: 'client', desc: 'UTF-8 Text / Image', roleTag: 'prompt' },
  { kind: 'tok_enc', group: 'AI & LLM', name: 'Tokenizer.encode()', type: 'tokenizer', desc: 'CPU · BPE -> Token IDs', roleTag: 'tok_enc' },
  { kind: 'embed', group: 'AI & LLM', name: 'Embedding (W_E)', type: 'tokenizer', desc: 'GPU · IDs -> Vectors', roleTag: 'embed' },
  { kind: 'transformer', group: 'AI & LLM', name: 'Transformer Layers', type: 'attention', desc: 'Attn + RoPE + FFN', roleTag: 'transformer' },
  { kind: 'kv', group: 'AI & LLM', name: 'KV Cache (VRAM)', type: 'cache', desc: 'PagedAttention K,V', roleTag: 'kv' },
  { kind: 'lm_head', group: 'AI & LLM', name: 'LM Head + Sampling', type: 'gpu', desc: 'W_U Logits -> Next ID', roleTag: 'lm_head' },
  { kind: 'tok_dec', group: 'AI & LLM', name: 'Detokenizer.decode()', type: 'service', desc: 'CPU · ID -> UTF-8 Stream', roleTag: 'tok_dec' },
  { kind: 'agent', group: 'AI & LLM', name: 'Agent Harness', type: 'agent', desc: 'Planner + Memory Loop', roleTag: 'agent' },
  { kind: 'vectordb', group: 'AI & LLM', name: 'Vector DB (RAG)', type: 'vectordb', desc: 'HNSW + Reranker', roleTag: 'vectordb' },
  { kind: 'mcp', group: 'AI & LLM', name: 'MCP Tool Router', type: 'control-plane', desc: 'JSON-RPC Tools', roleTag: 'mcp' }
];

export const BUILDER_PRESETS = [
  {
    id: 'preset-cisco-lan',
    name: 'Mạng LAN → NAT → Internet (Chuẩn)',
    nodes: [
      { id: 'n1', kind: 'pc', roleTag: 'pc', name: 'PC Host (LAN)', type: 'client', desc: '192.168.1.10 /24', x: 10, y: 190 },
      { id: 'n2', kind: 'switch', roleTag: 'switch', name: 'L2 Switch', type: 'switch', desc: 'MAC Table', x: 140, y: 190 },
      { id: 'n3', kind: 'router', roleTag: 'router', name: 'Router / NAT', type: 'router', desc: 'SNAT 203.0.113.5', x: 270, y: 190 },
      { id: 'n4', kind: 'firewall', roleTag: 'firewall', name: 'Edge Firewall', type: 'firewall', desc: 'ALLOW TCP :443', x: 390, y: 145 },
      { id: 'n5', kind: 'internet', roleTag: 'internet', name: 'Internet Server', type: 'app', desc: '93.184.216.34:443', x: 485, y: 105 }
    ],
    links: [
      { id: 'l1', from: 'n1', to: 'n2', label: 'L2 Frame (MAC)' },
      { id: 'l2', from: 'n2', to: 'n3', label: 'Default GW (.1)' },
      { id: 'l3', from: 'n3', to: 'n4', label: 'SNAT Public IP' },
      { id: 'l4', from: 'n4', to: 'n5', label: 'HTTPS :443' }
    ]
  },
  {
    id: 'preset-llm-pipe',
    name: 'LLM Inference Pipeline (Chuẩn)',
    nodes: [
      { id: 'n1', kind: 'prompt', roleTag: 'prompt', name: 'User Prompt', type: 'client', desc: 'UTF-8 Text', x: 0, y: 185 },
      { id: 'n2', kind: 'tok_enc', roleTag: 'tok_enc', name: 'Tokenizer.encode()', type: 'tokenizer', desc: 'CPU BPE', x: 125, y: 100 },
      { id: 'n3', kind: 'embed', roleTag: 'embed', name: 'Embedding (W_E)', type: 'tokenizer', desc: 'GPU Vectors', x: 255, y: 100 },
      { id: 'n4', kind: 'transformer', roleTag: 'transformer', name: 'Transformer Layers', type: 'attention', desc: 'Attn + RoPE', x: 395, y: 155 },
      { id: 'n5', kind: 'lm_head', roleTag: 'lm_head', name: 'LM Head + Sampling', type: 'gpu', desc: 'W_U -> Next ID', x: 345, y: 285 },
      { id: 'n6', kind: 'tok_dec', roleTag: 'tok_dec', name: 'Detokenizer.decode()', type: 'service', desc: 'CPU -> UTF-8', x: 165, y: 285 }
    ],
    links: [
      { id: 'l1', from: 'n1', to: 'n2', label: 'Raw Text' },
      { id: 'l2', from: 'n2', to: 'n3', label: 'Token IDs' },
      { id: 'l3', from: 'n3', to: 'n4', label: 'Vectors' },
      { id: 'l4', from: 'n4', to: 'n5', label: 'Final Hidden' },
      { id: 'l5', from: 'n5', to: 'n6', label: 'Next Token ID' },
      { id: 'l6', from: 'n6', to: 'n1', label: 'SSE Stream' }
    ]
  },
  {
    id: 'preset-bad-demo',
    name: 'Mẫu Cố Tình Nối Sai (Để Test Chẩn Đoán)',
    nodes: [
      { id: 'n1', kind: 'prompt', roleTag: 'prompt', name: 'User Prompt', type: 'client', desc: 'UTF-8 Text', x: 40, y: 185 },
      { id: 'n2', kind: 'transformer', roleTag: 'transformer', name: 'Transformer Layers', type: 'attention', desc: 'Attn + RoPE', x: 260, y: 185 },
      { id: 'n3', kind: 'db', roleTag: 'db', name: 'PostgreSQL DB', type: 'db', desc: 'Primary SQL', x: 440, y: 185 }
    ],
    links: [
      { id: 'l1', from: 'n1', to: 'n2', label: 'Raw Prompt trực tiếp?' },
      { id: 'l2', from: 'n2', to: 'n1', label: 'Trả ngược về User?' }
    ]
  }
];

/**
 * Validate user-constructed graph and return:
 * - valid: boolean
 * - errors: [{ code, linkId?, nodeId?, title, reason, suggestion }]
 * - warnings: [{ title, detail }]
 * - simulationHops: ordered hops for animated playback (stops at first broken edge if invalid!)
 */
export function validateUserArchitecture(nodes, links) {
  const errors = [];
  const warnings = [];
  const nodeMap = new Map(nodes.map(n => [n.id, n]));

  if (nodes.length === 0) {
    return {
      valid: false,
      errors: [{
        code: 'EMPTY_CANVAS',
        title: 'Chưa có khối kiến trúc nào trên bản vẽ',
        reason: 'Canvas đang trống nên không có hệ thống nào để kiểm định hoặc chạy luồng.',
        suggestion: 'Bấm chọn các khối ở bảng bên trái (ví dụ: Web Client / PC Host / User Prompt) hoặc tải 1 Preset mẫu để bắt đầu.'
      }],
      warnings,
      simulationHops: []
    };
  }

  // 1. Check Entry Node
  const entryNodes = nodes.filter(n => n.type === 'client');
  if (entryNodes.length === 0) {
    errors.push({
      code: 'NO_ENTRY_NODE',
      title: 'Thiếu điểm khởi phát yêu cầu (Client / PC Host / User Prompt)',
      reason: 'Mọi hệ thống cần một nguồn phát request/gói tin (Web Client, PC Host hoặc User Prompt) để bắt đầu chu kỳ.',
      suggestion: 'Thêm ít nhất 1 khối thuộc loại Client (Web Client, PC Host hoặc User Prompt) rồi nối dây từ nó đi.'
    });
  }

  if (links.length === 0) {
    errors.push({
      code: 'NO_LINKS',
      title: 'Chưa có đường kết nối nào giữa các khối',
      reason: 'Các khối đang đứng rời rạc, gói tin/dữ liệu chưa có đường truyền để di chuyển.',
      suggestion: 'Bật chế độ "Nối dây", chọn khối nguồn rồi chọn khối đích để tạo kết nối.'
    });
  }

  // Track connectivity
  const connectedIds = new Set();
  const hasLb = nodes.some(n => n.roleTag === 'lb' || n.type === 'lb');
  const hasRouter = nodes.some(n => n.roleTag === 'router' || n.type === 'router');

  // 2. Inspect every link against real engineering rules
  for (const link of links) {
    const src = nodeMap.get(link.from);
    const dst = nodeMap.get(link.to);
    if (!src || !dst) continue;
    connectedIds.add(src.id);
    connectedIds.add(dst.id);

    const sTag = src.roleTag || src.type;
    const dTag = dst.roleTag || dst.type;

    // Rule A: Client -> DB directly
    if (src.type === 'client' && dst.type === 'db') {
      errors.push({
        code: 'CLIENT_TO_DB_DIRECT',
        linkId: link.id,
        title: `Nối tắt nguy hiểm: ${src.name} → ${dst.name}`,
        reason: 'Trình duyệt / Client KHÔNG BAO GIỜ được kết nối trực tiếp vào Database! Làm vậy sẽ lộ mật khẩu DB, không kiểm soát được phân quyền, dễ bị SQL Injection và làm cạn kiệt Connection Pool ngay lập tức.',
        suggestion: `Xóa dây nối ${src.name} → ${dst.name}. Chèn thêm "API Server" (và tốt nhất cả "Load Balancer") ở giữa: ${src.name} → Load Balancer → API Server → ${dst.name}.`
      });
    }

    // Rule B: Client -> Redis Cache directly
    if (src.type === 'client' && dst.type === 'cache') {
      errors.push({
        code: 'CLIENT_TO_CACHE_DIRECT',
        linkId: link.id,
        title: `Sai tầng truy cập: ${src.name} → ${dst.name}`,
        reason: 'Redis / KV Cache là tầng nhớ đệm nội bộ nằm trong Private Network, không mở trực tiếp cho Client bên ngoài truy cập.',
        suggestion: `Đặt "API Server" ở giữa để thực hiện mô hình Cache-Aside: ${src.name} → API Server → ${dst.name}.`
      });
    }

    // Rule C: API -> Client directly while Load Balancer exists
    if ((sTag === 'api' || src.type === 'app') && dst.type === 'client' && hasLb && sTag !== 'internet') {
      errors.push({
        code: 'API_BYPASS_LB',
        linkId: link.id,
        title: `Sai đường trả về: ${src.name} → ${dst.name} (nhảy cóc qua Load Balancer)`,
        reason: 'Phiên TCP/TLS của Client kết thúc tại Load Balancer. API Server nằm trong Private Subnet không thể trả HTTP 200 trực tiếp ra trình duyệt.',
        suggestion: `Đổi đường trả về đi qua Load Balancer: ${src.name} → Load Balancer → ${dst.name}.`
      });
    }

    // Rule D: PC (LAN Private IP) -> Internet Server directly without Router/NAT
    if (sTag === 'pc' && dTag === 'internet') {
      errors.push({
        code: 'PC_TO_INTERNET_NO_NAT',
        linkId: link.id,
        title: `Thiếu Router / NAT: ${src.name} → ${dst.name}`,
        reason: 'PC trong mạng LAN dùng Private IP (192.168.x.x theo RFC 1918), KHÔNG THỂ định tuyến trực tiếp ra ngoài Internet công cộng!',
        suggestion: `Chèn "Router / NAT" (và tùy chọn "L2 Switch" + "Edge Firewall") ở giữa để dịch Private IP sang Public IP: ${src.name} → L2 Switch → Router / NAT → Edge Firewall → ${dst.name}.`
      });
    }

    // Rule E: L2 Switch -> Internet Server directly without Router
    if (sTag === 'switch' && dTag === 'internet') {
      errors.push({
        code: 'SWITCH_TO_INTERNET_NO_ROUTER',
        linkId: link.id,
        title: `L2 Switch không thể định tuyến ra Internet (${src.name} → ${dst.name})`,
        reason: 'L2 Switch chỉ chuyển khung Ethernet trong cùng 1 Subnet dựa trên địa chỉ MAC, không có bảng định tuyến L3 hay chức năng NAT.',
        suggestion: `Nối ${src.name} → Router / NAT → (Edge Firewall) → ${dst.name}.`
      });
    }

    // Rule F: User Prompt -> Transformer directly (skipping Tokenizer!)
    if (src.type === 'client' && dst.type === 'attention') {
      errors.push({
        code: 'PROMPT_SKIP_TOKENIZER',
        linkId: link.id,
        title: `Thiếu tầng Tokenizer: ${src.name} → ${dst.name}`,
        reason: 'Mạng nơ-ron Transformer KHÔNG đọc được chuỗi ký tự UTF-8 thô! Nó bắt buộc phải nhận ma trận Dense Vectors đã được số hóa.',
        suggestion: `Xóa dây nối tắt này và chèn "Tokenizer.encode()" (CPU) + "Embedding (W_E)" (GPU) vào trước Transformer: ${src.name} → Tokenizer.encode() → Embedding (W_E) → ${dst.name}.`
      });
    }

    // Rule G: Transformer -> User Prompt or Transformer -> Tokenizer.encode() directly!
    if (src.type === 'attention' && (dst.type === 'client' || dTag === 'tok_enc')) {
      errors.push({
        code: 'TRANSFORMER_WRONG_OUTPUT',
        linkId: link.id,
        title: `Sai luồng ngõ ra LLM: ${src.name} → ${dst.name}`,
        reason: 'Tầng Transformer xuất ra Hidden Vector nhiều nghìn chiều (fp16), KHÔNG phải văn bản đọc được và KHÔNG quay ngược lại Input Tokenizer!',
        suggestion: `Nối ngõ ra chuẩn của Decoder-only LLM: ${src.name} → LM Head + Sampling (chấm điểm Logits & chọn Next Token ID) → Detokenizer.decode() (đổi ID ra chữ) → User.`
      });
    }

    // Rule H: Vector DB (RAG) -> Transformer directly
    if (src.type === 'vectordb' && dst.type === 'attention') {
      errors.push({
        code: 'VDB_TO_LLM_DIRECT',
        linkId: link.id,
        title: `Sai luồng RAG: ${src.name} → ${dst.name}`,
        reason: 'Vector Database chỉ trả về Top-K đoạn văn bản gần nghĩa chứ KHÔNG tự gọi LLM hay tự lắp ghép System Prompt.',
        suggestion: `Nối Vector DB trả kết quả về "Agent Harness" (hoặc "API Server"), rồi Agent mới ghép tài liệu vào Prompt gửi tới LLM.`
      });
    }

    // Rule I: PC -> Edge Firewall without Router in LAN
    if (sTag === 'pc' && dTag === 'firewall' && !hasRouter) {
      warnings.push({
        title: 'Gợi ý mạng LAN: Nên có Router / NAT làm Default Gateway',
        detail: `Nếu ${src.name} đang dùng Private IP nội bộ, bạn cần Router/NAT (hoặc Firewall kiêm NAT Gateway) để dịch địa chỉ trước khi ra Internet.`
      });
    }
  }

  // 3. Check Orphan Nodes (nodes with 0 links)
  if (links.length > 0) {
    const orphans = nodes.filter(n => !connectedIds.has(n.id));
    for (const orp of orphans) {
      errors.push({
        code: 'ORPHAN_NODE',
        nodeId: orp.id,
        title: `Khối bị cô lập (chưa nối dây): "${orp.name}"`,
        reason: `Khối "${orp.name}" đang đứng lẻ loi trên sơ đồ, không nhận và cũng không gửi dữ liệu cho bất kỳ thành phần nào.`,
        suggestion: `Nối dây cho "${orp.name}" vào luồng chính hoặc bấm nút Xóa nếu bạn không dùng khối này.`
      });
    }
  }

  // 4. Production Best-Practice Warnings (only when no fatal errors)
  if (errors.length === 0) {
    const hasApi = nodes.some(n => n.roleTag === 'api');
    const hasDb = nodes.some(n => n.type === 'db');
    const hasCache = nodes.some(n => n.type === 'cache');
    const hasTransformer = nodes.some(n => n.type === 'attention');
    const hasLmHead = nodes.some(n => n.roleTag === 'lm_head');

    if (hasApi && hasDb && !hasCache) {
      warnings.push({
        title: 'Gợi ý tối ưu hiệu năng Web: Thêm Redis Cache',
        detail: 'Hệ thống chạy đúng nhưng mọi lượt đọc đang chạm thẳng DB. Thêm Redis Cache (Cache-Aside) sẽ giảm tới ~90% tải DB.'
      });
    }
    if (hasTransformer && !hasLmHead) {
      warnings.push({
        title: 'Gợi ý hoàn thiện LLM: Thêm LM Head + Sampling & Detokenizer',
        detail: 'Để khép kín trọn vẹn 1 chu kỳ sinh chữ, hãy nối tiếp Transformer → LM Head + Sampling → Detokenizer.decode() → User.'
      });
    }
  }

  // 5. Build ordered simulation hops (BFS/path walk starting from first entry node, or link order)
  const simulationHops = [];
  const badLinkIds = new Set(errors.filter(e => e.linkId).map(e => e.linkId));

  // Order links starting from entry nodes via simple walk
  const visitedLinks = new Set();
  const orderedLinks = [];
  const startIds = entryNodes.length > 0 ? entryNodes.map(n => n.id) : (nodes[0] ? [nodes[0].id] : []);
  const queue = [...startIds];
  const visitedNodes = new Set(startIds);

  while (queue.length > 0) {
    const curr = queue.shift();
    for (const l of links) {
      if (l.from === curr && !visitedLinks.has(l.id)) {
        visitedLinks.add(l.id);
        orderedLinks.push(l);
        if (!visitedNodes.has(l.to)) {
          visitedNodes.add(l.to);
          queue.push(l.to);
        }
      }
    }
  }
  // Append any remaining links
  for (const l of links) {
    if (!visitedLinks.has(l.id)) orderedLinks.push(l);
  }

  for (const l of orderedLinks) {
    const isBad = badLinkIds.has(l.id);
    const errObj = errors.find(e => e.linkId === l.id);
    simulationHops.push({
      phase: isBad ? 'ERR' : 'FLOW',
      fromId: l.from,
      toId: l.to,
      edgeFrom: l.from,
      edgeTo: l.to,
      reverse: false,
      color: isBad ? '#ef4444' : '#10b981',
      label: isBad ? `SAI: ${errObj?.code || 'INVALID LINK'}` : (l.label || 'Forward'),
      linkId: l.id
    });
    if (isBad) break; // Stop animation right at the invalid connection!
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    simulationHops
  };
}
