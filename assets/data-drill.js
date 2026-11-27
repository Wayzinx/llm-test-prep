window.PREP_DRILL = {
  /* 新增 12 道通用基础八股题 + 12 道简历项目深度拷打题（与模块 06 的 18 题合并成 42 题全量模拟题库 + 8 道手撕题 = 50 题！） */
  extraQa: [
    /* ---------- 通用基础八股（12 题） ---------- */
    {
      id: "B01", cat: "基础八股", freq: "高频",
      q: "高并发短连接压测大模型网关时，压测机大量出现 TIME_WAIT 甚至端口耗尽，底层原因是什么？怎么解决？",
      one: "TCP 四次挥手主动关闭方会停留 2MSL（通常 60s）在 TIME_WAIT 防旧包串扰；高并发短连接瞬间耗尽 2.8 万个临时端口。",
      ans: `<ul>
        <li><strong>底层原因</strong>：每次发完请求客户端主动 <code>close()</code>，连接进入 <code>TIME_WAIT</code> 占用 <code>(源IP, 源端口, 目标IP, 目标端口)</code> 四元组长达 2MSL，几百 QPS 短连接不到一分钟就能把 <code>ip_local_port_range</code> 打光。</li>
        <li><strong>工程解法</strong>：① <strong>最根本</strong>：压测客户端启用 HTTP Keep-Alive 长连接复用（如 <code>httpx.AsyncClient</code> 连接池）或 HTTP/2 多路复用；② 压测机内核参数调优：扩大临时端口范围 <code>net.ipv4.ip_local_port_range</code>、开启 <code>net.ipv4.tcp_tw_reuse=1</code>；③ 多网卡/多压测机分布式发压。</li>
      </ul>`,
      pit: "绝不要说开启 <code>tcp_tw_recycle</code>（Linux 4.12 早已移除，NAT 环境下会直接丢包导致线上事故）。"
    },
    {
      id: "B02", cat: "基础八股", freq: "高频",
      q: "大模型返回用 SSE，长任务控制台为什么选轮询不用 SSE 或 WebSocket？三者本质区别和选型依据是什么？",
      one: "场景决定协议：单向实时逐字推流用 SSE、双向低延迟互动用 WebSocket、分钟级异步作业用「提交拿 task_id + 游标轮询」。",
      ans: `<ul>
        <li><strong>SSE（Server-Sent Events）</strong>：基于标准 HTTP 长连接服务端单向推流，天生过防火墙/CDN、自动重连，非常适合大模型逐 Token 吐字。</li>
        <li><strong>WebSocket</strong>：全双工长连接，适合实时语音多模态打断、协同编辑，但网关连接维护和断线状态同步复杂。</li>
        <li><strong>有界游标轮询（结合你独立开发的测试控制台）</strong>：一轮全量测试跑 20+ 分钟，不需要毫秒级推流；我用 <code>POST 提交拿 task_id → useBoundedPolling(setTimeout链+页面隐藏暂停+generation令牌+AbortSignal) → events?after=cursor</code> 增量拉日志，无状态好扩容且天然断线可续。</li>
      </ul>`,
      pit: "不要绝对化地说『SSE 不好』——直接对比「大模型首字吐流用 SSE」vs「22 分钟长测试任务用游标轮询」，尽显架构判断力。"
    },
    {
      id: "B03", cat: "基础八股", freq: "高频",
      q: "Python 有 GIL 锁，那为什么写大模型压测脚本和异步测试框架依然常用 Python asyncio？什么场景该用多进程？",
      one: "GIL 只卡同一进程里的 CPU 密集多线程，不卡 IO 等待；LLM 接口调用 99% 时间在等网络 SSE 回包，asyncio 单线程协程就能轻松撑起上千并发。",
      ans: `<ul>
        <li><strong>GIL 本质</strong>：CPython 解释器同一时刻只允许一个线程执行 Python 字节码，所以多线程跑密集计算无法利用多核。</li>
        <li><strong>为什么 LLM 压测适合 <code>asyncio</code></strong>：网络请求/等待 GPU 推理属于典型 <strong>IO 密集型</strong>，协程遇到 <code>await</code> 立即让出事件循环，单核无线程切换开销就能稳定维护数千条并发 SSE 流。</li>
        <li><strong>什么时候切 <code>multiprocessing</code></strong>：当需要高并发做本地 CPU 密集工作（如海量日志正则清洗、大规模代码 AST 解析、本地 Tokenizer 批量编码）时，才开多进程绕开 GIL。</li>
      </ul>`,
      pit: "注意提醒一个实战坑：在 <code>async def</code> 里千万不能调用阻塞式的 <code>time.sleep()</code> 或同步 <code>requests.post()</code>，会把整个事件循环卡死！"
    },
    {
      id: "B04", cat: "基础八股", freq: "高频",
      q: "MySQL 默认隔离级别是什么？MVCC 怎么实现不加锁读？多 Pod 并发抢任务怎么防重复执行？",
      one: "默认 Repeatable Read（RR），靠 Undo Log 版本链 + ReadView 做快照读；多 Pod 防双跑靠 MySQL 条件更新 CAS + Fencing Token 代次校验。",
      ans: `<ul>
        <li><strong>MVCC 核心</strong>：每行隐藏事务 ID 和回滚指针形成 Undo Log 版本链；RR 级别下事务在第一次快照读生成 <code>ReadView</code> 并复用，所以读同一行始终看到一致快照；而 <code>UPDATE / FOR UPDATE</code> 走当前读并加 <strong>Next-Key Lock</strong> 防幻读。</li>
        <li><strong>直接挂钩你的测试控制台实战</strong>：多 Worker Pod 抢占测试任务时，认领、续租、写终态全部走 MySQL 乐观条件更新（同时校验 <code>owner_id</code>、<code>fencing_token</code> 代次、未过期租约时间）——哪怕旧 Pod 发生 GC 停顿或网络分区迟到回写，因为代次过期会被 DB 直接拒绝。</li>
      </ul>`,
      pit: "能顺带提到『MySQL 索引失效典型场景：最左前缀被破坏、索引列套函数/隐式类型转换、前置通配符 LIKE '%abc'』更完整。"
    },
    {
      id: "B05", cat: "基础八股", freq: "中高频",
      q: "Redis 的缓存穿透、击穿、雪崩有什么区别？Redis 主从切换时为什么会丢数据，测试怎么验？",
      one: "穿透是查不存在的 key、击穿是单个热点 key 过期、雪崩是大批 key 集体过期或宕机；主从异步复制天然存在切换丢数窗口。",
      ans: `<ul>
        <li><strong>三大缓存问题与对策</strong>：① <strong>穿透</strong>（恶意查不存在 ID 直打 DB）→ 布隆过滤器 + 缓存短 TTL 空值；② <strong>击穿</strong>（热点 key 过期瞬间万并发打 DB）→ 分布式互斥锁重建或逻辑过期异步刷新；③ <strong>雪崩</strong>（大批 key 同秒失效）→ TTL 加随机抖动 + 多级缓存 + 限流熔断。</li>
        <li><strong>主从切换丢数原因</strong>：Redis 默认主从异步复制（主写完立刻返回成功，还没同步给从节点就宕机，从升主即丢数）；哪怕配 <code>WAIT</code> 或 AOF <code>everysec</code> 也只能缩小窗口。</li>
        <li><strong>测试验证</strong>：在主从切换故障注入演练期间持续写入带连续递增序号的消息/任务，切完后做全量主键差集与漏发核对（挂钩你跨区迁移查出 5 条漏发当场重发的真实案例）。</li>
      </ul>`,
      pit: "不要只背定义，结合你做过的跨区迁移零丢数核对讲出「怎么造故障 + 怎么对账」。"
    },
    {
      id: "B06", cat: "基础八股", freq: "高频",
      q: "写 SQL 做新旧表数据对账时，最容易踩的三个坑是什么？如果两张表各有 3000 万行怎么高效地做 Diff？",
      one: "三大坑是 NULL 三值逻辑、LEFT JOIN 右表条件误放 WHERE、关联键重复膨胀；3000 万行大表先按分片算聚合校验和剪枝，再明细 Diff。",
      ans: `<ul>
        <li><strong>三大必考陷阱</strong>：① 用 <code>a.col != b.col</code> 漏掉一边 NULL 一边有值的行 → 必须用 <strong><code>NOT (a.col &lt;=&gt; b.col)</code></strong>；② <code>LEFT JOIN</code> 右表过滤放 <code>WHERE</code> 导致退化成 <code>INNER JOIN</code> → 必须放 <code>ON</code>；③ JOIN 前没检查主键唯一性，多对多关联把聚合金额直接翻倍。</li>
        <li><strong>3000 万行大表 Diff 技巧</strong>：① 第一轮轻量剪枝：按分区/哈希分桶聚合对比 <code>COUNT(*)</code>、<code>COUNT(DISTINCT pk)</code>、<code>SUM</code> 和 <code>BIT_XOR(HASH(row))</code>，几秒定位到哪 1–2 个桶有差异；② 第二轮仅对异常桶跑 <code>FULL OUTER JOIN</code> 拉出前 100 条异常主键定位根因。</li>
      </ul>`,
      pit: "写 SQL 题前先口头问三句：主键唯一吗、允许 NULL 吗、浮点金额需不需要设容差，极显专业。"
    },
    {
      id: "B07", cat: "基础八股", freq: "高频",
      q: "为什么 Transformer 在长上下文下 Prefill 耗时飙升？KV Cache 显存怎么算，GQA 是怎么省显存的？",
      one: "Self-Attention 两两算相关性呈 O(n²) 复杂度所以长 Prefill 吃爆算力；KV Cache 随并发×长度线性增长，GQA 靠多 Q 共享少 KV 成倍压缩显存。",
      ans: `<ul>
        <li><strong>Prefill O(n²) 瓶颈</strong>：输入 128K Token 时，<code>QK^T</code> 注意力计算量相比 4K 暴涨约 1000 倍（即使 FlashAttention 把显存优化到 O(n)，算力开销依然是平方级），直接拉高 TTFT。</li>
        <li><strong>KV Cache 估算</strong>：<code>单 Token KV 字节 = 2 × 层数 × KV头数 × 头维度 × 精度字节数</code>，再乘以 <code>并发数 × 平均序列长</code>。</li>
        <li><strong>GQA 省显存逻辑</strong>：传统 MHA 每个 Query 头配独立 K/V 头；GQA（Grouped-Query Attention）让 8 个 Q 头共用 1 组 KV 头，直接把 KV 显存缩到 1/8，同等显存下支持并发翻几倍；再叠加 FP8 KV Cache 还能再省一半。</li>
      </ul>`,
      pit: "记住 Decode 阶段是 Memory-bandwidth bound（每吐 1 个字要把全部权重+历史 KV 搬一遍），Prefill 是 Compute bound。"
    },
    {
      id: "B08", cat: "基础八股", freq: "必考",
      q: "MoE（混合专家）模型相比传统 Dense 模型，在部署推理测试和性能压测时要额外盯哪些特有风险？",
      one: "重点盯三大特有坑：EP（专家并行）All-to-All 通信延迟、热门专家路由倾斜导致尾延迟尖刺、以及不同 Batch Size 下的微弱输出波动。",
      ans: `<ul>
        <li><strong>显存重但单步算力轻</strong>：MoE 总参数很大（全部专家权重都要放进显存），所以常需要跨卡/跨机做 <strong>EP（Expert Parallelism）</strong>；每层推理都要做跨卡 All-to-All 通信，网络或 RDMA 抖动会直接拉爆 TPOT。</li>
        <li><strong>专家热点（Load Imbalance）</strong>：如果压测语料过于单一（如全是同一类代码或重复问句），Token 集中涌向某 1–2 个专家，造成局部卡打满、其余卡空等，尾延迟 P99 飙高。</li>
        <li><strong>确定性波动认知</strong>：即使 <code>temperature=0</code>，动态批处理改变 Batch Size 时 MoE 路由精度或 Token Dropping 仍可能引入轻微输出差异——评测回归时要做合理的容差/多次验证而非一刀切误报。</li>
      </ul>`,
      pit: "混元等大厂基模主力架构就是 MoE，能讲清 EP 通信 + 热点专家 + 确定性波动，立刻拉近和基模研发的距离。"
    },
    {
      id: "B09", cat: "基础八股", freq: "必考",
      q: "快慢思考（Thinking 开关）推理模型上线前，功能、协议、性能三块各自必测哪些核心点？",
      one: "协议测标签切分与开关生效，效果测防 Overthinking（简单题别想几千字）与预算截断收敛，性能拆测思考首字 vs 正文首字 TTFT。",
      ans: `<ul>
        <li><strong>协议与功能</strong>：① 开启 <code>enable_thinking</code> 时 <code>reasoning_content</code> 与正式 <code>content</code> 严格分离，绝不能把 <code>&lt;think&gt;</code> 漏进正文炸掉下游 JSON/Tool Call 解析；② 关闭思考开关时确认思考 Token 严格为 0；③ 多轮对话及工具调用后思考链的清理/回传是否符合接口约定。</li>
        <li><strong>效果与成本</strong>：① <strong>防过度思考（Overthinking）</strong>：用简单闲聊/常识题测会不会想几千字拖垮延迟和 Token 账单；② <strong>思考预算截断</strong>：撞穿 <code>thinking_budget</code> 或 <code>max_tokens</code> 时能否平稳结束思考输出最终答复，而不是卡在半句思考里截断。</li>
        <li><strong>性能</strong>：拆清「思考首字 TTFT」与「正文首字 TTFT」，避免看似 TTFT 很快但用户等 15 秒才看到第一行正文。</li>
      </ul>`,
      pit: "提到『防 Overthinking』和『双 TTFT 拆分』，直接戳中推理模型落地最真实的业务痛点。"
    },
    {
      id: "B10", cat: "基础八股", freq: "高频",
      q: "线上服务（或压测环境）突然变卡 / 进程被杀，你用哪些 Linux 和 GPU 命令快速排查 CPU、内存、网络和显存问题？",
      one: "按「CPU/负载 → 内存/OOM → 磁盘 IO → 网络连接 → GPU 显存与算力」五板斧逐层定位。",
      ans: `<ul>
        <li><strong>CPU 与进程</strong>：<code>top / htop</code> 看 load average 与高 CPU 进程，<code>pidstat -t</code> 或 <code>py-spy</code> 抓 Python 热点函数栈。</li>
        <li><strong>内存与 OOM</strong>：<code>free -h</code> 看可用内存与 Swap；进程神秘消失第一时间查 <strong><code>dmesg -T | grep -i -E "oom|killed"</code></strong> 确认是否被 Linux OOM Killer 干掉。</li>
        <li><strong>网络与句柄</strong>：<code>ss -s</code> / <code>ss -tan | awk '{print $1}' | sort | uniq -c</code> 查 <code>TIME_WAIT / CLOSE_WAIT</code> 堆积；<code>lsof -p PID | wc -l</code> 查 FD 句柄泄漏。</li>
        <li><strong>GPU 与推理引擎</strong>：<strong><code>nvidia-smi</code></strong>（看显存是否打满、GPU-Util 是否 0% 空等通信、是否温度降频）、拉取推理引擎 <code>/metrics</code> 查 <code>num_requests_waiting</code>、<code>gpu_cache_usage_perc</code> 和 <code>num_preemptions_total</code>。</li>
      </ul>`,
      pit: "千万别忘了说 <code>nvidia-smi</code> 和引擎 Prometheus 指标（<code>gpu_cache_usage_perc / num_preemptions</code>），这是大模型测开的标志回答。"
    },
    {
      id: "B11", cat: "基础八股", freq: "中高频",
      q: "如何系统设计一个复杂功能的黑盒测试方案？面对多维度参数组合爆炸（如多模型 × 多协议 × 多参数 × 多长度）怎么裁剪？",
      one: "先按六维框架防漏（主链路/异常边界/并发幂等/组件故障/性能/可观测回滚），组合爆炸用正交实验法（Pairwise 两两组合）+ 风险加权裁剪。",
      ans: `<ul>
        <li><strong>结构化设计框架</strong>：等价类 + 边界值（空/0/最大/±1/超窗）+ 状态机迁移（合法与非法状态跳转）+ 异常故障注入 + 并发幂等。</li>
        <li><strong>组合爆炸破局（如 4 模型 × 3 协议 × 4 长度 × 3 采样参数 = 144 组合）</strong>：① 用 <strong>Pairwise（正交两两组合）</strong>覆盖任意两两因子交互，把 144 组压到 ~20 组（业界统计 80%+ 缺陷由单因子或两因子交互引起）；② 再按线上真实流量 Top 组合 + 历史高危故障组合（如「长上下文 + FP8 量化 + 流式 ToolCall」）必测加权。</li>
      </ul>`,
      pit: "结合你自己在多 Region × 多引擎自动化回归里做矩阵裁剪的实践讲，更有说服力。"
    },
    {
      id: "B12", cat: "基础八股", freq: "中高频",
      q: "压测指标里 QPS、并发数、RT（响应时间）是什么关系？什么叫稳定性烤机，和压力测试有什么区别？",
      one: "稳态下遵循利特尔法则 <code>并发数 ≈ QPS × RT</code>；压力测试打穿上限测过载保护，稳定性烤机在正常高水位连跑 12–24 小时抓内存/KV/句柄慢泄漏。",
      ans: `<ul>
        <li><strong>指标关系与拐点</strong>：轻载时加并发 → QPS 线性涨、RT 基本稳；过拐点进入饱和区 → 队列堆积、RT 指数飙升、QPS 见顶甚至跌落（大模型里此时 Goodput 直接归零）。</li>
        <li><strong>压力测试 vs 稳定性烤机</strong>：
          - <strong>压力测试（Stress）</strong>：故意压到 150%–200% 设计容量，验限流（429）、排队超时保护、不 OOM 崩溃，以及流量回落后系统能否自愈；
          - <strong>稳定性烤机（Soak）</strong>：按 70%–80% 峰值负载持续跑 4–24 小时，专门抓短期压测看不出来的<strong>显存碎片缓涨、KV Block 泄漏、文件句柄泄漏和连接池耗尽</strong>。</li>
      </ul>`,
      pit: "主动补充大模型场景下『开环 Poisson 到达率』比闭环固定并发更能真实暴露排队雪崩。"
    },

    /* ---------- 简历项目深度拷打（12 题） ---------- */
    {
      id: "P01", cat: "简历深挖", freq: "必考",
      q: "【AI Loop】TDD 要求先写用例，但需求代码和接口都还没写完怎么先写自动化脚本，这不是自相矛盾吗？mask 回填怎么保证对？",
      one: "先认同一半再分层：接口级细校验确实要等契约，我们做的是「存量编排先行 + 新增接口契约冻结打 mask 占位 + 双态门禁 + 代码落地后回填验真」。",
      ans: `<ul>
        <li><strong>三步防守（绝不退让）</strong>：① 复述确认「未定义接口确实写不出调用脚本」；② 分层拆解：存量系统 10 个接口通常只有 1–2 个新增，其余 8–9 个存量编排在系分评审完立刻就能写；③ 新增接口在系分冻结路径/方法/核心入参/预期终态，未定字段打 <code>CONTRACT_PLACEHOLDER</code>（mask，带责任人的 TODO），<strong>但严禁占位验证点和断言</strong>！</li>
        <li><strong>双态门禁防瞎跑</strong>：带占位的只给 <code>design_ready_waiting_for_code</code>，明令禁止生成 pytest 去瞎猜；代码落地后回填真实契约拿到 <code>execution_ready_passed</code> 才跑。</li>
        <li><strong>回填三步保真</strong>：① 回填只准填契约值，过 <code>guard.py</code> AST 守卫防悄悄改弱断言；② 必须真环境实跑、留 <code>request_id</code> 查日志/DB 并清理回读，晋升 <code>LIVE_VERIFIED</code>；③ 失败走双层归因，开发/测试分歧熔断交人。</li>
      </ul>`,
      pit: "绝对不能被质疑就说『是不是对』放弃论证！首次提 mask 立刻用一句话大白话定义它是「带状态的 TODO 占位符」。"
    },
    {
      id: "P02", cat: "简历深挖", freq: "必考",
      q: "【AI Loop】你的 AST 结构守卫（guard.py）具体怎么实现的？如果 AI 没减少 check 次数，但把 check(a==b) 偷换成 check(True) 怎么防？",
      one: "纯确定性 Python ast 静态脚本对修复前后做三层结构 Diff；针对「次数不变但内容偷梁换柱」，用 AST 表达式/控制流规则 + 动态反向样本校准双重堵死。",
      ans: `<ul>
        <li><strong>为什么 AST 能精准解析</strong>：前置契约是「一 Case 一目录 + <code>@graph.node(verifies='VP1')</code> 节点图 + 统一 <code>check()</code> 断言」，代码结构标准化后 Python 标准库 <code>ast.parse()</code> 可 100% 确定性抽出执行图摘要。</li>
        <li><strong>三层机械比对</strong>：① Git diff 白名单：动目录外文件或不可变 ID 直接 Hard Reject；② <code>case.json</code> Diff：动 <code>verification_points / steps</code> 等语义字段标红禁自动合入；③ AST Diff：节点增删、<code>verifies/needs/after</code> 变化、或任意节点内 <code>check()</code> 调用数变少 → 标红必须人审。</li>
        <li><strong>防偷梁换柱盲区</strong>：① 静态 AST 补查恒真表达式（<code>check(True)</code>、仅判 200）、谓词降级（<code>==</code>→<code>in</code>）和 <code>try/except</code> 吞错包裹；② 动态反向校准：故意删关键响应字段/注入错值重跑，脚本依然绿灯直接实锤失效打回。</li>
      </ul>`,
      pit: "不要吹成『AST 无懈可击』，主动点出「静态管结构、动态反证管语义」的边界极加分。"
    },
    {
      id: "P03", cat: "简历深挖", freq: "高频",
      q: "【AI Loop】AI 写出来的业务代码「功能用例全过 ≠ 代码质量好、可维护」，vibe coding 的代码质量怎么保障？",
      one: "照常提测过功能门禁；针对代码负资产用「确定性静态红线 + 量化负资产代理指标 + 校准过的多视角 Agent CR」三层漏斗，机器先卡 80%，人只审高风险 10–20%。",
      ans: `<ul>
        <li><strong>第一层（静态硬红线）</strong>：规范文件约束复用已有 Client/Fixture、禁无意义兜底；配 lint、圈复杂度、嵌套深度、重复率、路径白名单 + 85% 增量覆盖率门禁（防 0/0 假 100%）。</li>
        <li><strong>第二层（量化“代码负资产”代理指标）</strong>：① 代码膨胀率（同一 feature 净增行数 vs 人工基线）；② 已有能力复用率；③ <strong>滞后返工率（Code Churn）</strong>：追踪上线后 2–4 周内被修改/回滚/删除的比例，这才是可维护性真相。</li>
        <li><strong>第三层（多视角 CR Agent）</strong>：并行拉研发视角（看冗余与设计）+ <strong>QA 测试视角 Agent</strong>（从历史线上漏测反推规则，专查上下游影响面、空值/超时/并发边界；已在 4 个仓试点、测评集检出率 55%）。</li>
      </ul>`,
      pit: "绝不能只答『spec + code review + 覆盖率』（太朴素），一定要甩出『负资产代理指标（膨胀率/滞后返工率）+ QA 视角 CR Agent』。"
    },
    {
      id: "P04", cat: "简历深挖", freq: "高频",
      q: "【测试控制台】你独立开发的测试控制台，多 Pod 后端怎么防同一任务被重复执行？执行未知脚本怎么防安全风险？",
      one: "提交侧幂等键+钉死 git SHA，调度侧 MySQL 租约 + Fencing 代次 CAS，运行侧独立 venv 子进程隔离与零凭据注入，已有副作用绝不自动重放。",
      ans: `<ul>
        <li><strong>三层防重与一致</strong>：① 提交必带 <code>Idempotency-Key</code> 和 <code>expected_revision</code>（版本漂移直接报 40903 冲突）；② 多 Pod 认领/续租/写终态全走 MySQL 条件 UPDATE（校验 <code>owner_id + fencing_token + 租约时间</code>），防旧 Pod 假死恢复脏写；③ 准备期持续续租，续不上绝不拉起子进程。</li>
        <li><strong>沙箱与副作用红线</strong>：主进程绝不直接 <code>import</code> 分支脚本，每个 revision 建独立 venv 子进程运行且平台敏感凭据不进子进程；<strong>进程启动前失败允许重入队，可能已产生外部写副作用的失败绝不自动重跑</strong>。</li>
        <li><strong>硬核 Debug 实证</strong>：线上曾排查出 8 条任务永久卡排队，根因是调度器把「临时资源占用」和「异常残留导致的永久资源隔离」混在一起无限退避——拆清两类冲突并补 400+ 行单测根治。</li>
      </ul>`,
      pit: "主动讲出那个『8 条任务永久排队』的真实排障案例，直接坐实是你亲手设计掌控的系统。"
    },
    {
      id: "P05", cat: "简历深挖", freq: "必考",
      q: "【AI 提效】多步 AI 流水线成功率是相乘的（比如 80% × 60% = 48%），你这套体系怎么在工程上破局？",
      one: "先拆清「覆盖折损（漏测）」与「执行折损（假测）」，再打破相乘三前提（每步可验、带报错有限重试、断点隔离），把重心转到降低 Validator 漏判率。",
      ans: `<ul>
        <li><strong>数学账与核心洞察</strong>：4 步每步 70% 裸串只有 <code>0.7⁴ ≈ 24%</code>；但每步挂可靠 Validator + 带具体报错试 3 次，单步可拉到 <code>1 - 0.3³ ≈ 97%</code>，4 步拉回 ~90%。<strong>真正的天花板不是生成率，而是 Validator 漏判率——响亮的失败很便宜，安静的失败最贵！</strong></li>
        <li><strong>工程破局六招</strong>：① 确定性下沉 CLI/模板减少概率步（从“写”变“选和填”）；② 单步契约 + 结构化报错重试（上限 2 轮防盲试）；③ 一用例一会话 + <code>pipeline_state.json</code> 断点续跑；④ 上游前置拦截不可转项；⑤ 失败分诊（真缺陷提单/环境归底座/仅参数断言编排交 AI 修）；⑥ 周级 TOP 归因反哺抬单步水位。</li>
        <li><strong>总账视角</strong>：首个需求首跑一次可用虽仅 45/235（19%），但最终 235 条全部出明确终态结论（207 过/4 败/10 无效/14 阻），单需求人工投入 3 人日降至 1 人日。</li>
      </ul>`,
      pit: "别上来就讲一大堆流水账步骤，10 秒先抛「打破相乘三前提 + 上限在 Validator 漏判率」。"
    },
    {
      id: "P06", cat: "简历深挖", freq: "必考",
      q: "【转自动化】为什么一定要把文本用例先翻译固化成静态脚本，不让 AI 每次照着文本用例动态一步步执行？",
      one: "本质是用灵活性换确定性与低成本：回归门禁用静态脚本，探索首测用动态 Agent，跑通再固化。",
      ans: `<ul>
        <li><strong>先复述确认问题</strong>：「您问的是为什么需要脚本这个中间产物，而不是每次让 Agent 动态读文本执行。」</li>
        <li><strong>两者的真实权衡（我们都跑过）</strong>：
          - <strong>动态执行</strong>：上下文理解透、能探索异常、页面/接口微调不易挂；但每次推理慢、烧 Token，<strong>最致命的是不稳定（同一 case 跑 10 次大概有 1 次结果不同）</strong>，绝对无法放进 CI/CD 当门禁；
          - <strong>静态固化</strong>：AI 一次性翻译，之后回归纯跑确定性代码——稳定、便宜、分钟级跑完、失败 100% 可复现；维护代价靠模板复用、mask 回填与归因修复来兜。</li>
        <li><strong>最佳混合态</strong>：定位和探索可以留给模型容错，<strong>核心判定与 CI 回归门禁必须固化为确定性代码</strong>。</li>
      </ul>`,
      pit: "绝不能答偏成『因为我们有 API 和 UI 两种测试』，直奔「稳定性 vs 灵活性 + 门禁必须确定性」对比。"
    },
    {
      id: "P07", cat: "简历深挖", freq: "高频",
      q: "【UI 自动化】前端页面改版失效后，AI 自愈会不会偷偷改掉弹窗或业务断言掩盖真 Bug？人工每条看成本太高怎么平衡？",
      one: "铁律：改版变的是「实现细节」不是「业务预期」——定位与断言物理分离，AI 只能改定位符，并守住三不变量（验证点不减、断言强度不降、后端业务请求序列不变）。",
      ans: `<ul>
        <li><strong>三层断言减脆性</strong>：业务结果层（后端请求与 DB 回读最稳）&gt; 交互语义层（<code>data-testid</code>/ARIA）&gt; 呈现层（文案/布局最少写，引用 i18n key）。</li>
        <li><strong>V1–V6 六道 Fail-Closed 方案设计</strong>：① 改动分类（动断言/谓词降级/包 try-catch/跳 URL/强点直接 REJECT）；② 验证点不减；③ <strong>后端业务请求序列不变</strong>（按钮挪位置不会改变后端接口调用，直接拦住跳 URL 绕功能！）；④ 断言可证伪（改错响应必须挂）；⑤ 截图+<code>request_id</code> 证据完整；⑥ 干净环境连跑 3 次稳定。</li>
        <li><strong>合法改文案怎么处理（防成本爆炸）</strong>：走外部证据通道——自动核对关联前端 MR 的 diff，新文案在新增行且旧文案在删除行可放行；<strong>拿不出前端代码改动却按页面现状改预期，直接判「把 Bug 抄成预期」拦截转人审</strong>。</li>
      </ul>`,
      pit: "守住诚实边界：明说「定位断言分离与留证约束已写入契约，Playwright 回归集已实跑，V1–V6 六道自愈检查是完整方案设计、尚未全量上线」。"
    },
    {
      id: "P08", cat: "简历深挖", freq: "必考",
      q: "【知识库】测试知识库为什么选 Git + Wiki + 分层路由，而不用传统向量 RAG？召回错了怎么排查和评测？",
      one: "按知识确定性路由——必须 100% 准的参数实时查接口、代码血缘走图谱/精确搜索、产品叙述放 Git Markdown 渐进披露；传统向量 RAG 切块碎且爱凑 Top-K 噪声。",
      ans: `<ul>
        <li><strong>向量 RAG 在测试场景的死穴</strong>：① 切块破坏完整参数表与口径；② 语义相似 ≠ 业务正确；③ 无法表达「不存在」（查不存在符号时模糊检索硬凑 63 个相似项，而 <code>rg</code> 0.2s 精准返回 0 命中）。</li>
        <li><strong>四层分层存储</strong>：实时元数据查接口 / 结构化契约由生成器产出禁手改 / 代码关系走 CodeGraph+<code>rg</code> / 产品业务放 Git（208 手写 + 261 生成页，带 6 级证据标 + 权威排序「页面/回读 &gt; 代码 &gt; 文档 &gt; AI 生成」）。</li>
        <li><strong>召回错了固定三问</strong>：① 金标在不在库里（缺/过期）；② 召回结果里有没有（路由错/孤立页断链/中文别称未命中/被噪声淹没）；③ 召回到了模型用没用（引用回查打回）。</li>
        <li><strong>主动报不完美体检数据</strong>：断链 0（单测守住），但逾期维护项 49 条、孤立页 11 个——说明保鲜不能靠人自觉，需接 MR/发版事件自动触发。</li>
      </ul>`,
      pit: "不要说『RAG 过时了』——明确海量工单/高并发模糊检索仍需混合检索 RAG（BM25+向量+RRF+重排）封成工具按需调用。"
    },
    {
      id: "P09", cat: "简历深挖", freq: "必考",
      q: "【Skill 门禁】你拦下「原始分 96 却缺 Skill 调用证据」具体怎么做到的？自造 4 份错计划攻击门禁又发现了什么？",
      one: "四条 Fail-Closed 硬阻断（高语义分绝不抵消硬约束缺失）；对抗自测抓出「可选校验字段被跳过」和「id==id 同义反复回读」两大隐蔽漏洞。",
      ans: `<ul>
        <li><strong>96 分拦截现场</strong>：32 条 6 类风险回归（8 P0 + 2 对照）配对跑基线与 MR；脚本门禁写死四条硬阻断——无评分即败、本轮 <code>pass@1=1.0</code>、必有判据、<strong>阻断标准必须通过且附 Trace 证据</strong>（均分≥80仅提示）。该 MR 文案通顺被 Judge 给 96 分，但脚本扫 Trace 发现根本没调目标 Skill，直接硬阻断拦截。</li>
        <li><strong>自造 4 份错计划打穿旧门禁（极加分！）</strong>：故意构造漏调试上线、该删不删、该留却删、只验资源存在不验上线结果 4 份错计划，旧门禁竟 4/4 全放过！挖出两大根因：① 意图校验被标为可选，默认不跑；② 回读只断 <code>taskId == taskId</code> 自己证自己，没断真实业务终态 <code>statusAlias</code>。整改原则：从用户原话机器强制重算意图 + 必断真实终态 + 4 份错计划入 CI 反例单测。</li>
        <li><strong>自动化安全坑</strong>：还真实遇过测试夹具误连外部写工具自动建错 MR，次日回滚并加「测试禁连真实外部写服务」硬守卫。</li>
      </ul>`,
      pit: "严谨边界：4 份错计划是评测器缺陷定位与整改案例，不虚构「修复后 4/4 拦截」的验收报告；2 个修复提交只说「审核合入主干」，不冒称线上收益。"
    },
    {
      id: "P10", cat: "简历深挖", freq: "高频",
      q: "【Multi-Harness】你们怎么通过组合评测选出「Harness × 模型」组合的？为什么同一模型换 Harness 效果差那么多？",
      one: "模型决定上限，Harness 决定发挥出多少；通过控制变量矩阵（拆开模型 / Harness / 知识三层净增益）+ 确定性判分 + 多次运行做科学选型。",
      ans: `<ul>
        <li><strong>为什么换 Harness 差距和换模型一样大</strong>：Harness 负责系统提示词、工具形态（如文件编辑 patch 工具）、上下文渐进读取与压缩策略、以及循环终止自检——厂商往往针对自家模型协同调优过 Harness。同一模型在真实数据工程榜单（75 题）上换 Harness 就能拉开 6~13 题差距。</li>
        <li><strong>公平组合评测方法</strong>：① 矩阵控变量（同模型比 Harness、同 Harness 比模型、单独加知识层看净增益）；② 确定性判分优先（物化表逐行逐列相等 / SQL AST）；③ 多次运行（n≥3）看真回归=0，且<strong>效果和 Token/耗时成本必须一起报</strong>；④ 公共层（Skill / CLI / 知识 / 执行判定底座）做成 Harness 无关，换推理内核不重建能力。</li>
      </ul>`,
      pit: "守住角色边界：多 Harness 平台接入是研发和平台侧做的，你负责评测方法侧与测试场景选型落地。"
    },
    {
      id: "P11", cat: "简历深挖", freq: "中高频",
      q: "【底层稳定性】你在中间件跨区合规迁移和调度引擎 2.0 升级中，具体怎么保障零丢数和高可用 RTO 验收？",
      one: "迁移走「双写对比 → 灰度切流 → 全量切换 → 漏发核对兜底」四阶段；调度升级靠存量行为回归 + 四类 20+ 故障注入压测 + 基线看板验收 RTO。",
      ans: `<ul>
        <li><strong>中间件跨区迁移（零丢数实证）</strong>：设计并跟进双写/灰度/全量/下线验证，覆盖主从切换、网络分区、消息积压与消费者幂等重放；生产切换后通过漏发核对机制主动抓出 <strong>5 条异常漏发当场重发补偿</strong>，最终实现零消息丢失、零 P0/P1。</li>
        <li><strong>调度引擎 2.0 升级</strong>：保障存量任务全量行为回归一致，参与任务风暴、节点故障、资源抢占等压测与 20+ 故障场景演练，搭建核心耗时与恢复基线看板完成 RTO 验收，发现 26 个缺陷。</li>
      </ul>`,
      pit: "讲『零数据丢失』时一定主动带上『切换后漏发检测查出 5 条当场重发』，比干巴巴吹零故障真实 10 倍！"
    },
    {
      id: "P12", cat: "简历深挖", freq: "中高频",
      q: "【性能排障】你简历写通过分层压测定位到日志查询接口 P99 劣化约 10 倍，当时是怎么分层隔离、精准定位根因的？",
      one: "不盲压端到端接口，把链路按「接入层 → 查询聚合层 → 采集/存储层（Logstash/ES）」逐段打桩压测、固定单变量找拐点，定位瓶颈后推动 9 项优化将稳定性故障归零。",
      ans: `<ul>
        <li><strong>分层排查思路（直接可迁到大模型推理排障！）</strong>：端到端 P99 飙升 10 倍时，先画全链路耗时瀑布图，把网络接入、鉴权、日志聚合服务、底层 Logstash/存储分段加压；排除接入层后发现高并发大日志拉取在采集与检索层出现严重排队阻塞。</li>
        <li><strong>闭环沉淀</strong>：推动 9 项针对性优化（缓冲队列、分批拉取、索引与限流参数调优）落地复测，将日志稳定性问题降为 0，并把关键压测场景固化进常态基线监控防止后续版本退化。</li>
      </ul>`,
      pit: "结尾顺手点一句：『这套分层压测找尾延迟的思路，和大模型推理里把 TTFT/TPOT 拆到网关、队列、Prefill、Decode、KV Cache 分层排障完全一脉相承。』"
    }
  ],

  getAllQuestions: function () {
    var base = window.PREP_RL_EVAL ? window.PREP_RL_EVAL.qaList : [];
    var coding = (window.PREP_BASICS_CODING ? window.PREP_BASICS_CODING.codingList : []).map(function (c) {
      return {
        id: c.id,
        cat: "手撕Coding",
        freq: c.diff,
        q: "【手撕代码】" + c.title,
        one: c.focus + " | 复杂度：" + c.complexity,
        ans: `<p>${c.desc}</p><pre><code>${c.code.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</code></pre><ul>${c.edgeCases.map(function (e) { return "<li><strong>边界 Case：</strong>" + e + "</li>"; }).join("")}</ul>`,
        pit: "手撕前先口头确认输入边界与并发要求，写完主动拿 2 个极端 Case 口头 dry-run！"
      };
    });
    return base.concat(this.extraQa).concat(coding);
  },

  /* 全真一轮面试智能组卷（6 题黄金配比：简历深挖 + 大模型/RL + 推理/协议 + 通用八股 + 压轴手撕） */
  buildMockRound: function (all, state) {
    function pickFrom(predicate, count, used) {
      var pool = all.filter(function (q) { return !used[q.id] && predicate(q); });
      // 优先抽薄弱题或未掌握题
      pool.sort(function (a, b) {
        var wa = state.weak[a.id] ? 0 : (state.mastered[a.id] ? 2 : 1);
        var wb = state.weak[b.id] ? 0 : (state.mastered[b.id] ? 2 : 1);
        if (wa !== wb) return wa - wb;
        return Math.random() - 0.5;
      });
      var out = pool.slice(0, count);
      out.forEach(function (x) { used[x.id] = true; });
      return out;
    }
    var used = {};
    var round = [];
    round = round.concat(pickFrom(function (q) { return q.cat === "简历深挖" || q.cat === "跨界防守" || q.cat === "项目深挖"; }, 2, used));
    round = round.concat(pickFrom(function (q) { return q.cat === "RL+Agent" || q.cat === "效果评估"; }, 1, used));
    round = round.concat(pickFrom(function (q) { return q.cat === "推理性能" || q.cat === "协议兼容" || q.cat === "部署推理"; }, 1, used));
    round = round.concat(pickFrom(function (q) { return q.cat === "基础八股"; }, 1, used));
    round = round.concat(pickFrom(function (q) { return q.cat === "手撕Coding"; }, 1, used));
    return round.map(function (x) { return x.id; });
  },

  renderDrill: function (state) {
    var all = this.getAllQuestions();
    var allMap = {};
    all.forEach(function (q) { allMap[q.id] = q; });

    var poolType = state.drillPool || "all";
    var deck = state.drillDeck || [];
    var idx = state.drillIdx || 0;
    if (!deck.length) {
      deck = this.buildMockRound(all, state);
      state.drillDeck = deck;
      state.drillIdx = 0;
      idx = 0;
    }
    if (idx >= deck.length) idx = 0;
    var cur = allMap[deck[idx]] || all[0];
    var revealed = !!state.drillReveal;
    var isMastered = !!state.mastered[cur.id];
    var isWeak = !!state.weak[cur.id];

    var weakCount = Object.keys(state.weak || {}).filter(function (k) { return state.weak[k]; }).length;
    var masteredCount = all.filter(function (q) { return state.mastered[q.id]; }).length;

    return `
      <section class="hero">
        <div class="kicker">MODULE 09 · INTERACTIVE MOCK INTERVIEWER</div>
        <h1>全真模拟面试官 · 随机出题与薄弱题回炉舱</h1>
        <p class="hero-lead">
          聚合 <strong>50 道全量真题</strong>（18 道大模型/RL/性能/协议题 + 12 道通用 CS/测试/基模八股 + 12 道简历项目深挖 + 8 道高频手撕 Coding）。支持<strong>「一键生成 6 题全真一面模拟卷」</strong>或按专项随机抽题，先口述/写提纲、再翻开答案自评，磕巴题自动进薄弱错题本！
        </p>
        <div class="hero-tags">
          <span class="tag info">总题库 ${all.length} 题</span>
          <span class="tag ok">已掌握 ${masteredCount} 题</span>
          <span class="tag risk">待回炉薄弱题 ${weakCount} 题</span>
        </div>
      </section>

      <div class="drill-controls card">
        <div class="drill-bar">
          <button type="button" class="pill primary" id="btnGenRound">🎯 一键组卷（6 题全真模拟面）</button>
          <button type="button" class="pill" id="btnDrawRand">🎲 随机抽 1 题</button>
          <button type="button" class="pill" id="btnDrawWeak">🔥 专刷薄弱题（${weakCount}）</button>
          <span class="drill-pool-wrap">
            专项题池：
            <select id="drillPoolSel" class="drill-sel">
              <option value="all" ${poolType === "all" ? "selected" : ""}>全量混合（50 题）</option>
              <option value="resume" ${poolType === "resume" ? "selected" : ""}>只抽：简历项目深挖 &amp; 跨界防守</option>
              <option value="llm" ${poolType === "llm" ? "selected" : ""}>只抽：RL+Agent / 推理性能 / 协议 / 评测</option>
              <option value="basics" ${poolType === "basics" ? "selected" : ""}>只抽：通用八股 &amp; 基模原理（MoE/Thinking）</option>
              <option value="coding" ${poolType === "coding" ? "selected" : ""}>只抽：手撕 Coding（8 题）</option>
            </select>
          </span>
        </div>
        <div class="drill-dots">
          <span style="font-size:12px;color:var(--ink3)">当前题组（${idx + 1} / ${deck.length}）：</span>
          ${deck.map(function (qid, i) {
            var q = allMap[qid];
            var cls = "d-dot" + (i === idx ? " on" : "") + (state.mastered[qid] ? " ok" : (state.weak[qid] ? " weak" : ""));
            return `<button type="button" class="${cls}" data-drilljump="${i}" title="${q ? q.cat : ''}">${qid}</button>`;
          }).join("")}
        </div>
      </div>

      <section class="drill-stage card">
        <div class="drill-q-head">
          <span class="qa-id">${cur.id}</span>
          <span class="tag accent">${cur.cat}</span>
          <span class="tag ${cur.freq === '必考' ? 'risk' : 'info'}">${cur.freq}</span>
          ${isMastered ? '<span class="tag ok">✓ 已掌握</span>' : ''}
          ${isWeak ? '<span class="tag risk">⚡ 薄弱待回炉</span>' : ''}
          <span style="margin-left:auto;font-size:12px;color:var(--ink3)">提示：点右上角 ⏱ 可做 60s 计时</span>
        </div>

        <h2 class="drill-q-text">「面试官问」${cur.q}</h2>

        <div class="drill-scratch">
          <label for="drillNotes" style="font-size:12px;color:var(--ink3);display:block;margin-bottom:5px">
            先别看答案！用 30 秒口述或在下方速写 1-2-3 答题骨架（结论 → 机制/数字 → 边界）：
          </label>
          <textarea id="drillNotes" rows="3" placeholder="例如：1. 先给一句话结论...  2. 拆成三层机制...  3. 关联我的项目数字/诚实边界...">${(state.drillNote || "").replace(/</g, "&lt;")}</textarea>
        </div>

        <div class="drill-reveal-bar">
          <button type="button" class="pill primary" id="btnToggleReveal">
            ${revealed ? "🙈 隐藏参考答案" : "👀 展开参考答案与避坑红线"}
          </button>
          <button type="button" class="btn-master ${isMastered ? "on" : ""}" id="btnDrillOk">✓ 完全拿下（标记已掌握）</button>
          <button type="button" class="btn-weak ${isWeak ? "on" : ""}" id="btnDrillWeak">⚡ 讲磕巴了（加入薄弱题）</button>
          <button type="button" class="pill" id="btnDrillNext" style="margin-left:auto">下一题 →</button>
        </div>

        <div class="drill-answer" ${revealed ? "" : "hidden"}>
          <div class="qa-one"><strong>一句话破题：</strong>${cur.one}</div>
          <div class="qa-ans">${cur.ans}</div>
          <div class="qa-pit"><b>避坑红线：</b>${cur.pit}</div>
        </div>
      </section>
    `;
  }
};
