window.PREP_CORE = {
  nav: [
    { id: "overview", num: "00", title: "总览与作战地图", sub: "JD 对账 · 7 天冲刺计划" },
    { id: "serving",  num: "01", title: "部署链路与推理架构", sub: "vLLM · KV Cache · PD 分离 · 量化" },
    { id: "perf",     num: "02", title: "推理性能专项测试", sub: "TTFT/TPOT/Goodput · 模拟器" },
    { id: "protocol", num: "03", title: "接口协议与兼容测试", sub: "SSE · ToolCall · Thinking · MCP" },
    { id: "rl",       num: "04", title: "RL + Agent 全流程校验", sub: "GRPO · Rollout · Verifier · 训推对齐" },
    { id: "eval",     num: "05", title: "模型与 Agent 效果评估", sub: "Benchmark · pass^k · Judge 校准" },
    { id: "qa",       num: "06", title: "项目迁移 & 18 题精讲", sub: "跨界防守 · 翻译映射卡" },
    { id: "basics",   num: "07", title: "基模加餐 & 八股速通", sub: "MoE · 快慢思考 · 计网/OS/DB/SQL" },
    { id: "coding",   num: "08", title: "手撕 Coding 8 题", sub: "SSE/限流/LRU/异步压测 + 算法" },
    { id: "drill",    num: "09", title: "模拟面试官抽题舱", sub: "50 题组卷 · 随机抽题 · 薄弱回炉" }
  ],

  plan7Days: [
    {
      id: "d1", day: "Day 1",
      title: "吃透大模型部署全链路 & 推理引擎原理",
      desc: "搞懂 Prefill（算力受限）vs Decode（显存带宽受限）的本质差异；掌握 PagedAttention、Continuous Batching、Prefix Caching、PD 分离与量化的原理及对应测试风险。"
    },
    {
      id: "d2", day: "Day 2",
      title: "攻克推理性能指标（TTFT / TPOT / Goodput）并动手跑压测",
      desc: "用本页模拟器体会各指标拐点；读懂文末 Python 异步 SSE 压测脚本和 vllm bench serve 参数；背熟 6 大压测避坑项（防 Prefix Cache 假高分、Poisson 到达、长文本 OOM、断连防泄漏）。"
    },
    {
      id: "d3", day: "Day 3",
      title: "吃透主流接口协议与兼容 Checklist（OpenAI / Anthropic / MCP）",
      desc: "梳理 SSE 流式 chunk 拼接、finish_reason 四态、usage 计费校准、流式 Tool Calling 增量 JSON 拼接、Parallel Tool Calls、Thinking 字段拆分与网关跨协议转换。"
    },
    {
      id: "d4", day: "Day 4",
      title: "啃透 RL + Agent 工程闭环（PPO / DPO / GRPO / RLVR）",
      desc: "点击模块 04 的 6 阶段交互图，吃透 Prompt → Rollout 沙箱 → Verifier → Loss Mask → Trainer → Weight Sync 全流程，重点记熟『沙箱隔离、防 Reward Hacking、Loss Mask、训推一致性』四大测试命门。"
    },
    {
      id: "d5", day: "Day 5",
      title: "对齐通用大模型 Benchmark 与效果评估指标辞典",
      desc: "把你已有的 Agent 评测实战（LLM-as-Judge 校准、AST+结果集、pass@1/pass^k）补全到基础模型语境：BFCL、SWE-bench、MMLU-Pro、RULER、PPL、KL 散度、过度拒答率。"
    },
    {
      id: "d6", day: "Day 6",
      title: "打磨「简历项目 → 基座模型测试」无缝桥接话术",
      desc: "背熟模块 06 的 5 张迁移映射卡：把 AI Loop 防自证讲成 Verifier 防 Reward Hacking，把 Skill 门禁 96 分拦截和 4 份错计划讲成评测器对抗验收，把高并发调度压测迁移到推理 SLO 压测。"
    },
    {
      id: "d7", day: "Day 7",
      title: "全真模拟 18 道高频拷打题（配合右上角 60s 计时器）",
      desc: "遮住答案大声口述 18 题，强制遵守「结论先行 → 机制/数字 → 诚实边界」节奏；熟记末尾 4 道高价值反问，面试时摸清团队编制、RL 成熟度与测试话语权。"
    }
  ],

  /* ==================== 00 · OVERVIEW ==================== */
  renderOverview: function (state) {
    var doneCount = this.plan7Days.filter(function (p) { return state.checks[p.id]; }).length;
    return `
      <section class="hero">
        <div class="kicker">TARGET JD · 大模型测试工程师（北京 / 深圳）</div>
        <h1>从「应用层 AI 质效」向「基座模型 &amp; RL+Agent 链路测试」冲刺</h1>
        <p class="hero-lead">
          你拥有极稀缺的一线实战筹码：<strong>AI 硕士学历 + 全流程 AI 交付测试底座 + Agent/Skill 发布门禁 + 分布式高并发稳定性压测</strong>。
          这份作战台围绕目标 JD 的 5 大职责，把你还没直接摸过的 <strong>推理 Serving 性能、接口协议兼容、RL+Agent 后训练校验、通用模型 Benchmark</strong> 按「做什么 → 怎么做 → 底层逻辑 → 开源生态 → 测试技巧 → 项目迁移」拆到面试即用的深度。
        </p>
        <div class="hero-tags">
          <span class="tag ok">综合匹配度 75%–80%</span>
          <span class="tag ok">学历 &amp; 年限无硬卡点</span>
          <span class="tag accent">核心补课：推理性能 / 协议 / RL+Agent</span>
          <span class="tag warn">入职前务必核实：正式编 vs 执行/外包比例</span>
        </div>
      </section>

      <div class="callout warn">
        <b class="c-lbl">核心战略提示</b>
        仔细读 JD 里的动词——大量出现「协助、参与、配合、测试执行对接人」。投递与一面时要顺势探清两件事：
        ① 是核心模型/基础架构团队的<strong>正式编制</strong>还是纯执行岗；② 团队给不给做<strong>自动化评测工具与质量门禁建设</strong>的空间。
        面试策略则是<strong>不硬编没做过的 RL 训练，但用“懂全链路原理 + 既有项目底层同源迁移”打出降维优势</strong>。
      </div>

      <h2 class="section-h">一、JD 要求 × 个人能力对账矩阵 <span class="section-sub">明确哪块是王牌，哪块是 7 天必补项</span></h2>
      <div class="tbl-wrap">
        <table>
          <thead>
            <tr>
              <th>JD 职责 / 要求</th>
              <th>面试官真正想考什么</th>
              <th>你的既有筹码（直接可打）</th>
              <th>本轮必补的知识增量</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>模型效果评估对接 &amp; 自动化沉淀</strong><br><span class="tag ok">超配王牌</span></td>
              <td>评测标准定义、数据治理、防过拟合、Judge 校准、发版准出门禁</td>
              <td>0→1 搭 43 例评测底座、32 条 Skill Fail-Closed 门禁（拦 96 分假通过）、多 Harness 组合评测、Evals 流水线</td>
              <td>补齐通用模型榜单词汇（BFCL / SWE-bench / MMLU-Pro / RULER）与 PPL、过度拒答率</td>
            </tr>
            <tr>
              <td><strong>Agent 流程校验 &amp; 链路质量</strong><br><span class="tag ok">强匹配</span></td>
              <td>多轮工具调用稳定性、长链路状态隔离、失败归因与防假通过</td>
              <td>AI Loop 三域权限隔离、一 Case 一目录契约、v4 五层证据信封、双层失败归因、异步测试控制台</td>
              <td>补齐 Agentic RL 视角下的 Rollout 沙箱高并发与工具回包 Loss Mask 校验</td>
            </tr>
            <tr>
              <td><strong>RL + Agent 流程校验</strong><br><span class="tag accent">重点补课</span></td>
              <td>是否懂 RL 后训练工程数据流、Verifier 防作弊、训推一致性</td>
              <td><code>guard.py</code> AST 防删断言、自造 4 份错计划打穿旧门禁、AI 硕士 RL 理论基础</td>
              <td>吃透 GRPO/PPO/DPO 区别、veRL 架构、Rollout 沙箱压测、Reward Hacking 与 Train-Inference Mismatch</td>
            </tr>
            <tr>
              <td><strong>大模型部署链路 &amp; 推理性能</strong><br><span class="tag accent">重点补课</span></td>
              <td>懂不懂 vLLM/SGLang 机制、会不会测 TTFT/TPOT/Goodput 与长上下文 OOM</td>
              <td>分布式调度 2.0 压测与 RTO 验收、日志链路 P99 10 倍劣化分层排查、故障注入演练</td>
              <td>吃透 Prefill vs Decode、KV Cache、Prefix Caching、PD 分离、量化验收与 <code>vllm bench serve</code></td>
            </tr>
            <tr>
              <td><strong>主流接口协议与兼容测试</strong><br><span class="tag info">快速见效</span></td>
              <td>SSE 流式、Tool Calling、Thinking 字段、网关跨协议转换与异常边界</td>
              <td>OpenAPI 契约测试、A2A JSON-RPC 幂等与契约校验、Pytest 多引擎多区域矩阵</td>
              <td>梳理 OpenAI / Anthropic / MCP 协议细节、流式 JSON 增量拼接与 usage 计费校准 Checklist</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 class="section-h">
        二、7 天极速冲刺打卡计划
        <span class="section-sub">已完成 ${doneCount} / ${this.plan7Days.length}（点击条目自动保存进度）</span>
      </h2>
      <div class="plan-list">
        ${this.plan7Days.map(function (item) {
          var checked = !!state.checks[item.id];
          return `
            <label class="plan-item ${checked ? 'done' : ''}">
              <input type="checkbox" data-check="${item.id}" ${checked ? 'checked' : ''}>
              <span class="plan-day">${item.day}</span>
              <div class="plan-body">
                <div class="plan-title">${item.title}</div>
                <div class="plan-desc">${item.desc}</div>
              </div>
            </label>
          `;
        }).join("")}
      </div>

      <h2 class="section-h">三、跨界应聘的黄金底层公式 <span class="section-sub">回答「没做过某块底座怎么胜任」时直接套用</span></h2>
      <div class="grid-3">
        <div class="card">
          <h3>① 坦诚边界，绝不硬装</h3>
          <p>「我过去核心在云端数据平台做 Agent 评测、AI 交付测试底座和分布式压测，没有直接跑过千卡 RL 训练集群。」——大厂面试官一问就穿，先划清边界反而建立极高信任。</p>
        </div>
        <div class="card">
          <h3>② 亮出底层机理认知</h3>
          <p>立刻用 30 秒讲清该领域的工程闭环和最痛故障点（如 RL 里的 Rollout 沙箱泄漏、Verifier Reward Hacking、训推 logprob 漂移），证明你不是门外汉。</p>
        </div>
        <div class="card">
          <h3>③ 同源项目无缝迁移</h3>
          <p>「虽然场景不同，但最难的测试底层能力是完全同源的」——随即切回你的 <code>guard.py</code>、4 份对抗错计划、v4 证据信封与 P99 压测排查，把主场拉回来。</p>
        </div>
      </div>
    `;
  },

  /* ==================== 01 · SERVING & INFRA ==================== */
  renderServing: function () {
    return `
      <section class="hero">
        <div class="kicker">MODULE 01 · DEPLOYMENT &amp; INFERENCE ARCHITECTURE</div>
        <h1>大模型部署链路与推理引擎核心原理</h1>
        <p class="hero-lead">
          为什么不能把大模型当成普通 SpringBoot/Go 微服务来测？因为大模型的计算形态由 <strong>Prefill（首字算力密集）</strong> 与 <strong>Decode（逐字显存带宽密集）</strong> 两阶段构成，显存中的 <strong>KV Cache</strong> 是贯穿吞吐、尾延迟、OOM 乃至多租户安全的第一核心变量。
        </p>
        <div class="hero-tags">
          <span class="tag info">Prefill vs Decode</span>
          <span class="tag info">KV Cache &amp; PagedAttention</span>
          <span class="tag info">Continuous Batching</span>
          <span class="tag warn">Prefix Caching 安全</span>
          <span class="tag accent">PD 分离 &amp; 量化</span>
        </div>
      </section>

      <h2 class="section-h">一、大模型线上服务全链路架构图 <span class="section-sub">排查慢、报错、精度漂移的地图</span></h2>
      <div class="diagram-box">
        <svg viewBox="0 0 920 190" width="100%" height="auto" role="img" aria-label="大模型部署与推理服务全链路">
          <defs>
            <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" />
            </marker>
          </defs>
          <g fill="none" stroke="var(--line2)" stroke-width="1.6" style="color:var(--accent)">
            <line x1="126" y1="78" x2="154" y2="78" stroke="var(--accent)" marker-end="url(#arr)"/>
            <line x1="306" y1="78" x2="334" y2="78" stroke="var(--accent)" marker-end="url(#arr)"/>
            <line x1="486" y1="78" x2="514" y2="78" stroke="var(--accent)" marker-end="url(#arr)"/>
            <line x1="696" y1="78" x2="724" y2="78" stroke="var(--accent)" marker-end="url(#arr)"/>
          </g>
          <!-- Box 1 -->
          <rect x="10" y="28" width="114" height="100" rx="10" fill="var(--surface)" stroke="var(--line2)" stroke-width="1.5"/>
          <text x="67" y="54" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">客户端 / Agent</text>
          <text x="67" y="76" text-anchor="middle" font-size="11" fill="var(--ink2)">OpenAI / Anthropic</text>
          <text x="67" y="94" text-anchor="middle" font-size="11" fill="var(--ink2)">SSE 流式 · MCP</text>
          <text x="67" y="112" text-anchor="middle" font-size="10.5" fill="var(--accent)">断连 / 重试 / 幂等</text>

          <!-- Box 2 -->
          <rect x="158" y="28" width="146" height="100" rx="10" fill="var(--surface)" stroke="var(--line2)" stroke-width="1.5"/>
          <text x="231" y="52" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">AI API 网关</text>
          <text x="231" y="72" text-anchor="middle" font-size="11" fill="var(--ink2)">鉴权 · RPM/TPM 限流</text>
          <text x="231" y="90" text-anchor="middle" font-size="11" fill="var(--ink2)">协议转换 · 内容安全审</text>
          <text x="231" y="109" text-anchor="middle" font-size="10.5" fill="var(--accent)">Token 计费 · 熔断降级</text>

          <!-- Box 3 -->
          <rect x="338" y="28" width="146" height="100" rx="10" fill="var(--surface)" stroke="var(--line2)" stroke-width="1.5"/>
          <text x="411" y="52" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">智能推理调度层</text>
          <text x="411" y="72" text-anchor="middle" font-size="11" fill="var(--ink2)">KV Cache 感知路由</text>
          <text x="411" y="90" text-anchor="middle" font-size="11" fill="var(--ink2)">PD 分离调度 · 弹性扩缩</text>
          <text x="411" y="109" text-anchor="middle" font-size="10.5" fill="var(--accent)">防热点 · 排队保护</text>

          <!-- Box 4 -->
          <rect x="518" y="18" width="176" height="120" rx="10" fill="var(--accent-weak)" stroke="var(--accent)" stroke-width="1.6"/>
          <text x="606" y="42" text-anchor="middle" font-size="13" font-weight="700" fill="var(--accent)">推理引擎（Serving）</text>
          <text x="606" y="62" text-anchor="middle" font-size="11" fill="var(--ink)">vLLM / SGLang / TRT-LLM</text>
          <text x="606" y="80" text-anchor="middle" font-size="11" fill="var(--ink2)">Tokenizer · Chat Template</text>
          <text x="606" y="98" text-anchor="middle" font-size="11" fill="var(--ink2)">PagedAttention · Prefix Cache</text>
          <text x="606" y="116" text-anchor="middle" font-size="11" fill="var(--ink2)">Continuous Batch · 投机解码</text>

          <!-- Box 5 -->
          <rect x="728" y="28" width="180" height="100" rx="10" fill="var(--surface)" stroke="var(--line2)" stroke-width="1.5"/>
          <text x="818" y="52" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">GPU 集群 &amp; 权重</text>
          <text x="818" y="72" text-anchor="middle" font-size="11" fill="var(--ink2)">TP / PP / DP / EP(MoE)</text>
          <text x="818" y="90" text-anchor="middle" font-size="11" fill="var(--ink2)">BF16 / FP8 / INT4 量化权重</text>
          <text x="818" y="109" text-anchor="middle" font-size="10.5" fill="var(--accent)">NVLink / RDMA · HBM 显存</text>

          <!-- Bottom monitoring bar -->
          <rect x="10" y="148" width="898" height="32" rx="7" fill="var(--info-bg)" stroke="var(--info)" stroke-dasharray="4 3" stroke-width="1.2"/>
          <text x="459" y="168" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--info)">
            全链路可观测层：RequestId / TraceId 贯穿 · Prometheus(TTFT / TPOT / KV Cache 使用率 / Waiting Queue / Preemption 数 / GPU 利用率)
          </text>
        </svg>
        <div class="diagram-cap">图 1：生产级大模型推理部署全链路（线上出现“变慢/变笨/报错”，按此 5 段逐层定位）</div>
      </div>

      <h2 class="section-h">二、先懂一个核心本质：Prefill vs Decode 两阶段</h2>
      <div class="grid-2">
        <div class="card">
          <h3>阶段 1 · Prefill（预填充 / 吃 Prompt） <span class="tag accent">算力密集 Compute-bound</span></h3>
          <p><strong>做什么</strong>：把用户整个输入 Prompt（比如 16K Token）一次性并行送进 Transformer，算出所有层的 Key/Value 存进 KV Cache，并吐出<strong>第 1 个 Token</strong>。</p>
          <ul>
            <li><strong>决定什么指标</strong>：直接决定 <strong>TTFT（首字延迟）</strong>。</li>
            <li><strong>测试风险</strong>：超长 Prompt（32K/128K）会瞬间吃满 GPU 算力，把同批次其他用户的 Decode 请求卡顿（所谓 <em>Chunked Prefill</em> 就是把长 Prefill 切块穿插执行来缓解这个卡顿）。</li>
          </ul>
        </div>
        <div class="card">
          <h3>阶段 2 · Decode（解码 / 逐字生成） <span class="tag info">带宽密集 Memory-bound</span></h3>
          <p><strong>做什么</strong>：自回归循环——每生成一个新 Token，都要把<strong>全部模型权重 + 历史所有 KV Cache</strong> 从 GPU 显存（HBM）搬到计算单元读一遍，每次只算 1 个新 Token。</p>
          <ul>
            <li><strong>决定什么指标</strong>：直接决定 <strong>TPOT / ITL（吐字速度）</strong> 与 <strong>最大并发数</strong>（受显存容量限制）。</li>
            <li><strong>测试风险</strong>：并发和上下文一长，KV Cache 撑爆显存，引擎被迫把部分请求踢回队列（Preemption/Swap），导致吐字卡顿、超时甚至 OOM。</li>
          </ul>
        </div>
      </div>

      <h2 class="section-h">三、6 大推理核心技术机制 &amp; 测试必查暗坑</h2>
      <div class="grid-2">
        <div class="card">
          <h3>1. KV Cache 与 PagedAttention</h3>
          <p><strong>技术逻辑</strong>：缓存历史 Token 的 K/V 矩阵避免重复算；PagedAttention（vLLM 首创）像操作系统虚拟内存分页一样，把 KV Cache 切成固定大小的 Block 离散存放，显存利用率从 &lt;40% 提到 &gt;95%。</p>
          <p><strong>QA 必测坑点</strong>：显存水位打到 90%+ 时观察 <code>num_preemptions</code>（抢占换出次数）是否暴涨；高并发长输出时是否有 Block 泄漏（跑完请求显存回不去）。</p>
        </div>
        <div class="card">
          <h3>2. Continuous Batching（连续批处理）</h3>
          <p><strong>技术逻辑</strong>：传统静态 Batch 要等最慢那条生成完才放行下一批；连续批处理在<strong>每一步 Iteration 级别</strong>动态把已结束的请求踢出、把新请求插进来。</p>
          <p><strong>QA 必测坑点</strong>：混合流压测（90% 短输出 + 10% 4K 超长输出）验证短请求会不会被长请求饿死；验证 <code>max_num_seqs</code> / <code>max_num_batched_tokens</code> 调优是否触发超时。</p>
        </div>
        <div class="card">
          <h3>3. Prefix Caching / RadixAttention（前缀缓存）</h3>
          <p><strong>技术逻辑</strong>：相同前缀（如 Agent 固定长 System Prompt、多轮历史对话）的 KV Cache 复用，二次请求跳过 Prefill，TTFT 可直降 70%~90%（SGLang 的 RadixAttention 用基数树管理复用率极高）。</p>
          <p><strong>QA 必测坑点</strong>：① <strong>多租户隐私隔离</strong>（租户 A 的私有上下文绝对不能被租户 B 误命中！）；② 压测时若所有请求发同一段 Prompt 会 100% 命中缓存造出虚假高吞吐；③ 缓存命中 vs 未命中时的输出分布一致性。</p>
        </div>
        <div class="card">
          <h3>4. PD 分离（Prefill / Decode Disaggregation）</h3>
          <p><strong>技术逻辑</strong>：把 Prefill 节点（重算力）和 Decode 节点（重显存带宽）拆开独立部署，Prefill 算完 KV Cache 通过高速网络（RDMA/NVLink/Mooncake）传给 Decode 节点继续吐字，互不干扰。</p>
          <p><strong>QA 必测坑点</strong>：跨节点传 KV Cache 的网络延迟与丢包重试；P 节点与 D 节点配比失衡（如长输入场景 P 节点打满排队、D 节点空转）；某台 D 节点宕机时的请求摘除与恢复。</p>
        </div>
        <div class="card">
          <h3>5. 模型量化（BF16 → FP8 / INT8 / INT4）</h3>
          <p><strong>技术逻辑</strong>：降低权重或激活（W8A8 / W4A16 / FP8 KV Cache）位宽，显存减半、带宽压力骤减、Decode 速度翻倍。</p>
          <p><strong>QA 必测坑点</strong>：<strong>量化最隐蔽的雷不是“乱码”，而是复杂推理/Tool Calling/长上下文精度悄悄掉 3%~8%</strong>！必须同时测 PPL（困惑度）+ 业务核心 Benchmark（尤其代码/数学/JSON 格式合法率）+ 边界极端值溢出（NaN/Inf）。</p>
        </div>
        <div class="card">
          <h3>6. 投机解码（Speculative Decoding / MTP）</h3>
          <p><strong>技术逻辑</strong>：用一个小草稿模型（或 DeepSeek 式的 Multi-Token Prediction 头）一口气猜出后面 3~5 个 Token，再让大模型一次并行验证接受，理论上做到<strong>数学无损加速</strong>。</p>
          <p><strong>QA 必测坑点</strong>：验收时核心测两条——① 在不同任务分布（代码高接受率 vs 创意写作低接受率）下的真实加速比与平均接受长度；② 抽样对比开启前后在 <code>temperature=0</code> 下的输出一致性（验证是否真无损，防止实现 Bug 引入分布偏移）。</p>
        </div>
      </div>

      <h2 class="section-h">四、推理部署开源生态全景（面试常问“你了解哪些框架”）</h2>
      <div class="tbl-wrap">
        <table>
          <thead>
            <tr>
              <th>层级</th>
              <th>主流开源项目 / 平台</th>
              <th>核心定位与技术特点</th>
              <th>测试侧常见关注点</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>推理引擎</strong></td>
              <td><strong>vLLM</strong></td>
              <td>当前工业界事实标准，PagedAttention + 极丰富的模型/量化支持，OpenAI 兼容接口完善</td>
              <td>高并发 KV Cache 抢占、Chunked Prefill、工具调用解析器（tool-call-parser）兼容</td>
            </tr>
            <tr>
              <td><strong>推理引擎</strong></td>
              <td><strong>SGLang</strong></td>
              <td>RadixAttention 前缀缓存 + 结构化输出（XGrammar/FSM）极强，Agent 多轮和 RL Rollout 极热门</td>
              <td>前缀树缓存命中率与隔离、JSON Schema 约束解码速度与死循环边界</td>
            </tr>
            <tr>
              <td><strong>推理引擎</strong></td>
              <td><strong>TensorRT-LLM</strong></td>
              <td>NVIDIA 官方极致性能引擎，FP8/INT4 算子优化拉满，编译部署门槛较高</td>
              <td>引擎编译版本兼容、不同显卡架构精度一致、冷启动耗时</td>
            </tr>
            <tr>
              <td><strong>模型网关</strong></td>
              <td><strong>LiteLLM / One-API / Higress</strong></td>
              <td>统一多模型协议代理、Token 限流计费、多后端故障切换与负载均衡</td>
              <td>跨协议字段丢失（OpenAI↔Anthropic）、流式 SSE 透传延迟、429/503 自动 Failover</td>
            </tr>
            <tr>
              <td><strong>集群编排</strong></td>
              <td><strong>AIBrix / KServe / Ray Serve</strong></td>
              <td>K8s 上的大模型推理编排，支持 KV Cache 感知路由、PD 分离与自动扩缩容</td>
              <td>弹性扩容冷启动权重拉取耗时（分钟级）、缩容时优雅排空在途长流式请求</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="callout ok">
        <b class="c-lbl">和简历项目的衔接点</b>
        你之前做过 <strong>分布式调度 2.0 架构压测（任务风暴、节点故障、RTO）</strong> 和 <strong>跨区域中间件迁移</strong>。面试聊部署链路时，把你的系统稳定性思维直接迁过来：<em>「推理服务本质也是有状态（KV Cache）的分布式高并发系统，排查思路和我在调度中台分层压测排查 P99 劣化完全相通——先看网关排队，再看引擎 Prefill/Decode 拆分指标、KV Cache 水位与 GPU 算力/带宽瓶颈。」</em>
      </div>
    `;
  },

  /* ==================== 02 · INFERENCE PERFORMANCE ==================== */
  renderPerf: function () {
    return `
      <section class="hero">
        <div class="kicker">MODULE 02 · INFERENCE PERFORMANCE &amp; STABILITY</div>
        <h1>大模型推理性能专项测试与指标实验室</h1>
        <p class="hero-lead">
          普通 Web 压测看 QPS 和平均 RT；大模型推理压测必须拆清 <strong>TTFT / TPOT / ITL / 吞吐 / Goodput</strong>，还要严防「相同 Prompt 命中 Prefix Cache」造出假性能、以及「长上下文 + 高并发」引发的 KV Cache 雪崩。
        </p>
        <div class="hero-tags">
          <span class="tag accent">TTFT · TPOT · ITL</span>
          <span class="tag ok">Goodput（SLO 有效吞吐）</span>
          <span class="tag warn">交互式实验室</span>
          <span class="tag info">附可直接跑的 SSE 压测脚本</span>
        </div>
      </section>

      <h2 class="section-h">一、6 大核心性能指标辞典 <span class="section-sub">面试必背公式 + 劣化归因</span></h2>
      <div class="tbl-wrap">
        <table>
          <thead>
            <tr>
              <th>指标</th>
              <th>中文含义与公式</th>
              <th>主要受哪阶段影响</th>
              <th>典型业务红线（参考）</th>
              <th>飙高时优先查什么</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>TTFT</strong></td>
              <td>Time To First Token<br><code>首包时间 - 请求发出时间</code></td>
              <td><strong>Prefill + 队列等待</strong></td>
              <td>对话 ≤ 1~2s<br>长文档 ≤ 5~8s</td>
              <td>等待队列积压、Prompt 过长、Prefix Cache 未命中、P 节点算力打满</td>
            </tr>
            <tr>
              <td><strong>TPOT</strong></td>
              <td>Time Per Output Token<br><code>(E2E - TTFT) / (输出Token数 - 1)</code></td>
              <td><strong>Decode（显存带宽）</strong></td>
              <td>≤ 30~50 ms/token<br>（即 20~33 tok/s，超过人眼阅读速度）</td>
              <td>并发 Batch 过大、KV Cache 逼近上限、量化/并行切分不合理、通信带宽瓶颈</td>
            </tr>
            <tr>
              <td><strong>ITL</strong></td>
              <td>Inter-Token Latency<br>相邻两个 Token 到达的瞬时间隔（看 P95/P99）</td>
              <td><strong>Decode 抖动</strong></td>
              <td>P99 无明显长停顿（如 &lt; 200ms）</td>
              <td>长 Prefill 抢占插队（未开 Chunked Prefill）、KV Cache Preemption 换出、GC 抖动</td>
            </tr>
            <tr>
              <td><strong>E2E</strong></td>
              <td>端到端总延迟<br><code>TTFT + TPOT × (N - 1)</code></td>
              <td>Prefill + Decode 全程</td>
              <td>视任务而定（Agent 单步常 &lt; 10s）</td>
              <td>输出 Token 数异常暴涨（模型复读/死循环思考）、TPOT 或 TTFT 劣化</td>
            </tr>
            <tr>
              <td><strong>Throughput</strong></td>
              <td>系统总吞吐（<code>Output tokens/s</code> 或 <code>Total tokens/s</code>）</td>
              <td>Batch 并发效率</td>
              <td>越高越省 GPU 成本</td>
              <td>并发太低 GPU 吃不满，或显存不够导致最大并发起不来</td>
            </tr>
            <tr>
              <td><strong>Goodput</strong></td>
              <td><strong>有效吞吐（必考高分词！）</strong><br>同时满足 <code>TTFT ≤ SLO</code> 且 <code>TPOT ≤ SLO</code> 的最大 QPS / 吞吐</td>
              <td>延迟与吞吐的帕累托最优</td>
              <td>决定单卡真实承载上限与扩缩容水位线</td>
              <td>吞吐很高但 Goodput 暴跌 → 说明系统已过载排队，必须降并发或扩容</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 class="section-h">二、交互式实验室：大模型推理性能 &amp; KV Cache 模拟器 <span class="section-sub">拖动滑块直观看拐点与测试预警</span></h2>
      <div class="sim-box" id="perfSim">
        <div class="sim-head">
          <h3>单节点 8×H100/A100 级 70B 模型推理行为教学模拟（定性规律演示）</h3>
          <span class="tag info" id="simSloBadge">SLO 状态：健康</span>
        </div>
        <div class="sim-controls">
          <div class="ctrl">
            <label><span>输入长度（Input Prompt Tokens）</span><b id="valPrompt">2048</b></label>
            <input type="range" id="slPrompt" min="256" max="32768" step="256" value="2048">
          </div>
          <div class="ctrl">
            <label><span>输出长度（Output Tokens）</span><b id="valOutput">512</b></label>
            <input type="range" id="slOutput" min="64" max="4096" step="64" value="512">
          </div>
          <div class="ctrl">
            <label><span>并发请求数（Concurrency）</span><b id="valConc">16</b></label>
            <input type="range" id="slConc" min="1" max="128" step="1" value="16">
          </div>
          <div class="ctrl">
            <label><span>前缀缓存命中率（Prefix Cache Hit）</span><b id="valCache">0%</b></label>
            <input type="range" id="slCache" min="0" max="90" step="10" value="0">
          </div>
          <div class="ctrl-inline">
            <span style="font-size:12.8px;color:var(--ink2)">权重 &amp; KV 精度：</span>
            <div class="seg" id="precSeg">
              <button type="button" data-prec="bf16" class="on">BF16（基线）</button>
              <button type="button" data-prec="fp8">FP8（2×带宽/显存省）</button>
              <button type="button" data-prec="int4">W4A16（极致省显存）</button>
            </div>
            <span style="font-size:12px;color:var(--ink3)">（SLO 假设：TTFT ≤ 2.0s 且 TPOT ≤ 50ms）</span>
          </div>
        </div>

        <div class="sim-metrics">
          <div class="metric-card">
            <div class="metric-k">估算 TTFT</div>
            <div class="metric-v" id="outTtft">--</div>
            <div class="metric-sub">首字延迟</div>
          </div>
          <div class="metric-card">
            <div class="metric-k">估算 TPOT</div>
            <div class="metric-v" id="outTpot">--</div>
            <div class="metric-sub">每 Token 延迟</div>
          </div>
          <div class="metric-card">
            <div class="metric-k">端到端 E2E</div>
            <div class="metric-v" id="outE2e">--</div>
            <div class="metric-sub">单请求总耗时</div>
          </div>
          <div class="metric-card">
            <div class="metric-k">系统输出吞吐</div>
            <div class="metric-v" id="outTps">--</div>
            <div class="metric-sub">总 tokens / s</div>
          </div>
          <div class="metric-card">
            <div class="metric-k">KV Cache 显存压力</div>
            <div class="metric-v" id="outKv">--</div>
            <div class="metric-sub">占可用 KV 池比例</div>
          </div>
        </div>
        <div class="callout tip" id="simAdvice" style="margin:0"></div>
      </div>

      <h2 class="section-h">三、推理压测 6 大实战技巧与避坑 Checklist</h2>
      <div class="grid-2">
        <div class="card">
          <h3>避坑 1：严禁所有并发发同一个 Prompt！</h3>
          <p>推理引擎默认开 Prefix Caching，发相同文本会 100% 命中缓存，测出来的 TTFT 虚低 5~10 倍。<strong>正确做法</strong>：构造真实分布语料集，或在每条 Prompt 头部加随机唯一前缀（如 UUID），分别测「冷缓存（0% 命中）」和「真实业务多轮缓存（如 60% 命中）」两组基线。</p>
        </div>
        <div class="card">
          <h3>避坑 2：用请求速率（Poisson 到达）而非纯固定并发</h3>
          <p>固定并发（Closed-loop）在系统变慢时会自动降速，掩盖真实排队雪崩（Coordinated Omission 问题）。必须用<strong>开环到达率（Open-loop Poisson QPS）</strong>做阶梯加压，才能精准画出 QPS → TTFT/TPOT 的拐点曲线和 Goodput 上限。</p>
        </div>
        <div class="card">
          <h3>避坑 3：控制输出长度别被模型早停骗了</h3>
          <p>模型有时答 20 个字就输出 <code>EOS</code> 结束了，测不出 Decode 压力。基准压测要配置 <code>ignore_eos=true</code> + 固定/正态分布 <code>max_tokens</code> 测引擎纯极限；业务验收再关闭 <code>ignore_eos</code> 测真实长度分布。</p>
        </div>
        <div class="card">
          <h3>避坑 4：专项测「客户端中途断连（Cancel / Abort）」</h3>
          <p>线上用户经常生成一半就点“停止生成”或直接关网页。高并发压测必须随机注入 10%~20% 的中途断流请求，检查<strong>网关是否透传取消信号给推理引擎、引擎是否立刻终止 Decode 并释放 KV Cache</strong>（否则会引发静默显存/算力泄漏）。</p>
        </div>
        <div class="card">
          <h3>避坑 5：长上下文 + 混合流量（短/长混跑）</h3>
          <p>单独跑 2K 正常、单独跑 32K 也正常，但 90% 1K 短请求 + 10% 64K 长请求混跑时，看长 Prefill 会不会把短请求的 ITL P99 拉爆到几秒——专门验证 Chunked Prefill 和调度优先级是否生效。</p>
        </div>
        <div class="card">
          <h3>避坑 6：过载保护、RPM/TPM 限流与长时间烤机</h3>
          <p>压到 150% 负载时，系统应快速返回明确的 <code>429 Too Many Requests</code> 或排队超时，绝不能全员 Hang 死或 OOM 重启 Pod；再做 4~24 小时中等并发稳态烤机，监控显存水位是否随时间单调缓涨。</p>
        </div>
      </div>

      <h2 class="section-h">四、常用开源压测工具 &amp; 可直接运行的压测模板</h2>
      <div class="tbl-wrap">
        <table>
          <thead>
            <tr>
              <th>工具</th>
              <th>适用场景</th>
              <th>亮点</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong><code>vllm bench serve</code></strong></td>
              <td>vLLM / OpenAI 兼容接口标准压测</td>
              <td>官方内置，直接输出 TTFT / TPOT / ITL 的 Mean / Median / P99 及吞吐，支持 ShareGPT / Random 长度分布与 Poisson 到达率</td>
            </tr>
            <tr>
              <td><strong>EvalScope Perf（魔搭）</strong></td>
              <td>国内极常用的 LLM 压测 + 效果评测一体工具</td>
              <td>支持 OpenAI/自定义协议、多并发阶梯扫描自动出报表，对接国内模型方便</td>
            </tr>
            <tr>
              <td><strong>NVIDIA GenAI-Perf / AIPerf</strong></td>
              <td>GPU 集群级精细压测（配 Triton / TRT-LLM）</td>
              <td>可同时采集 GPU 指标与端到端 Goodput 曲线</td>
            </tr>
            <tr>
              <td><strong>Python <code>asyncio + httpx</code> / Locust</strong></td>
              <td>复杂业务场景（多轮 Agent、网关鉴权、断连注入）</td>
              <td>完全可定制，容易塞进 CI/CD 流水线做性能回归门禁</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="code-wrap">
        <button class="copy-btn" data-copy="cmd-vllm">复制</button>
        <pre><code id="cmd-vllm"># 1. vLLM 官方标准压测命令示例（测真实长度分布 + 阶梯到达率）
vllm bench serve \\
  --backend openai-chat \\
  --base-url http://127.0.0.1:8000 \\
  --endpoint /v1/chat/completions \\
  --model Qwen/Qwen2.5-72B-Instruct \\
  --dataset-name random \\
  --random-input-len 2048 \\
  --random-output-len 512 \\
  --num-prompts 200 \\
  --request-rate 8.0 \\
  --percentile-metrics ttft,tpot,itl,e2el \\
  --metric-percentiles 50,95,99</code></pre>
      </div>

      <div class="code-wrap">
        <button class="copy-btn" data-copy="py-sse">复制</button>
        <pre><code id="py-sse"># 2. 极简 40 行 Python 异步 SSE 压测脚本（核心原理：抓首包 TTFT 与逐包 ITL/TPOT）
import asyncio, json, time, statistics, httpx

async def run_one(client: httpx.AsyncClient, url: str, payload: dict):
    t0 = time.perf_counter()
    first_tok_t = None
    tok_times = []
    async with client.stream("POST", url, json=payload, timeout=120) as resp:
        resp.raise_for_status()
        async for line in resp.aiter_lines():
            if not line.startswith("data: "):
                continue
            data = line[6:].strip()
            if data == "[DONE]":
                break
            chunk = json.loads(data)
            delta = (chunk.get("choices") or [{}])[0].get("delta", {})
            # 注意：推理模型需同时统计 reasoning_content 和 content！
            if delta.get("content") or delta.get("reasoning_content") or delta.get("tool_calls"):
                now = time.perf_counter()
                if first_tok_t is None:
                    first_tok_t = now
                tok_times.append(now)
    e2e = time.perf_counter() - t0
    ttft = (first_tok_t - t0) if first_tok_t else e2e
    itls = [tok_times[i] - tok_times[i - 1] for i in range(1, len(tok_times))]
    tpot = (e2e - ttft) / max(len(tok_times) - 1, 1)
    return {"ttft": ttft, "tpot": tpot, "e2e": e2e, "chunks": len(tok_times), "max_itl": max(itls, default=0)}

async def bench(url: str, model: str, conc: int = 10):
    async with httpx.AsyncClient() as client:
        tasks = [run_one(client, url, {
            "model": model, "stream": True, "max_tokens": 256,
            "messages": [{"role": "user", "content": f"[req-{i}] 请简述 KV Cache 原理"}]
        }) for i in range(conc)]
        res = await asyncio.gather(*tasks)
    print("TTFT P50:", round(statistics.median(r["ttft"] for r in res), 3), "s")
    print("TPOT P50:", round(statistics.median(r["tpot"] for r in res) * 1000, 1), "ms")</code></pre>
      </div>
    `;
  },

  /* ==================== 03 · PROTOCOLS & COMPAT ==================== */
  renderProtocol: function () {
    return `
      <section class="hero">
        <div class="kicker">MODULE 03 · LLM PROTOCOLS &amp; COMPATIBILITY</div>
        <h1>大模型主流接口协议与兼容性专项测试</h1>
        <p class="hero-lead">
          模型本身效果再好，只要<strong>SSE 流式断片、Tool Call JSON 拼坏、Thinking 字段丢包、或者网关把 OpenAI 协议翻译给后端时吃掉 System Prompt</strong>，上层所有 Agent 框架（Claude Code / Cursor / LangGraph / Dify）都会直接瘫痪。
        </p>
        <div class="hero-tags">
          <span class="tag info">OpenAI Chat &amp; Responses</span>
          <span class="tag info">Anthropic Messages</span>
          <span class="tag accent">Tool Calling 流式拼接</span>
          <span class="tag warn">Reasoning 字段 &amp; Usage 计费</span>
          <span class="tag ok">MCP &amp; A2A</span>
        </div>
      </section>

      <h2 class="section-h">一、大模型 &amp; Agent 生态 5 大核心协议全景</h2>
      <div class="tbl-wrap">
        <table>
          <thead>
            <tr>
              <th>协议</th>
              <th>定位与典型端点</th>
              <th>协议核心特征</th>
              <th>测试最容易踩的兼容坑</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>OpenAI Chat Completions</strong></td>
              <td>行业最通用事实标准<br><code>POST /v1/chat/completions</code></td>
              <td><code>messages[]</code>（system/developer/user/assistant/tool）+ <code>tools[]</code> + SSE <code>data: {...}</code> + <code>[DONE]</code></td>
              <td>流式 <code>tool_calls</code> 按 <code>index</code> 增量拼接；<code>stream_options.include_usage=true</code> 末尾 usage chunk 丢失</td>
            </tr>
            <tr>
              <td><strong>OpenAI Responses API</strong></td>
              <td>新一代有状态 / Agent 原生协议<br><code>POST /v1/responses</code></td>
              <td>事件类型丰富（<code>response.output_text.delta</code> 等）、原生支持服务端状态、内置工具与推理项</td>
              <td>多事件类型顺序错乱、<code>previous_response_id</code> 状态过期或越权串会话</td>
            </tr>
            <tr>
              <td><strong>Anthropic Messages API</strong></td>
              <td>Claude Code 等头部编码 Agent 标准<br><code>POST /v1/messages</code></td>
              <td>顶层独立 <code>system</code> 字段；内容块 <code>content[]</code>（text / thinking / tool_use / tool_result）；强要求 user/assistant 严格交替</td>
              <td>网关把 OpenAI 转 Anthropic 时未合并连续同 role 消息导致 400；丢掉 <code>thinking.signature</code> 导致多轮推理报错；<code>cache_control</code> 断点不生效</td>
            </tr>
            <tr>
              <td><strong>MCP（Model Context Protocol）</strong></td>
              <td>Agent ↔ 工具/数据源标准协议（JSON-RPC 2.0）</td>
              <td>解耦模型与外部工具：暴露 <code>tools / resources / prompts</code>，支持 stdio 与 Streamable HTTP/SSE 传输</td>
              <td>工具 Schema 描述歧义、长耗时 Tool 心跳/断连恢复、Server 鉴权与权限越界（读变写）</td>
            </tr>
            <tr>
              <td><strong>A2A（Agent2Agent）</strong></td>
              <td>Agent ↔ Agent 跨系统协作协议（JSON-RPC + Agent Card）</td>
              <td>任务生命周期管理（submitted / working / input-required / completed / failed）、长任务异步回调</td>
              <td>幂等 ID 防重复建任务、跨 Agent 凭据透传隔离、异常状态机卡死（这正是你 AI Loop 实战做过的！）</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 class="section-h">二、协议兼容测试 6 大必查雷区（直接拿去当 Checklist）</h2>
      <div class="grid-2">
        <div class="card">
          <h3>雷区 1：SSE 流式输出与非流式等价性</h3>
          <ul>
            <li><strong>帧格式合规</strong>：每帧必须 <code>data: &lt;valid json&gt;\\n\\n</code>，正常结束必须发 <code>data: [DONE]</code>，且最后一帧带准确 <code>finish_reason</code>（<code>stop</code> / <code>length</code> / <code>tool_calls</code> / <code>content_filter</code>）。</li>
            <li><strong>UTF-8 多字节截断</strong>：中文/Emoji 占 3–4 字节，引擎按 byte 切分流式返回时常出现乱码占位符 <code>U+FFFD</code>。</li>
            <li><strong>Usage 计费精准</strong>：开启 <code>include_usage</code> 时，核对流式末尾统计的 <code>prompt_tokens</code> / <code>completion_tokens</code> / <code>cached_tokens</code> 与非流式完全一致（防止少计或重复计费）。</li>
          </ul>
        </div>
        <div class="card">
          <h3>雷区 2：Function Calling / Tool Use（Agent 命门！）</h3>
          <ul>
            <li><strong>流式增量拼接</strong>：第 1 个 chunk 给 <code>id</code> 和 <code>function.name</code>，后续 20 个 chunk 给 <code>function.arguments</code> 字符串片段——拼完必须 <code>json.loads()</code> 100% 合法！</li>
            <li><strong>Parallel Tool Calls（并行工具调用）</strong>：一次返回多个工具调用时，<code>index: 0, 1, 2</code> 不能串台，且每个都有唯一 <code>tool_call_id</code>。</li>
            <li><strong><code>tool_choice</code> 控制</strong>：测 <code>auto</code> / <code>none</code> / <code>required</code> / 指定某个函数名，验证模型是否真的严格服从；验证不存在工具名、必填字段缺失等异常回包。</li>
          </ul>
        </div>
        <div class="card">
          <h3>雷区 3：Reasoning / Thinking 推理模型兼容</h3>
          <ul>
            <li><strong>思考与正文分离</strong>：确认 <code>&lt;think&gt;...&lt;/think&gt;</code> 标签已由服务端正确解析进独立字段 <code>reasoning_content</code>，<strong>不要漏进正式 <code>content</code> 污染下游 JSON 解析</strong>。</li>
            <li><strong>多轮回传规则</strong>：验证下一轮请求带或不带历史 <code>reasoning_content</code>、以及带 <code>tool_calls</code> 时思考链是否符合各家模型模板要求（如 DeepSeek-R1 / Claude Thinking 规则差异极大）。</li>
            <li><strong>预算与截断</strong>：设置 <code>max_tokens</code> 很小时，思考没想完就被 <code>length</code> 截断，确认不卡死且正常返回 <code>finish_reason="length"</code>。</li>
          </ul>
        </div>
        <div class="card">
          <h3>雷区 4：Structured Outputs / JSON Mode</h3>
          <ul>
            <li><strong>复杂 Schema 压测</strong>：测嵌套对象、<code>anyOf</code>、枚举、正则约束、中文字段名、可空类型（<code>null</code>）。</li>
            <li><strong>无限循环退化 Bug</strong>：约束解码（FSM / XGrammar）在边界处极易触发模型无限吐空格、换行符直到撞穿 <code>max_tokens</code>，这是必测负面用例！</li>
            <li><strong>首请求编译延迟</strong>：首次传入新 JSON Schema 会编译语法状态机，验证是否拖慢 TTFT 及缓存是否生效。</li>
          </ul>
        </div>
        <div class="card">
          <h3>雷区 5：网关跨协议转换 &amp; 异常错误码</h3>
          <ul>
            <li><strong>协议翻译无损</strong>：客户端用 OpenAI SDK / Claude Code / LangChain / Cursor 真实接入，逐字段抓包对比网关前后请求，查是否吞掉 <code>system</code>、<code>stop</code> 词、<code>seed</code>、<code>logprobs</code>、<code>extra_body</code>。</li>
            <li><strong>错误码语义规范</strong>：明确区分 <code>400</code>（参数/超窗）、<code>401/403</code>（鉴权）、<code>429</code>（限流，且带 <code>Retry-After</code>）、<code>500/503</code>（后端故障）——绝不能把后端 500 包装成 HTTP 200 + 报错文案！</li>
          </ul>
        </div>
        <div class="card">
          <h3>雷区 6：超窗、多模态与安全审核流拦截</h3>
          <ul>
            <li><strong>上下文临界边界</strong>：刚好等于 <code>max_model_len - 1</code>、刚好等于、超过 1 个 Token 时，确认准确返回超长错误而非静默截断或崩溃。</li>
            <li><strong>内容安全流式拦截</strong>：输出一半命中敏感词时，流是否立刻停止并把 <code>finish_reason</code> 设为 <code>content_filter</code>，绝不把截断了一半的敏感词或残缺 JSON 抛给客户端导致崩溃。</li>
            <li><strong>多模态边界</strong>：超大分辨率图片、损坏 Base64、死链 URL、超多图混排（如 20 张图）下的防 SSRF 安全校验与报错清晰度。</li>
          </ul>
        </div>
      </div>

      <div class="code-wrap">
        <button class="copy-btn" data-copy="py-tool-test">复制</button>
        <pre><code id="py-tool-test"># 面试加分点：Pytest 自动化校验流式 Parallel Tool Calls 拼接完整性的核心断言逻辑
def verify_stream_tool_calls(chunks: list[dict]):
    acc = {}  # index -> {"id": "", "name": "", "arguments": ""}
    finish_reason = None
    for ch in chunks:
        choice = ch["choices"][0]
        if choice.get("finish_reason"):
            finish_reason = choice["finish_reason"]
        for tc in choice.get("delta", {}).get("tool_calls") or []:
            idx = tc["index"]
            slot = acc.setdefault(idx, {"id": "", "name": "", "arguments": ""})
            if tc.get("id"): slot["id"] += tc["id"]
            fn = tc.get("function") or {}
            if fn.get("name"): slot["name"] += fn["name"]
            if fn.get("arguments"): slot["arguments"] += fn["arguments"]

    assert finish_reason == "tool_calls", f"预期 tool_calls，实际 {finish_reason}"
    assert len(acc) >= 1, "未解析出任何工具调用"
    for idx, call in acc.items():
        assert call["id"] and call["name"], f"index={idx} 缺少 id 或工具名"
        parsed = json.loads(call["arguments"])  # 严苛验证：增量拼接后必须 100% 为合法 JSON
        assert isinstance(parsed, dict)</code></pre>
      </div>
    `;
  }
};
