export const NODE_KNOWLEDGE = {
  tokenizer: {
    role: 'Biến đổi văn bản thô (UTF-8) hoặc ảnh thành chuỗi Token IDs và ánh xạ sang Vector số (Embeddings).',
    why: 'Mạng nơ-ron Transformer không đọc được chữ cái hay pixel — nó chỉ nhân ma trận trên vector số thực. Tokenizer Encode chạy trên CPU, còn bảng tra Embedding W_E nằm trên GPU.',
    runtime: 'CPU (BPE Encode/Decode) + GPU HBM (Embedding Matrix W_E)',
    ioShape: 'Raw UTF-8 String -> int32[N] -> fp16[N, d_model]',
    internals: [
      {
        name: '1. Normalization & Pre-tokenization (CPU)',
        detail: 'Chuẩn hóa Unicode (NFC/NFKC), tách dấu câu và giữ dấu khoảng trắng đặc biệt (vd ký hiệu Ġ trong GPT/Llama) để ghép lại không mất format.',
        io: '"Xin chào AI" -> ["Xin", "Ġchào", "ĠAI"]'
      },
      {
        name: '2. BPE / SentencePiece Merge Engine (CPU)',
        detail: 'Thuật toán Byte-Pair Encoding ghép lặp lại các cặp byte/ký tự xuất hiện phổ biến nhất theo bảng merge rules đã huấn luyện sẵn.',
        io: 'UTF-8 Bytes -> Subword Pieces'
      },
      {
        name: '3. Vocabulary ID Lookup (CPU)',
        detail: 'Tra bảng từ điển cố định (vd Llama-3 có 128,256 mục) để chuyển từng mảnh subword thành số nguyên Token ID.',
        io: 'Subwords -> [55, 258, 92684, 15592]'
      },
      {
        name: '4. Token Embedding Matrix $W_E$ (GPU HBM)',
        detail: 'Dùng Token ID làm chỉ số dòng để tra bảng ma trận trọng số $W_E \\in \\mathbb{R}^{V \\times d}$ (vd $128{,}256 \\times 8{,}192$) ra Dense Vector mang ngữ nghĩa.',
        io: 'int32[N] -> fp16[N, 8192]'
      },
      {
        name: '5. Detokenizer / Decode (Ngõ ra riêng trên CPU)',
        detail: 'Ở cuối chu kỳ suy luận, nhận 1 Output Token ID mới từ LM Head + Sampling rồi đổi ngược thành chuỗi UTF-8 để stream về User.',
        io: 'next_token_id (995) -> " bạn"'
      }
    ],
    keywords: ['BPE Tokenization (tiktoken)', 'Token Embedding Matrix W_E', 'Vision Transformer (ViT) Patches', 'Detokenizer SSE Streaming']
  },
  attention: {
    role: 'Lõi suy luận Transformer Block (Multi-Head Self-Attention + RoPE + FFN / MoE).',
    why: 'Cho phép mọi token "nhìn" thấy và tính độ liên quan tới các token đứng trước nó để hiểu ngữ cảnh sâu, cấu trúc code và lập luận logic.',
    runtime: 'GPU Tensor Cores (FlashAttention-2/3 + FP8/BF16 MatMul)',
    ioShape: 'Hidden States [N, d] -> Contextual Hidden States [N, d]',
    internals: [
      {
        name: '1. RMSNorm & $Q, K, V$ Linear Projections',
        detail: 'Chuẩn hóa vector đầu vào rồi nhân với 3 ma trận $W_Q, W_K, W_V$ để tạo Query (cần tìm gì), Key (chứa thông tin gì), Value (nội dung mang theo).',
        io: 'X[N, d] -> Q, K, V (Multi-Head / GQA)'
      },
      {
        name: '2. RoPE (Rotary Positional Embedding)',
        detail: 'Xoay góc cặp chiều của vector $Q$ và $K$ theo vị trí tuyệt đối để phép nhân $Q K^\\top$ tự mang thông tin khoảng cách tương đối giữa 2 token.',
        io: 'Q, K -> RoPE(Q, pos), RoPE(K, pos)'
      },
      {
        name: '3. Causal Self-Attention (FlashAttention)',
        detail: 'Tính ngay trong SRAM siêu tốc của GPU mà không ghi ma trận $N \\times N$ ra HBM: $$\\text{Attention}(Q, K, V) = \\text{Softmax}\\!\\left(\\frac{Q K^\\top}{\\sqrt{d_k}} + M_{\\text{causal}}\\right) V$$',
        io: 'Prefill $O(N^2)$ / Decode $O(N)$ với KV Cache'
      },
      {
        name: '4. Residual Connection + MoE / SwiGLU FFN',
        detail: 'Cộng kết nối tắt (Skip Connection), chuẩn hóa lại và đưa qua mạng Feed-Forward (hoặc Router MoE chọn Top-2/16 Experts) để xử lý tri thức.',
        io: 'AttnOut + X -> Layer Output [N, d]'
      }
    ],
    keywords: ['Self-Attention QKV', 'RoPE Positional Embedding', 'FlashAttention-2/3', 'Grouped-Query Attention (GQA)', 'Mixture of Experts (MoE)']
  },
  gpu: {
    role: 'Cụm tính toán ma trận GPU (H100/B200), LM Head Unembedding & Bộ nhớ VRAM HBM3.',
    why: 'Chứa toàn bộ trọng số model (Weights) và KV Cache. Pha Prefill nghẽn sức tính toán (FLOPs), còn pha Decode nghẽn băng thông đọc trọng số từ HBM3.',
    runtime: 'NVIDIA H100 (80GB HBM3, 3.35 TB/s) / B200 (192GB HBM3e)',
    ioShape: 'Final Hidden [1, d] -> Logits [1, V] -> Sampled Token ID',
    internals: [
      {
        name: '1. HBM3 VRAM Weight & KV Cache Partition',
        detail: 'Giữ cố định toàn bộ trọng số model (FP16/FP8/INT4) và cấp phát động các block KV Cache (PagedAttention) cho hàng chục user đồng thời.',
        io: '70B FP8 ≈ 70 GB Weights + Dynamic KV Blocks'
      },
      {
        name: '2. Tensor Cores MatMul Engine',
        detail: 'Thực hiện hàng trăm nghìn tỷ phép nhân-cộng ma trận mỗi giây (FP8/BF16) cho tất cả các tầng Transformer và LM Head.',
        io: 'H100 FP8 ≈ 1,979 TFLOPS (dense)'
      },
      {
        name: '3. LM Head (Unembedding Linear Layer $W_U$)',
        detail: 'Chiếu vector ẩn cuối cùng từ $d$ chiều ($8{,}192$) qua ma trận $W_U \\in \\mathbb{R}^{d \\times V}$ ra toàn bộ không gian từ điển $V$ ($128{,}256$) để chấm điểm từng ứng viên từ kế tiếp.',
        io: 'fp16[1, 8192] × W_U -> Logits[128,256]'
      },
      {
        name: '4. Softmax & Sampling (Temp / Top-P / Top-K)',
        detail: 'Chuẩn hóa Logits theo nhiệt độ $T$ thành xác suất rồi chọn ngẫu nhiên có kiểm soát ra 1 Output Token ID: $$P(y_i) = \\frac{e^{z_i / T}}{\\sum_{j=1}^{V} e^{z_j / T}}$$',
        io: 'Logits[128,256] -> next_token_id (int32)'
      }
    ],
    keywords: ['HBM3 Memory Bandwidth', 'LM Head Unembedding', 'NVLink Tensor Parallelism', 'FP8 / INT4 Quantization', 'Continuous Batching vLLM']
  },
  vectordb: {
    role: 'Cơ sở dữ liệu Vector phục vụ RAG (Retrieval-Augmented Generation).',
    why: 'Tìm nhanh các đoạn tài liệu nội bộ gần nghĩa nhất để Agent nhồi vào ngữ cảnh cho LLM, giúp giảm ảo giác (Hallucination) mà không cần train lại model.',
    runtime: 'RAM + NVMe SSD (Qdrant / Milvus / pgvector)',
    ioShape: 'Query Vector [1, 1536] + Keywords -> Top-K Grounded Chunks',
    internals: [
      {
        name: '1. Document Chunking & Embedding Ingestion',
        detail: 'Cắt tài liệu gốc thành đoạn 300–800 tokens (có overlap giữ ngữ cảnh) và biến từng đoạn thành dense vector.',
        io: 'Docs -> Chunks + Vectors[1536-d]'
      },
      {
        name: '2. HNSW Graph Index (ANN Search)',
        detail: 'Duyệt đồ thị phân tầng Hierarchical Navigable Small World để tìm Top-50 đoạn gần nhất theo Cosine/Dot Product trong <10ms.',
        io: 'Query Vec -> Top-50 Candidates'
      },
      {
        name: '3. Hybrid Fusion (Dense + BM25 Keyword)',
        detail: 'Kết hợp tìm kiếm ngữ nghĩa với tìm từ khóa chính xác (mã lỗi, tên hàm, mã sản phẩm) bằng Reciprocal Rank Fusion (RRF).',
        io: 'Semantic + BM25 -> Merged Top-20'
      },
      {
        name: '4. Cross-Encoder Reranker',
        detail: 'Chấm điểm lại cặp (Query, Chunk) bằng mô hình chuyên sâu để lọc ra Top-5 đoạn chính xác nhất trả về cho Agent Orchestrator.',
        io: 'Top-20 -> Top-5 High-Precision Chunks'
      }
    ],
    keywords: ['HNSW Vector Index', 'Hybrid Search BM25 + Dense', 'Cross-Encoder Reranking', 'Semantic Chunking']
  },
  agent: {
    role: 'Agent Harness / Orchestrator (bọc quanh LLM API để tự lập kế hoạch, quản lý bộ nhớ & gọi công cụ).',
    why: 'LLM API thuần là Stateless (chỉ trả text 1 lượt, không nhớ, không tự mở file). Agent Harness bổ sung Memory, ReAct Loop, MCP Tool Executor và Verification Gate.',
    runtime: 'Application Host / Orchestrator Runtime (Node / Python / Rust)',
    ioShape: 'User Goal -> Multi-Turn Tool Calls -> Verified Final Output',
    internals: [
      {
        name: '1. Context Builder & Memory Compaction',
        detail: 'Ghép System Prompt, lịch sử hội thoại đã tóm gọn (Compaction), quy tắc dự án và tài liệu RAG vào cửa sổ ngữ cảnh.',
        io: 'State + History + RAG -> Structured Messages[]'
      },
      {
        name: '2. ReAct Planner Loop (Thought -> Action -> Observe)',
        detail: 'Gửi ngữ cảnh tới LLM, đọc yêu cầu Tool Call JSON, thực thi công cụ, nạp kết quả quan sát lại vào prompt và lặp cho tới khi xong.',
        io: 'LLM ToolCall JSON -> Execution -> Observation'
      },
      {
        name: '3. Permission & Safety Guardrail',
        detail: 'Kiểm tra quyền thực thi (sandbox, file scope, rate limit, chống prompt injection) trước khi cho phép chạy lệnh hệ thống.',
        io: 'Action Request -> Allow / Ask User / Deny'
      },
      {
        name: '4. Verification & Self-Correction Gate',
        detail: 'Chạy unit test, build check hoặc Visual Critic (chụp ảnh UI) để xác minh kết quả thật trước khi kết thúc chu kỳ.',
        io: 'Artifacts -> Test/Visual Pass -> Final Reply'
      }
    ],
    keywords: ['ReAct Agent Loop', 'Model Context Protocol (MCP)', 'Stateless API vs Agent Harness', 'Context Compaction']
  },
  router: {
    role: 'Thiết bị định tuyến tầng 3 (L3) & thực hiện NAT/PAT nối LAN ra Internet.',
    why: 'Quyết định đường đi giữa các Subnet khác nhau qua Routing Table và dịch Private IP (192.168.x.x) sang Public IP qua bảng NAT.',
    runtime: 'Router OS / Network ASIC (L3 IP Forwarding Plane)',
    ioShape: 'Private IP Packet -> NAT Translated Public IP Packet',
    internals: [
      {
        name: '1. L3 Header Inspection & TTL Decrement',
        detail: 'Gỡ lớp Ethernet Frame cũ, đọc IP đích, trừ TTL đi 1 (chống vòng lặp gói tin) và tính lại IP Header Checksum.',
        io: 'TTL: 64 -> 63'
      },
      {
        name: '2. Longest Prefix Match (Routing Table)',
        detail: 'Tra bảng định tuyến tìm tuyến khớp tiền tố CIDR dài nhất để xác định cổng ra (WAN Interface) và Next-Hop IP.',
        io: 'Dst 93.184.216.34 -> Default Route 0.0.0.0/0 (WAN)'
      },
      {
        name: '3. NAT / PAT Translation Table (SNAT & DNAT)',
        detail: 'Đổi Src IP nội bộ (192.168.1.10:51420) thành Public IP (203.0.113.5:51420) và lưu phiên vào bảng NAT để định tuyến gói trả về đúng máy.',
        io: '192.168.1.10:51420 <-> 203.0.113.5:51420'
      },
      {
        name: '4. L2 Re-Encapsulation (Next-Hop MAC)',
        detail: 'Bọc lại gói IP trong Ethernet Frame mới với MAC đích của ISP Gateway rồi đẩy ra dây cáp WAN.',
        io: 'New L2 Frame -> WAN Uplink'
      }
    ],
    keywords: ['IPv4 NAT / PAT', 'Longest Prefix Match', 'CIDR Subnetting', 'VRRP High Availability']
  },
  switch: {
    role: 'Thiết bị chuyển mạch tầng 2 (L2) trong mạng nội bộ LAN hoặc Switch Fabric tốc độ cao.',
    why: 'Chuyển tiếp Ethernet Frame trực tiếp giữa các cổng dựa trên địa chỉ MAC ở tốc độ dây (wire-speed), hoặc làm mạng InfiniBand RDMA nối GPU.',
    runtime: 'Switching ASIC (CAM / TCAM Hardware Table)',
    ioShape: 'Ingress Ethernet Frame (Src/Dst MAC) -> Egress Port Frame',
    internals: [
      {
        name: '1. MAC Address Learning (Source MAC)',
        detail: 'Khi nhận Frame từ Port 1, Switch tự ghi nhớ "MAC của PC-A nằm ở Port 1" vào bảng CAM kèm bộ đếm thời gian aging.',
        io: 'Port 1 -> AA:BB:CC:00:01'
      },
      {
        name: '2. Destination MAC Lookup / ARP Flooding',
        detail: 'Nếu Dst MAC là Broadcast (FF:FF:FF:FF:FF:FF như gói ARP) hoặc chưa biết -> Flood ra mọi cổng cùng VLAN; nếu đã biết -> Forward Unicast.',
        io: 'Dst MAC Lookup -> Specific Port or VLAN Flood'
      },
      {
        name: '3. VLAN 802.1Q Tagging & Isolation',
        detail: 'Phân tách các miền quảng bá (Broadcast Domain) logic trên cùng 1 thiết bị vật lý để bảo mật và giảm nhiễu ARP.',
        io: 'VLAN ID 10 (LAN) != VLAN ID 20 (DMZ)'
      }
    ],
    keywords: ['L2 MAC Address Table', 'VLAN 802.1Q', 'ARP Broadcast & Unicast', 'InfiniBand RDMA vs RoCEv2']
  },
  firewall: {
    role: 'Tường lửa kiểm duyệt gói tin theo luật ACL & trạng thái kết nối (Stateful Inspection).',
    why: 'Chặn mọi cổng quản trị nội bộ (SSH 22, DB 5432) từ ngoài Internet, chỉ cho phép lưu lượng hợp lệ (HTTPS 443) và ngăn tấn công SYN Flood.',
    runtime: 'Edge Appliance / eBPF / iptables / Cloud Security Group',
    ioShape: '5-Tuple (SrcIP, SrcPort, DstIP, DstPort, Proto) -> ALLOW / DROP',
    internals: [
      {
        name: '1. 5-Tuple Packet Parser',
        detail: 'Trích xuất IP nguồn/đích, Port nguồn/đích, giao thức (TCP/UDP) và cờ TCP (SYN, ACK, RST).',
        io: 'TCP 203.0.113.5:51420 -> 93.184.216.34:443 [SYN]'
      },
      {
        name: '2. Stateful Connection Tracking (Conntrack)',
        detail: 'Ghi nhận các kết nối chiều đi hợp lệ để tự động cho phép gói phản hồi chiều về đi qua mà không cần mở cổng cứng.',
        io: 'State: NEW -> ESTABLISHED'
      },
      {
        name: '3. ACL Policy Engine (Deny-by-Default)',
        detail: 'So khớp theo thứ tự ưu tiên: ALLOW TCP :443, DENY ALL OTHERS (trả về DROP âm thầm hoặc TCP RST).',
        io: 'Rule #1 Match -> ALLOW (:443)'
      }
    ],
    keywords: ['Stateful Packet Inspection', 'TCP SYN Flood Protection', 'Zero Trust Network', 'WAF & Edge ACL']
  },
  dns: {
    role: 'Hệ thống phân giải tên miền phân cấp (Domain Name System, UDP/TCP Port 53).',
    why: 'Dịch tên miền thân thiện (api.example.com) sang địa chỉ IPv4/IPv6 thật kèm cơ chế Cache theo TTL để giảm độ trễ toàn cầu.',
    runtime: 'Recursive Resolver (1.1.1.1 / 8.8.8.8) + Authoritative NS',
    ioShape: 'DNS Query (A/AAAA Record) -> IPv4/IPv6 + TTL',
    internals: [
      {
        name: '1. Local & Resolver Cache Check',
        detail: 'Kiểm tra Browser Cache -> OS Cache -> Recursive Resolver Cache. Nếu còn hạn TTL, trả IP ngay trong <5ms.',
        io: 'Cache Hit -> 104.21.4.1 (TTL 300s)'
      },
      {
        name: '2. Iterative Hierarchy Traversal (Cache Miss)',
        detail: 'Resolver hỏi tuần tự: Root Server (.) -> TLD Server (.com) -> Authoritative Name Server của domain để lấy bản ghi gốc.',
        io: 'Root -> .com -> Auth NS -> A Record'
      },
      {
        name: '3. Anycast Routing & GeoDNS',
        detail: 'Trả về IP của Edge POP gần vị trí địa lý người dùng nhất và tự loại bỏ Region bị lỗi Health Check.',
        io: 'VN User -> Singapore Edge IP'
      }
    ],
    keywords: ['Recursive vs Iterative DNS', 'DNS A / AAAA / CNAME Record', 'Anycast DNS', 'DNSSEC']
  },
  lb: {
    role: 'Bộ cân bằng tải & Reverse Proxy L4/L7 (Nginx, Envoy, AWS ALB, Smart LLM Router).',
    why: 'Chấm dứt mã hóa TLS tại rìa mạng, phân tải đều sang cụm server nội bộ, ẩn IP backend và tự cắt server chết qua Health Check.',
    runtime: 'Edge Reverse Proxy Fleet (Event-driven Epoll / C++ Envoy)',
    ioShape: 'Public HTTPS Client Conn -> Pooled Internal HTTP/gRPC Conn',
    internals: [
      {
        name: '1. TLS 1.3 Termination (SSL Offloading)',
        detail: 'Giải mã HTTPS ngay tại Load Balancer để giữ phiên TCP/TLS với Client và giảm tải CPU cho tầng API phía sau.',
        io: 'HTTPS (Public) -> HTTP/2 Internal'
      },
      {
        name: '2. L7 Routing & Header Injection',
        detail: 'Đọc Host/Path/JWT, gắn X-Forwarded-For, áp dụng Rate Limit và định tuyến tới đúng cụm dịch vụ (hoặc đúng GPU giữ Prefix Cache).',
        io: '/api/v1/* -> Upstream Pool A'
      },
      {
        name: '3. Active Health Check & Load Balancing',
        detail: 'Liên tục ping backend (Least Connections / Round Robin / Consistent Hashing) và loại ngay node quá tải khỏi vòng quay.',
        io: 'Healthy Nodes [3/3] -> Dispatch'
      }
    ],
    keywords: ['L4 vs L7 Load Balancing', 'TLS Termination', 'Envoy Proxy xDS', 'Prefix-Aware LLM Routing']
  },
  cache: {
    role: 'Bộ nhớ đệm siêu tốc trên RAM / VRAM (Redis Cluster, KV Cache, Prefix Cache).',
    why: 'Đọc RAM tốn ~0.1–0.5ms (nhanh hơn ổ đĩa DB hàng trăm lần); trên GPU, KV Cache giúp bỏ qua tính lại Attention O(N²) ở mỗi token sinh mới.',
    runtime: 'In-Memory RAM (Redis Single-Threaded Event Loop) / GPU HBM',
    ioShape: 'Lookup Key / Token Prefix -> Cache HIT (Fast) or MISS',
    internals: [
      {
        name: '1. Hash Table / Paged Block Lookup',
        detail: 'Tra cứu O(1) theo khóa (Redis Hash Table) hoặc ánh xạ khối bộ nhớ vật lý (PagedAttention Block Table trên GPU).',
        io: 'GET user:42 -> HIT (0.2ms)'
      },
      {
        name: '2. Eviction Policy & TTL Jitter',
        detail: 'Tự dọn key cũ khi đầy bộ nhớ (LRU / LFU) và cộng thêm Jitter vào TTL để tránh hàng loạt key hết hạn cùng giây (Thundering Herd).',
        io: 'TTL = 300s + rand(0, 30s)'
      },
      {
        name: '3. Atomic Lua / Distributed Lock (SETNX)',
        detail: 'Chạy kịch bản kiểm tra-và-trừ kho nguyên tử (Flash Sale) hoặc khóa Mutex để chỉ 1 request gọi DB khi Cache Miss.',
        io: 'EVALSHA / SET lock NX PX 5000'
      }
    ],
    keywords: ['Cache-Aside vs Write-Through', 'Thundering Herd / Distributed Mutex', 'PagedAttention KV Cache', 'Prefix Caching']
  },
  db: {
    role: 'Hệ quản trị cơ sở dữ liệu bền vững (PostgreSQL / Sharded KV) hoặc Lưu trữ NVMe Song Song.',
    why: 'Đảm bảo tính toàn vẹn dữ liệu lâu dài (ACID, WAL, Replication, Sharding) hoặc nạp model weights hàng trăm GB trong AI Data Center.',
    runtime: 'Storage Engine (Buffer Pool RAM + NVMe SSD / Parallel FS)',
    ioShape: 'SQL / KV Query -> Indexed Disk/Buffer Scan -> Result Rows',
    internals: [
      {
        name: '1. Query Parser & Cost-Based Optimizer',
        detail: 'Phân tích câu SQL, chọn kế hoạch thực thi tối ưu nhất (Index Scan thay vì Full Table Scan).',
        io: 'EXPLAIN -> B-Tree Index Scan (cost 0.4..8.4)'
      },
      {
        name: '2. Buffer Pool & B-Tree / LSM-Tree Engine',
        detail: 'Đọc trang dữ liệu 8KB từ RAM Buffer Pool trước; nếu miss mới đọc từ NVMe SSD qua cây B-Tree (OLTP) hoặc LSM-Tree (Write-heavy).',
        io: 'Primary Key Lookup -> 2ms'
      },
      {
        name: '3. Write-Ahead Log (WAL) & Replication',
        detail: 'Ghi tuần tự thay đổi xuống WAL trên đĩa trước khi báo Commit thành công (Durability) và stream binlog sang Read Replicas.',
        io: 'WAL Flush -> ACID Committed -> Sync Replica'
      }
    ],
    keywords: ['B-Tree Composite Index', 'Write-Ahead Log (WAL)', 'Primary-Replica & Sharding', 'Parallel FS Lustre / Weka']
  },
  queue: {
    role: 'Hàng đợi tin nhắn phân tán bất đồng bộ (Apache Kafka / Amazon SQS).',
    why: 'Làm mịn đỉnh tải đột biến (Flash Sale, Click Analytics), tách rời tốc độ giữa bên gửi và bên xử lý để DB không bị sập.',
    runtime: 'Distributed Append-Only Commit Log Cluster',
    ioShape: 'Producer Event -> Partitioned Log -> Consumer Group Offset',
    internals: [
      {
        name: '1. Topic Partitioning & Ordering Key',
        detail: 'Băm Partition Key (vd order_id / user_id) để đẩy sự kiện liên quan vào cùng 1 Partition, đảm bảo đúng thứ tự xử lý.',
        io: 'hash(user_id) % 12 -> Partition #4'
      },
      {
        name: '2. Sequential Disk Append Log + Replication',
        detail: 'Ghi nối tiếp tuần tự xuống đĩa (tốc độ gần bằng RAM) và nhân bản sang Follower Broker (ISR) để không mất tin nhắn.',
        io: 'Offset #104920 Committed (acks=all)'
      },
      {
        name: '3. Consumer Group & Dead Letter Queue (DLQ)',
        detail: 'Nhóm Worker kéo tin nhắn theo sức chịu tải (Backpressure); tin lỗi lặp lại được đẩy sang DLQ để không tắc toàn bộ hàng đợi.',
        io: 'Poll Batch -> Process -> Commit Offset'
      }
    ],
    keywords: ['Apache Kafka Partitioning', 'Backpressure & Load Leveling', 'Dead Letter Queue (DLQ)', 'Outbox Pattern']
  },
  auth: {
    role: 'Lớp xác thực, phân quyền & kiểm duyệt an toàn (JWT / ASAP / AI Guardrails).',
    why: 'Xác minh danh tính bằng chữ ký mật mã cục bộ (không nghẽn DB Auth) và chặn Prompt Injection / Abuse trước khi vào lõi hệ thống.',
    runtime: 'Edge Sidecar / API Gateway Filter',
    ioShape: 'Bearer Token / Raw Prompt -> Verified Identity / Safe Input',
    internals: [
      {
        name: '1. Asymmetric Signature Verification (RS256/ES256)',
        detail: 'Dùng Public Key đã cache cục bộ để kiểm tra chữ ký JWT/ASAP trong <0.3ms mà không cần gọi về Identity Server.',
        io: 'JWT Header.Payload.Sig -> Valid Claims'
      },
      {
        name: '2. Token Bucket Rate Limiter & Quota',
        detail: 'Giới hạn số Request/giây hoặc Token/phút theo từng Tenant/API Key để ngăn 1 người dùng làm nghẽn cả cụm.',
        io: 'Quota Remaining: 420 req/min -> ALLOW'
      },
      {
        name: '3. Input / Output Safety Classifier (AI)',
        detail: 'Quét prompt injection, rò rỉ PII hoặc nội dung vi phạm chính sách trước khi đẩy vào GPU Inference Pool.',
        io: 'Safety Score 0.01 -> SAFE'
      }
    ],
    keywords: ['JWT & Asymmetric Signing', 'OAuth 2.0 / OIDC', 'LLM Prompt Injection Guardrails', 'Token Bucket Rate Limiting']
  },
  'control-plane': {
    role: 'Mặt phẳng điều khiển tập trung (Control Plane / xDS / K8s / MCP Router).',
    why: 'Quản lý cấu hình, điều phối tài nguyên và định tuyến công cụ tách rời hoàn toàn khỏi Data Plane để cô lập sự cố.',
    runtime: 'Control Cluster (gRPC xDS / JSON-RPC / Scheduler)',
    ioShape: 'Desired State / Tool Schema -> Validated Runtime Push',
    internals: [
      {
        name: '1. State Store & Schema Validator',
        detail: 'Đọc trạng thái mong muốn (S3/etcd), kiểm duyệt cú pháp trước khi phát hành để tránh cấu hình lỗi đánh sập toàn đội hình.',
        io: 'Config Snapshot v42 -> Validated'
      },
      {
        name: '2. Streaming Push / Protocol Router',
        detail: 'Đẩy cấu hình zero-downtime qua gRPC xDS (Envoy) hoặc định tuyến lệnh gọi công cụ qua chuẩn MCP JSON-RPC.',
        io: 'Delta Push (<500ms) -> All Edge Nodes'
      },
      {
        name: '3. Self-Healing & Last-Known-Good Fallback',
        detail: 'Phát hiện GPU/Node hỏng để thay thế tự động; nếu Control Plane mất kết nối, Data Plane vẫn giữ cấu hình ổn định gần nhất.',
        io: 'Node Fail -> Drain & Reschedule'
      }
    ],
    keywords: ['Control Plane vs Data Plane', 'Envoy xDS Protocol', 'Kubernetes / Slurm GPU Scheduling', 'Last-Known-Good Snapshot']
  },
  app: {
    role: 'Máy chủ ứng dụng / API Backend (Stateless Microservices).',
    why: 'Xử lý logic nghiệp vụ, gọi Cache/DB/Queue và dễ dàng nhân bản ngang (Auto-scaling) vì không lưu session cục bộ trên RAM máy chủ.',
    runtime: 'Containerized Pods (Node.js / Go / Rust / Java)',
    ioShape: 'Internal HTTP/gRPC Request -> Business Logic -> JSON Response',
    internals: [
      {
        name: '1. Request Validation & Middleware',
        detail: 'Kiểm tra schema đầu vào, gắn Trace-ID phân tán và kiểm tra Idempotency-Key cho các thao tác tạo đơn/thanh toán.',
        io: 'POST /orders -> Validated DTO'
      },
      {
        name: '2. Connection Pool & Cache-Aside Logic',
        detail: 'Tái sử dụng kết nối TCP tới Redis và PostgreSQL qua Connection Pool (PgBouncer) để tránh tốn công mở kết nối mới mỗi request.',
        io: 'Check Redis -> Fallback DB -> Populate Cache'
      },
      {
        name: '3. Serialization & Compression',
        detail: 'Đóng gói kết quả thành JSON/Protobuf, nén Gzip/Brotli và trả ngược về Load Balancer.',
        io: 'Object -> HTTP 200 (Gzip JSON)'
      }
    ],
    keywords: ['Stateless Horizontal Scaling', 'Idempotency Key', 'Database Connection Pooling', 'Circuit Breaker Pattern']
  },
  service: {
    role: 'Microservice chuyên biệt, Background Worker hoặc External Tool Sandbox.',
    why: 'Tách biệt các tác vụ nặng (tạo ID, tổng hợp dữ liệu, chạy trình duyệt/Blender) khỏi luồng request chính để scale và cô lập lỗi độc lập.',
    runtime: 'Isolated Worker Pool / Sandbox Container',
    ioShape: 'Async Job / Tool Command -> Execution Result / Artifact',
    internals: [
      {
        name: '1. Task Intake & Sandboxed Execution',
        detail: 'Nhận job từ Queue hoặc MCP Router, chạy trong môi trường cô lập có giới hạn CPU/RAM/Timeout rõ ràng.',
        io: 'Job Payload -> Isolated Process'
      },
      {
        name: '2. Idempotent Retry & Checkpoint',
        detail: 'Tự thử lại với Exponential Backoff khi gặp lỗi tạm thời mà không gây trùng lặp dữ liệu đầu ra.',
        io: 'Attempt 1 -> Success / Backoff Retry'
      },
      {
        name: '3. Result Emission & Telemetry',
        detail: 'Ghi kết quả vào DB/Storage hoặc chụp ảnh màn hình gửi ngược về Agent Critic để thẩm định.',
        io: 'Output Artifact + Metrics'
      }
    ],
    keywords: ['Microservices Isolation', 'Async Worker Pool', 'Tool Execution Sandbox', 'Exponential Backoff']
  },
  client: {
    role: 'Thiết bị người dùng cuối (Trình duyệt Web, Mobile App, CLI, Workstation).',
    why: 'Điểm khởi phát yêu cầu, tự kiểm tra Subnet/DNS cục bộ và nhận luồng phản hồi (HTTP JSON hoặc SSE Streaming từng token).',
    runtime: 'User Device (Browser Engine / OS Network Stack)',
    ioShape: 'User Action / Prompt -> Network Request -> Rendered UI / Stream',
    internals: [
      {
        name: '1. Local Network & DNS Check',
        detail: 'Hệ điều hành kiểm tra IP đích có cùng Subnet không (IP & Mask), tra Browser/OS DNS Cache và bảng ARP cục bộ.',
        io: 'URL -> DNS Lookup -> Next-Hop MAC'
      },
      {
        name: '2. Transport & TLS Session',
        detail: 'Thiết lập kết nối TCP/QUIC + mã hóa TLS 1.3 tới Load Balancer hoặc API Gateway.',
        io: 'HTTPS / HTTP2 / SSE Connection'
      },
      {
        name: '3. Incremental Rendering (DOM / Token Stream)',
        detail: 'Giải nén JSON hoặc đọc từng mảnh chunk SSE để hiển thị chữ trả lời theo thời gian thực ngay khi server vừa sinh xong.',
        io: 'SSE Chunks -> Live UI Update'
      }
    ],
    keywords: ['Browser Request Lifecycle', 'SSE Token Streaming', 'OS Network Stack', 'Optimistic UI']
  }
};
