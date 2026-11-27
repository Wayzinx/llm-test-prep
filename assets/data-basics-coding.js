window.PREP_BASICS_CODING = {
  /* ==================== 07 · BASICS & BASE-MODEL EXTRAS ==================== */
  renderBasics: function () {
    return `
      <section class="hero">
        <div class="kicker">MODULE 07 · BASE-MODEL EXTRAS &amp; CS/QA ESSENTIALS</div>
        <h1>基模热门考点加餐 &amp; 测开通用八股速通</h1>
        <p class="hero-lead">
          大厂基模测开一面/二面极常采用「<strong>大模型底座特性（MoE / 快慢思考 / 采样原理） + 通用计网/OS/DB/Python 八股 + 测试方法论</strong>」组合拳。这一章把高频八股浓缩成「原理 + 业务/测试怎么考 + 怎么挂钩你的项目」，一页刷透。
        </p>
        <div class="hero-tags">
          <span class="tag accent">MoE 专家并行与热点</span>
          <span class="tag accent">快慢思考 Overthinking</span>
          <span class="tag info">Transformer &amp; KV 显存公式</span>
          <span class="tag ok">计网 · OS · MySQL · Redis · SQL</span>
        </div>
      </section>

      <h2 class="section-h">一、头部基模专属热考点（MoE 架构 + 快慢思考模型）</h2>
      <div class="grid-2">
        <div class="card">
          <h3>1. MoE（混合专家）模型推理与测试特色</h3>
          <p><strong>技术逻辑</strong>：把庞大的 FFN 层拆成多个“专家（Experts）”，每个 Token 由门控路由（Router）动态挑选 Top-K（如 2~8 个）专家激活计算——实现<strong>「总参数大（知识容量大、显存重）+ 激活参数小（单步算力省）」</strong>。</p>
          <ul>
            <li><strong>EP（专家并行）通信瓶颈</strong>：不同专家放在不同 GPU 上，每层都要做 <code>All-to-All</code> 跨卡路由分发与回收，跨机网络抖动直接拉爆 TPOT。</li>
            <li><strong>路由负载不均（热点专家）</strong>：高并发同类流量压测时，若大量 Token 集中命中少数热门专家，会造成局部 GPU 100% 过载、尾延迟 P99 尖刺。</li>
            <li><strong>微弱非确定性</strong>：即使 <code>temperature=0</code>，不同 Batch Size 下的浮点累加顺序或路由容量限制（Token Dropping）也可能导致轻微输出波动——测回归时需知道这是 MoE 常见现象，不能盲判 Bug。</li>
          </ul>
        </div>
        <div class="card">
          <h3>2. 快慢思考（Fast/Slow Thinking）模型专项测试</h3>
          <p><strong>技术逻辑</strong>：推理模型支持按需开关深度思考（<code>enable_thinking</code>）或配置思考预算（<code>thinking_budget</code>），复杂问题走长思维链（CoT），简单问题直接快速回复。</p>
          <ul>
            <li><strong>协议拆分校验</strong>：验证 <code>reasoning_content</code> 与正式 <code>content</code> 严格隔离，绝不能把 <code>&lt;think&gt;</code> 标签漏进正文破坏 JSON/Tool Call 解析；测关闭思考开关时是否真的 0 思考 Token。</li>
            <li><strong>防过度思考（Overthinking）</strong>：用简单问句（如「你好」「1+1=?」）测模型会不会想 1000+ Token 白烧延迟和算力；测触发 <code>thinking_budget</code> 或 <code>max_tokens</code> 截断时能否优雅收敛给出结论。</li>
            <li><strong>双 TTFT 口径</strong>：性能压测必须区分「思考首字 TTFT」与「正文可见首字 TTFT」，两者用户体验天差地别。</li>
          </ul>
        </div>
      </div>

      <h2 class="section-h">二、大模型底层基础八股（面试常考的原理题）</h2>
      <div class="grid-3">
        <div class="card">
          <h3>1. 为什么长上下文那么费算力？</h3>
          <p>Self-Attention 需要计算序列中每两个 Token 的两两相关性（<code>QK^T</code>），Prefill 阶段时间与空间复杂度是 <strong>O(n²)</strong>（n 为序列长度）；FlashAttention 通过分块 SRAM 融合把显存降到 O(n)，但计算量仍随长度平方暴涨，所以 128K 的 TTFT 远高于 4K。</p>
        </div>
        <div class="card">
          <h3>2. KV Cache 显存怎么估算？GQA 为什么省显存？</h3>
          <p>单请求 KV 显存公式：<br><code>2(K和V) × 层数 × KV头数 × 头维度 × 精度字节 × 序列长</code></p>
          <p><strong>GQA（Grouped-Query Attention）</strong>让多个 Query 头共享同一组 KV 头（如 64 Q 头共享 8 KV 头），直接把 KV Cache 显存压低 <strong>8 倍</strong>，显著提升最大并发数！</p>
        </div>
        <div class="card">
          <h3>3. 采样参数与解码策略测试</h3>
          <ul>
            <li><strong><code>temperature</code></strong>：缩放 logits；<code>0</code> 为贪心确定性解码（适合评测/代码），过大（&gt;1.5）易乱码发散。</li>
            <li><strong><code>top_p</code>（核采样）/ <code>top_k</code></strong>：截断低概率长尾词；边界测 <code>0 / 1 / 超界报错</code>。</li>
            <li><strong><code>repetition_penalty</code></strong>：抑制复读死循环，过大易破坏合法重复代码/JSON 键名。</li>
          </ul>
        </div>
      </div>

      <h2 class="section-h">三、计算机网络 &amp; 操作系统高频八股（关联压测与线上排障）</h2>
      <div class="tbl-wrap">
        <table>
          <thead>
            <tr>
              <th>高频八股考点</th>
              <th>核心原理（30 秒讲清）</th>
              <th>测试/压测场景怎么考（加分切入点）</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>TCP 三次握手 / 四次挥手 &amp; <code>TIME_WAIT</code></strong></td>
              <td>三次握手确认双方收发能力并防历史失效连接；四次挥手因全双工需双方各自关闭；主动关闭方进入 <code>TIME_WAIT</code> 等 2MSL 防最后 ACK 丢失与旧包串扰</td>
              <td><strong>压测踩坑必考</strong>：短连接高并发压测时，压测机大量连接处于 <code>TIME_WAIT</code> 耗尽本地临时端口报 <code>Cannot assign requested address</code> → 解法：复⽤长连接（<code>httpx</code> 连接池）、调优 <code>ip_local_port_range</code> / <code>tcp_tw_reuse</code></td>
            </tr>
            <tr>
              <td><strong>SSE vs WebSocket vs 轮询</strong></td>
              <td><strong>SSE</strong>：基于 HTTP 单向服务端推流（天生适配大模型逐字输出，易过网关/CDN）；<strong>WebSocket</strong>：全双工长连接（适合语音实时双工）；<strong>轮询</strong>：无状态、断线天然可续</td>
              <td><strong>完美挂钩你的控制台</strong>：大模型吐字用 SSE；测试任务以分钟计用「提交拿 task_id + 游标增量轮询（<code>useBoundedPolling</code>）」，比 SSE 断线补发简单可靠得多——场景决定协议！</td>
            </tr>
            <tr>
              <td><strong>HTTP/1.1 vs HTTP/2 vs HTTP/3</strong></td>
              <td>HTTP/1.1 文本协议有队头阻塞；HTTP/2 二进制分帧 + 多路复用 + 头部压缩，但 TCP 层仍有队头阻塞；HTTP/3 基于 UDP/QUIC 彻底消除 TCP 队头阻塞、支持 0-RTT 建连</td>
              <td>高并发压测大模型 API 时，HTTP/1.1 同域名连接池上限会卡并发，开启 HTTP/2 多路复用时要注意单连接流控窗口与网关兼容性</td>
            </tr>
            <tr>
              <td><strong>Python GIL · 进程 / 线程 / 协程</strong></td>
              <td>CPython 的 GIL 锁导致同一进程多线程无法利用多核跑 CPU 密集任务，但 IO 等待时释放 GIL；<code>asyncio</code> 单线程事件循环极低开销支持数千并发 IO</td>
              <td><strong>压测脚本选型必考</strong>：LLM 压测是典型高延迟 IO 密集型（等 SSE 回包），用 <code>asyncio + httpx</code> 单进程即可轻松打几百上千并发；而 CPU 密集的 AST/数据解析应交 <code>multiprocessing</code></td>
            </tr>
            <tr>
              <td><strong>Linux 排障 &amp; GPU 观测命令</strong></td>
              <td>CPU/内存：<code>top / htop / vmstat</code>；网络/连接数：<code>ss -s / ss -tan | awk</code>；句柄泄漏：<code>lsof -p PID</code>；系统调用卡死：<code>strace</code>；OOM 追凶：<code>dmesg -T | grep -i oom</code></td>
              <td>大模型部署额外必背：<strong><code>nvidia-smi</code></strong>（看 GPU 显存占用、GPU-Util、功耗与温度、进程 PID）、<code>dcgmi</code> 看显存带宽与 NVLink 吞吐</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 class="section-h">四、数据库 · Redis · SQL 对账 &amp; 测试理论八股</h2>
      <div class="grid-2">
        <div class="card">
          <h3>MySQL 事务 · 锁 · 乐观锁 CAS（挂钩控制台）</h3>
          <ul>
            <li><strong>隔离级别与 MVCC</strong>：默认 <code>Repeatable Read（RR）</code>，通过 <code>Undo Log 版本链 + ReadView</code> 实现快照读不加锁；当前读（<code>SELECT ... FOR UPDATE</code> / <code>UPDATE</code>）靠 <strong>Next-Key Lock（行锁+间隙锁）</strong>防幻读。</li>
            <li><strong>索引优化</strong>：InnoDB 聚簇索引 B+ 树（3 层可存千万级），遵守最左前缀原则、避免对索引列做函数计算导致索引失效、用覆盖索引免回表。</li>
            <li><strong>并发防重（你的实战！）</strong>：多 Worker 抢任务用 <code>UPDATE ... SET owner=?, fencing_token=fencing_token+1 WHERE id=? AND status='PENDING' AND fencing_token=?</code> 条件更新，比粗暴长事务锁更抗 STW/网络分区脑裂。</li>
          </ul>
        </div>
        <div class="card">
          <h3>Redis 持久化 · 高可用 · 缓存三大问题（挂钩迁移）</h3>
          <ul>
            <li><strong>RDB vs AOF</strong>：RDB 定时二进制快照恢复快但可能丢分钟级数据；AOF 记写命令（<code>everysec</code> 最多丢 1 秒），生产常开混合持久化。</li>
            <li><strong>缓存穿透 / 击穿 / 雪崩</strong>：穿透（查不存在 key → 布隆过滤器/缓存空值）；击穿（热点 key 过期瞬间打爆 DB → 互斥锁/逻辑过期）；雪崩（大量 key 同时过期 → 随机抖动 TTL + 熔断降级）。</li>
            <li><strong>主从异步复制丢数</strong>：主节点宕机切换瞬间未同步的写操作会丢失——关联你的跨区迁移双写比对与漏发重发验收。</li>
          </ul>
        </div>
        <div class="card">
          <h3>数据与 SQL 必考三大陷阱（极高频！）</h3>
          <ul>
            <li><strong>NULL 三值逻辑</strong>：<code>NULL != 100</code> 结果是 <code>UNKNOWN</code> 不是 <code>TRUE</code>！字段 Diff 必须用 <strong><code>NOT (a &lt;=&gt; b)</code></strong>（标准 SQL 用 <code>IS DISTINCT FROM</code>），否则漏掉所有一边 NULL 一边有值的 Bug。</li>
            <li><strong>LEFT JOIN 退化</strong>：把右表过滤条件写在 <code>WHERE b.status = 1</code> 会滤掉未命中的 NULL 行，退化成 <code>INNER JOIN</code>，必须放进 <code>ON</code> 子句。</li>
            <li><strong>大表 3000 万行 Diff 防 OOM</strong>：先按分区聚合 <code>COUNT(*) / SUM / BIT_XOR(HASH(row))</code> 剪枝锁定异常分片，再只对异常分片做明细 <code>FULL OUTER JOIN</code>。</li>
          </ul>
        </div>
        <div class="card">
          <h3>测试方法论与性能压测八股</h3>
          <ul>
            <li><strong>黑盒 6 大法</strong>：等价类划分、边界值（最大/最小/±1/空/超长）、判定表（多条件组合）、状态迁移（任务生命周期非法跳转）、正交实验法（多引擎×多区域×多模型降维组合）、错误推测法。</li>
            <li><strong>性能测试 5 类</strong>：基准测试（单并发基线）、负载测试（阶梯找拐点/Goodput）、压力测试（超载测熔断限流与恢复）、稳定性烤机（24h 查内存/KV 泄漏）、尖刺测试（突发流量脉冲）。</li>
            <li><strong>幂等与并发设计</strong>：同幂等键并发发 5 次写请求，断言只落一条记录、无脏状态、重试不放大副作用。</li>
          </ul>
        </div>
      </div>
    `;
  },

  /* ==================== 08 · CODING CHALLENGES ==================== */
  codingList: [
    {
      id: "C01",
      track: "大模型工程",
      diff: "高频必练",
      title: "手写 SSE 流式 Parallel Tool Calls 增量拼接与严格 JSON 校验器",
      desc: "给定大模型 SSE 流式返回的 chunk 列表（模拟 OpenAI Chat Completions），同一个响应可能同时并行调用多个工具（按 <code>index</code> 区分），每个工具的 <code>id</code>、<code>name</code>、<code>arguments</code> 分散在多个 chunk 的 <code>delta.tool_calls</code> 中。请实现解析器完成拼接、校验 <code>finish_reason</code>、并严格校验每个工具参数均为合法 JSON 对象；遇到非法输入抛出清晰异常。",
      focus: "考察你是否真的懂大模型流式协议（SSE chunk 结构、Parallel Tool Calls 的 index 聚合、JSON 增量合法性校验与边界异常处理）。",
      complexity: "时间 O(N)（N 为 chunk 及总字符数），空间 O(K + L)（K 为工具数，L 为总参数长度）",
      code: `import json
from typing import Any, Dict, List

def parse_stream_tool_calls(chunks: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    if not chunks:
        raise ValueError("empty SSE stream")

    slots: Dict[int, Dict[str, Any]] = {}
    finish_reason = None

    for ch in chunks:
        choices = ch.get("choices") or []
        if not choices:
            continue  # 兼容末尾仅含 usage 的 chunk
        choice = choices[0]
        if choice.get("finish_reason"):
            finish_reason = choice["finish_reason"]

        delta = choice.get("delta") or {}
        for tc in delta.get("tool_calls") or []:
            idx = tc.get("index")
            if not isinstance(idx, int) or idx < 0:
                raise ValueError(f"invalid tool_call index: {idx}")
            slot = slots.setdefault(idx, {"id": "", "name": "", "raw_args": []})
            if tc.get("id"):
                slot["id"] += tc["id"]
            fn = tc.get("function") or {}
            if fn.get("name"):
                slot["name"] += fn["name"]
            if fn.get("arguments") is not None:
                slot["raw_args"].append(fn["arguments"])

    if finish_reason != "tool_calls":
        raise AssertionError(f"unexpected finish_reason: {finish_reason}")
    if not slots:
        raise AssertionError("finish_reason=tool_calls but no tool_calls found")

    results = []
    for idx in sorted(slots.keys()):
        item = slots[idx]
        if not item["id"] or not item["name"]:
            raise ValueError(f"tool_call[{idx}] missing id or function name")
        raw = "".join(item["raw_args"])
        try:
            args = json.loads(raw) if raw else {}
        except json.JSONDecodeError as e:
            raise ValueError(f"tool_call[{idx}] invalid JSON args: {raw!r}") from e
        if not isinstance(args, dict):
            raise ValueError(f"tool_call[{idx}] args must be JSON object")
        results.append({"index": idx, "id": item["id"], "name": item["name"], "arguments": args})
    return results`,
      edgeCases: [
        "末尾单独一条 <code>choices=[]</code> 但含 <code>usage</code> 的 chunk（开了 <code>include_usage=true</code> 必现）",
        "<code>index</code> 乱序到达（如先到 index=1 再到 index=0），用 <code>sorted(slots.keys())</code> 保证输出有序",
        "无参函数调用（<code>arguments</code> 为 <code>\"\"</code> 或 <code>\"{}\"</code>）与嵌套转义中文字符 JSON",
        "<code>finish_reason</code> 为 <code>length</code>（生成一半被截断导致 JSON 不完整）时的精确报错"
      ]
    },
    {
      id: "C02",
      track: "大模型工程",
      diff: "高频必练",
      title: "手写滑动窗口 RPM + TPM 双维度限流器（AI 网关核心）",
      desc: "大模型 API 网关同时按 <strong>RPM（每分钟请求数）</strong> 和 <strong>TPM（每分钟 Token 消耗量）</strong> 对租户限流。请设计一个 <code>DualRateLimiter(max_rpm, max_tpm, window_sec=60)</code>，实现 <code>allow(tenant_id, tokens, now) -&gt; bool</code>：若过去 <code>window_sec</code> 内该租户请求数 +1 不超 RPM 且 Token 总和 +tokens 不超 TPM，则记录并放行返回 <code>True</code>，否则拒绝返回 <code>False</code>（拒绝的请求不计入额度）。",
      focus: "考察滑动窗口数据结构（<code>deque</code>）、时间窗口过期清理、双指标原子校验（防只通过一个却提前写入脏数据）以及多租户隔离。",
      complexity: "均摊时间 O(1) 每次请求（每条记录最多入队出队一次），空间 O(M)（窗口内有效请求数）",
      code: `from collections import defaultdict, deque
import threading
import time

class DualRateLimiter:
    def __init__(self, max_rpm: int, max_tpm: int, window_sec: float = 60.0):
        self.max_rpm = max_rpm
        self.max_tpm = max_tpm
        self.window_sec = window_sec
        self._records = defaultdict(deque)   # tenant -> deque[(ts, tokens)]
        self._tok_sum = defaultdict(int)     # tenant -> 窗口内 token 总和
        self._lock = threading.Lock()

    def allow(self, tenant_id: str, tokens: int, now: float | None = None) -> bool:
        if tokens < 0:
            raise ValueError("tokens must be non-negative")
        ts = time.monotonic() if now is None else now
        cutoff = ts - self.window_sec

        with self._lock:
            q = self._records[tenant_id]
            while q and q[0][0] <= cutoff:
                _, old_tok = q.popleft()
                self._tok_sum[tenant_id] -= old_tok

            if len(q) + 1 > self.max_rpm or self._tok_sum[tenant_id] + tokens > self.max_tpm:
                return False

            q.append((ts, tokens))
            self._tok_sum[tenant_id] += tokens
            return True`,
      edgeCases: [
        "单条超长请求 <code>tokens &gt; max_tpm</code> 直接拒绝且不污染窗口计数",
        "时间戳边界：刚好等于 <code>ts - window_sec</code> 的记录应被淘汰释放额度",
        "并发线程安全：使用 <code>threading.Lock</code>（若追问分布式多 Pod，回答 <strong>Redis + Lua 脚本</strong> 保证原子性！）",
        "流式推理场景追问：请求前只能按预估 Token 预扣，生成完拿到真实 <code>usage</code> 后做差额回补（Token Reconciliation）"
      ]
    },
    {
      id: "C03",
      track: "大模型工程",
      diff: "高频必练",
      title: "手写带 TTL 过期与容量上限的 LRU 缓存（类比 Prefix Cache 淘汰）",
      desc: "实现一个 <code>TTLLRUCache(capacity, ttl_sec)</code>，支持 O(1) 的 <code>get(key, now)</code> 和 <code>put(key, val, now)</code>。命中未过期 key 时刷新为最近使用；过期 key 视为未命中并清理；容量满时先淘汰过期项或最久未使用（LRU）的 key。",
      focus: "腾讯测开超高频手撕原题（LRU 变种），顺带可以自然联系到推理引擎 Prefix Caching 的淘汰策略与内存防泄漏。",
      complexity: "<code>get</code> 与 <code>put</code> 均摊 O(1)，空间 O(capacity)",
      code: `from collections import OrderedDict
import time

class TTLLRUCache:
    def __init__(self, capacity: int, ttl_sec: float):
        if capacity <= 0:
            raise ValueError("capacity must be > 0")
        self.capacity = capacity
        self.ttl_sec = ttl_sec
        self._store: OrderedDict[str, tuple[object, float]] = OrderedDict()

    def get(self, key: str, now: float | None = None):
        ts = time.monotonic() if now is None else now
        item = self._store.get(key)
        if item is None:
            return None
        val, expire_at = item
        if ts >= expire_at:
            del self._store[key]
            return None
        self._store.move_to_end(key)  # 刷新为最近使用
        return val

    def put(self, key: str, val: object, now: float | None = None) -> None:
        ts = time.monotonic() if now is None else now
        expire_at = ts + self.ttl_sec
        if key in self._store:
            self._store.move_to_end(key)
            self._store[key] = (val, expire_at)
            return
        # 容量满时优先清理队头已过期项，再按 LRU 淘汰
        while len(self._store) >= self.capacity:
            self._store.popitem(last=False)
        self._store[key] = (val, expire_at)`,
      edgeCases: [
        "<code>capacity == 1</code> 时的连续插入与覆盖更新",
        "更新已存在 key 时：覆盖 value、刷新 TTL 且移到队尾，不能触发误淘汰",
        "面试官如果禁止用 <code>OrderedDict</code>：口述或改写为 <code>dict + 手写双向链表（head/tail 哨兵节点）</code>",
        "追问『大量过期 key 不被 get 导致内存不释放怎么办』：回答「惰性删除（get 时删）+ 定期随机抽样清理（Redis 同款策略）」"
      ]
    },
    {
      id: "C04",
      track: "大模型工程",
      diff: "高频必练",
      title: "手写带并发控制与超时隔离的异步压测统计器（算 P50 / P95 / P99）",
      desc: "给定一批异步任务函数 <code>tasks</code>，要求最大同时并发不超过 <code>max_conc</code>，单个任务超过 <code>timeout_sec</code> 判超时失败（不影响其他任务）。全部跑完后统计成功率、超时数，以及成功任务的延迟 <code>P50 / P95 / P99</code>。",
      focus: "考察 <code>asyncio.Semaphore</code> 并发控流、<code>asyncio.wait_for</code> 异常隔离、以及正确的分位数计算（测开压测引擎基本功！）。",
      complexity: "时间 O(N log N)（分位数排序），空间 O(N)",
      code: `import asyncio, math, time
from typing import Awaitable, Callable, List

def percentile(sorted_vals: List[float], p: float) -> float:
    if not sorted_vals:
        return 0.0
    # Nearest-rank 法：索引从 0 起算，防止越界
    idx = max(0, min(len(sorted_vals) - 1, math.ceil(p / 100.0 * len(sorted_vals)) - 1))
    return sorted_vals[idx]

async def run_benchmark(
    callables: List[Callable[[], Awaitable[None]]],
    max_conc: int = 10,
    timeout_sec: float = 5.0,
) -> dict:
    sem = asyncio.Semaphore(max_conc)
    latencies: List[float] = []
    errors = {"timeout": 0, "other": 0}

    async def worker(fn: Callable[[], Awaitable[None]]):
        async with sem:
            t0 = time.perf_counter()
            try:
                await asyncio.wait_for(fn(), timeout=timeout_sec)
                latencies.append(time.perf_counter() - t0)
            except asyncio.TimeoutError:
                errors["timeout"] += 1
            except Exception:
                errors["other"] += 1

    await asyncio.gather(*(worker(fn) for fn in callables))
    latencies.sort()
    total = len(callables)
    ok = len(latencies)
    return {
        "total": total,
        "success": ok,
        "success_rate": round(ok / total, 4) if total else 0.0,
        "errors": errors,
        "p50": round(percentile(latencies, 50), 4),
        "p95": round(percentile(latencies, 95), 4),
        "p99": round(percentile(latencies, 99), 4),
    }`,
      edgeCases: [
        "全部请求失败/超时（<code>latencies</code> 为空列表）时不能报 <code>IndexError</code> 或除零错误",
        "某单个任务抛异常不能导致 <code>asyncio.gather</code> 中断整批压测",
        "计时必须用单调时钟 <code>time.perf_counter()</code> 而非 <code>time.time()</code>（防 NTP 校时回拨算出负延迟）",
        "扩展追问：怎么按开环 Poisson 到达率发压？用 <code>random.expovariate(qps)</code> sleep 后 <code>asyncio.create_task</code> 派发"
      ]
    },
    {
      id: "C05",
      track: "大模型工程",
      diff: "项目贴合",
      title: "手写确定性异步任务轮询器（带分类重试与指数退避）",
      desc: "模拟你简历中的异步执行 Worker / 测试控制台轮询：给定状态查询回调 <code>fetch_status()</code>，返回 <code>(http_code, state)</code>。规则：① <code>http_code == 200</code> 且 <code>state</code> 属于终态（<code>PASSED / FAILED / ERROR / BLOCKED</code>）直接返回结果；② <code>http_code in (429, 503)</code> 或网络超时属于可恢复抖动，执行带上限的指数退避重试；③ <code>http_code in (400, 401, 403, 409)</code> 属于确定性错误，立刻终止抛错绝不重试；④ 超过总超时窗口 <code>max_wait_sec</code> 抛超时异常。",
      focus: "考察生产级错误处理分级、退避抖动（Jitter 防惊群效应）与时间边界控制，完美印证你简历中“确定性状态机归代码”的工程功底。",
      complexity: "时间 O(K)（轮询次数），空间 O(1)",
      code: `import random, time
from typing import Callable, Tuple

TERMINAL = {"PASSED", "FAILED", "ERROR", "BLOCKED"}
RETRYABLE_HTTP = {429, 502, 503, 504}
FATAL_HTTP = {400, 401, 403, 404, 409}

def poll_until_done(
    fetch_status: Callable[[], Tuple[int, str]],
    poll_interval: float = 2.0,
    max_wait_sec: float = 120.0,
    max_transient_errors: int = 5,
    sleep_fn: Callable[[float], None] = time.sleep,
) -> str:
    deadline = time.monotonic() + max_wait_sec
    transient_cnt = 0

    while True:
        try:
            code, state = fetch_status()
        except TimeoutError:
            code, state = 504, "TIMEOUT"

        if code == 200:
            transient_cnt = 0  # 恢复正常即清零连续故障计数
            if state in TERMINAL:
                return state
            delay = poll_interval
        elif code in FATAL_HTTP:
            raise RuntimeError(f"non-retryable error: http={code}, state={state}")
        elif code in RETRYABLE_HTTP:
            transient_cnt += 1
            if transient_cnt > max_transient_errors:
                raise RuntimeError(f"exceeded max transient errors ({max_transient_errors})")
            # 指数退避 + 随机抖动（防多 Worker 同时重试引发惊群）
            delay = min(30.0, (2 ** transient_cnt) * 0.5) + random.uniform(0, 0.3)
        else:
            raise RuntimeError(f"unexpected http status: {code}")

        remain = deadline - time.monotonic()
        if remain <= 0:
            raise TimeoutError(f"polling timed out after {max_wait_sec}s")
        sleep_fn(min(delay, remain))`,
      edgeCases: [
        "依赖注入 <code>sleep_fn</code>：方便写离线单测 0ms 跑完所有超时/退避分支！（测开写代码极度加分习惯）",
        "最后一次 sleep 必须取 <code>min(delay, remain)</code>，防止睡过头超窗很久",
        "短暂 503 后恢复 200 RUNNING，需清零 <code>transient_cnt</code> 避免累计误杀长任务"
      ]
    },
    {
      id: "C06",
      track: "经典算法",
      diff: "腾讯常考",
      title: "合并区间（LeetCode 56 · 调度时间窗 / 并发重叠分析原题）",
      desc: "给定若干闭区间 <code>intervals = [[start, end], ...]</code>，合并所有重叠区间并返回不重叠的区间列表（常用于统计系统总故障不可用时长、GPU 占用时段合并）。",
      focus: "排序 + 贪心线性扫描，顺手常追问「怎么求最大同时重叠数（即峰值并发数）」。",
      complexity: "时间 O(N log N)，空间 O(N)",
      code: `from typing import List

def merge_intervals(intervals: List[List[int]]) -> List[List[int]]:
    if not intervals:
        return []
    intervals.sort(key=lambda x: (x[0], x[1]))
    merged = [intervals[0][:]]
    for start, end in intervals[1:]:
        if start <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return merged

# 高频追问：顺手求峰值并发数（扫描线法）
def max_concurrency(intervals: List[List[int]]) -> int:
    events = []
    for s, e in intervals:
        events.append((s, 1))
        events.append((e, -1))
    # 若端点重合不算重叠，结束事件 (-1) 排在开始事件 (+1) 前面
    events.sort(key=lambda x: (x[0], x[1]))
    cur = ans = 0
    for _, delta in events:
        cur += delta
        ans = max(ans, cur)
    return ans`,
      edgeCases: [
        "空列表、单个区间、完全嵌套区间（如 <code>[1,10]</code> 与 <code>[2,5]</code>，必须用 <code>max</code> 而非直接赋值）",
        "端点相接（如 <code>[1,4]</code> 与 <code>[4,5]</code>）——写代码前主动和面试官确认算不算重叠！"
      ]
    },
    {
      id: "C07",
      track: "经典算法",
      diff: "腾讯常考",
      title: "无重复字符的最长子串（LeetCode 3 · 滑动窗口模板）",
      desc: "给定字符串 <code>s</code>，找出其中不含有重复字符的最长连续子串长度。",
      focus: "腾讯一面最高频热身算法题，考察双指针滑动窗口与哈希表索引跳转（绝不能漏掉 <code>left = max(left, last_pos + 1)</code> 防左指针回退！）。",
      complexity: "时间 O(N)，空间 O(min(N, 字符集大小))",
      code: `def length_of_longest_substring(s: str) -> int:
    last_idx = {}
    left = 0
    best = 0
    for right, ch in enumerate(s):
        if ch in last_idx and last_idx[ch] >= left:
            left = last_idx[ch] + 1
        last_idx[ch] = right
        best = max(best, right - left + 1)
    return best`,
      edgeCases: [
        "空字符串 <code>\"\"</code> → 0；全相同字符 <code>\"aaaa\"</code> → 1；Unicode 中文/Emoji/空格混合",
        "<code>\"abba\"</code> 经典坑：遇到第二个 <code>a</code> 时 <code>last_idx['a']=0 &lt; left=2</code>，若不判断 <code>&gt;= left</code> 会把左指针退回 1 算错！"
      ]
    },
    {
      id: "C08",
      track: "经典算法",
      diff: "日志排查常考",
      title: "Top-K 高频错误码 / 日志统计（最小堆 + 超大文件追问）",
      desc: "给定海量日志流中的错误签名列表 <code>logs</code>，返回出现频次最高的 K 个错误签名（频次相同时按字典序升序）。追问：如果日志文件有 100GB、单机内存只有 4GB 怎么算？",
      focus: "考察哈希统计 + 大小为 K 的最小堆维护（<code>O(N log K)</code>），以及测试开发必考的大数据分治（Hash 分桶）系统设计思路。",
      complexity: "时间 O(M + U log K)（M 为日志条数，U 为去重错误种类数），空间 O(U)",
      code: `from collections import Counter
import heapq
from typing import List, Tuple

def top_k_errors(logs: List[str], k: int) -> List[Tuple[str, int]]:
    if k <= 0 or not logs:
        return []
    freq = Counter(logs)
    # 若需完全按 (频次降序, 字典序升序) 且 U 很大，直接用 heapq.nsmallest 传复合 key 最简洁防错
    top_items = heapq.nsmallest(k, freq.items(), key=lambda x: (-x[1], x[0]))
    return top_items

# 若面试官要求手写 O(U log K) 最小堆（不调 nsmallest）：
def top_k_min_heap(logs: List[str], k: int) -> List[Tuple[str, int]]:
    if k <= 0 or not logs:
        return []
    freq = Counter(logs)
    heap = []  # 维护容量为 k 的最小堆
    for err, cnt in freq.items():
        if len(heap) < k:
            heapq.heappush(heap, (cnt, err))
        elif cnt > heap[0][0]:
            heapq.heapreplace(heap, (cnt, err))
    return sorted([(err, cnt) for cnt, err in heap], key=lambda x: (-x[1], x[0]))`,
      edgeCases: [
        "<code>k == 0</code>、<code>k &gt; 去重种类数</code>、空输入、频次并列时的稳定排序",
        "<strong>100GB 大文件追问标准答法</strong>：① 对每行错误签名算 <code>hash(key) % 1000</code> 分流写进 1000 个小文件（保证相同 key 必在同一文件）；② 逐个把 ~100MB 小文件读入内存用 Counter + 最小堆算出局部 Top-K；③ 最后归并 1000 份局部 Top-K 得到全局 Top-K！"
      ]
    }
  ],

  renderCoding: function (state) {
    var track = state.codeTrack || "全部";
    var tracks = ["全部", "大模型工程", "经典算法"];
    var filtered = this.codingList.filter(function (c) {
      return track === "全部" || c.track === track;
    });

    return `
      <section class="hero">
        <div class="kicker">MODULE 08 · HANDS-ON PYTHON CODING</div>
        <h1>大模型测开高频手撕 Coding 题库（8 题精讲）</h1>
        <p class="hero-lead">
          大厂测开技术面几乎每轮必考 15–20 分钟手撕代码。除了经典算法，大模型测开越来越爱考<strong>贴近真实场景的 Python 工程题（SSE 拼接、RPM/TPM 限流、TTL LRU、异步压测、分级轮询）</strong>。每题先自己口述思路和边界，再展开代码对照！
        </p>
        <div class="hero-tags">
          <span class="tag accent">5 道大模型工程手撕</span>
          <span class="tag info">3 道大厂高频算法</span>
          <span class="tag ok">每题附测开加分边界 Case</span>
        </div>
      </section>

      <div class="callout tip">
        <b class="c-lbl">测开手撕代码 3 个拿满印象分的黄金动作</b>
        ① <strong>动笔前 30 秒先确认边界</strong>（空输入、并发安全、时间单位、异常如何处理）；
        ② <strong>写完立刻主动口头跑 2–3 个极端单测用例</strong>（如流式截断、<code>abba</code> 回退、全超时空列表），展现 QA 职业本能；
        ③ <strong>主动报出时间/空间复杂度 + 分布式扩展思路</strong>（如单机锁 → Redis Lua，单机内存 → Hash 分桶）。
      </div>

      <div class="qa-toolbar">
        ${tracks.map(function (t) {
          return `<button type="button" class="filter-chip ${track === t ? 'on' : ''}" data-codetrack="${t}">${t}</button>`;
        }).join("")}
      </div>

      <div class="qa-list">
        ${filtered.map(function (c) {
          var isOpen = !!state.openCode[c.id];
          return `
            <article class="qa-card" id="code-${c.id}">
              <button type="button" class="qa-q" data-codetoggle="${c.id}" aria-expanded="${isOpen}">
                <span class="qa-id">${c.id}</span>
                <div class="qa-title-wrap">
                  <div class="qa-title">${c.title}</div>
                  <div class="qa-meta-row">
                    <span class="tag ${c.track === '大模型工程' ? 'accent' : 'info'}">${c.track}</span>
                    <span class="tag warn">${c.diff}</span>
                  </div>
                </div>
                <span class="qa-chev">${isOpen ? '▲ 收起题解' : '▼ 展开题解'}</span>
              </button>
              <div class="qa-body" ${isOpen ? '' : 'hidden'}>
                <p style="margin-top:12px"><strong>题目要求：</strong>${c.desc}</p>
                <div class="qa-one"><strong>面试官考察意图：</strong>${c.focus} &nbsp;|&nbsp; <strong>复杂度：</strong>${c.complexity}</div>
                <div class="code-wrap">
                  <button class="copy-btn" data-copy="src-${c.id}">复制代码</button>
                  <pre><code id="src-${c.id}">${c.code.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</code></pre>
                </div>
                <div class="callout ok" style="margin:10px 0 0">
                  <b class="c-lbl">写完主动补的测试边界（测开加分项！）</b>
                  <ul style="margin:4px 0 0;padding-left:18px">
                    ${c.edgeCases.map(function (ec) { return "<li>" + ec + "</li>"; }).join("")}
                  </ul>
                </div>
              </div>
            </article>
          `;
        }).join("")}
      </div>
    `;
  }
};
