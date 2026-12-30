/**
 * English technical translations for Modules, Lessons, and End-to-End Flows.
 * Keeps src/data/lessons.js and src/data/e2eFlows.js clean & schema-validator compatible.
 */

export const MODULES_EN = {
  foundations: {
    subtitle: 'Architecture Fundamentals & Network Request Lifecycle'
  },
  'caching-scaling': {
    subtitle: 'Horizontal Scaling & Multi-Tier Caching Strategies'
  },
  'storage-distributed': {
    subtitle: 'Distributed Storage, Replication & Sharding'
  },
  'real-world-systems': {
    subtitle: 'Production System Designs for Millions of Users'
  },
  networking: {
    subtitle: 'Computer Networking, Subnetting, NAT, DNS & Firewalls'
  },
  'ai-architecture': {
    subtitle: 'Inside Transformers, KV Cache, RAG, MCP & AI Data Centers'
  },
  'graphics-gpu': {
    subtitle: 'CPU ↔ GPU Pipeline, Compute Shaders, Tile Binning & SDF Rendering'
  }
};

export const LESSONS_EN = {
  'request-lifecycle': {
    title: 'The Request Lifecycle',
    subtitle: 'Journey of a packet from Browser to Database and back',
    steps: [
      {
        title: 'User enters a URL in the browser',
        explanation: 'When a user types "https://api.example.com", the client must first resolve the domain name into a real IP address via DNS (Domain Name System).',
        whatChanged: [
          'Client sends a Recursive DNS Query to a DNS Resolver (1.1.1.1 / 8.8.8.8)',
          'Lookup order: Browser Cache -> OS Cache/Hosts -> Recursive Resolver -> Root/TLD/Authoritative'
        ],
        proTip: 'A cold DNS lookup typically takes 20ms–120ms. Global platforms rely on Anycast DNS to route queries to the geographically nearest resolver.'
      },
      {
        title: 'TCP Handshake & TLS 1.3 Key Exchange',
        explanation: 'Once the IP is resolved, the client performs a TCP 3-way handshake (SYN -> SYN-ACK -> ACK) and negotiates TLS 1.3 encryption to establish a secure HTTPS channel.',
        whatChanged: [
          'TCP 3-way handshake (1 RTT) + TLS 1.3 Diffie-Hellman key exchange (1 RTT)',
          'Total new-connection overhead drops to 2 RTT (vs. 3 RTT in TLS 1.2)'
        ],
        proTip: 'With TLS 1.3 0-RTT (Early Data), returning clients can piggyback HTTP payloads on the very first packet, eliminating handshake latency.'
      },
      {
        title: 'Reverse Proxy routes traffic to API Server',
        explanation: 'The Load Balancer terminates TLS, runs health checks, and forwards the decrypted HTTP request to a healthy backend API server inside the private subnet.',
        whatChanged: [
          'Load Balancer injects forwarding headers (X-Forwarded-For, X-Request-ID)',
          'API Server validates the JWT token and prepares the database query'
        ],
        proTip: 'Offloading SSL/TLS termination at the Load Balancer saves valuable CPU cycles on application servers.'
      },
      {
        title: 'Database Query & Response Return',
        explanation: 'The API Server executes an indexed SQL query against PostgreSQL Primary, serializes the JSON payload, and streams the HTTP 200 response back through the Load Balancer to the browser.',
        whatChanged: [
          'PostgreSQL executes an Index Scan (~3ms) and returns rows to API Server',
          'JSON response flows back via the established Keep-Alive HTTPS connection'
        ],
        proTip: 'Always use Connection Pooling (PgBouncer / HikariCP) between stateless API servers and PostgreSQL to prevent connection exhaustion under traffic spikes.'
      }
    ]
  },
  'caching-strategies': {
    title: 'Caching Strategies (Cache-Aside & Write-Through)',
    subtitle: 'Protect databases and slash p99 latency with Redis',
    steps: [
      {
        title: 'Cache-Aside (Lazy Loading) — Cache Miss',
        explanation: 'The API checks Redis first. On a Cache Miss, it queries PostgreSQL, populates Redis with a TTL, and returns the data to the client.',
        whatChanged: [
          'Redis GET misses -> API falls back to PostgreSQL Primary',
          'API writes the result into Redis with TTL (e.g., 300s) for subsequent reads'
        ],
        proTip: 'Add random jitter to TTLs so thousands of hot keys do not expire simultaneously and trigger a Cache Stampede.'
      },
      {
        title: 'Cache Hit — Sub-Millisecond Serving',
        explanation: 'Subsequent requests hit Redis directly in RAM (< 1ms), completely bypassing disk I/O and reducing database load by 90%+.',
        whatChanged: [
          '95%+ of read traffic is served straight from Redis memory',
          'PostgreSQL CPU utilization drops dramatically under read-heavy workloads'
        ],
        proTip: 'Monitor Cache Hit Ratio continuously; a sudden drop often signals key eviction (OOM) or an unindexed query pattern.'
      },
      {
        title: 'Write-Through & Cache Invalidation',
        explanation: 'When data is updated, the system writes to PostgreSQL and either updates or deletes the corresponding Redis key to prevent stale reads.',
        whatChanged: [
          'Update PostgreSQL Primary first, then DEL/SET the Redis cache entry',
          'Prevents prolonged data inconsistency between cache and source of truth'
        ],
        proTip: 'Deleting (invalidating) the cache key on write is usually safer than overwriting it, avoiding race conditions between concurrent updates.'
      },
      {
        title: 'Preventing Cache Stampede (Singleflight / Mutex)',
        explanation: 'When a viral hot key expires under 50,000 concurrent requests, a distributed lock or Singleflight coalescing ensures only ONE request hits the DB while others wait for the refreshed cache.',
        whatChanged: [
          'Singleflight collapses 50k identical DB queries into 1 single query',
          'Protects PostgreSQL from cascading meltdown during viral spikes'
        ],
        proTip: 'Combine Singleflight with Probabilistic Early Expiration (PER) for ultra-hot keys like homepage feeds or flash-sale banners.'
      }
    ]
  },
  'url-shortener-bitly': {
    title: 'URL Shortener (Bitly / TinyURL)',
    subtitle: 'Base62 encoding, 100:1 read/write ratio & 301 vs 302 redirects'
  },
  'flash-sale-shopee': {
    title: 'Flash Sale Engine (Shopee / Lazada)',
    subtitle: 'Handling 200k QPS spikes with Redis Lua atomic inventory & Kafka'
  },
  'atlassian-cloud-architecture': {
    title: 'Atlassian Cloud Architecture (Jira & Confluence)',
    subtitle: 'Multi-tenant isolation, Tenant Context Service, Envoy Mesh & Sharded Storage'
  },
  'lan-subnet-nat': {
    title: 'LAN, Subnetting & NAT Gateway',
    subtitle: 'CIDR blocks, private IPv4 ranges, ARP & Network Address Translation'
  },
  'dns-tcp-firewall': {
    title: 'DNS, TCP Flow Control & Stateful Firewall',
    subtitle: 'Packet inspection, SYN floods, stateful connection tables & WAF'
  },
  'llm-transformer-internals': {
    title: 'Inside an LLM Transformer',
    subtitle: 'Tokenization, Embeddings, Self-Attention, RoPE, MoE & KV Cache'
  },
  'multimodal-agent-rag-mcp': {
    title: 'Multimodal Agent, RAG & MCP',
    subtitle: 'Vector retrieval, tool calling via Model Context Protocol & verification loops'
  },
  'ai-datacenter-production': {
    title: 'AI Data Center & LLM Cost Optimization',
    subtitle: 'NVLink GPU Pods, InfiniBand RDMA, FP8 Quantization & Speculative Decoding'
  },
  'gpu-compute-tiled-sdf': {
    title: 'Compute-Based Tiled SDF Renderer',
    subtitle: 'How CPU & GPU collaborate in a pure WebGPU Compute Shader pipeline (Blick / Vello / Magicalbat)',
    steps: [
      {
        title: 'GPU Evolution: Fixed-Function Triangles → Pure Compute',
        explanation: 'Early GPUs were fixed-function triangle rasterizers (Vertex -> Rasterizer -> Fragment). Modern GPUs are massively parallel compute engines executing threads in hardware warps (32 on NVIDIA, 64 on AMD). Modern 2D renderers like Blick, Vello, and OneDraw bypass the triangle pipeline entirely and use 100% Compute Shaders + SDFs for resolution-independent crisp vector graphics.',
        whatChanged: [
          'Traditional pipeline: CPU builds triangle meshes -> Vertex Shader -> Rasterizer -> Fragment Shader',
          'Pure Compute pipeline: CPU packs draw commands into a Storage Buffer -> GPU Compute bins tiles, evaluates SDFs & writes directly to output texture'
        ],
        proTip: 'A 16×16 = 256-thread workgroup is the golden size for GPU compute because it evenly divides both 32-thread NVIDIA warps and 64-thread AMD wavefronts.'
      },
      {
        title: 'CPU Scene Encoding: Packing Tagged Draw Commands into Storage Buffers',
        explanation: 'Instead of issuing thousands of individual draw calls, the CPU serializes all 2D primitives (Circles, Rounded Rects) into a flat Tagged Union byte stream: [tag=1, posX, posY, radius, rgba_u32] or [tag=2, x, y, w, h, rgba_u32], then uploads it in one shot via device.queue.writeBuffer().',
        whatChanged: [
          '4-channel 8-bit RGBA color is packed into a single u32 to cut VRAM bandwidth',
          'Uploads ViewUniform { width, height } so shaders know screen bounds and guard out-of-range threads'
        ],
        proTip: 'Keep exact byte-layout parity between the CPU JavaScript encoder and WGSL decode_circle() / decode_rect() functions to avoid silent alignment corruption.'
      },
      {
        title: 'Pass 1 — Coarse Tile Binning: 16×16 Grid & Global atomicAdd()',
        explanation: 'Testing every shape against every pixel scales poorly at O(Pixels × AllShapes). Pass 1 divides the screen into 16×16 pixel tiles, runs fast AABB/SDF intersection tests (skipping color reads), and uses atomicAdd() across workgroups to write three Storage Buffers: tile_offsets, tile_counts, and tile_draw_indices.',
        whatChanged: [
          'Each tile stores its exact starting offset (tile_offsets) and shape count (tile_counts)',
          'Concurrent workgroups synchronize via atomicAdd() with bounds checks to prevent buffer overflow'
        ],
        proTip: 'Tile-Based Rendering is the key scalability breakthrough: empty screen regions have tile_count = 0 and exit almost instantaneously in Pass 2.'
      },
      {
        title: 'Pass 2 — Fine Raster Compute: SDF, Analytical AA & Porter-Duff Over',
        explanation: 'Pass 2 (fine.wgsl) dispatches 1 thread per pixel (global_invocation_id.xy) in 16×16 workgroups. Each pixel reads its tile slice and loops ONLY over intersecting shapes: decodes the tag, evaluates exact analytical SDFs (circleSDF / rectSDF), computes smooth anti-aliasing via smoothstep(-0.57, +0.57, d), blends alpha with Porter-Duff Over, and writes straight to the Swapchain texture via textureStore().',
        whatChanged: [
          'Bounds guard at shader entry: if (global_id.x >= width || global_id.y >= height) return;',
          'Analytical SDF anti-aliasing produces razor-sharp curves without MSAA memory overhead'
        ],
        proTip: 'When screen dimensions are not divisible by 16 (e.g. 1000×700), dispatch ceil(W/16) × ceil(H/16) workgroups and always guard out-of-bounds invocations before calling textureStore().'
      }
    ]
  }
};

export const E2E_EN = {
  'llm-full-cycle': {
    title: 'LLM Inference Full Cycle (Decoder-Only Transformer)',
    subtitle: 'Closed loop: Raw Prompt → Tokenizer (CPU) → Embedding (W_E) → Transformer + KV Cache → LM Head + Sampling → Detokenizer → SSE Stream + Autoregressive Loop',
    keyFact: 'The Transformer NEVER routes output back through the Input Tokenizer! Output flows through LM Head (W_U) → Softmax Sampling → Detokenizer (CPU) to stream to the user, while feeding the new Token ID back into Embedding for the next generation step.',
    hops: [
      { detail: 'User sends raw UTF-8 text. The CPU Tokenizer splits text into subword pieces (BPE/SentencePiece) and maps them to integer Token IDs from the 128k vocabulary.' },
      { detail: 'Token IDs are uploaded to the GPU and looked up in the Input Embedding matrix W_E (128,256 × 8,192), turning each integer into a dense semantic vector.' },
      { detail: 'Vectors flow through N Transformer blocks (Multi-Head Self-Attention + RoPE positional rotation + MoE/SwiGLU FFN) in parallel during compute-bound Prefill.' },
      { detail: 'Key and Value tensors for all prompt tokens are stored in HBM3 VRAM KV Cache (PagedAttention) so subsequent decode steps avoid recomputing O(N²) attention.' },
      { detail: 'The final hidden vector passes through LM Head (W_U) to score all 128,256 vocabulary tokens, then Softmax + Temperature/Top-P sampling picks the next Token ID.' },
      { detail: 'The sampled Token ID is sent to the CPU Detokenizer (tokenizer.decode()) to convert the integer back into readable UTF-8 text—never backward through the Transformer.' },
      { detail: 'The decoded text chunk is streamed immediately over Server-Sent Events (SSE) to the user UI for low Time-to-First-Token.' },
      { detail: 'Simultaneously, the newly generated Token ID loops back into Embedding (W_E) for the next memory-bandwidth-bound autoregressive Decode step until EOS.' }
    ]
  },
  'web-full-cycle': {
    title: 'Modern Web & Microservices Full Request Cycle',
    subtitle: 'Closed loop: Browser → DNS → CDN/WAF → Load Balancer → API Gateway → Redis Cache → App Service → DB + Message Queue → Response'
  },
  'network-nat-cycle': {
    title: 'Enterprise LAN, NAT Gateway & Internet Packet Cycle',
    subtitle: 'Closed loop: Private Host → L2 Switch (ARP/MAC) → L3 Router → Stateful Firewall → NAT Translation → Internet Server → Return Path'
  },
  'agent-rag-mcp-cycle': {
    title: 'Agentic AI + RAG + MCP Verification Full Cycle',
    subtitle: 'Closed loop: User Goal → Orchestrator → VectorDB RAG → MCP Tool Execution → Visual/Build Critic QA → Verified Delivery'
  },
  'gpu-tiled-sdf-renderer': {
    title: 'GPU Compute-Based Tiled SDF Renderer (CPU → WebGPU)',
    subtitle: 'Single-frame closed loop: JS/CPU Encode Draw Commands → PCIe Storage Buffer → CommandEncoder Dispatch (16×16) → Coarse Tile Binning (atomicAdd) → Fine Raster SDF + AA + Porter-Duff Over → textureStore → Display',
    keyFact: 'Bypasses the traditional Vertex/Triangle/Fragment pipeline completely! The screen is split into 16×16 tiles (256 threads/workgroup — an exact multiple of 32-thread NVIDIA Warps & 64-thread AMD Wavefronts). Pass 1 bins intersecting shapes per tile; Pass 2 evaluates SDFs + analytical AA + alpha blending only for shapes inside each tile and writes straight to the output texture.',
    hops: [
      { detail: 'The CPU packs each 2D primitive into a flat Tagged Union byte stream (tag=1 Circle, tag=2 Rect, RGBA packed into 1 u32) and uploads it across PCIe to a GPU Storage Buffer via device.queue.writeBuffer().' },
      { detail: 'Instead of thousands of draw calls, the CPU records a single GPUCommandBuffer containing 2 Compute Passes + BindGroups and calls queue.submit() for parallel GPU execution.' },
      { detail: 'The screen is divided into a 16×16 pixel tile grid. Coarse Binning tests each shape against tile bounding boxes (AABB/SDF), skipping color reads because this pass only culls geometry.' },
      { detail: 'Parallel workgroups use atomicAdd() on a read-write Storage Buffer to allocate non-overlapping slices, recording tile_offsets[tile], tile_counts[tile], and tile_draw_indices[].' },
      { detail: 'Pass 2 (fine.wgsl) dispatches 1 GPU thread per pixel inside 16×16 (256-thread) workgroups matching NVIDIA 32-warps & AMD 64-wavefronts. Out-of-bounds threads exit immediately.' },
      { detail: 'Each pixel iterates ONLY over shapes in its own tile slice (O(Pixels × ShapesPerTile)), decodes the tag, computes exact circleSDF/rectSDF, applies smoothstep(-0.57, +0.57, d) anti-aliasing, and blends via Porter-Duff Over.' },
      { detail: 'The Compute Shader writes the final composited RGBA color directly to the Swapchain/Storage texture via textureStore(outTex, global_id.xy, color) — 0 triangle draw calls!' }
    ]
  }
};
