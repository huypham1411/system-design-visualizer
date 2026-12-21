export const NODE_KNOWLEDGE = {
  tokenizer: {
    role: 'Biến đổi văn bản, hình ảnh (patches) & âm thanh thành chuỗi Vector số (Embeddings).',
    why: 'Mạng nơ-ron không hiểu chữ hay pixel — mọi đầu vào đều phải được số hóa về cùng một không gian vector kèm vị trí (RoPE).',
    keywords: ['BPE Tokenization', 'Vision Transformer (ViT) Patches', 'RoPE Positional Encoding', 'Multimodal Embeddings']
  },
  attention: {
    role: 'Lõi suy luận Transformer (Multi-Head Self-Attention + FFN/MoE).',
    why: 'Liên kết chéo toàn bộ ngữ cảnh (chữ, code, vùng ảnh) để hiểu mối quan hệ phức tạp và dự đoán token kế tiếp chính xác.',
    keywords: ['Self-Attention QKV', 'FlashAttention-2/3', 'Mixture of Experts (MoE)', 'Grouped-Query Attention (GQA)']
  },
  gpu: {
    role: 'Cụm tính toán ma trận GPU (H100/B200) & Bộ nhớ VRAM HBM3.',
    why: 'Chứa trọng số model (Weights) và KV Cache; pha Prefill nghẽn sức tính toán (FLOPs), còn pha Decode nghẽn băng thông bộ nhớ (HBM Bandwidth).',
    keywords: ['HBM3 Memory Bandwidth', 'NVLink Tensor Parallelism', 'FP8 / INT4 Quantization', 'Continuous Batching vLLM']
  },
  vectordb: {
    role: 'Cơ sở dữ liệu Vector phục vụ RAG (Retrieval-Augmented Generation).',
    why: 'Tìm nhanh các đoạn tài liệu nội bộ gần nghĩa nhất để nhồi vào ngữ cảnh cho LLM, giúp giảm ảo giác (Hallucination) mà không cần train lại model.',
    keywords: ['HNSW Vector Index', 'Hybrid Search BM25 + Dense', 'Cross-Encoder Reranking', 'Semantic Chunking']
  },
  agent: {
    role: 'Agent Harness / Orchestrator (bọc quanh LLM API để tự lập kế hoạch & gọi công cụ).',
    why: 'Khác với LLM API thuần (chỉ trả text 1 lượt, không nhớ, không tự sửa), Agent có Memory, Tool Executor, Retry Loop và Guardrails để tự hoàn thành task nhiều bước.',
    keywords: ['ReAct Agent Loop', 'Model Context Protocol (MCP)', 'Stateless API vs Agent Harness', 'Context Compaction']
  },
  router: {
    role: 'Thiết bị định tuyến tầng 3 (L3) & thực hiện NAT/PAT ra Internet.',
    why: 'Nối nhiều mạng con (Subnet) khác nhau, giữ Default Gateway cho LAN và dịch Private IP (192.168.x.x) sang Public IP qua bảng NAT.',
    keywords: ['IPv4 NAT / PAT', 'L3 Routing Table', 'CIDR Subnetting', 'VRRP High Availability']
  },
  switch: {
    role: 'Thiết bị chuyển mạch tầng 2 (L2) trong mạng nội bộ LAN / Fabric.',
    why: 'Chuyển tiếp Ethernet Frame siêu nhanh dựa trên bảng địa chỉ MAC (hoặc mạng RDMA InfiniBand 800G trong AI Data Center).',
    keywords: ['L2 MAC Address Table', 'VLAN 802.1Q', 'ARP Protocol', 'InfiniBand RDMA vs RoCEv2']
  },
  firewall: {
    role: 'Tường lửa kiểm duyệt gói tin theo luật ACL (IP, Port, Protocol).',
    why: 'Chặn kết nối trái phép vào cổng nội bộ (SSH 22, DB 5432), chỉ mở các cổng công khai cần thiết (HTTPS 443) và chống tấn công DDoS/Syn Flood.',
    keywords: ['Stateful Packet Inspection', 'TCP SYN Flood Protection', 'Zero Trust Network', 'WAF & Edge ACL']
  },
  dns: {
    role: 'Hệ thống phân giải tên miền sang địa chỉ IP (UDP/TCP Port 53).',
    why: 'Giúp người dùng dùng tên miền dễ nhớ thay vì IP; phân cấp Root -> TLD -> Authoritative kèm cơ chế TTL Caching để giảm độ trễ.',
    keywords: ['Recursive vs Authoritative DNS', 'DNS A / AAAA / CNAME Record', 'Anycast DNS', 'DNSSEC']
  },
  lb: {
    role: 'Bộ cân bằng tải (Load Balancer / Reverse Proxy / Smart Router).',
    why: 'Phân tán lưu lượng đều sang nhiều server, chấm dứt mã hóa TLS (SSL Termination) và tự động loại bỏ node hỏng qua Health Check.',
    keywords: ['L4 vs L7 Load Balancing', 'Envoy Proxy xDS', 'Prefix-Aware LLM Routing', 'Consistent Hashing']
  },
  cache: {
    role: 'Bộ nhớ đệm tốc độ cao (Redis / KV Cache / Prefix Cache).',
    why: 'Trả kết quả lặp lại trong vài mili-giây thay vì tốn công tính toán lại ở Database hoặc GPU Prefill.',
    keywords: ['Cache-Aside vs Write-Through', 'Cache Stampede / Thundering Herd', 'PagedAttention KV Cache', 'Prefix Caching']
  },
  db: {
    role: 'Hệ quản trị cơ sở dữ liệu hoặc hệ thống lưu trữ song song NVMe.',
    why: 'Lưu trạng thái bền vững (ACID, Index, Replication, Sharding) hoặc lưu Model Weights & Checkpoints hàng trăm GB trong AI Data Center.',
    keywords: ['B-Tree Composite Index', 'EXPLAIN ANALYZE', 'Primary-Replica & Sharding', 'Parallel FS Lustre / Weka']
  },
  queue: {
    role: 'Hàng đợi tin nhắn bất đồng bộ (Kafka / SQS / RabbitMQ).',
    why: 'Làm mịn các đợt tải tăng đột biến (Flash Sale, Provisioning), tách rời producer/consumer để hệ thống không bị sập dây chuyền.',
    keywords: ['Apache Kafka Partitioning', 'Backpressure & Rate Limiting', 'Dead Letter Queue (DLQ)', 'Outbox Pattern']
  },
  auth: {
    role: 'Lớp xác thực, phân quyền & kiểm duyệt an toàn (Auth / Guardrails).',
    why: 'Xác minh danh tính (JWT/OAuth/ASAP) và chặn Prompt Injection / nội dung độc hại trước khi chạm vào tài nguyên lõi.',
    keywords: ['JWT & Asymmetric Signing', 'OAuth 2.0 / OIDC', 'LLM Prompt Injection Guardrails', 'Token Bucket Rate Limiting']
  },
  'control-plane': {
    role: 'Mặt phẳng điều khiển tập trung (Control Plane / Scheduler).',
    why: 'Phân phối cấu hình, quản lý vòng đời cụm máy (Kubernetes/Slurm/xDS) tách biệt khỏi Data Plane để khi Control Plane lỗi, traffic đang chạy vẫn sống.',
    keywords: ['Control Plane vs Data Plane', 'Envoy xDS Protocol', 'Kubernetes / Slurm GPU Scheduling', 'Last-Known-Good Snapshot']
  },
  app: {
    role: 'Máy chủ ứng dụng / API Backend (Stateless Services).',
    why: 'Xử lý nghiệp vụ lõi, dễ dàng nhân bản ngang (Horizontal Scaling) khi lưu lượng tăng cao.',
    keywords: ['Stateless Horizontal Scaling', 'Idempotency Key', 'Circuit Breaker Pattern', 'OpenAPI Contract']
  },
  service: {
    role: 'Microservice chuyên biệt hoặc công cụ thực thi nền (Workers / Tools).',
    why: 'Tách biệt các tác vụ nặng hoặc công cụ bên ngoài (Blender, Browser, Infra Provisioner) để scale và cô lập lỗi độc lập.',
    keywords: ['Microservices Isolation', 'Async Worker Pool', 'Tool Execution Sandbox', 'Distributed Tracing']
  },
  client: {
    role: 'Thiết bị người dùng cuối (Trình duyệt, Mobile App, CLI, Workstation).',
    why: 'Điểm khởi phát yêu cầu mạng, thực hiện kiểm tra Subnet/DNS cục bộ và nhận luồng phản hồi (HTTP/SSE Streaming).',
    keywords: ['Browser Request Lifecycle', 'SSE Token Streaming', 'Optimistic UI', 'Mobile-First Ergonomics']
  }
};
