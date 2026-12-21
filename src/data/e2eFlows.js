/**
 * 🔄 END-TO-END FULL SYSTEM CYCLES (CLOSED-LOOP SIMULATIONS)
 * ============================================================================
 * Mỗi hệ thống mô tả 1 chu kỳ hoạt động KHÉP KÍN, XUYÊN SUỐT từ đầu đến cuối
 * trên cùng 1 sơ đồ tổng thể (không cắt lẻ thành từng mảnh rời rạc).
 */

export const E2E_FLOWS = [
  {
    id: 'llm-full-cycle',
    title: 'LLM Inference Full Cycle (Decoder-Only Transformer)',
    subtitle: 'Chu kỳ khép kín: Raw Prompt → Tokenizer (CPU) → Embedding (W_E) → Transformer + KV Cache → LM Head + Sampling → Detokenizer → Stream User + Vòng lặp Autoregressive',
    badge: 'AI / LLM PIPELINE',
    accent: '#818cf8',
    heroVisual: '/visuals/hero-ai-transformer.jpg',
    keyFact: 'Transformer KHÔNG trả ngược về Input Tokenizer! Ngõ ra đi thẳng qua LM Head (W_U) → Softmax Sampling → Detokenizer (CPU) để stream về User, đồng thời nạp vòng Token ID mới vào Embedding cho bước sinh chữ tiếp theo.',
    nodes: [
      { id: 'user', name: 'User Prompt / UI', type: 'client', x: 0, y: 190, status: 'active', desc: 'UTF-8 Input & SSE Stream' },
      { id: 'tok_enc', name: 'Tokenizer.encode()', type: 'tokenizer', x: 130, y: 100, status: 'active', desc: 'CPU · BPE -> Token IDs' },
      { id: 'embed', name: 'Embedding (W_E)', type: 'tokenizer', x: 265, y: 100, status: 'active', desc: 'GPU · IDs -> 8192-d Vec' },
      { id: 'transformer', name: 'N× Transformer', type: 'attention', x: 400, y: 155, status: 'busy', desc: 'Attn + RoPE + MoE FFN' },
      { id: 'kv', name: 'KV Cache (VRAM)', type: 'cache', x: 400, y: 35, status: 'active', desc: 'PagedAttention K,V' },
      { id: 'lm_head', name: 'LM Head + Sampling', type: 'gpu', x: 355, y: 295, status: 'active', desc: 'W_U Logits -> Top-P ID' },
      { id: 'tok_dec', name: 'Detokenizer.decode()', type: 'service', x: 165, y: 295, status: 'active', desc: 'CPU · ID 995 -> "bạn"' }
    ],
    traffic: [
      { from: 'user', to: 'tok_enc', label: '1. Raw Text', active: true, color: '#38bdf8' },
      { from: 'tok_enc', to: 'embed', label: '2. Token IDs', active: true, color: '#818cf8' },
      { from: 'embed', to: 'transformer', label: '3. Dense Vectors', active: true, color: '#a855f7' },
      { from: 'transformer', to: 'kv', label: '4. Store/Read K,V', active: true, color: '#f59e0b' },
      { from: 'transformer', to: 'lm_head', label: '5. Final Hidden', active: true, color: '#14b8a6' },
      { from: 'lm_head', to: 'tok_dec', label: '6. Next Token ID', active: true, color: '#10b981' },
      { from: 'tok_dec', to: 'user', label: '7. SSE Stream Chunk', active: true, color: '#10b981' },
      { from: 'lm_head', to: 'embed', label: '8. Autoreg Loop (ID)', active: true, color: '#f43f5e' }
    ],
    hops: [
      {
        phase: 'ENCODE (CPU)',
        fromId: 'user',
        toId: 'tok_enc',
        edgeFrom: 'user',
        edgeTo: 'tok_enc',
        reverse: false,
        color: '#38bdf8',
        label: 'Raw Prompt -> BPE Encode',
        payloadIn: '"Xin chào AI"',
        payloadOut: 'Tokens: ["Xin", "Ġchào", "ĠAI"] -> IDs [55, 258, 92684, 15592]',
        detail: 'User gửi chuỗi UTF-8 thô. Tokenizer chạy trên CPU cắt câu thành các mảnh subword (BPE/SentencePiece) và tra từ điển 128k để ra mảng số nguyên Token IDs.'
      },
      {
        phase: 'EMBED (GPU)',
        fromId: 'tok_enc',
        toId: 'embed',
        edgeFrom: 'tok_enc',
        edgeTo: 'embed',
        reverse: false,
        color: '#818cf8',
        label: 'Token IDs -> W_E Lookup',
        payloadIn: 'int32[4] = [55, 258, 92684, 15592]',
        payloadOut: 'Tensor fp16[4, 8192] (Dense Semantic Vectors)',
        detail: 'Mảng Token IDs được nạp vào GPU và tra bảng ma trận Input Embedding W_E (128,256 × 8,192). Mỗi số nguyên biến thành một vector 8,192 chiều mang ngữ nghĩa.'
      },
      {
        phase: 'PREFILL (GPU)',
        fromId: 'embed',
        toId: 'transformer',
        edgeFrom: 'embed',
        edgeTo: 'transformer',
        reverse: false,
        color: '#a855f7',
        label: 'N× Transformer Blocks',
        payloadIn: 'Tensor fp16[4, 8192]',
        payloadOut: 'Contextual Hidden States fp16[4, 8192]',
        detail: 'Ma trận vector đi xuyên qua 80 tầng Transformer (Multi-Head Self-Attention + RoPE xoay vị trí Q/K + MoE/SwiGLU FFN). Toàn bộ prompt được xử lý song song (Compute-Bound).'
      },
      {
        phase: 'KV CACHE',
        fromId: 'transformer',
        toId: 'kv',
        edgeFrom: 'transformer',
        edgeTo: 'kv',
        reverse: false,
        color: '#f59e0b',
        label: 'Write K, V to HBM3 VRAM',
        payloadIn: 'Key & Value Tensors của 4 tokens prompt',
        payloadOut: 'PagedAttention Blocks Cached in HBM3',
        detail: 'Các ma trận Key và Value của toàn bộ prompt được lưu vào KV Cache trên VRAM để các bước sinh chữ sau KHÔNG phải tính lại O(N²) từ đầu.'
      },
      {
        phase: 'UNEMBED',
        fromId: 'transformer',
        toId: 'lm_head',
        edgeFrom: 'transformer',
        edgeTo: 'lm_head',
        reverse: false,
        color: '#14b8a6',
        label: 'LM Head (W_U) + Softmax',
        payloadIn: 'Last Token Hidden Vector fp16[1, 8192]',
        payloadOut: 'Logits[128,256] -> Top-P Sampling -> Next Token ID = 995',
        detail: 'Vector ẩn cuối cùng đi qua lớp tuyến tính LM Head (W_U) để chấm điểm cho cả 128,256 từ trong từ điển, rồi Softmax + Temperature/Top-P chọn ra đúng 1 Token ID kế tiếp (vd: 995).'
      },
      {
        phase: 'DETOKEN (CPU)',
        fromId: 'lm_head',
        toId: 'tok_dec',
        edgeFrom: 'lm_head',
        edgeTo: 'tok_dec',
        reverse: false,
        color: '#10b981',
        label: 'Decode Token ID -> UTF-8',
        payloadIn: 'next_token_id = 995',
        payloadOut: 'UTF-8 Chunk: " bạn"',
        detail: 'Token ID mới được đẩy ra Detokenizer (hàm tokenizer.decode() trên CPU) để đổi ngược từ số nguyên 995 về chuỗi chữ đọc được — KHÔNG đi ngược lại qua tầng Transformer!'
      },
      {
        phase: 'SSE STREAM',
        fromId: 'tok_dec',
        toId: 'user',
        edgeFrom: 'tok_dec',
        edgeTo: 'user',
        reverse: false,
        color: '#10b981',
        label: 'Stream " bạn" to Browser',
        payloadIn: 'data: {"delta": " bạn"}',
        payloadOut: 'UI hiển thị chữ mới ngay lập tức (TTFT)',
        detail: 'Server gửi mảnh chữ đầu tiên qua kết nối Server-Sent Events (SSE) về màn hình người dùng mà không cần chờ sinh xong cả đoạn văn.'
      },
      {
        phase: 'AUTOREG LOOP',
        fromId: 'lm_head',
        toId: 'embed',
        edgeFrom: 'lm_head',
        edgeTo: 'embed',
        reverse: false,
        color: '#f43f5e',
        label: 'Feed ID 995 -> Next Decode Step',
        payloadIn: 'Token ID [995] (1 token mới)',
        payloadOut: 'Lặp bước 2→7 dùng lại KV Cache cho tới <EOS>',
        detail: 'ĐỒNG THỜI, Token ID 995 được nạp vòng lại vào Embedding W_E để sinh token thứ 2, thứ 3... Mỗi bước Decode chỉ đọc KV Cache cũ (O(N)) cho đến khi model xuất token kết thúc <EOS>!'
      }
    ]
  },

  {
    id: 'web-full-cycle',
    title: 'Web Request Full Cycle (DNS → LB → API → Cache/DB → HTTPS)',
    subtitle: 'Chu kỳ trọn vẹn 1 HTTPS Request từ lúc gõ URL đến khi nhận JSON 200 OK quay về đúng qua Load Balancer',
    badge: 'WEB ARCHITECTURE',
    accent: '#06b6d4',
    heroVisual: null,
    keyFact: 'Phiên TCP/TLS của Client kết thúc tại Load Balancer. Do đó response BẮT BUỘC đi ngược API → Load Balancer (mã hóa lại HTTPS) → Browser, không bao giờ nhảy cóc từ API về thẳng Client.',
    nodes: [
      { id: 'client', name: 'Web Browser', type: 'client', x: 0, y: 185, status: 'active', desc: 'GET /api/users/42' },
      { id: 'dns', name: 'DNS Resolver', type: 'dns', x: 145, y: 55, status: 'active', desc: '1.1.1.1 (UDP 53)' },
      { id: 'lb', name: 'Load Balancer', type: 'lb', x: 190, y: 205, status: 'active', desc: 'TLS 1.3 Termination' },
      { id: 'api', name: 'API Server', type: 'app', x: 345, y: 195, status: 'active', desc: 'Cache-Aside Handler' },
      { id: 'cache', name: 'Redis Cache', type: 'cache', x: 465, y: 75, status: 'active', desc: 'RAM (0.2ms)' },
      { id: 'db', name: 'PostgreSQL DB', type: 'db', x: 475, y: 275, status: 'active', desc: 'B-Tree Index (2ms)' }
    ],
    traffic: [
      { from: 'client', to: 'dns', label: 'DNS Query', active: true, color: '#f59e0b' },
      { from: 'client', to: 'lb', label: 'HTTPS (TLS 1.3)', active: true, color: '#06b6d4' },
      { from: 'lb', to: 'api', label: 'Internal HTTP', active: true, color: '#38bdf8' },
      { from: 'api', to: 'cache', label: 'GET / SET Redis', active: true, color: '#a855f7' },
      { from: 'api', to: 'db', label: 'SQL Index Scan', active: true, color: '#f59e0b' }
    ],
    hops: [
      {
        phase: 'DNS QUERY',
        fromId: 'client',
        toId: 'dns',
        edgeFrom: 'client',
        edgeTo: 'dns',
        reverse: false,
        color: '#f59e0b',
        label: 'Resolve api.example.com',
        payloadIn: 'UDP :53 Query A api.example.com',
        payloadOut: 'Waiting Recursive/Iterative Lookup',
        detail: 'Trình duyệt chưa có IP trong Local Cache nên gửi truy vấn DNS (UDP 53) tới Recursive Resolver (1.1.1.1).'
      },
      {
        phase: 'DNS REPLY',
        fromId: 'dns',
        toId: 'client',
        edgeFrom: 'client',
        edgeTo: 'dns',
        reverse: true,
        color: '#10b981',
        label: 'A Record: 104.21.4.1',
        payloadIn: 'Authoritative Record (TTL 300s)',
        payloadOut: 'IP = 104.21.4.1 (Saved to OS Cache)',
        detail: 'DNS Resolver trả về địa chỉ IP của Load Balancer Edge (104.21.4.1) kèm thời gian sống TTL 300 giây.'
      },
      {
        phase: 'TLS + HTTPS',
        fromId: 'client',
        toId: 'lb',
        edgeFrom: 'client',
        edgeTo: 'lb',
        reverse: false,
        color: '#06b6d4',
        label: 'TCP+TLS 1.3 -> GET /users/42',
        payloadIn: 'TCP 1 RTT + TLS 1.3 1 RTT = 2 RTT',
        payloadOut: 'HTTPS GET /api/users/42 (Encrypted)',
        detail: 'Browser bắt tay TCP + TLS 1.3 với Load Balancer, sau đó gửi HTTP Request đã mã hóa qua kênh HTTPS.'
      },
      {
        phase: 'PROXY',
        fromId: 'lb',
        toId: 'api',
        edgeFrom: 'lb',
        edgeTo: 'api',
        reverse: false,
        color: '#38bdf8',
        label: 'SSL Offload -> Internal HTTP',
        payloadIn: 'Decrypted HTTP + X-Forwarded-For',
        payloadOut: 'Routed to Healthy API Pod #2',
        detail: 'Load Balancer giải mã SSL (TLS Termination), gắn header X-Forwarded-For và chuyển tiếp request vào Private Subnet.'
      },
      {
        phase: 'CACHE MISS',
        fromId: 'api',
        toId: 'cache',
        edgeFrom: 'api',
        edgeTo: 'cache',
        reverse: false,
        color: '#a855f7',
        label: 'GET user:42 -> MISS (0.2ms)',
        payloadIn: 'Redis GET user:42',
        payloadOut: 'nil (Cache Miss -> Fallback to DB)',
        detail: 'Theo mẫu Cache-Aside, API kiểm tra Redis trước. Key chưa tồn tại (Cache Miss) nên API buộc phải đọc xuống DB.'
      },
      {
        phase: 'DB READ',
        fromId: 'api',
        toId: 'db',
        edgeFrom: 'api',
        edgeTo: 'db',
        reverse: false,
        color: '#f59e0b',
        label: 'SELECT * FROM users WHERE id=42',
        payloadIn: 'Prepared SQL via Connection Pool',
        payloadOut: 'B-Tree Primary Key Index Scan (~2ms)',
        detail: 'API lấy 1 kết nối có sẵn từ Connection Pool và truy vấn bảng users qua B-Tree Index.'
      },
      {
        phase: 'DB RETURN',
        fromId: 'db',
        toId: 'api',
        edgeFrom: 'api',
        edgeTo: 'db',
        reverse: true,
        color: '#10b981',
        label: 'Row {id:42, name:"Huy"}',
        payloadIn: '8KB Page from Buffer Pool',
        payloadOut: 'User Record Returned to API',
        detail: 'PostgreSQL trả bản ghi về API Server.'
      },
      {
        phase: 'CACHE FILL',
        fromId: 'api',
        toId: 'cache',
        edgeFrom: 'api',
        edgeTo: 'cache',
        reverse: false,
        color: '#a855f7',
        label: 'SET user:42 TTL 300s+Jitter',
        payloadIn: 'Serialized JSON + Random Jitter',
        payloadOut: 'Cached for Next 90% Requests',
        detail: 'API nạp bản ghi vào Redis kèm TTL + Jitter để các lượt đọc kế tiếp đạt tốc độ RAM (~0.2ms).'
      },
      {
        phase: 'RES INTERNAL',
        fromId: 'api',
        toId: 'lb',
        edgeFrom: 'lb',
        edgeTo: 'api',
        reverse: true,
        color: '#10b981',
        label: 'HTTP 200 OK (Gzip JSON)',
        payloadIn: 'JSON Payload Compressed',
        payloadOut: 'Returned to Load Balancer',
        detail: 'API trả HTTP 200 OK ngược về Load Balancer trên kết nối nội bộ.'
      },
      {
        phase: 'HTTPS 200',
        fromId: 'lb',
        toId: 'client',
        edgeFrom: 'client',
        edgeTo: 'lb',
        reverse: true,
        color: '#10b981',
        label: 'Encrypted HTTPS 200 OK',
        payloadIn: 'TLS Re-Encrypted Response',
        payloadOut: 'Browser Parses JSON & Renders UI',
        detail: 'Load Balancer mã hóa lại bằng khóa phiên TLS và gửi gói HTTP 200 OK về trình duyệt — khép kín trọn vẹn 1 chu kỳ!'
      }
    ]
  },

  {
    id: 'network-nat-cycle',
    title: 'Network Packet Full Cycle (LAN → Switch → NAT → Firewall → Reverse NAT)',
    subtitle: 'Theo dõi sát từng lớp OSI (L2 MAC, L3 IP, L4 Port) khi 1 gói tin đi từ LAN Private ra Internet và quay về đúng máy',
    badge: 'COMPUTER NETWORKING',
    accent: '#38bdf8',
    heroVisual: '/visuals/hero-network-topology.png',
    keyFact: 'Router ghi nhớ cặp ánh xạ Private:Port ↔ Public:Port trong bảng NAT (PAT). Nhờ vậy khi Web Server trả gói về Public IP chung, Router biết chính xác phải giao lại cho PC-A thay vì PC-B.',
    nodes: [
      { id: 'pc', name: 'Client PC-A', type: 'client', x: 0, y: 195, status: 'active', desc: '192.168.1.10/24' },
      { id: 'sw', name: 'L2 Switch', type: 'switch', x: 125, y: 195, status: 'active', desc: 'MAC CAM Table' },
      { id: 'router', name: 'Router / NAT', type: 'router', x: 255, y: 195, status: 'busy', desc: 'LAN .1 -> WAN 203.0.113.5' },
      { id: 'fw', name: 'Edge Firewall', type: 'firewall', x: 375, y: 155, status: 'active', desc: 'Stateful ACL :443' },
      { id: 'web', name: 'Internet Server', type: 'app', x: 475, y: 115, status: 'active', desc: '93.184.216.34:443' }
    ],
    traffic: [
      { from: 'pc', to: 'sw', label: 'L2 Frame (MAC)', active: true, color: '#38bdf8' },
      { from: 'sw', to: 'router', label: 'Default GW (.1)', active: true, color: '#a855f7' },
      { from: 'router', to: 'fw', label: 'SNAT 203.0.113.5', active: true, color: '#f97316' },
      { from: 'fw', to: 'web', label: 'TCP :443 HTTPS', active: true, color: '#10b981' }
    ],
    hops: [
      {
        phase: 'L2 LAN',
        fromId: 'pc',
        toId: 'sw',
        edgeFrom: 'pc',
        edgeTo: 'sw',
        reverse: false,
        color: '#38bdf8',
        label: 'Subnet Check -> L2 Frame',
        payloadIn: 'IP AND Mask: 93.184.216.34 ∉ 192.168.1.0/24',
        payloadOut: 'Src 192.168.1.10:51420 | Dst MAC = Router GW',
        detail: 'PC-A phát hiện IP đích khác Subnet nên đóng gói Ethernet Frame với địa chỉ MAC đích là của Default Gateway (192.168.1.1).'
      },
      {
        phase: 'SWITCHING',
        fromId: 'sw',
        toId: 'router',
        edgeFrom: 'sw',
        edgeTo: 'router',
        reverse: false,
        color: '#a855f7',
        label: 'CAM Lookup -> Router Port',
        payloadIn: 'Dst MAC = Router LAN Interface',
        payloadOut: 'Forwarded Wire-Speed to Router Uplink',
        detail: 'L2 Switch tra bảng địa chỉ MAC và đẩy thẳng khung dữ liệu tới cổng nối Router mà không sửa đổi địa chỉ IP bên trong.'
      },
      {
        phase: 'SNAT / PAT',
        fromId: 'router',
        toId: 'fw',
        edgeFrom: 'router',
        edgeTo: 'fw',
        reverse: false,
        color: '#f97316',
        label: 'Translate Private -> Public IP',
        payloadIn: 'Src 192.168.1.10:51420 (TTL 64)',
        payloadOut: 'Src 203.0.113.5:51420 (TTL 63) + Save NAT Entry',
        detail: 'Router thay Private IP thành Public IP (203.0.113.5), lưu cặp ánh xạ Port 51420 vào bảng NAT và giảm TTL đi 1.'
      },
      {
        phase: 'ACL ALLOW',
        fromId: 'fw',
        toId: 'web',
        edgeFrom: 'fw',
        edgeTo: 'web',
        reverse: false,
        color: '#10b981',
        label: 'Firewall ALLOW TCP :443',
        payloadIn: '5-Tuple: 203.0.113.5:51420 -> 93.184.216.34:443',
        payloadOut: 'Conntrack: ESTABLISHED -> Forward to Server',
        detail: 'Edge Firewall kiểm tra luật ACL thấy cổng 443 hợp lệ, ghi phiên vào bảng Conntrack và đẩy gói tin tới Web Server.'
      },
      {
        phase: 'SERVER RES',
        fromId: 'web',
        toId: 'fw',
        edgeFrom: 'fw',
        edgeTo: 'web',
        reverse: true,
        color: '#10b981',
        label: 'Reply to 203.0.113.5:51420',
        payloadIn: 'Src 93.184.216.34:443',
        payloadOut: 'Dst 203.0.113.5:51420 (HTTPS Payload)',
        detail: 'Web Server không hề biết tồn tại 192.168.1.10 — nó trả gói phản hồi về đúng Public IP 203.0.113.5 và cổng 51420.'
      },
      {
        phase: 'STATEFUL OK',
        fromId: 'fw',
        toId: 'router',
        edgeFrom: 'router',
        edgeTo: 'fw',
        reverse: true,
        color: '#f97316',
        label: 'Conntrack Match -> Return',
        payloadIn: 'Matched Existing Session :51420',
        payloadOut: 'Allowed Back to Router WAN',
        detail: 'Firewall thấy gói tin khớp đúng phiên ESTABLISHED trong bảng Conntrack nên tự động cho đi qua.'
      },
      {
        phase: 'REVERSE NAT',
        fromId: 'router',
        toId: 'sw',
        edgeFrom: 'sw',
        edgeTo: 'router',
        reverse: true,
        color: '#a855f7',
        label: 'Lookup :51420 -> 192.168.1.10',
        payloadIn: 'Dst 203.0.113.5:51420',
        payloadOut: 'Rewritten Dst -> 192.168.1.10:51420 (PC-A)',
        detail: 'Router tra ngược bảng NAT theo cổng đích 51420, đổi lại địa chỉ đích thành Private IP 192.168.1.10 và đẩy vào Switch.'
      },
      {
        phase: 'DELIVERED',
        fromId: 'sw',
        toId: 'pc',
        edgeFrom: 'pc',
        edgeTo: 'sw',
        reverse: true,
        color: '#10b981',
        label: 'Deliver L2 Frame to PC-A',
        payloadIn: 'Dst MAC = PC-A',
        payloadOut: 'TCP Socket :51420 Receives Data (200 OK)',
        detail: 'L2 Switch chuyển khung về đúng cổng PC-A. Hệ điều hành giao dữ liệu cho đúng tiến trình trình duyệt đang mở cổng 51420!'
      }
    ]
  },

  {
    id: 'agent-rag-mcp-cycle',
    title: 'AI Agent + RAG + MCP + Visual Critic Full Cycle',
    subtitle: 'Chu kỳ tự hành khép kín của Agentic System hiện đại: Truy xuất tri thức → Lập kế hoạch → Gọi công cụ MCP → Chụp ảnh tự thẩm định → Trả kết quả',
    badge: 'AGENTIC AI LOOP',
    accent: '#d946ef',
    heroVisual: '/visuals/hero-ai-transformer.jpg',
    keyFact: 'Khác với gọi LLM API 1 lượt (Stateless), Agent Harness thực hiện nhiều vòng lặp qua Vector DB, LLM, MCP Tools và Visual Critic trước khi trả kết quả đã kiểm chứng cho User.',
    nodes: [
      { id: 'user', name: 'User Task', type: 'client', x: 0, y: 185, status: 'active', desc: 'Build & Verify UI' },
      { id: 'agent', name: 'Agent Harness', type: 'agent', x: 150, y: 185, status: 'busy', desc: 'Planner + Memory' },
      { id: 'vdb', name: 'Vector DB (RAG)', type: 'vectordb', x: 170, y: 45, status: 'active', desc: 'Hybrid + Rerank' },
      { id: 'llm', name: 'Frontier LLM', type: 'attention', x: 315, y: 90, status: 'active', desc: 'Reasoning & Tool JSON' },
      { id: 'mcp', name: 'MCP Router', type: 'control-plane', x: 315, y: 245, status: 'active', desc: 'JSON-RPC Tools' },
      { id: 'tools', name: 'Browser / Git', type: 'service', x: 465, y: 175, status: 'active', desc: 'Build & Capture PNG' },
      { id: 'critic', name: 'Visual Critic', type: 'attention', x: 455, y: 310, status: 'active', desc: 'Vision Rubric Check' }
    ],
    traffic: [
      { from: 'user', to: 'agent', label: 'Task Goal', active: true, color: '#38bdf8' },
      { from: 'agent', to: 'vdb', label: 'RAG Search', active: true, color: '#d946ef' },
      { from: 'agent', to: 'llm', label: 'Prompt + Docs', active: true, color: '#818cf8' },
      { from: 'agent', to: 'mcp', label: 'MCP Tool Call', active: true, color: '#22d3ee' },
      { from: 'mcp', to: 'tools', label: 'Execute & Build', active: true, color: '#14b8a6' },
      { from: 'tools', to: 'critic', label: 'Screenshot PNG', active: true, color: '#f59e0b' },
      { from: 'critic', to: 'agent', label: 'Rubric Verdict', active: true, color: '#10b981' }
    ],
    hops: [
      {
        phase: 'TASK IN',
        fromId: 'user',
        toId: 'agent',
        edgeFrom: 'user',
        edgeTo: 'agent',
        reverse: false,
        color: '#38bdf8',
        label: 'Receive Complex Goal',
        payloadIn: '"Cập nhật UI 3D và kiểm tra hiển thị mobile"',
        payloadOut: 'Agent Init Session + Memory Loaded',
        detail: 'Agent Harness tiếp nhận mục tiêu, khởi tạo bộ nhớ phiên làm việc và xác định cần tra cứu codebase + chạy kiểm thử.'
      },
      {
        phase: 'RAG QUERY',
        fromId: 'agent',
        toId: 'vdb',
        edgeFrom: 'agent',
        edgeTo: 'vdb',
        reverse: false,
        color: '#d946ef',
        label: 'Hybrid Search (Dense + BM25)',
        payloadIn: 'Query Vector + Repo Symbols',
        payloadOut: 'Top-5 Grounded Code & Spec Chunks',
        detail: 'Agent truy vấn Vector DB để lấy đúng đoạn code, quy chuẩn kiến trúc và tài liệu nội bộ liên quan.'
      },
      {
        phase: 'RAG RETURN',
        fromId: 'vdb',
        toId: 'agent',
        edgeFrom: 'agent',
        edgeTo: 'vdb',
        reverse: true,
        color: '#d946ef',
        label: 'Return Top-5 Chunks',
        payloadIn: 'Reranked Code Context',
        payloadOut: 'Grounded Prompt Assembled by Agent',
        detail: 'Vector DB trả đoạn tài liệu về cho Agent Orchestrator (không tự gọi LLM). Agent ghép vào prompt.'
      },
      {
        phase: 'LLM PLAN',
        fromId: 'agent',
        toId: 'llm',
        edgeFrom: 'agent',
        edgeTo: 'llm',
        reverse: false,
        color: '#818cf8',
        label: 'Send Grounded Prompt',
        payloadIn: 'System Rules + RAG Docs + Tool Schemas',
        payloadOut: 'Reasoning -> Tool Call JSON',
        detail: 'Agent gửi ngữ cảnh đầy đủ lên Frontier LLM để suy luận phương án sửa code và quyết định cần gọi công cụ nào.'
      },
      {
        phase: 'TOOL JSON',
        fromId: 'llm',
        toId: 'agent',
        edgeFrom: 'agent',
        edgeTo: 'llm',
        reverse: true,
        color: '#818cf8',
        label: 'Return edit_file + capture()',
        payloadIn: 'Structured Function Call JSON',
        payloadOut: 'Agent Dispatches to MCP Router',
        detail: 'LLM trả về lệnh gọi công cụ có cấu trúc (JSON) chứ không chỉ trả lời text suông.'
      },
      {
        phase: 'MCP CALL',
        fromId: 'agent',
        toId: 'mcp',
        edgeFrom: 'agent',
        edgeTo: 'mcp',
        reverse: false,
        color: '#22d3ee',
        label: 'JSON-RPC Tool Dispatch',
        payloadIn: 'MCP Call: build_and_capture(desktop, mobile)',
        payloadOut: 'Validated & Sandboxed Command',
        detail: 'MCP Router kiểm tra quyền hạn và định tuyến lệnh sang máy chủ công cụ tương ứng (Terminal / Browser / Blender).'
      },
      {
        phase: 'EXECUTE',
        fromId: 'mcp',
        toId: 'tools',
        edgeFrom: 'mcp',
        edgeTo: 'tools',
        reverse: false,
        color: '#14b8a6',
        label: 'Run Build + Render Browser',
        payloadIn: 'npm run build + Headless Chrome',
        payloadOut: 'desktop.png + mobile.png + 0 console errors',
        detail: 'Công cụ thực thi build thực tế, mở trang web và chụp ảnh màn hình cả Desktop lẫn Mobile.'
      },
      {
        phase: 'CRITIC QA',
        fromId: 'tools',
        toId: 'critic',
        edgeFrom: 'tools',
        edgeTo: 'critic',
        reverse: false,
        color: '#f59e0b',
        label: 'Vision Rubric Inspection',
        payloadIn: 'Screenshots PNG + Layout Rubric',
        payloadOut: 'Score 9.1/10 — No Occlusion, Mobile PASS',
        detail: 'Visual Critic dùng Vision Model soi ảnh thật, chấm theo Rubric (không bị che chữ, không tràn màn hình mobile).'
      },
      {
        phase: 'VERIFIED',
        fromId: 'critic',
        toId: 'agent',
        edgeFrom: 'critic',
        edgeTo: 'agent',
        reverse: false,
        color: '#10b981',
        label: 'PASS -> Ready to Deliver',
        payloadIn: 'QA Evidence + Diff Summary',
        payloadOut: 'Agent Composes Final Verified Report',
        detail: 'Nếu FAIL, Agent lặp lại vòng sửa code; khi PASS, Critic báo đạt chuẩn để Agent chốt kết quả.'
      },
      {
        phase: 'FINAL OUT',
        fromId: 'agent',
        toId: 'user',
        edgeFrom: 'user',
        edgeTo: 'agent',
        reverse: true,
        color: '#10b981',
        label: 'Deliver Verified Result',
        payloadIn: 'Commit + Build Evidence + Screenshots',
        payloadOut: 'Task Completed End-to-End!',
        detail: 'Agent trả kết quả đã được kiểm chứng thực tế về cho User — khép kín hoàn chỉnh 1 chu kỳ Agentic AI!'
      }
    ]
  }
];
