export const MODULES = [
  {
    id: 'foundations',
    title: 'Module 01: Foundations',
    subtitle: 'Nền tảng kiến trúc & Vòng đời mạng',
    icon: 'Layers',
    badge: '3 Lessons',
    lessons: ['request-lifecycle', 'latency-numbers', 'scaling-basics']
  },
  {
    id: 'caching-scaling',
    title: 'Module 02: Scaling & Caching',
    subtitle: 'Mở rộng quy mô & Chiến lược bộ đệm',
    icon: 'Zap',
    badge: '3 Lessons',
    lessons: ['caching-strategies', 'consistent-hashing', 'load-balancing']
  },
  {
    id: 'storage-distributed',
    title: 'Module 03: Distributed Storage',
    subtitle: 'Lưu trữ phân tán, Sao lưu & Sharding',
    icon: 'Database',
    badge: '2 Lessons',
    lessons: ['db-replication-failover', 'sharding-partitioning']
  },
  {
    id: 'real-world-systems',
    title: 'Module 04: Real-World Systems',
    subtitle: 'Thiết kế hệ thống thực tế triệu người dùng',
    icon: 'Globe',
    badge: '5 Flagship Systems',
    lessons: ['url-shortener-bitly', 'chat-system-whatsapp', 'flash-sale-shopee', 'twitter-news-feed', 'atlassian-cloud-architecture']
  },
  {
    id: 'networking',
    title: 'Module 05: Computer Networking',
    subtitle: 'Nhập môn Mạng máy tính, Subnetting, NAT, DNS & Firewall',
    icon: 'Network',
    badge: '2 Interactive Labs',
    lessons: ['lan-subnet-nat', 'dns-tcp-firewall']
  },
  {
    id: 'ai-architecture',
    title: 'Module 06: AI & LLM Architecture',
    subtitle: 'Bên trong Transformer, KV Cache, RAG, MCP & AI Data Center',
    icon: 'Brain',
    badge: '3 Flagship AI',
    lessons: ['llm-transformer-internals', 'multimodal-agent-rag-mcp', 'ai-datacenter-production']
  },
  {
    id: 'graphics-gpu',
    title: 'Module 07: Graphics & GPU Architecture',
    subtitle: 'CPU ↔ GPU Pipeline, Compute Shaders, Tile Binning & SDF Rendering',
    icon: 'Cpu',
    badge: '1 Deep Dive',
    lessons: ['gpu-compute-tiled-sdf']
  }
];

export const LESSONS = {
  'request-lifecycle': {
    id: 'request-lifecycle',
    moduleId: 'foundations',
    title: 'The Request Lifecycle',
    subtitle: 'Hành trình một gói tin từ Browser đến Database',
    difficulty: 'BEGINNER',
    readTime: '6 min',
    tags: ['DNS', 'TCP', 'TLS', 'HTTP', 'Reverse Proxy'],
    steps: [
      {
        step: 1,
        title: 'User gõ URL trên trình duyệt',
        badge: 'DNS LOOKUP',
        metrics: { rtt: '~30ms', qps: '1 req/s', cacheStatus: 'DNS Cache Miss', dbLoad: '0%' },
        explanation: 'Khi người dùng gõ "https://api.example.com", máy khách trước tiên phải tìm kiếm địa chỉ IP thực tế qua hệ thống DNS (Domain Name System).',
        whatChanged: [
          { type: 'add', text: 'Client gửi truy vấn DNS (Recursive Query) tới DNS Resolver (1.1.1.1 / 8.8.8.8)' },
          { type: 'info', text: 'Thứ tự tra cứu: Browser Cache -> OS Cache/Hosts -> Recursive Resolver -> Root/TLD/Auth' }
        ],
        proTip: 'DNS lookup thường tốn từ 20ms đến 120ms nếu chưa có trong Local Cache. Các công ty lớn dùng Anycast DNS để định tuyến đến máy chủ DNS gần người dùng nhất.',
        nodes: [
          { id: 'client', name: 'Web Client', type: 'client', x: 80, y: 160, status: 'active', desc: 'Browser (Chrome/iOS)' },
          { id: 'dns', name: 'DNS Resolver', type: 'dns', x: 260, y: 70, status: 'busy', desc: '1.1.1.1 / 8.8.8.8' },
          { id: 'lb', name: 'Load Balancer', type: 'lb', x: 420, y: 160, status: 'idle', desc: 'Nginx / AWS ALB' },
          { id: 'api', name: 'API Server', type: 'app', x: 600, y: 160, status: 'idle', desc: 'Node.js / Go Service' },
          { id: 'db', name: 'Database', type: 'db', x: 780, y: 160, status: 'idle', desc: 'PostgreSQL Primary' }
        ],
        traffic: [
          { from: 'client', to: 'dns', label: 'DNS Query (UDP 53)', active: true, color: '#f59e0b' }
        ]
      },
      {
        step: 2,
        title: 'TCP Handshake & TLS 1.3 Key Exchange',
        badge: 'SECURITY & HANDSHAKE',
        metrics: { rtt: '48ms', qps: '1 req/s', cacheStatus: 'TLS 1.3 Established', dbLoad: '0%' },
        explanation: 'Sau khi có IP, Client bắt tay 3 bước TCP (SYN -> SYN-ACK -> ACK) và đàm phán mã hóa TLS 1.3 để thiết lập kênh truyền an toàn HTTPS.',
        whatChanged: [
          { type: 'add', text: 'Bắt tay TCP 3 bước (1 RTT) + trao đổi khóa Diffie-Hellman của TLS 1.3 (1 RTT)' },
          { type: 'update', text: 'Tổng kết nối mới còn 2 RTT (so với 3 RTT khi dùng TLS 1.2)' }
        ],
        proTip: 'Với TLS 1.3 0-RTT (Early Data), client có thể gửi kèm dữ liệu HTTP ngay trong gói tin đầu tiên nếu đã kết nối trước đó, loại bỏ hoàn toàn độ trễ bắt tay!',
        nodes: [
          { id: 'client', name: 'Web Client', type: 'client', x: 80, y: 160, status: 'active', desc: 'TLS Session Active' },
          { id: 'dns', name: 'DNS Resolver', type: 'dns', x: 260, y: 70, status: 'done', desc: 'Resolved: 104.21.4.1' },
          { id: 'lb', name: 'Load Balancer', type: 'lb', x: 420, y: 160, status: 'busy', desc: 'Terminating SSL' },
          { id: 'api', name: 'API Server', type: 'app', x: 600, y: 160, status: 'idle', desc: 'Node.js / Go Service' },
          { id: 'db', name: 'Database', type: 'db', x: 780, y: 160, status: 'idle', desc: 'PostgreSQL Primary' }
        ],
        traffic: [
          { from: 'client', to: 'lb', label: 'HTTPS (TCP + TLS Handshake)', active: true, color: '#06b6d4' }
        ]
      },
      {
        step: 3,
        title: 'Reverse Proxy định tuyến đến API Server',
        badge: 'HTTP PROCESSING',
        metrics: { rtt: '72ms', qps: '2,400 req/s', cacheStatus: 'No Cache', dbLoad: '15%' },
        explanation: 'Load Balancer giải mã SSL, kiểm tra Health Check và phân bổ HTTP Request đến máy chủ ứng dụng nội bộ qua mạng Private Subnet.',
        whatChanged: [
          { type: 'add', text: 'Load Balancer chuyển tiếp HTTP Header (X-Forwarded-For)' },
          { type: 'update', text: 'Máy chủ API xác thực JWT Token và chuẩn bị câu truy vấn' }
        ],
        proTip: 'Việc dồn xử lý mã hóa SSL tại Load Balancer (SSL Termination) giúp giảm tải CPU quý giá cho các ứng dụng backend.',
        nodes: [
          { id: 'client', name: 'Web Client', type: 'client', x: 80, y: 160, status: 'active', desc: 'Waiting Response' },
          { id: 'dns', name: 'DNS Resolver', type: 'dns', x: 260, y: 70, status: 'idle', desc: 'Cached' },
          { id: 'lb', name: 'Load Balancer', type: 'lb', x: 420, y: 160, status: 'active', desc: 'Round-Robin Dispatch' },
          { id: 'api', name: 'API Server', type: 'app', x: 600, y: 160, status: 'busy', desc: 'Parsing Request' },
          { id: 'db', name: 'Database', type: 'db', x: 780, y: 160, status: 'idle', desc: 'PostgreSQL Primary' }
        ],
        traffic: [
          { from: 'lb', to: 'api', label: 'Internal HTTP Forward', active: true, color: '#10b981' }
        ]
      },
      {
        step: 4,
        title: 'Database Query & Trả về kết quả',
        badge: 'DATA RETRIEVAL',
        metrics: { rtt: '115ms', qps: '2,400 req/s', cacheStatus: 'No App Cache (DB Index)', dbLoad: '28%' },
        explanation: 'API Server truy vấn Database qua B-Tree Index, đóng gói JSON (nén Gzip/Brotli) rồi trả ngược qua Load Balancer để mã hóa TLS và gửi về trình duyệt.',
        whatChanged: [
          { type: 'add', text: 'SQL Query: SELECT * FROM users WHERE id = $1 (B-Tree Index Scan ~2ms)' },
          { type: 'update', text: 'Response đi ngược API -> Load Balancer (mã hóa HTTPS) -> Client (HTTP 200 OK)' }
        ],
        proTip: 'Lưu ý kiến trúc: API Server nằm trong Private Subnet KHÔNG BAO GIỜ trả gói tin trực tiếp ra Client vượt qua Load Balancer, vì phiên TCP/TLS của Client được duy trì tại Load Balancer!',
        nodes: [
          { id: 'client', name: 'Web Client', type: 'client', x: 80, y: 160, status: 'active', desc: 'DOM Rendered 115ms' },
          { id: 'dns', name: 'DNS Resolver', type: 'dns', x: 260, y: 70, status: 'idle', desc: 'Idle' },
          { id: 'lb', name: 'Load Balancer', type: 'lb', x: 420, y: 160, status: 'active', desc: 'TLS Re-Encrypt & Return' },
          { id: 'api', name: 'API Server', type: 'app', x: 600, y: 160, status: 'active', desc: 'Sending JSON Response' },
          { id: 'db', name: 'Database', type: 'db', x: 780, y: 160, status: 'busy', desc: 'Index Scan (2ms)' }
        ],
        traffic: [
          { from: 'api', to: 'db', label: 'SQL Query', active: true, color: '#f59e0b' },
          { from: 'api', to: 'lb', label: 'HTTP 200 (Internal)', active: true, color: '#10b981' },
          { from: 'lb', to: 'client', label: 'HTTPS 200 OK (JSON)', active: true, color: '#10b981' }
        ]
      }
    ]
  },

  'caching-strategies': {
    id: 'caching-strategies',
    moduleId: 'caching-scaling',
    title: 'Caching Strategies & Thundering Herd',
    subtitle: 'Các mô hình Cache-Aside, Write-Through & Chống sập Cache',
    difficulty: 'INTERMEDIATE',
    readTime: '8 min',
    tags: ['Redis', 'Cache-Aside', 'LRU', 'Thundering Herd', 'TTL'],
    steps: [
      {
        step: 1,
        title: 'Hệ thống khi chưa có Cache (Database tắc nghẽn)',
        badge: 'PROBLEM: DB BOTTLENECK',
        metrics: { qps: '15,000 req/s', dbCpu: '96%', cacheHit: '0%', latency: '380ms' },
        explanation: 'Khi lưu lượng tăng cao, hàng nghìn câu SELECT đồng thời đổ dồn vào Database. Ổ đĩa I/O và CPU của cơ sở dữ liệu bị vắt kiệt, độ trễ tăng vọt lên hàng trăm mili-giây.',
        whatChanged: [
          { type: 'add', text: '15,000 QPS đổ dồn trực tiếp vào Database' },
          { type: 'alert', text: 'Database CPU chạm ngưỡng 96%, nguy cơ crash hoàn toàn' }
        ],
        proTip: 'Đọc dữ liệu từ RAM của Redis chỉ tốn khoảng 0.1ms (100 micro-giây), trong khi đọc từ ổ đĩa SSD của DB tốn từ 2ms đến 15ms (chậm hơn gấp 100 lần)!',
        nodes: [
          { id: 'client', name: 'Users Fleet', type: 'client', x: 100, y: 180, status: 'active', desc: '15,000 Concurrent' },
          { id: 'app', name: 'API Fleet', type: 'app', x: 380, y: 180, status: 'busy', desc: 'Connection Pool Full' },
          { id: 'db', name: 'Primary DB', type: 'db', x: 680, y: 180, status: 'overheat', desc: 'CPU 96% OVERLOAD' }
        ],
        traffic: [
          { from: 'client', to: 'app', label: '15k QPS', active: true, color: '#f43f5e' },
          { from: 'app', to: 'db', label: '15k Direct SQL Queries', active: true, color: '#f43f5e' }
        ]
      },
      {
        step: 2,
        title: 'Tích hợp Cache-Aside Pattern (Redis Tier)',
        badge: 'SOLUTION: REDIS CACHE',
        metrics: { qps: '15,000 req/s', dbCpu: '12%', cacheHit: '92%', latency: '8ms' },
        explanation: 'Áp dụng Cache-Aside (Lazy Loading): Khi có request, API kiểm tra Redis trước. Nếu có (Cache Hit), trả về ngay lập tức; nếu không (Cache Miss), đọc từ DB rồi lưu vào Redis.',
        whatChanged: [
          { type: 'add', text: 'Cụm Redis Cluster đặt làm tầng trung gian' },
          { type: 'update', text: '92% lượng request được giải phóng tại RAM' },
          { type: 'update', text: 'Database CPU hạ từ 96% xuống còn 12%' }
        ],
        proTip: 'Quy luật Pareto (80/20): ~20% dữ liệu nóng chiếm ~80% lượt đọc. Lưu ý khi GHI/CẬP NHẬT dữ liệu trong Cache-Aside: hãy Update DB trước rồi XÓA key trong Cache (Delete Cache) thay vì ghi đè trực tiếp lên Cache để tránh lỗi dữ liệu cũ do Race Condition!',
        nodes: [
          { id: 'client', name: 'Users Fleet', type: 'client', x: 100, y: 180, status: 'active', desc: '15,000 Concurrent' },
          { id: 'app', name: 'API Fleet', type: 'app', x: 380, y: 180, status: 'active', desc: 'Fast Cache Lookups' },
          { id: 'cache', name: 'Redis Cache', type: 'cache', x: 680, y: 90, status: 'active', desc: 'RAM (0.2ms Latency)' },
          { id: 'db', name: 'Primary DB', type: 'db', x: 680, y: 270, status: 'active', desc: 'CPU 12% (Relaxed)' }
        ],
        traffic: [
          { from: 'client', to: 'app', label: '15k QPS', active: true, color: '#10b981' },
          { from: 'app', to: 'cache', label: 'Cache Lookup (92% Hit)', active: true, color: '#06b6d4' },
          { from: 'app', to: 'db', label: '8% Miss Only', active: true, color: '#f59e0b' }
        ]
      },
      {
        step: 3,
        title: 'Hiểm họa Thundering Herd (Bầy thú dẫm đạp)',
        badge: 'EDGE CASE: STAMPEDE',
        metrics: { qps: '25,000 req/s', dbCpu: '99%', cacheHit: '0%', latency: '950ms' },
        explanation: 'Khi một key cực "hot" (ví dụ: tin nóng người nổi tiếng) bị hết hạn TTL cùng lúc, hàng chục nghìn request đồng loạt bị Cache Miss và ập vào Database cùng một giây!',
        whatChanged: [
          { type: 'alert', text: 'Hot Key TTL Expired tại thời điểm cao điểm' },
          { type: 'alert', text: 'Thundering Herd: Toàn bộ traffic đánh sập Database' }
        ],
        proTip: 'Cách ngăn chặn Thundering Herd hiệu quả nhất trong thực tế là dùng Khóa phân tán (Distributed Mutex) hoặc kỹ thuật Probabilistic Early Expiration (XFetch algorithm).',
        nodes: [
          { id: 'client', name: 'Users Fleet', type: 'client', x: 100, y: 180, status: 'busy', desc: 'Spike Traffic' },
          { id: 'app', name: 'API Fleet', type: 'app', x: 380, y: 180, status: 'busy', desc: 'Cache Miss Storm' },
          { id: 'cache', name: 'Redis Cache', type: 'cache', x: 680, y: 90, status: 'overheat', desc: 'Key Expired' },
          { id: 'db', name: 'Primary DB', type: 'db', x: 680, y: 270, status: 'overheat', desc: 'CRASHING (99% CPU)' }
        ],
        traffic: [
          { from: 'client', to: 'app', label: '25k Spike QPS', active: true, color: '#f43f5e' },
          { from: 'app', to: 'cache', label: '100% Cache MISS!', active: true, color: '#f59e0b' },
          { from: 'app', to: 'db', label: 'Massive Stampede', active: true, color: '#f43f5e' }
        ]
      },
      {
        step: 4,
        title: 'Giải pháp Distributed Mutex Lock (Khóa phân tán)',
        badge: 'PRODUCTION HARDENING',
        metrics: { qps: '25,000 req/s', dbCpu: '8%', cacheHit: '99.9%', latency: '6ms' },
        explanation: 'Khi cache miss, chỉ DUY NHẤT một request đầu tiên giành được Redis Lock (SETNX) để truy vấn DB và ghi lại vào Cache. Các request khác tạm chờ 20ms rồi lấy trực tiếp từ Cache!',
        whatChanged: [
          { type: 'add', text: 'Distributed Mutex Lock bằng Redis SET key value NX PX 5000' },
          { type: 'update', text: 'DB chỉ nhận đúng 1 truy vấn duy nhất để tái tạo Cache' },
          { type: 'update', text: 'Hệ thống duy trì độ ổn định tuyệt đối' }
        ],
        proTip: 'Thêm ngẫu nhiên một khoảng Jitter (ví dụ: TTL = 3600s + rand(0, 300s)) để các key không bao giờ bị hết hạn cùng một thời khắc!',
        nodes: [
          { id: 'client', name: 'Users Fleet', type: 'client', x: 100, y: 180, status: 'active', desc: '25,000 Concurrent' },
          { id: 'app', name: 'API Fleet', type: 'app', x: 380, y: 180, status: 'active', desc: 'Mutex Protected' },
          { id: 'cache', name: 'Redis Cache', type: 'cache', x: 680, y: 90, status: 'active', desc: 'Mutex + Jitter Active' },
          { id: 'db', name: 'Primary DB', type: 'db', x: 680, y: 270, status: 'active', desc: '1 Query Only (Safe)' }
        ],
        traffic: [
          { from: 'client', to: 'app', label: '25k QPS', active: true, color: '#10b981' },
          { from: 'app', to: 'cache', label: 'Redis Lock Acquired', active: true, color: '#06b6d4' },
          { from: 'app', to: 'db', label: '1 Single Query', active: true, color: '#10b981' }
        ]
      }
    ]
  },

  'url-shortener-bitly': {
    id: 'url-shortener-bitly',
    moduleId: 'real-world-systems',
    title: 'Design a URL Shortener (Bitly)',
    subtitle: 'Thiết kế hệ thống rút gọn liên kết hàng tỷ lượt click',
    difficulty: 'ADVANCED',
    readTime: '12 min',
    tags: ['Base62', 'Snowflake ID', 'Bloom Filter', 'Redis', 'Kafka'],
    steps: [
      {
        step: 1,
        title: 'Phân tích yêu cầu & Thuật toán mã hóa Base62',
        badge: 'ESTIMATION & ENCODING',
        metrics: { writeQps: '1,200/s', readQps: '120,000/s', readWriteRatio: '100:1', storageYear: '18 TB' },
        explanation: 'Hệ thống cần rút ngắn URL dài thành mã 7 ký tự. Dùng bảng mã Base62 (0-9, a-z, A-Z): $62^7 \\approx 3.52 \\times 10^{12}$ (3.52 nghìn tỷ liên kết độc nhất), đủ dùng hàng trăm năm!',
        whatChanged: [
          { type: 'add', text: 'Tỷ lệ đọc/ghi 100:1 (Read-heavy architecture)' },
          { type: 'add', text: 'Thuật toán Base62 (0-9, a-z, A-Z): ID $42{,}857 = 11 \\times 62^2 + 9 \\times 62^1 + 15 \\times 62^0 \\rightarrow$ "b9f"' }
        ],
        proTip: 'Tuyệt đối không dùng Hash MD5/SHA256 rồi cắt ngắn vì sẽ bị va chạm trùng lặp (Hash Collision) rất nặng khi quy mô lớn.',
        nodes: [
          { id: 'client', name: 'User Browser', type: 'client', x: 120, y: 180, status: 'active', desc: 'bit.ly/xyz789' },
          { id: 'api', name: 'URL Service', type: 'app', x: 420, y: 180, status: 'active', desc: 'Base62 Encoder' },
          { id: 'idgen', name: 'Snowflake ID Gen', type: 'service', x: 420, y: 60, status: 'active', desc: 'Unique 64-bit IDs' }
        ],
        traffic: [
          { from: 'client', to: 'api', label: 'POST /shorten', active: true, color: '#f59e0b' },
          { from: 'api', to: 'idgen', label: 'Fetch Next ID', active: true, color: '#06b6d4' }
        ]
      },
      {
        step: 2,
        title: 'Tầng đọc siêu tốc: Bloom Filter & Redis Cache',
        badge: 'READ PIPELINE (120K QPS)',
        metrics: { cacheHit: '95%', bloomFilter: 'Negative Check (0.01ms)', latency: '4ms', dbReads: '6k/s' },
        explanation: 'Vì tỷ lệ đọc gấp 100 lần ghi, ta bố trí Bloom Filter ở đầu để phát hiện ngay các mã URL giả mạo (không tồn tại) mà không cần truy vấn DB, kết hợp Redis Cache lưu các URL hot.',
        whatChanged: [
          { type: 'add', text: 'Bloom Filter: Chặn ~99% request link không tồn tại (0% False Negative, ~1% False Positive đi tiếp xuống Cache/DB)' },
          { type: 'add', text: 'Redis Cluster: Phục vụ 95% lượt click hợp lệ trong 2-4ms; chỉ 5% Cache Miss mới chạm tới KV DB' }
        ],
        proTip: 'Bloom Filter dùng Bit Array + nhiều hàm băm (100 triệu phần tử chỉ tốn ~120MB RAM). Nếu nó báo "KHÔNG CÓ" thì chắc chắn 100% không tồn tại (0% False Negative); nếu báo "CÓ THỂ CÓ" thì vẫn kiểm tra tiếp ở Cache/DB (~1% False Positive).',
        nodes: [
          { id: 'client', name: 'User Browser', type: 'client', x: 80, y: 180, status: 'active', desc: '120k QPS Clicks' },
          { id: 'lb', name: 'Global CDN / LB', type: 'lb', x: 260, y: 180, status: 'active', desc: 'Anycast DNS' },
          { id: 'bloom', name: 'Bloom Filter', type: 'service', x: 440, y: 90, status: 'active', desc: '0% False Negative Check' },
          { id: 'cache', name: 'Redis Cache', type: 'cache', x: 620, y: 90, status: 'active', desc: 'Top 20% Hot Links' },
          { id: 'db', name: 'Sharded KV DB', type: 'db', x: 620, y: 260, status: 'active', desc: 'Cassandra / DynamoDB' }
        ],
        traffic: [
          { from: 'client', to: 'lb', label: 'GET /xyz789', active: true, color: '#10b981' },
          { from: 'lb', to: 'bloom', label: 'Quick Check', active: true, color: '#06b6d4' },
          { from: 'bloom', to: 'cache', label: 'Cache Lookup', active: true, color: '#10b981' },
          { from: 'cache', to: 'db', label: '5% Cache Miss', active: true, color: '#f59e0b' }
        ]
      },
      {
        step: 3,
        title: 'Đường ống thống kê phi đồng bộ (Async Kafka Click Stream)',
        badge: 'ANALYTICS PIPELINE',
        metrics: { kafkaThroughput: '120k msgs/s', analyticsLag: '< 2s', storageCost: 'Optimized' },
        explanation: 'Khi trả về HTTP 301/302 Redirect cho người dùng, API Server không ghi lượt click trực tiếp vào DB chính (gây nghẽn). Thay vào đó, sự kiện click được đẩy vào Apache Kafka để thống kê bất đồng bộ.',
        whatChanged: [
          { type: 'add', text: 'Kafka Topic "url-clicks" đệm hàng triệu sự kiện mỗi phút' },
          { type: 'add', text: 'Flink/Spark Worker tổng hợp số liệu theo quốc gia, trình duyệt' },
          { type: 'add', text: 'Kho dữ liệu phân tích ClickHouse / Snowflake' }
        ],
        proTip: 'Dùng mã HTTP 302 (Found - Temporary Redirect) thay vì 301 (Moved Permanently) nếu bạn muốn theo dõi trọn vẹn số lượt click, vì mã 301 sẽ bị trình duyệt tự cache lại.',
        nodes: [
          { id: 'api', name: 'URL Redirector', type: 'app', x: 180, y: 180, status: 'active', desc: 'Returns HTTP 302' },
          { id: 'kafka', name: 'Apache Kafka', type: 'queue', x: 440, y: 180, status: 'active', desc: 'Partitioned Topic' },
          { id: 'worker', name: 'Analytics Worker', type: 'service', x: 680, y: 180, status: 'active', desc: 'Aggregation Stream' },
          { id: 'analyticsDb', name: 'ClickHouse OLAP', type: 'db', x: 680, y: 300, status: 'active', desc: 'Fast Columnar Store' }
        ],
        traffic: [
          { from: 'api', to: 'kafka', label: 'Push Event: Click', active: true, color: '#f59e0b' },
          { from: 'kafka', to: 'worker', label: 'Consumer Group Read', active: true, color: '#06b6d4' },
          { from: 'worker', to: 'analyticsDb', label: 'Batch Insert', active: true, color: '#10b981' }
        ]
      }
    ]
  },

  'flash-sale-shopee': {
    id: 'flash-sale-shopee',
    moduleId: 'real-world-systems',
    title: 'Design Flash Sale System (Shopee / Ticketmaster)',
    subtitle: 'Chống sập hệ thống khi 100,000 người cùng tranh 100 sản phẩm',
    difficulty: 'ADVANCED',
    readTime: '15 min',
    tags: ['Distributed Lock', 'Lua Script', 'Redis', 'Kafka Queue', 'Rate Limiting'],
    steps: [
      {
        step: 1,
        title: 'Vấn đề Overselling & Khóa dòng Database (Row Locking)',
        badge: 'PROBLEM: DB DEADLOCK',
        metrics: { qps: '85,000 req/s', dbLockTime: '1,400ms', stock: '100 units', oversold: 'RISK HIGH' },
        explanation: 'Khi mở bán vé concert hoặc iPhone giá sốc, 85,000 người cùng bấm "Mua ngay". Nếu dùng SELECT ... FOR UPDATE trên Database truyền thống, hàng nghìn giao dịch sẽ kẹt cứng ổ khóa dòng gây Deadlock và sập server.',
        whatChanged: [
          { type: 'alert', text: 'Tất cả transaction cùng tranh giành ghi vào 1 hàng trong bảng Inventory' },
          { type: 'alert', text: 'Database sập vì cạn kiệt Connection Pool' }
        ],
        proTip: 'Đừng bao giờ để lưu lượng đặt hàng trực tiếp chạm vào cơ sở dữ liệu quan hệ (RDBMS) trong các đợt Flash Sale triệu request.',
        nodes: [
          { id: 'users', name: '85k Flash Buyers', type: 'client', x: 100, y: 180, status: 'busy', desc: 'Concurrent Click' },
          { id: 'app', name: 'Order Service', type: 'app', x: 400, y: 180, status: 'busy', desc: 'Thread Starvation' },
          { id: 'db', name: 'SQL Database', type: 'db', x: 700, y: 180, status: 'overheat', desc: 'Deadlock / Locked Row' }
        ],
        traffic: [
          { from: 'users', to: 'app', label: '85k Checkout / sec', active: true, color: '#f43f5e' },
          { from: 'app', to: 'db', label: 'SELECT FOR UPDATE (Blocked)', active: true, color: '#f43f5e' }
        ]
      },
      {
        step: 2,
        title: 'Giảm tải bằng Lua Script nguyên tử trên Redis',
        badge: 'ATOMIC DEDUCTION IN RAM',
        metrics: { qps: '85,000 req/s', redisLatency: '1.2ms', stockDeducted: '100 units exact', oversold: 'ZERO' },
        explanation: 'Di chuyển số lượng tồn kho lên Redis. Chạy một đoạn Lua Script duy nhất: kiểm tra nếu stock >= 1 thì DECRBY 1, ngược lại báo "Hết hàng". Redis đơn luồng (single-threaded) đảm bảo tính nguyên tử 100%, không bao giờ bán âm!',
        whatChanged: [
          { type: 'add', text: 'Lua Script thực thi nguyên tử trên Redis trong 1ms' },
          { type: 'update', text: '84,900 người bị từ chối lịch sự ngay tại RAM ("Hết hàng")' },
          { type: 'update', text: 'Chỉ đúng 100 người mua thành công nhận được Order Token' }
        ],
        proTip: 'Lua Script trong Redis chạy nguyên tử hoàn toàn (triệt tiêu Race Condition). Tuy nhiên trong thực tế phải bật Redis AOF/Replication chống mất dữ liệu RAM, và thêm Timeout Rollback (nếu khách không thanh toán sau 10-15 phút thì cộng trả lại tồn kho INCRBY).',
        nodes: [
          { id: 'users', name: '85k Flash Buyers', type: 'client', x: 80, y: 180, status: 'active', desc: '85,000 Requests' },
          { id: 'gateway', name: 'API Gateway', type: 'lb', x: 280, y: 180, status: 'active', desc: 'Rate Limiter' },
          { id: 'redis', name: 'Redis Stock Cluster', type: 'cache', x: 500, y: 180, status: 'active', desc: 'Atomic Lua Script' },
          { id: 'db', name: 'SQL Database', type: 'db', x: 720, y: 180, status: 'idle', desc: 'Zero Traffic from Losers' }
        ],
        traffic: [
          { from: 'users', to: 'gateway', label: '85k Requests', active: true, color: '#10b981' },
          { from: 'gateway', to: 'redis', label: 'EVALSHA Lua_Deduct', active: true, color: '#06b6d4' }
        ]
      },
      {
        step: 3,
        title: 'Hàng đợi Kafka & Xử lý đơn hàng bất đồng bộ',
        badge: 'ASYNC FULFILLMENT',
        metrics: { ordersCreated: '100', kafkaBuffer: 'Healthy', dbWriteRate: '10 writes/s', paymentGateway: 'Protected' },
        explanation: '100 khách hàng giữ suất thành công sẽ được Order Service đẩy sự kiện vào Message Queue (Kafka). Payment/Order Worker rút từng đơn với Idempotency Key (tránh tạo đơn trùng), ghi vào SQL DB và gọi cổng thanh toán êm ái.',
        whatChanged: [
          { type: 'add', text: 'Order Service đẩy 100 đơn hợp lệ vào Kafka Queue sau khi Redis trừ kho thành công' },
          { type: 'add', text: 'Worker tiêu thụ tuần tự với Idempotency Key, giữ SQL DB an toàn ở ~10 writes/giây' }
        ],
        proTip: 'Phương pháp đệm hàng đợi (Queue-based Load Leveling) là tiêu chuẩn vàng của Amazon và Shopee. Lưu ý: bản thân Redis không tự đẩy sang Kafka — chính Order Service gọi Redis EVALSHA rồi mới produce message vào Kafka.',
        nodes: [
          { id: 'redis', name: 'Order Svc (Redis OK)', type: 'app', x: 120, y: 180, status: 'active', desc: '100 Winners Verified' },
          { id: 'queue', name: 'Kafka Orders Queue', type: 'queue', x: 380, y: 180, status: 'active', desc: 'Buffered Messages' },
          { id: 'worker', name: 'Payment Worker', type: 'service', x: 620, y: 180, status: 'active', desc: 'Idempotent Processing' },
          { id: 'db', name: 'SQL Database', type: 'db', x: 820, y: 180, status: 'active', desc: 'Safe Writes (10/s)' }
        ],
        traffic: [
          { from: 'redis', to: 'queue', label: 'Enqueue 100 Orders', active: true, color: '#f59e0b' },
          { from: 'queue', to: 'worker', label: 'Smooth Consume', active: true, color: '#06b6d4' },
          { from: 'worker', to: 'db', label: 'Save Order', active: true, color: '#10b981' }
        ]
      }
    ]
  },

  'atlassian-cloud-architecture': {
    id: 'atlassian-cloud-architecture',
    moduleId: 'real-world-systems',
    title: 'Atlassian Edge & Multi-Tenant Cloud',
    subtitle: 'Envoy Proxy Fleet, Sovereign xDS, ASAP Auth & Open Service Broker (Vasilios Syrakis)',
    difficulty: 'ADVANCED',
    readTime: '18 min',
    tags: ['Envoy Proxy', 'Sovereign xDS', 'ASAP Auth', 'Multi-Tenant', 'AWS SQS', 'Open Service Broker'],
    steps: [
      {
        step: 1,
        title: 'Global Edge: Envoy Proxy Fleet (~2,000 nodes / 13 Regions)',
        badge: 'DATA PLANE: EDGE',
        metrics: { regions: '13 AWS', envoyNodes: '~2,000', tls: 'Edge Terminated', overhead: '<2ms' },
        explanation: 'Thay vì dùng Load Balancer phần cứng đắt đỏ hoặc NGINX cấu hình tĩnh, Atlassian vận hành đội hình ~2,000 Envoy Proxy trải rộng 13 AWS Regions. Envoy đảm nhận TLS termination, custom domains và định tuyến L7 tốc độ cao.',
        whatChanged: [
          { type: 'add', text: 'Anycast DNS / Route53 định tuyến user tới AWS Region gần nhất' },
          { type: 'update', text: 'Envoy Edge Fleet khởi chạy ở trạng thái trắng (blank slate), sẵn sàng nhận route động' }
        ],
        proTip: 'Không hardcode file cấu hình lên từng proxy server. Khi chạy hàng nghìn node, việc tách biệt Data Plane (Envoy) và Control Plane là bắt buộc để tránh drift cấu hình.',
        nodes: [
          { id: 'client', name: 'Global Tenants', type: 'client', x: 80, y: 180, status: 'active', desc: 'Jira / Confluence Users' },
          { id: 'dns', name: 'Route53 / CloudFront', type: 'dns', x: 240, y: 180, status: 'active', desc: '13 AWS Regions' },
          { id: 'envoy', name: 'Envoy Edge Fleet', type: 'lb', x: 400, y: 180, status: 'busy', desc: '~2,000 Proxies (L7 + TLS)' },
          { id: 'services', name: 'Product Microservices', type: 'app', x: 540, y: 180, status: 'idle', desc: 'Jira / Bitbucket Cluster' }
        ],
        traffic: [
          { from: 'client', to: 'dns', label: 'HTTPS Custom Domain', active: true, color: '#06b6d4' },
          { from: 'dns', to: 'envoy', label: 'Geo-Routed TLS', active: true, color: '#f59e0b' }
        ]
      },
      {
        step: 2,
        title: 'Sovereign Control Plane & Envoy xDS Dynamic Config',
        badge: 'CONTROL PLANE: xDS API',
        metrics: { controlPlane: 'FastAPI', protocol: 'Envoy xDS', configSource: 'AWS S3', syncTime: '<500ms' },
        explanation: 'Sovereign (viết bằng FastAPI) là "bộ não" của mạng Edge. Nó đọc trạng thái cấu hình từ S3, render template động và đẩy toàn bộ routes, clusters, security policies xuống hàng nghìn Envoy node qua chuẩn xDS API.',
        whatChanged: [
          { type: 'add', text: 'Sovereign Control Plane đồng bộ snapshot cấu hình từ S3' },
          { type: 'add', text: 'Envoy nhận cấu hình runtime qua gRPC xDS stream không cần restart' }
        ],
        proTip: 'Envoy xDS API cho phép cập nhật hàng nghìn routing rule trong chưa đầy 1 giây mà không làm rớt bất kỳ kết nối TCP/HTTP nào đang mở (zero-downtime reload).',
        nodes: [
          { id: 's3', name: 'S3 Config Store', type: 'db', x: 180, y: 50, status: 'active', desc: 'Rendered Route Snapshots' },
          { id: 'sovereign', name: 'Sovereign (xDS)', type: 'control-plane', x: 340, y: 50, status: 'busy', desc: 'FastAPI Control Plane' },
          { id: 'envoy', name: 'Envoy Edge Fleet', type: 'lb', x: 340, y: 200, status: 'active', desc: '2,000 Proxies Updated' },
          { id: 'services', name: 'Product Microservices', type: 'app', x: 520, y: 200, status: 'idle', desc: 'Upstream Clusters' }
        ],
        traffic: [
          { from: 's3', to: 'sovereign', label: 'Async Poll Snapshot', active: true, color: '#06b6d4', plane: 'control' },
          { from: 'sovereign', to: 'envoy', label: 'Push Routes (xDS gRPC)', active: true, color: '#22d3ee', plane: 'control' }
        ]
      },
      {
        step: 3,
        title: 'ASAP Auth & Rust Security Sidecar tại lớp biên',
        badge: 'ZERO-TRUST AUTH',
        metrics: { authProtocol: 'ASAP (JWT)', sidecar: 'Rust Filter', centralAuthCall: '0 (Cached Keys)', verifyLatency: '0.3ms' },
        explanation: 'Mọi request đi qua Envoy đều được kiểm tra bởi Security Sidecar (viết bằng Rust) sử dụng chuẩn ASAP (Atlassian Service Authentication Protocol) — ký JWT bất đối xứng. Proxy tự verify chữ ký bằng Public Key đã cache, loại bỏ hoàn toàn điểm nghẽn gọi Auth Server tập trung.',
        whatChanged: [
          { type: 'add', text: 'Rust Auth Sidecar gắn vào Envoy Filter chain' },
          { type: 'update', text: 'Xác thực ASAP JWT token tại chỗ bằng Asymmetric Public Key' }
        ],
        proTip: 'Ở quy mô hàng trăm nghìn RPS, việc gọi đồng bộ tới một Auth Service trung tâm cho mỗi hop sẽ gây sập dây chuyền. Asymmetric JWT (ASAP) biến việc xác thực thành phép toán CPU cục bộ cực nhanh.',
        nodes: [
          { id: 'client', name: 'Tenant Request', type: 'client', x: 80, y: 180, status: 'active', desc: 'Bearer ASAP Token' },
          { id: 'envoy', name: 'Envoy Edge Proxy', type: 'lb', x: 240, y: 180, status: 'active', desc: 'L7 Filter Chain' },
          { id: 'asap', name: 'ASAP Rust Sidecar', type: 'auth', x: 380, y: 90, status: 'busy', desc: 'Verify JWT + Public Key' },
          { id: 'services', name: 'Internal Services', type: 'app', x: 520, y: 180, status: 'active', desc: 'Authenticated Traffic' }
        ],
        traffic: [
          { from: 'client', to: 'envoy', label: 'HTTPS + ASAP Token', active: true, color: '#06b6d4' },
          { from: 'envoy', to: 'asap', label: 'ext_authz Check', active: true, color: '#818cf8' },
          { from: 'envoy', to: 'services', label: 'Verified Context', active: true, color: '#10b981' }
        ]
      },
      {
        step: 4,
        title: 'Multi-Tenant Routing & Virtual Buckets',
        badge: 'MULTI-TENANCY',
        metrics: { tenants: '300,000+ Orgs', routing: 'Virtual Buckets', isolation: 'Strict Context', rebalance: 'Zero Downtime' },
        explanation: 'Request hợp lệ được trích xuất Tenant Context (org/site ID) và định tuyến qua lớp trừu tượng Virtual Buckets tới đúng Shard hoặc cụm Microservice. Cách này tránh được nhược điểm của hash(tenant_id) % N khi cần di chuyển tenant hoặc tách shard.',
        whatChanged: [
          { type: 'add', text: 'Ánh xạ Tenant ID -> Virtual Bucket -> Target Shard' },
          { type: 'update', text: 'Cô lập lưu lượng giữa các tenant lớn (Enterprise) và tenant nhỏ' }
        ],
        proTip: 'Đừng dùng modulo hashing trực tiếp trên số lượng database shard. Hãy thêm một tầng Virtual Buckets trung gian để có thể migrate từng tenant sang shard mới mà không làm xáo trộn toàn bộ hệ thống.',
        nodes: [
          { id: 'envoy', name: 'Envoy Router', type: 'lb', x: 120, y: 160, status: 'active', desc: 'Extract Tenant Header' },
          { id: 'router', name: 'Tenant Context Map', type: 'service', x: 280, y: 160, status: 'busy', desc: 'Virtual Bucket Lookup' },
          { id: 'jira', name: 'Jira Shard A', type: 'app', x: 460, y: 80, status: 'active', desc: 'Enterprise Tenant Pool' },
          { id: 'conf', name: 'Confluence Shard B', type: 'app', x: 460, y: 240, status: 'active', desc: 'Shared Tenant Pool' },
          { id: 'db', name: 'Tenant DB Shards', type: 'db', x: 580, y: 160, status: 'active', desc: 'Isolated Data' }
        ],
        traffic: [
          { from: 'envoy', to: 'router', label: 'tenant_id: acme-corp', active: true, color: '#f59e0b' },
          { from: 'router', to: 'jira', label: 'Bucket #42 -> Shard A', active: true, color: '#10b981' },
          { from: 'router', to: 'conf', label: 'Bucket #108 -> Shard B', active: true, color: '#06b6d4' },
          { from: 'jira', to: 'db', label: 'Scoped Query', active: true, color: '#10b981' }
        ]
      },
      {
        step: 5,
        title: 'Open Service Broker & Async SQS Provisioning',
        badge: 'SELF-SERVICE INFRA',
        metrics: { api: 'FastAPI OSB', queue: 'Amazon SQS', stateDb: 'DynamoDB', manualTickets: 'ZERO' },
        explanation: 'Khi một team sản phẩm cần tạo Load Balancer, DNS hay route mới, họ gọi Open Service Broker (FastAPI). OSB đẩy tác vụ vào AWS SQS để Background Workers xử lý bất đồng bộ (tạo CloudFront, Route53, cert), lưu trạng thái vào DynamoDB và xuất snapshot lên S3 cho Sovereign.',
        whatChanged: [
          { type: 'add', text: 'Open Service Broker nhận API request tự cấp phát hạ tầng' },
          { type: 'add', text: 'Amazon SQS đệm tác vụ provisioning, Workers ghi state vào DynamoDB & S3' }
        ],
        proTip: 'Cấp phát hạ tầng đám mây (DNS, TLS cert, CloudFront) mất vài phút. Tách việc nhận request (FastAPI) và thực thi (SQS + Workers) giúp API phản hồi tức thì và tự retry khi AWS API bị throttle.',
        nodes: [
          { id: 'dev', name: 'Product Team CI/CD', type: 'client', x: 80, y: 170, status: 'active', desc: 'Self-Service Request' },
          { id: 'osb', name: 'Open Service Broker', type: 'app', x: 220, y: 170, status: 'active', desc: 'FastAPI Provisioner' },
          { id: 'sqs', name: 'Amazon SQS', type: 'queue', x: 360, y: 170, status: 'busy', desc: 'Async Provision Queue' },
          { id: 'worker', name: 'Infra Workers', type: 'service', x: 500, y: 170, status: 'active', desc: 'DNS / CloudFront / Certs' },
          { id: 'dynamo', name: 'DynamoDB + S3', type: 'db', x: 500, y: 50, status: 'active', desc: 'State & Sovereign Feed' },
          { id: 'sovereign', name: 'Sovereign (xDS)', type: 'control-plane', x: 320, y: 50, status: 'active', desc: 'Sync New Route to Edge' }
        ],
        traffic: [
          { from: 'dev', to: 'osb', label: 'POST /provision-route', active: true, color: '#06b6d4' },
          { from: 'osb', to: 'sqs', label: 'Enqueue Task', active: true, color: '#a855f7', plane: 'control' },
          { from: 'sqs', to: 'worker', label: 'Async Consume', active: true, color: '#f59e0b', plane: 'control' },
          { from: 'worker', to: 'dynamo', label: 'Commit State + S3', active: true, color: '#10b981', plane: 'control' },
          { from: 'dynamo', to: 'sovereign', label: 'Trigger xDS Push', active: true, color: '#22d3ee', plane: 'control' }
        ]
      },
      {
        step: 6,
        title: 'Multi-Region Resilience & Chaos Isolation',
        badge: 'CHAOS & FAILOVER',
        metrics: { blastRadius: '1 Region Isolated', failover: 'Auto DNS Drain', xdsSafety: 'Validated Snapshot', uptime: '99.99%' },
        explanation: 'Khi một AWS Region gặp sự cố hoặc một config lỗi được đẩy lên, Sovereign giữ nguyên last-known-good snapshot trên Envoy, trong khi Route53 tự động chuyển hướng traffic sang 12 Region còn lại. SQS tiếp tục giữ các job provisioning an toàn chờ phục hồi.',
        whatChanged: [
          { type: 'alert', text: 'Mô phỏng sự cố 1 Region (thử bật Chaos Simulator để đánh sập node!)' },
          { type: 'update', text: 'Envoy giữ cấu hình ổn định gần nhất; Traffic tự drain sang Region khỏe mạnh' }
        ],
        proTip: 'Hãy bấm nút "Chaos Simulator" ở góc trên bên phải và click vào node Envoy Region A hoặc Sovereign để xem hệ thống cô lập lỗi mà không làm sập Data Plane đang chạy!',
        nodes: [
          { id: 'client', name: 'Global Users', type: 'client', x: 80, y: 170, status: 'active', desc: 'Auto Failover' },
          { id: 'envoyA', name: 'Envoy Region A (US)', type: 'lb', x: 260, y: 70, status: 'overheat', desc: 'Degraded / Draining' },
          { id: 'envoyB', name: 'Envoy Region B (EU)', type: 'lb', x: 260, y: 250, status: 'active', desc: 'Healthy (+100% Load)' },
          { id: 'sovereign', name: 'Sovereign Control', type: 'control-plane', x: 420, y: 70, status: 'active', desc: 'Last-Known-Good xDS' },
          { id: 'services', name: 'Tenant Microservices', type: 'app', x: 480, y: 210, status: 'active', desc: 'Protected by ASAP' }
        ],
        traffic: [
          { from: 'client', to: 'envoyA', label: 'Drained (0%)', active: false, color: '#ef4444' },
          { from: 'client', to: 'envoyB', label: 'Failover Traffic (100%)', active: true, color: '#10b981' },
          { from: 'envoyB', to: 'services', label: 'ASAP Verified Route', active: true, color: '#06b6d4' },
          { from: 'sovereign', to: 'envoyB', label: 'xDS Config Healthy', active: true, color: '#22d3ee', plane: 'control' }
        ]
      }
    ]
  },

  'lan-subnet-nat': {
    id: 'lan-subnet-nat',
    moduleId: 'networking',
    title: 'LAN, Subnetting & NAT Routing',
    subtitle: 'Cách chia mạng con CIDR (/24, /26), ARP tầng 2 và Router NAT ra Internet',
    difficulty: 'BEGINNER',
    readTime: '7 min',
    tags: ['IPv4', 'Subnet', 'CIDR', 'ARP', 'NAT', 'Router'],
    sandboxMode: 'network',
    heroVisual: '/visuals/hero-network-topology.png',
    steps: [
      {
        step: 1,
        title: 'Phân vùng LAN & Kiểm tra Subnet Mask (/24)',
        badge: 'L2 / L3 SUBNET',
        metrics: { networkId: '192.168.1.0/24', usableHosts: '254 IPs', broadcast: '192.168.1.255', gateway: '192.168.1.1' },
        explanation: 'Hai máy cùng mạng LAN (192.168.1.10 và 192.168.1.11 với Mask 255.255.255.0) thực hiện phép toán bit AND giữa IP và Mask để biết chúng có cùng Network ID hay không trước khi gửi gói tin qua L2 Switch.',
        whatChanged: [
          { type: 'add', text: 'PC-A (192.168.1.10/24) tính Network ID = 192.168.1.0 -> Cùng subnet với .11' },
          { type: 'info', text: 'Gửi ARP Broadcast (FF:FF:FF:FF:FF:FF) qua L2 Switch hỏi MAC của .11 -> Nhận Unicast ARP Reply rồi truyền L2 Frame trực tiếp' }
        ],
        proTip: 'Nếu bạn đổi Subnet Mask sang /26 (255.255.255.192), mạng bị chia thành 4 subnet nhỏ (mỗi subnet chỉ còn 62 host usable: .1-.62, .65-.126...). Bạn có thể thử chia IP ngay trong tab Design Lab -> Networking!',
        nodes: [
          { id: 'pc1', name: 'Client PC-A', type: 'client', x: 0, y: 180, status: 'active', desc: '192.168.1.10 /24' },
          { id: 'pc2', name: 'Client PC-B', type: 'client', x: 120, y: 300, status: 'active', desc: '192.168.1.11 /24' },
          { id: 'sw', name: 'L2 Switch', type: 'switch', x: 160, y: 160, status: 'busy', desc: 'MAC Address Table' },
          { id: 'router', name: 'Router / NAT', type: 'router', x: 300, y: 120, status: 'idle', desc: 'GW: 192.168.1.1' }
        ],
        traffic: [
          { from: 'pc1', to: 'sw', label: 'ARP: Who has .11?', active: true, color: '#38bdf8' },
          { from: 'sw', to: 'pc2', label: 'L2 Frame (MAC)', active: true, color: '#38bdf8' }
        ]
      },
      {
        step: 2,
        title: 'Gửi gói ra ngoài LAN -> Chuyển lên Default Gateway',
        badge: 'DEFAULT GATEWAY',
        metrics: { srcIp: '192.168.1.10', dstIp: '93.184.216.34', nextHop: '192.168.1.1', layer: 'L3 Routing' },
        explanation: 'Khi địa chỉ đích (93.184.216.34) nằm khác Subnet, hệ điều hành tra bảng định tuyến (Routing Table) và đẩy gói tin tới Default Gateway (192.168.1.1) — chính là cổng LAN của Router.',
        whatChanged: [
          { type: 'add', text: 'So sánh Subnet: 93.184.216.34 != 192.168.1.0/24' },
          { type: 'update', text: 'Đóng gói Ethernet Frame với đích MAC là của Router Gateway' }
        ],
        proTip: 'Lỗi quản trị mạng phổ biến nhất: đặt IP Client khác Subnet với Gateway (vd Client 192.168.5.10/24 nhưng Gateway 192.168.1.1) sẽ làm ARP chết ngay lập tức và mất mạng toàn bộ!',
        nodes: [
          { id: 'pc1', name: 'Client PC-A', type: 'client', x: 0, y: 180, status: 'active', desc: '192.168.1.10 /24' },
          { id: 'sw', name: 'L2 Switch', type: 'switch', x: 150, y: 180, status: 'active', desc: 'Forward to Router Port' },
          { id: 'router', name: 'Router / NAT', type: 'router', x: 300, y: 160, status: 'busy', desc: 'LAN: 192.168.1.1' },
          { id: 'web', name: 'Internet Server', type: 'app', x: 420, y: 80, status: 'idle', desc: '93.184.216.34' }
        ],
        traffic: [
          { from: 'pc1', to: 'sw', label: 'IP Dst: 93.184.216.34', active: true, color: '#a855f7' },
          { from: 'sw', to: 'router', label: 'Next-Hop: 192.168.1.1', active: true, color: '#a855f7' }
        ]
      },
      {
        step: 3,
        title: 'Router thực hiện NAT (Private IP -> Public IP)',
        badge: 'NAT / PAT',
        metrics: { private: '192.168.1.10:51420', public: '203.0.113.5:51420', natTable: '1 Active Entry', ttl: '63' },
        explanation: 'Private IP (192.168.x.x) không thể định tuyến ngoài Internet. Router thay địa chỉ nguồn thành Public IP (203.0.113.5) và lưu cặp ánh xạ Port vào bảng NAT để biết trả gói phản hồi về đúng máy nào.',
        whatChanged: [
          { type: 'add', text: 'Ghi bảng NAT: 192.168.1.10:51420 <-> 203.0.113.5:51420' },
          { type: 'update', text: 'Giảm TTL (64 -> 63) và đẩy gói tin ra cổng WAN' }
        ],
        proTip: 'Nhờ PAT (Port Address Translation), hàng trăm thiết bị trong nhà bạn dùng chung duy nhất 1 Public IPv4 của nhà mạng mà không bị lẫn dữ liệu nhờ phân biệt theo số Port nguồn!',
        nodes: [
          { id: 'pc1', name: 'Client PC-A', type: 'client', x: 0, y: 180, status: 'done', desc: '192.168.1.10:51420' },
          { id: 'router', name: 'Router / NAT', type: 'router', x: 180, y: 160, status: 'busy', desc: 'WAN: 203.0.113.5' },
          { id: 'fw', name: 'Edge Firewall', type: 'firewall', x: 310, y: 120, status: 'active', desc: 'Stateful Inspection' },
          { id: 'web', name: 'Web Server', type: 'app', x: 430, y: 80, status: 'active', desc: '93.184.216.34:443' }
        ],
        traffic: [
          { from: 'pc1', to: 'router', label: 'Private: 192.168.1.10', active: true, color: '#a855f7' },
          { from: 'router', to: 'fw', label: 'NAT: 203.0.113.5', active: true, color: '#f97316' },
          { from: 'fw', to: 'web', label: 'HTTPS :443', active: true, color: '#10b981' }
        ]
      }
    ]
  },

  'dns-tcp-firewall': {
    id: 'dns-tcp-firewall',
    moduleId: 'networking',
    title: 'DNS Hierarchy, TCP Handshake & Firewall',
    subtitle: 'Từ tên miền đến IP thật, bắt tay 3 bước TCP và kiểm duyệt cổng tại Firewall',
    difficulty: 'INTERMEDIATE',
    readTime: '8 min',
    tags: ['DNS', 'Root/TLD', 'TCP SYN', 'Firewall', 'Port 443'],
    sandboxMode: 'network',
    heroVisual: '/visuals/hero-network-topology.png',
    steps: [
      {
        step: 1,
        title: 'Phân giải DNS phân cấp (Recursive -> Root -> TLD -> Auth)',
        badge: 'DNS RESOLUTION',
        metrics: { protocol: 'UDP 53', cacheTtl: '300s', rtt: '42ms', record: 'A Record' },
        explanation: 'Khi Cache Miss, Client gửi truy vấn đệ quy (Recursive Query) tới DNS Resolver (8.8.8.8). Resolver sẽ thực hiện các truy vấn lặp (Iterative Queries) hỏi lần lượt Root Server (.) -> TLD Server (.com) -> Authoritative DNS để lấy đúng địa chỉ IPv4 của tên miền.',
        whatChanged: [
          { type: 'add', text: 'Client gửi truy vấn UDP Port 53 tới DNS Resolver' },
          { type: 'update', text: 'Authoritative DNS trả về bản ghi A: api.example.com -> 93.184.216.34' }
        ],
        proTip: 'DNS chủ yếu dùng UDP 53 vì gọn nhẹ (không cần bắt tay TCP), nhưng sẽ tự chuyển sang TCP 53 khi gói phản hồi lớn (DNSSEC / Zone Transfer).',
        nodes: [
          { id: 'client', name: 'Client PC', type: 'client', x: 0, y: 200, status: 'active', desc: '192.168.1.10' },
          { id: 'router', name: 'Router / NAT', type: 'router', x: 140, y: 200, status: 'active', desc: 'NAT -> 203.0.113.5' },
          { id: 'dns', name: 'DNS Resolver', type: 'dns', x: 240, y: 70, status: 'busy', desc: '8.8.8.8 (Cache)' },
          { id: 'auth', name: 'Auth DNS', type: 'dns', x: 400, y: 70, status: 'active', desc: 'A: 93.184.216.34' }
        ],
        traffic: [
          { from: 'client', to: 'router', label: 'Query: api.example.com', active: true, color: '#f59e0b' },
          { from: 'router', to: 'dns', label: 'UDP 53', active: true, color: '#f59e0b' },
          { from: 'dns', to: 'auth', label: 'Root -> .com -> Auth', active: true, color: '#facc15' }
        ]
      },
      {
        step: 2,
        title: 'Kiểm duyệt Firewall & TCP 3-Way Handshake',
        badge: 'TCP + FIREWALL',
        metrics: { port: 'TCP 443', flags: 'SYN / SYN-ACK / ACK', firewall: 'ALLOW :443', tls: 'TLS 1.3' },
        explanation: 'Có IP đích, Client gửi gói TCP SYN tới cổng 443. Edge Firewall kiểm tra luật ACL (cho phép cổng 443, chặn các cổng quản trị như SSH 22 từ ngoài Internet) trước khi hoàn tất bắt tay 3 bước với Web Server.',
        whatChanged: [
          { type: 'add', text: 'Firewall duyệt Stateful Rule: ALLOW TCP 443, DENY ALL OTHERS' },
          { type: 'update', text: 'Hoàn tất SYN -> SYN-ACK -> ACK và thiết lập mã hóa TLS 1.3' }
        ],
        proTip: 'Nếu Firewall cấu hình nhầm chặn Port 443, gói SYN bị DROP (Timeout) hoặc trả về TCP RST (Connection Refused) — bạn có thể tự bật công tắc chặn Port 443 trong Design Lab -> Networking!',
        nodes: [
          { id: 'client', name: 'Client PC', type: 'client', x: 0, y: 200, status: 'active', desc: 'TCP Seq=100' },
          { id: 'router', name: 'Router / NAT', type: 'router', x: 150, y: 200, status: 'active', desc: '203.0.113.5' },
          { id: 'fw', name: 'Edge Firewall', type: 'firewall', x: 300, y: 180, status: 'busy', desc: 'ACL: ALLOW :443' },
          { id: 'web', name: 'Web Server', type: 'app', x: 430, y: 140, status: 'active', desc: '93.184.216.34:443' }
        ],
        traffic: [
          { from: 'client', to: 'router', label: 'TCP SYN (:443)', active: true, color: '#38bdf8' },
          { from: 'router', to: 'fw', label: 'Inspect ACL', active: true, color: '#f97316' },
          { from: 'fw', to: 'web', label: 'TCP + TLS 1.3 -> HTTPS', active: true, color: '#10b981' }
        ]
      }
    ]
  },

  'llm-transformer-internals': {
    id: 'llm-transformer-internals',
    moduleId: 'ai-architecture',
    title: 'Bên Trong Một Model AI (Transformer & Inference)',
    subtitle: 'Cách LLM biến văn bản/ảnh thành Token, tính Self-Attention, dùng KV Cache và sinh từng chữ trên GPU',
    difficulty: 'INTERMEDIATE',
    readTime: '9 min',
    tags: ['Transformer', 'Attention', 'KV Cache', 'MoE', 'GPU VRAM'],
    sandboxMode: 'ai',
    heroVisual: '/visuals/hero-ai-transformer.jpg',
    steps: [
      {
        step: 1,
        title: 'Tokenization & Vector Embeddings (Chữ & Ảnh -> Số)',
        badge: 'INPUT ENCODING',
        metrics: { vocabSize: '128k (vd Llama-3)', embedDim: '8,192 dims (70B)', modality: 'Text + Vision Patches', phase: 'Prefill' },
        explanation: 'Model AI không đọc trực tiếp chữ hay ảnh. Tokenizer tách văn bản thành các Token ID (và Vision Encoder cắt ảnh thành các ô vuông 16×16 patch), sau đó ánh xạ mỗi token thành một vector số nhiều nghìn chiều mang ngữ nghĩa.',
        whatChanged: [
          { type: 'add', text: 'BPE Tokenizer tách câu prompt thành chuỗi số nguyên [15496, 995, ...] (ví dụ 128k vocab ở Llama-3)' },
          { type: 'info', text: 'Vị trí thứ tự token được mã hóa bằng RoPE (Rotary Positional Embedding) khi xoay vector Q/K bên trong tầng Attention' }
        ],
        proTip: 'Đây là lý do model Multimodal (như Astra hay Gemini) có thể đọc ảnh, nghe âm thanh và đọc code chung một lúc: tất cả đều được biến thành cùng một loại Vector Token trước khi vào lõi Transformer!',
        nodes: [
          { id: 'prompt', name: 'User Prompt + Image', type: 'client', x: 0, y: 200, status: 'active', desc: 'Text / Vision / Audio' },
          { id: 'tok', name: 'Tokenizer & ViT', type: 'tokenizer', x: 160, y: 180, status: 'busy', desc: 'BPE + 16x16 Patches' },
          { id: 'attn', name: 'Transformer Layers', type: 'attention', x: 330, y: 150, status: 'idle', desc: 'Multi-Head Attention' },
          { id: 'gpu', name: 'GPU HBM Cluster', type: 'gpu', x: 440, y: 260, status: 'idle', desc: 'Weights + KV Cache' }
        ],
        traffic: [
          { from: 'prompt', to: 'tok', label: 'Raw Prompt / Pixels', active: true, color: '#38bdf8' },
          { from: 'tok', to: 'attn', label: 'Vector Embeddings (8192-d)', active: true, color: '#818cf8' }
        ]
      },
      {
        step: 2,
        title: 'Multi-Head Self-Attention & Mixture-of-Experts (MoE)',
        badge: 'NEURAL CORE',
        metrics: { attention: 'O(N²) Prefill', activeParams: 'MoE Sparse Routing', precision: 'FP8 / BF16', phase: 'Forward Pass' },
        explanation: 'Ở mỗi tầng Transformer, cơ chế Self-Attention tính độ liên quan (Query × Key -> Value) giữa TẤT CẢ các token với nhau để hiểu ngữ cảnh sâu. Sau đó Router của MoE chỉ kích hoạt 2 trong số 16 "chuyên gia" FFN phù hợp nhất để tiết kiệm chi phí tính toán.',
        whatChanged: [
          { type: 'add', text: 'Multi-Head Attention liên kết chéo đại từ, biến code và vùng ảnh tương ứng' },
          { type: 'update', text: 'MoE Router kích hoạt thưa (Sparse) giúp model 10x lớn hơn nhưng chạy vẫn nhanh' }
        ],
        proTip: 'Chi phí Prefill của Attention tăng theo $O(N^2)$ với độ dài ngữ cảnh $N$. Khi bật KV Cache ở pha Decode, mỗi chữ mới chỉ tốn $O(N)$ thay vì tính lại toàn bộ $O(N^2)$ theo công thức $\\text{Softmax}\\!\\left(\\frac{Q K^\\top}{\\sqrt{d_k}}\\right) V$. Lưu ý: MoE giảm FLOPs tính toán nhưng vẫn cần giữ toàn bộ trọng số các Expert trong VRAM!',
        nodes: [
          { id: 'tok', name: 'Embeddings + RoPE', type: 'tokenizer', x: 40, y: 200, status: 'done', desc: 'Sequence Matrix' },
          { id: 'attn', name: 'Multi-Head Attention', type: 'attention', x: 200, y: 140, status: 'busy', desc: 'Softmax(QK^T / √d) · V' },
          { id: 'moe', name: 'MoE FFN Experts', type: 'service', x: 360, y: 140, status: 'busy', desc: 'Top-2 / 16 Experts' },
          { id: 'gpu', name: 'GPU Tensor Cores', type: 'gpu', x: 280, y: 270, status: 'active', desc: 'FP8 MatMul Compute' }
        ],
        traffic: [
          { from: 'tok', to: 'attn', label: 'Q, K, V Projections', active: true, color: '#818cf8' },
          { from: 'attn', to: 'moe', label: 'Contextual Vectors', active: true, color: '#a855f7' },
          { from: 'gpu', to: 'attn', label: 'FlashAttention Kernel', active: true, color: '#14b8a6' }
        ]
      },
      {
        step: 3,
        title: 'KV Cache & Autoregressive Token Decoding',
        badge: 'INFERENCE ENGINE',
        metrics: { kvCache: 'PagedAttention ON', ttft: '180ms', speed: '95 tok/s', vramUsage: '64 GB HBM' },
        explanation: 'Khi sinh từng chữ trả lời (Decode), thay vì tính lại K và V của toàn bộ hội thoại trước đó, GPU lưu chúng vào KV Cache (bộ nhớ VRAM). Mỗi bước chỉ cần tính 1 token mới và lấy mẫu xác suất (Softmax + Temperature) ra chữ kế tiếp.',
        whatChanged: [
          { type: 'add', text: 'Lưu Key/Value vào KV Cache (giảm chi phí từ O(N²) xuống O(N) mỗi token)' },
          { type: 'alert', text: 'Nếu tắt KV Cache hoặc Context quá dài -> VRAM bùng nổ (OOM) & tốc độ tụt thảm hại!' }
        ],
        proTip: 'Tốc độ sinh chữ của LLM thường bị nghẽn bởi Băng thông bộ nhớ GPU (Memory-Bandwidth Bound) chứ không phải sức mạnh tính toán — vì mỗi chữ mới phải đọc lại toàn bộ trọng số model từ HBM!',
        nodes: [
          { id: 'attn', name: 'Decode Layer', type: 'attention', x: 80, y: 180, status: 'busy', desc: 'Next-Token Prediction' },
          { id: 'kv', name: 'KV Cache (VRAM)', type: 'cache', x: 230, y: 80, status: 'active', desc: 'PagedAttention Blocks' },
          { id: 'gpu', name: 'Sampling Head', type: 'gpu', x: 260, y: 240, status: 'active', desc: 'Logits -> Top-P / Temp' },
          { id: 'out', name: 'Streaming Output', type: 'client', x: 420, y: 180, status: 'active', desc: 'SSE Token Stream' }
        ],
        traffic: [
          { from: 'kv', to: 'attn', label: 'Reuse Cached K,V', active: true, color: '#f59e0b' },
          { from: 'attn', to: 'gpu', label: 'Vocab Logits (128k)', active: true, color: '#14b8a6' },
          { from: 'gpu', to: 'out', label: 'Stream Token (95 tok/s)', active: true, color: '#10b981' }
        ]
      }
    ]
  },

  'multimodal-agent-rag-mcp': {
    id: 'multimodal-agent-rag-mcp',
    moduleId: 'ai-architecture',
    title: 'Kiến Trúc AI Agent, RAG, MCP & Visual Critic Loop',
    subtitle: 'Cách hệ thống AI hiện đại (Antigravity, Astra, Omni) nối công cụ ngoài, truy xuất tri thức và tự sửa lỗi',
    difficulty: 'ADVANCED',
    readTime: '8 min',
    tags: ['AI Agent', 'RAG', 'Vector DB', 'MCP', 'Visual Critic'],
    sandboxMode: 'ai',
    heroVisual: '/visuals/hero-ai-transformer.jpg',
    steps: [
      {
        step: 1,
        title: 'RAG: Truy xuất Tri thức Ngoài qua Vector Database',
        badge: 'KNOWLEDGE RETRIEVAL',
        metrics: { embedding: 'Dense + BM25', topK: 'Top-8 Chunks', latency: '24ms', hallucination: 'Low (Grounded)' },
        explanation: 'Vì LLM không biết dữ liệu nội bộ mới nhất (codebase, tài liệu công ty), Agent Orchestrator biến câu hỏi thành vector, truy vấn Vector DB lấy các đoạn tài liệu gần nghĩa nhất, rồi ghép vào Prompt gửi tới LLM để trả lời có căn cứ.',
        whatChanged: [
          { type: 'add', text: 'Hybrid Search (Vector Cosine + Keyword BM25) + Cross-Encoder Reranker' },
          { type: 'info', text: 'Agent nhận Top-K chunks từ Vector DB rồi mới tổng hợp thành Prompt gửi LLM (Vector DB không tự gọi LLM)' }
        ],
        proTip: 'RAG tốt không nằm ở Vector DB đắt tiền mà nằm ở chiến lược Chunking (cắt tài liệu giữ đúng ngữ cảnh) và bước Rerank chọn lọc Top-5 đoạn chính xác nhất.',
        nodes: [
          { id: 'user', name: 'User Request', type: 'client', x: 0, y: 200, status: 'active', desc: 'Query / Task' },
          { id: 'agent', name: 'Agent Orchestrator', type: 'agent', x: 160, y: 180, status: 'busy', desc: 'Plan & Context Builder' },
          { id: 'vdb', name: 'Vector DB (RAG)', type: 'vectordb', x: 240, y: 55, status: 'active', desc: 'Embeddings + Rerank' },
          { id: 'llm', name: 'Frontier LLM Core', type: 'attention', x: 400, y: 180, status: 'active', desc: 'Grounded Reasoning' }
        ],
        traffic: [
          { from: 'user', to: 'agent', label: 'Task Prompt', active: true, color: '#38bdf8' },
          { from: 'agent', to: 'vdb', label: 'Query & Fetch Top-K', active: true, color: '#d946ef' },
          { from: 'agent', to: 'llm', label: 'Prompt + Grounded Docs', active: true, color: '#10b981' }
        ]
      },
      {
        step: 2,
        title: 'MCP Tool Router & Visual Critic Self-Refinement Loop',
        badge: 'AGENTIC LOOP',
        metrics: { protocol: 'MCP JSON-RPC', loopRounds: '3 Rounds Max', gate: 'Rubric + Tests', autonomy: 'Persistent' },
        explanation: 'Thông qua chuẩn MCP (Model Context Protocol), Agent gọi trực tiếp công cụ bên ngoài (Terminal, Git, Figma, Blender, Chrome Browser). Sau khi build, Visual Critic chụp ảnh thực tế, tự chấm theo Rubric và ép sửa code đến khi đạt chuẩn.',
        whatChanged: [
          { type: 'add', text: 'MCP Router chuẩn hóa kết nối tới Figma, Blender, Browser, DB' },
          { type: 'update', text: 'Vòng lặp đóng: Build -> Capture Screenshot -> Visual Critic -> Patch' }
        ],
        proTip: 'Chính vòng lặp Visual Critic này là bí quyết giúp các hệ thống AI đời mới tự phát hiện lỗi UI/3D bị cắt góc hoặc tối màu — điều mà một LLM chỉ viết code mù không bao giờ tự thấy được!',
        nodes: [
          { id: 'agent', name: 'Lead Agent Core', type: 'agent', x: 40, y: 180, status: 'busy', desc: 'Planner + Memory' },
          { id: 'mcp', name: 'MCP Tool Router', type: 'control-plane', x: 200, y: 180, status: 'active', desc: 'JSON-RPC Stdio/HTTP' },
          { id: 'tools', name: 'Blender / Browser / Git', type: 'service', x: 360, y: 90, status: 'active', desc: 'Execute & Capture' },
          { id: 'critic', name: 'Visual Critic QA', type: 'attention', x: 360, y: 270, status: 'busy', desc: 'Vision Rubric Check' }
        ],
        traffic: [
          { from: 'agent', to: 'mcp', label: 'Tool Call (Build/Test)', active: true, color: '#38bdf8' },
          { from: 'mcp', to: 'tools', label: 'Run & Screenshot', active: true, color: '#22d3ee' },
          { from: 'tools', to: 'critic', label: 'Desktop + Mobile PNG', active: true, color: '#f59e0b' },
          { from: 'critic', to: 'agent', label: 'Rubric Diff -> Patch', active: true, color: '#10b981' }
        ]
      },
      {
        step: 3,
        title: 'Khác biệt cốt lõi: Gọi LLM API thuần vs Dùng AI Agent có sẵn',
        badge: 'API VS AGENT HARNESS',
        metrics: { rawApi: 'Stateless (1-shot)', agentHarness: 'Stateful Multi-Step', cost: 'API rẻ · Agent lặp nhiều', control: 'API tự chủ 100%' },
        explanation: 'Nhiều người hay nhầm "Model AI" với "AI Agent". Gọi LLM API thuần (OpenAI/Gemini/Anthropic API) chỉ là 1 hàm Stateless (gửi prompt -> trả text, không nhớ hội thoại cũ, không tự mở file hay chạy terminal). Còn AI Agent có sẵn (như Antigravity, Claude Code, Codex, ChatGPT Persistent) là một "Hệ điều hành (Agent Harness)" bọc quanh API: tự quản lý Memory/Compaction, tự gọi Tool/MCP, tự chạy test và lặp sửa lỗi cho đến khi đạt mục tiêu!',
        whatChanged: [
          { type: 'info', text: 'Dùng LLM API thuần khi nhúng AI vào App/SaaS của bạn (chi phí thấp, kiểm soát chặt latency & schema JSON)' },
          { type: 'add', text: 'Dùng Agent Harness có sẵn khi cần tự động hóa quy trình phức tạp (code, debug, review, duyệt web, chạy nhiều bước)' }
        ],
        proTip: 'Từ khóa để research sâu: "Stateless LLM API vs Agentic Harness", "Tool Calling / Function Calling", "Context Compaction", "ReAct Loop". Hãy click trực tiếp vào từng khối 3D trên sơ đồ để xem giải thích chi tiết và copy từ khóa research!',
        nodes: [
          { id: 'app', name: 'App gọi API thuần', type: 'app', x: 0, y: 110, status: 'active', desc: '1-shot POST /responses' },
          { id: 'api', name: 'Stateless LLM API', type: 'attention', x: 220, y: 80, status: 'active', desc: 'Không tự nhớ · Rẻ · Nhanh' },
          { id: 'harness', name: 'Agent Harness có sẵn', type: 'agent', x: 20, y: 270, status: 'busy', desc: 'Antigravity / Claude Code' },
          { id: 'loop', name: 'Memory + MCP + Retry', type: 'control-plane', x: 250, y: 250, status: 'busy', desc: 'Tự đọc file, test & sửa' },
          { id: 'llm2', name: 'LLM Core (N lượt gọi)', type: 'gpu', x: 430, y: 190, status: 'active', desc: 'Tốn nhiều token hơn API đơn' }
        ],
        traffic: [
          { from: 'app', to: 'api', label: '1 Request -> 1 Output', active: true, color: '#38bdf8' },
          { from: 'harness', to: 'loop', label: 'Plan + Tool Loop', active: true, color: '#a855f7' },
          { from: 'loop', to: 'llm2', label: 'Multi-Turn Reasoning', active: true, color: '#10b981' }
        ]
      }
    ]
  },

  'ai-datacenter-production': {
    id: 'ai-datacenter-production',
    moduleId: 'ai-architecture',
    title: 'Production LLM & Thiết Kế AI Data Center',
    subtitle: 'Từ mô hình cơ bản ra thực tế triệu user: Prefill/Decode, NVLink, InfiniBand, Liquid Cooling & 4 kỹ thuật tối ưu',
    difficulty: 'ADVANCED',
    readTime: '10 min',
    tags: ['AI Data Center', 'vLLM', 'NVLink', 'InfiniBand', 'Quantization', 'Speculative Decoding'],
    sandboxMode: 'ai',
    heroVisual: '/visuals/hero-ai-transformer.jpg',
    steps: [
      {
        step: 1,
        title: 'Mô hình Cơ bản vs Thực tế hóa (Production Serving)',
        badge: 'LAB VS PRODUCTION',
        metrics: { serving: 'vLLM / SGLang', batching: 'Continuous Batching', split: 'Prefill / Decode', guard: 'Input/Output Safety' },
        explanation: 'Mô hình cơ bản chỉ gồm Tokenizer -> Transformer -> Output chạy 1 request trên 1 GPU. Khi thực tế hóa cho hàng nghìn user đồng thời, ta BẮT BUỘC phải tách tầng Prefill (đọc prompt — nghẽn tính toán GPU) và tầng Decode (sinh từng chữ — nghẽn băng thông nhớ HBM), kèm Continuous Batching để không GPU nào bị ngồi chơi chờ request dài.',
        whatChanged: [
          { type: 'add', text: 'API Gateway + Token Rate Limiter + Safety Guardrail chặn prompt injection' },
          { type: 'update', text: 'Disaggregated Serving: Tách cụm Prefill GPU và cụm Decode GPU để tránh 1 prompt dài làm khựng tốc độ sinh chữ của mọi user khác' }
        ],
        proTip: 'Vì sao không thể dùng Load Balancer Round-Robin bình thường cho LLM? Vì mỗi request có độ dài prompt và KV Cache khác nhau hàng trăm lần -> phải dùng Prefix-Aware Router để đẩy request cùng System Prompt về đúng GPU đang giữ sẵn KV Cache!',
        nodes: [
          { id: 'users', name: 'Global API Users', type: 'client', x: 0, y: 200, status: 'active', desc: 'Streaming SSE' },
          { id: 'gw', name: 'AI Gateway + Guard', type: 'auth', x: 140, y: 200, status: 'active', desc: 'Quota / Safety / Router' },
          { id: 'prefill', name: 'Prefill GPU Pool', type: 'gpu', x: 300, y: 100, status: 'busy', desc: 'Compute-Bound (TTFT)' },
          { id: 'decode', name: 'Decode GPU Pool', type: 'gpu', x: 320, y: 260, status: 'busy', desc: 'Memory-Bound (Tok/s)' },
          { id: 'kvbus', name: 'KV Transfer Bus', type: 'cache', x: 440, y: 180, status: 'active', desc: 'RDMA / NVLink Pool' }
        ],
        traffic: [
          { from: 'users', to: 'gw', label: 'HTTPS Prompt', active: true, color: '#38bdf8' },
          { from: 'gw', to: 'prefill', label: 'Compute Prompt', active: true, color: '#f59e0b' },
          { from: 'prefill', to: 'kvbus', label: 'Push KV Cache', active: true, color: '#a855f7' },
          { from: 'kvbus', to: 'decode', label: 'Stream Tokens', active: true, color: '#10b981' }
        ]
      },
      {
        step: 2,
        title: '1 AI Data Center Cần Gì? (Compute, Fabric, Storage & Cooling)',
        badge: 'DATA CENTER INFRA',
        metrics: { intraNode: 'NVLink 900GB/s (H100)', interNode: 'IB 400G NDR / 800G XDR', rackPower: '80-120 kW/Rack', cooling: 'Liquid Cooling' },
        explanation: 'Một AI Data Center khác hẳn Data Center web truyền thống: (1) GPU Pods 8x H100 (NVLink 4: 900 GB/s) hoặc B200 (NVLink 5: 1,800 GB/s) cho Tensor Parallelism; (2) Mạng xương sống InfiniBand 400G NDR (H100) / 800G XDR (B200) nối hàng nghìn node; (3) Lưu trữ NVMe song song (Lustre/Weka) nạp weights hàng trăm GB; (4) Làm mát chất lỏng trực tiếp (Direct-to-Chip Liquid Cooling).',
        whatChanged: [
          { type: 'add', text: 'Tách 2 mạng vật lý: Frontend Ethernet (cho user) và Backend RDMA/InfiniBand (400G NDR / 800G XDR đồng bộ GPU)' },
          { type: 'alert', text: 'Rack web thường chỉ tốn 5–10 kW điện (làm mát khí), còn 1 rack AI GPU mật độ cao ngốn 80–120 kW -> bắt buộc làm mát chất lỏng!' }
        ],
        proTip: 'Khi huấn luyện hoặc chạy model >100B tham số, 1 GPU (80GB VRAM) không chứa nổi trọng số -> dùng Tensor Parallelism (cắt từng lớp ma trận qua NVLink trong 1 máy 8 GPU) kết hợp Pipeline Parallelism (chia tầng qua InfiniBand giữa nhiều máy).',
        nodes: [
          { id: 'spine', name: 'InfiniBand NDR/XDR Spine', type: 'switch', x: 180, y: 70, status: 'busy', desc: '400G–800G Non-Blocking RDMA' },
          { id: 'podA', name: 'GPU Pod A (8x H100)', type: 'gpu', x: 40, y: 210, status: 'active', desc: 'NVLink 900GB/s Tensor Parallel' },
          { id: 'podB', name: 'GPU Pod B (8x H100)', type: 'gpu', x: 240, y: 240, status: 'active', desc: 'Liquid Cooled 100kW' },
          { id: 'storage', name: 'Parallel NVMe Storage', type: 'db', x: 420, y: 120, status: 'active', desc: 'Model Weights & Checkpoints' },
          { id: 'ctrl', name: 'K8s / Slurm Scheduler', type: 'control-plane', x: 410, y: 260, status: 'active', desc: 'Health & Auto-Heal GPU' }
        ],
        traffic: [
          { from: 'podA', to: 'spine', label: 'All-Reduce RDMA', active: true, color: '#22d3ee' },
          { from: 'spine', to: 'podB', label: '400G/800G Fabric', active: true, color: '#22d3ee' },
          { from: 'storage', to: 'spine', label: 'Load 400GB Weights', active: true, color: '#10b981' },
          { from: 'ctrl', to: 'podB', label: 'Replace Faulty GPU', active: true, color: '#f59e0b', plane: 'control' }
        ]
      },
      {
        step: 3,
        title: '4 Vũ Khí Tối Ưu Chi Phí & Tốc Độ LLM (Giảm 5–10x Chi Phí)',
        badge: 'OPTIMIZATION',
        metrics: { quant: 'FP8 / INT4 (-60% VRAM)', prefixCache: 'Hit 70% TTFT', specDecode: '2.4x Faster', routing: 'Cascading Models' },
        explanation: 'Để vận hành LLM có lãi mà không cháy tiền GPU, mọi hãng AI đều kết hợp 4 kỹ thuật: (1) Quantization nén trọng số FP16 -> FP8/INT4; (2) Prefix Caching dùng chung KV Cache của System Prompt; (3) Speculative Decoding dùng model nhỏ đoán trước 5 token để model lớn duyệt 1 lần; (4) Model Routing phân loại câu dễ về model rẻ.',
        whatChanged: [
          { type: 'add', text: 'Draft Model nhỏ (1B-3B) chạy Speculative Decoding tăng tốc ~1.5–2.5x mà vẫn giữ nguyên 100% phân phối xác suất đầu ra (lossless)' },
          { type: 'update', text: 'Semantic & Prefix Cache cắt giảm mạnh chi phí tính toán lặp lại trên các câu hỏi/prompt giống nhau' }
        ],
        proTip: 'Với doanh nghiệp vừa và nhỏ, KHÔNG nên tự mua Data Center GPU ngay — hãy bắt đầu bằng Model Routing + Prefix Caching + Quantized FP8 trên GPU thuê theo giây, chỉ tự build cụm riêng khi chi phí API vượt hàng chục nghìn USD/tháng!',
        nodes: [
          { id: 'router', name: 'Smart Model Router', type: 'lb', x: 20, y: 190, status: 'active', desc: 'Easy -> Lite / Hard -> Pro' },
          { id: 'cache', name: 'Prefix & Semantic Cache', type: 'cache', x: 180, y: 70, status: 'active', desc: 'Reuse System KV' },
          { id: 'draft', name: 'Draft Model (Speculative)', type: 'agent', x: 200, y: 250, status: 'busy', desc: 'Guess 5 Tokens Fast' },
          { id: 'main', name: 'FP8 Flagship Verifier', type: 'gpu', x: 390, y: 180, status: 'active', desc: 'Verify 5 Tokens in 1 Pass' }
        ],
        traffic: [
          { from: 'router', to: 'cache', label: 'Check Prefix Hit', active: true, color: '#f59e0b' },
          { from: 'router', to: 'draft', label: 'Fast Draft Gen', active: true, color: '#38bdf8' },
          { from: 'draft', to: 'main', label: 'Batch Verify (2.4x)', active: true, color: '#10b981' },
          { from: 'cache', to: 'main', label: 'Skip Prefill Compute', active: true, color: '#a855f7' }
        ]
      }
    ]
  },
  'gpu-compute-tiled-sdf': {
    id: 'gpu-compute-tiled-sdf',
    moduleId: 'graphics-gpu',
    title: 'Compute-Based Tiled SDF Renderer',
    subtitle: 'Cách CPU & GPU phối hợp dựng đồ họa thuần WebGPU Compute Shader (Blick / Vello / Magicalbat)',
    difficulty: 'ADVANCED',
    readTime: '10 min',
    tags: ['WebGPU', 'WGSL', 'Compute Shader', 'Tile Binning', 'SDF', 'GPU Architecture'],
    steps: [
      {
        step: 1,
        title: 'Tiến hóa GPU: Từ Fixed-Function Tam Giác → Pure Compute',
        badge: 'GPU EVOLUTION',
        metrics: { warpSize: '32 (NV) / 64 (AMD)', workgroup: '16×16 = 256', drawCalls: '0 Triangles', api: 'WebGPU / WGSL' },
        explanation: 'GPU đời đầu là máy vẽ tam giác cố định (Fixed-Function: Vertex -> Rasterizer -> Fragment). Ngày nay GPU là bộ xử lý song song đa năng chạy hàng nghìn luồng cùng lúc (nhóm theo Warp 32 trên NVIDIA, Wavefront 64 trên AMD). Các renderer 2D hiện đại như Blick, Vello hay OneDraw bỏ qua hoàn toàn pipeline tam giác và dùng 100% Compute Shader + SDF để vẽ hình sắc nét ở mọi độ phóng đại.',
        whatChanged: [
          { type: 'info', text: 'Pipeline truyền thống: CPU chuẩn bị mesh tam giác -> Vertex Shader -> Rasterizer -> Fragment Shader' },
          { type: 'add', text: 'Pipeline thuần Compute: CPU nén lệnh vẽ vào Storage Buffer -> GPU Compute tự chia Tile, tính SDF & ghi thẳng ra Texture' }
        ],
        proTip: 'Kích thước Workgroup 16×16 = 256 threads là "con số vàng" trong đồ họa Compute vì chia hết cho cả Warp 32 (NVIDIA) lẫn Wavefront 64 (AMD), tận dụng tối đa đơn vị thực thi SIMD phần cứng.',
        nodes: [
          { id: 'cpu', name: 'CPU (JS / Host)', type: 'app', x: 60, y: 170, status: 'active', desc: 'Scene Logic & Command Pack' },
          { id: 'pcie', name: 'PCIe Bus / Queue', type: 'lb', x: 230, y: 170, status: 'active', desc: 'writeBuffer & submit()' },
          { id: 'gpu', name: 'GPU Compute Cores', type: 'gpu', x: 400, y: 170, status: 'busy', desc: 'Massive Parallel Workgroups' },
          { id: 'screen', name: 'Output Texture', type: 'client', x: 560, y: 170, status: 'idle', desc: 'Swapchain Canvas' }
        ],
        traffic: [
          { from: 'cpu', to: 'pcie', label: 'Packed Commands', active: true, color: '#38bdf8' },
          { from: 'pcie', to: 'gpu', label: 'Dispatch Workgroups', active: true, color: '#a855f7' },
          { from: 'gpu', to: 'screen', label: 'textureStore RGBA', active: true, color: '#10b981' }
        ]
      },
      {
        step: 2,
        title: 'CPU Scene Encoding: Đóng gói Tagged Draw Commands vào Storage Buffer',
        badge: 'CPU -> VRAM',
        metrics: { format: 'Flat u32/f32 Stream', colorPack: '1× u32 (8-bit RGBA)', drawCalls: '1 Buffer Upload', overhead: 'Minimal CPU' },
        explanation: 'Thay vì gọi API vẽ từng hình riêng lẻ, CPU tuần tự ghi toàn bộ vật thể 2D (Circle, Rounded Rect...) thành một mảng byte phẳng dạng Tagged Union: [tag=1, posX, posY, radius, rgba_u32] hoặc [tag=2, x, y, w, h, rgba_u32], rồi đẩy 1 lần duy nhất lên GPU Storage Buffer qua device.queue.writeBuffer().',
        whatChanged: [
          { type: 'add', text: 'Màu RGBA 4 kênh (8-bit) được nén gọn vào đúng 1 số nguyên u32 để tiết kiệm băng thông VRAM' },
          { type: 'add', text: 'Gửi kèm ViewUniform { width, height } để Shader biết kích thước khung hình và chặn luồng tràn biên' }
        ],
        proTip: 'Cần giữ tuyệt đối đồng bộ thứ tự byte (memory layout/alignment) giữa bộ mã hóa JavaScript trên CPU và hàm decode_circle() / decode_rect() trong WGSL trên GPU.',
        nodes: [
          { id: 'scene', name: 'Scene Objects (CPU)', type: 'app', x: 60, y: 170, status: 'active', desc: 'Circles, Rects, Z-Order' },
          { id: 'encoder', name: 'Byte Stream Packer', type: 'service', x: 230, y: 170, status: 'busy', desc: 'Tag + Params + RGBA u32' },
          { id: 'storage', name: 'PackedCmds Buffer', type: 'cache', x: 410, y: 100, status: 'active', desc: 'VRAM STORAGE Read-Only' },
          { id: 'uniform', name: 'ViewUniform Buffer', type: 'cache', x: 410, y: 240, status: 'active', desc: 'VRAM UNIFORM (W, H)' }
        ],
        traffic: [
          { from: 'scene', to: 'encoder', label: 'Encode Shapes', active: true, color: '#38bdf8' },
          { from: 'encoder', to: 'storage', label: 'queue.writeBuffer()', active: true, color: '#f59e0b' },
          { from: 'encoder', to: 'uniform', label: 'Upload W × H', active: true, color: '#818cf8' }
        ]
      },
      {
        step: 3,
        title: 'Pass 1 — Coarse Tile Binning: Chia lưới 16×16 & Gom danh sách bằng atomicAdd',
        badge: 'GPU PASS 1: BINNING',
        metrics: { tileSize: '16 × 16 px', sync: 'atomicAdd()', complexity: 'O(Tiles × Shapes)', raster: 'No Color Read' },
        explanation: 'Nếu mỗi pixel đều duyệt hết 10.000 hình trên màn hình thì GPU sẽ nghẽn cổ chai O(Pixels × AllShapes). Pass 1 chia màn hình thành lưới ô 16×16 pixel, kiểm tra va chạm AABB/SDF xem hình nào cắt ô nào (bỏ qua đọc màu), rồi dùng atomicAdd() cấp phát chỉ số vào Storage Buffer chung gồm 3 mảng: tile_offsets, tile_counts và tile_draw_indices.',
        whatChanged: [
          { type: 'add', text: 'Mỗi Tile biết chính xác vị trí bắt đầu (tile_offsets) và số lượng hình cắt nó (tile_counts)' },
          { type: 'alert', text: 'Vì nhiều Workgroup chạy song song, bắt buộc đồng bộ bằng atomicAdd() và kiểm tra chống tràn bộ đệm (buffer overflow)' }
        ],
        proTip: 'Đây là bước đột phá về hiệu năng của kiến trúc Tile-Based Rendering: vùng trống trên màn hình có tile_count = 0 sẽ kết thúc gần như tức thì ở Pass 2!',
        nodes: [
          { id: 'storage', name: 'PackedCmds Buffer', type: 'cache', x: 60, y: 170, status: 'active', desc: 'All Scene Shapes' },
          { id: 'coarse', name: 'Coarse Binning Shader', type: 'gpu', x: 240, y: 170, status: 'busy', desc: 'AABB / SDF Tile Hit Test' },
          { id: 'atomic', name: 'Global Atomic Counter', type: 'control-plane', x: 420, y: 85, status: 'busy', desc: 'atomicAdd() Slot Alloc' },
          { id: 'tilebuf', name: 'Tile Index Buffers', type: 'db', x: 420, y: 245, status: 'active', desc: 'offsets + counts + indices' }
        ],
        traffic: [
          { from: 'storage', to: 'coarse', label: 'Read Geometry Only', active: true, color: '#38bdf8' },
          { from: 'coarse', to: 'atomic', label: 'atomicAdd(count)', active: true, color: '#f43f5e' },
          { from: 'coarse', to: 'tilebuf', label: 'Write Tile Lists', active: true, color: '#10b981' }
        ]
      },
      {
        step: 4,
        title: 'Pass 2 — Fine Raster Compute: Tính SDF, Khử Răng Cưa & Trộn Màu Porter-Duff',
        badge: 'GPU PASS 2: RASTER',
        metrics: { perPixel: '1 Thread / Pixel', aaFilter: 'smoothstep(-0.57, 0.57)', blend: 'Porter-Duff Over', output: 'textureStore()' },
        explanation: 'Pass 2 (fine.wgsl) chạy 1 thread cho mỗi pixel (global_invocation_id.xy) trong workgroup 16×16. Pixel đọc tile_offsets[workgroup_id] và chỉ lặp qua các hình cắt đúng ô của nó: tính hàm khoảng cách SDF (circleSDF / rectSDF), đổi khoảng cách thành độ phủ khử răng cưa mượt smoothstep(-0.57, +0.57, d), trộn màu trong suốt theo công thức Porter-Duff Over rồi gọi textureStore() xuất thẳng ra màn hình.',
        whatChanged: [
          { type: 'add', text: 'Bounds check ở đầu shader: if (global_id.x >= width || global_id.y >= height) return;' },
          { type: 'update', text: 'Khử răng cưa toán học bằng SDF cho đường cong tròn/bo góc mịn tuyệt đối không cần MSAA tốn VRAM' }
        ],
        proTip: 'Với kích thước màn hình không chia hết cho 16 (ví dụ 1000×700), số workgroup phải làm tròn lên ceil(W/16) × ceil(H/16), vì vậy câu lệnh bounds check ở đầu Fine Shader là bắt buộc để tránh ghi tràn texture.',
        nodes: [
          { id: 'tilebuf', name: 'Tile Index Buffers', type: 'db', x: 50, y: 110, status: 'active', desc: 'Per-Tile Shape Slice' },
          { id: 'storage', name: 'PackedCmds Buffer', type: 'cache', x: 50, y: 245, status: 'active', desc: 'Decode Tag + Color' },
          { id: 'fine', name: 'Fine Raster (fine.wgsl)', type: 'gpu', x: 260, y: 175, status: 'busy', desc: 'SDF + AA + Over Blend' },
          { id: 'canvas', name: 'Swapchain Texture', type: 'client', x: 470, y: 175, status: 'active', desc: 'textureStore() -> Display' }
        ],
        traffic: [
          { from: 'tilebuf', to: 'fine', label: 'Offset + Count', active: true, color: '#14b8a6' },
          { from: 'storage', to: 'fine', label: 'Decode Circle/Rect', active: true, color: '#38bdf8' },
          { from: 'fine', to: 'canvas', label: 'Write Final RGBA', active: true, color: '#10b981' }
        ]
      }
    ]
  }
};
