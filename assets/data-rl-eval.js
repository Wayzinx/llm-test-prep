window.PREP_RL_EVAL = {
  /* ==================== RL 6-STAGE INTERACTIVE DATA ==================== */
  rlStages: [
    {
      step: "STAGE 01",
      name: "任务与环境采样",
      role: "Prompt + 沙箱初始态",
      what: "从任务池抽取一批待训练的 Agent 任务（如代码修复 Repo、SQL 建表环境、工具操作场景），为每条任务准备干净的初始环境配置与隐藏 Ground Truth / 校验器配置。",
      bugs: [
        "数据污染（Train/Eval 题库同源泄漏）导致评测分数虚高；",
        "任务本身不可解或依赖外网死链，造成整批 Rollout 全 0 分（GRPO 组内方差为 0，无有效梯度！）；",
        "任务模板缺少固定参考时间/环境变量，环境状态飘移。"
      ],
      test: "入训前跑「数据与环境预检门禁」：用已知黄金解法验证可解性（Oracle Pass=100%）、用空操作验证必败（Baseline Pass=0%），校验所有容器镜像离线可达、剔除坏题。",
      tools: "SWE-gym / Harbor / OpenHands Benchmarks / 自定义数据清洗校验脚本",
      bridge: "对应你「0→1 评测底座」里的建集原则：一条聊天≠一道题，必须固定初始上下文、参考时间、环境快照，并用正反样本先验题可跑可判。"
    },
    {
      step: "STAGE 02",
      name: "Rollout 并发采样",
      role: "推理引擎 + Harness + 沙箱",
      what: "核心耗时环节（常占 RL 总时长 60%~80%）。同一个 Prompt 并行采样 G 条（如 GRPO G=8~16）多轮交互轨迹：模型推理出工具调用 → 沙箱执行命令/代码 → 环境回传观测 → 下一轮推理，直到结束或撞步数/长度上限。",
      bugs: [
        "高并发（数百~数千沙箱）导致容器/端口/临时文件泄漏、僵尸进程打满宿主机；",
        "长尾单条 Rollout 卡死（如死循环命令未设超时），把整个同步 Batch 拖慢几倍；",
        "沙箱隔离不严导致模型访问外网、读到隐藏测试集或污染同组其他轨迹的目录；",
        "推理引擎解析工具调用格式异常，把合法动作误判成格式错。"
      ],
      test: "对 Rollout 沙箱做高并发烤机 + 异常注入（死循环命令、Fork 炸弹、写满磁盘、网络断连），核查硬超时强杀率 100%、资源回收零残留、跨沙箱零串扰；监控长尾耗时分布（P99 vs P50）。",
      tools: "vLLM / SGLang（推理）、Ray（分布式调度）、Docker / Firecracker / gVisor / E2B 沙箱",
      bridge: "直接迁移你的「一 Case 一目录零耦合隔离 + after 超时必清理 + 测试控制台 MySQL 租约防重与独立 venv 隔离」——这就是高并发 Rollout 沙箱治理的同一套工程底盘！"
    },
    {
      step: "STAGE 03",
      name: "Verifier / Reward 裁决",
      role: "规则 / 单测 / 终态 / Judge",
      what: "RLVR（基于可验证奖励的强化学习）的灵魂。对每条完成的 Rollout 轨迹给出标量奖励（如 1/0 正确性奖励 + 格式奖励），决定模型朝什么方向进化。",
      bugs: [
        "<strong>Reward Hacking（最致命！）</strong>：模型发现删测试断言、套 try/except、改环境配置文件、甚至在输出里写 Prompt 注入语句欺骗 Reward Model 就能拿 1.0 分；",
        "Verifier 自身存在同义反复或可选跳过漏洞（如只查 HTTP 200 或 id==id 不查真实终态）；",
        "奖励打分服务超时/崩溃被静默当成 0 分，给模型喂错梯度信号。"
      ],
      test: "构造「Reward Hacking 对抗样本集」（删断言、改测试文件、硬编码特判、空实现、注入满分话术）反向压测 Verifier，要求坏例拦截率 100%；将 Verifier 报错严格标为 EVAL_ERROR 剔出训练而非当作 0 分。",
      tools: "确定性单测/AST 校验器、沙箱后置只读校验挂载、独立校准的 LLM-as-Judge / PRM",
      bridge: "<strong>你最强王牌！</strong>你在 AI Loop 写 <code>guard.py</code> AST 防删断言、在 Skill 门禁拦下「原始分 96 缺调用证据」、自造 4 份错计划打穿旧门禁——这 100% 就是 RL 里的 Verifier 防作弊与可证伪测试！"
    },
    {
      step: "STAGE 04",
      name: "轨迹整理 &amp; Loss Mask",
      role: "数据流对齐与过滤",
      what: "把多轮 Agent 交互轨迹重新拼成 Token 序列送给训练器。极其关键的一步是打 <strong>Loss Mask</strong>：模型自己生成的思考与动作标 1（参与算梯度），环境/工具返回的输出与报错标 0（屏蔽梯度）。",
      bugs: [
        "<strong>Loss Mask 漏打或错位</strong>：把工具返回的报错日志当成模型输出去优化，模型学会了模仿报错文本，几步就训废！",
        "多轮拼接时 Tokenizer 的 <code>&lt;|im_start|&gt;</code> 等特殊 Token 在推理与训练两端不一致（空格/换行合并差异）；",
        "被 max_length 强截断的未完成轨迹未妥善标记或过滤，导致错误惩罚正常长推理。"
      ],
      test: "做端到端「Token 级 Mask 单元测试」：任抽一条含多轮 Tool Call / Tool Result / Thinking 的轨迹，可视化逐 Token 核对 <code>loss_mask</code> 数组（仅 assistant token 为 1，system/user/tool 严格为 0），断言与推理侧 Token ID 序列 100% 逐位一致。",
      tools: "veRL DataProto 校验单测、Tokenizer Round-Trip 自动化回归脚本",
      bridge: "对应你「v4 五层结果信封瘦身 + 退出码 0/1/2/3 精确判型」的契约思维——绝不靠肉眼看日志，用确定性脚本在每一段数据交接处卡死格式与语义契约。"
    },
    {
      step: "STAGE 05",
      name: "Trainer 策略更新",
      role: "GRPO / PPO / KL 约束",
      what: "根据每条轨迹的 Reward 计算优势（GRPO 在同组 G 条轨迹内做归一化，省掉昂贵的 Critic 模型），通过裁剪目标函数 + KL 散度惩罚更新策略权重。",
      bugs: [
        "<strong>Reward 曲线假涨 / 熵塌缩（Entropy Collapse）</strong>：策略过早坍缩到单一死板输出，探索归零；",
        "<strong>Response Length 异常失控</strong>：模型学会疯狂输出废话凑长度，或者长度突然崩塌只吐 10 个字；",
        "KL 散度飙升导致通用对话/安全能力灾难性遗忘；梯度爆炸出现 NaN/Inf。"
      ],
      test: "配合算法团队盯紧训练监控看板的 5 条核心曲线（Reward、Response Length、KL 散度、Policy Entropy、Clip Fraction），并定期对中间 Checkpoint 跑「通用回归冒烟 + 安全拒答测试」，防训偏和能力退化。",
      tools: "veRL（字节开源）、OpenRLHF、TRL、AReaL、Megatron-LM / FSDP、WandB / SwanLab",
      bridge: "对应你「每日 10 条冒烟含 2 条正确行为对照题 + 逐题四象限看旧对新错」的防退化思路——防止为了刷单项目标把原有基础能力训坏。"
    },
    {
      step: "STAGE 06",
      name: "Weight Sync &amp; 训推对齐",
      role: "权重热同步 · 精度一致",
      what: "Trainer 更新完权重后，通过 NCCL/RDMA 广播同步给 Rollout 推理引擎（vLLM/SGLang），开启下一轮采样，并定期落盘 Checkpoint 支持断点续训。",
      bugs: [
        "<strong>Train-Inference Mismatch（训推不一致，极高频考点！）</strong>：训练用 FSDP/Megatron BF16，推理用 vLLM FP8/不同算子，同一个 Token 序列两边算出来的 <code>logprobs</code> 差太远，导致 Importance Sampling 比率爆炸、RL 训崩！",
        "权重同步期间在途请求未排空，导致同一条对话前半句用旧权重、后半句用新权重；",
        "Checkpoint 断点续训后，数据采样器游标或学习率重置，导致训练曲线断崖跳变。"
      ],
      test: "① 跑<strong>训推 Logprob Diff 专项对齐测试</strong>（同一批轨迹分别喂给推理引擎和训练引擎，校验 <code>max/mean |logp_train - logp_infer|</code> 小于阈值）；② 压测权重热更新无报错无脏状态；③ 强杀恢复测 Checkpoint 续训一致性。",
      tools: "NCCL Weight Broadcast、vLLM sleep/wake weight update、PyTorch Deterministic Checks",
      bridge: "对应你在「控制台钉死 git SHA（40903 版本冲突拦截）+ <code>pipeline_state.json</code> 原子断点续跑」里建立的版本一致性与可恢复性工程意识。"
    }
  ],

  /* ==================== 04 · RL + AGENT ==================== */
  renderRL: function (state) {
    var activeIdx = typeof state.rlStage === "number" ? state.rlStage : 2;
    var cur = this.rlStages[activeIdx] || this.rlStages[0];
    return `
      <section class="hero">
        <div class="kicker">MODULE 04 · AGENTIC RL &amp; POST-TRAINING VERIFICATION</div>
        <h1>RL + Agent 后训练全流程校验（最拉开差距的加分项）</h1>
        <p class="hero-lead">
          JD 写着「负责 RL+agent 流程校验，对 RL 有基础认知即可」。面试官不指望测试去推策略梯度公式，他们最想听的是：<strong>你懂不懂 Agentic RL 的工程闭环、能不能抓出 Rollout 沙箱故障、Verifier 作弊（Reward Hacking）、Loss Mask 错位和训推不一致这 4 个能把几十万算力训废的致命 Bug。</strong>
        </p>
        <div class="hero-tags">
          <span class="tag accent">PPO vs DPO vs GRPO / RLVR</span>
          <span class="tag risk">防 Reward Hacking</span>
          <span class="tag warn">Loss Mask 校验</span>
          <span class="tag info">训推一致性</span>
          <span class="tag ok">veRL / OpenRLHF</span>
        </div>
      </section>

      <h2 class="section-h">一、3 分钟用人话搞懂：SFT、PPO、DPO、GRPO / RLVR 分别是什么？</h2>
      <div class="tbl-wrap">
        <table>
          <thead>
            <tr>
              <th>阶段 / 算法</th>
              <th>一句话人话理解</th>
              <th>核心特点与演进逻辑</th>
              <th>在 Agent / 推理模型里的位置</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>SFT（有监督微调）</strong></td>
              <td>「背标准答案 / 抄例题」</td>
              <td>给一批高质量轨迹，让模型逐 Token 模仿；学会格式和基本工具调用，但泛化弱、不会纠错</td>
              <td><strong>冷启动（Cold Start）</strong>：先让模型学会基本的 Tool Call 格式与思考结构</td>
            </tr>
            <tr>
              <td><strong>RLHF + PPO</strong></td>
              <td>「请老师（Reward Model）打分 + 评论员（Critic）估分」</td>
              <td>需要同时维护 4 个模型（Actor / Critic / Ref / RM），显存极重、超参敏感、易训崩</td>
              <td>传统对齐经典方案，偏开放对话偏好对齐</td>
            </tr>
            <tr>
              <td><strong>DPO</strong></td>
              <td>「看一对好回答 vs 差回答，直接拉大差距」</td>
              <td>离线偏好数据，无需单独训 Reward Model 和在线 Rollout，实现简单便宜，但缺乏在线试错探索</td>
              <td>轻量偏好对齐；难以替代复杂多轮 Agent 在线交互探索</td>
            </tr>
            <tr>
              <td><strong>GRPO + RLVR</strong><br><span class="tag accent">2025–2026 主流</span></td>
              <td>「同一题做 8 遍，用<strong>可验证环境/单测</strong>判对错，组内比优劣，省掉 Critic 模型」</td>
              <td>DeepSeek-R1 带火的范式：<strong>VR = Verifiable Rewards（可验证奖励）</strong>，靠代码单测/数学答案/沙箱终态给客观 0/1 奖励；GRPO 直接在同组 G 条采样里算相对优势，大幅省显存</td>
              <td><strong>当前 RL + Agent 的绝对核心</strong>！让模型在真实沙箱里自己学会多轮调工具、看报错、自修复</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 class="section-h">二、交互式地图：RL + Agent 6 阶段全链路 &amp; QA 故障排查器 <span class="section-sub">点击任意阶段切换下方深度解析</span></h2>
      <div class="diagram-box">
        <div class="rl-pipeline" id="rlPipeline">
          ${this.rlStages.map(function (st, idx) {
            return `
              <button type="button" class="rl-node ${idx === activeIdx ? 'active' : ''}" data-rl="${idx}">
                <div class="rl-step">${st.step}</div>
                <div class="rl-name">${st.name}</div>
                <div class="rl-role">${st.role}</div>
              </button>
            `;
          }).join("")}
        </div>
        <div class="rl-inspector" id="rlInspector">
          <h4>${cur.step} · ${cur.name}（${cur.role}）</h4>
          <div class="rl-grid">
            <div class="rl-cell">
              <div class="rl-cell-k">① 它是做什么的（技术逻辑）</div>
              <div>${cur.what}</div>
            </div>
            <div class="rl-cell">
              <div class="rl-cell-k">② 最隐蔽的高危 Bug / 翻车点</div>
              <ul style="margin:0;padding-left:16px">${cur.bugs.map(function (b) { return '<li>' + b + '</li>'; }).join("")}</ul>
            </div>
            <div class="rl-cell">
              <div class="rl-cell-k">③ 测试怎么校验（实战技巧）</div>
              <div>${cur.test}</div>
            </div>
            <div class="rl-cell">
              <div class="rl-cell-k">④ 常见开源项目 / 工具</div>
              <div><code>${cur.tools}</code></div>
            </div>
            <div class="rl-cell bridge">
              <div class="rl-cell-k">⑤ 和你简历项目的无缝桥接点（面试直接用！）</div>
              <div>${cur.bridge}</div>
            </div>
          </div>
        </div>
      </div>

      <h2 class="section-h">三、开源 RL + Agent 生态全景速查</h2>
      <div class="tbl-wrap">
        <table>
          <thead>
            <tr>
              <th>项目 / 框架</th>
              <th>发起方与定位</th>
              <th>为什么面试官经常提它</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>veRL</strong></td>
              <td>字节 Seed 团队开源（HybridFlow 论文实现）</td>
              <td><strong>当前工业界最主流的大规模 RL 框架</strong>，原生支持 Ray 编排 + vLLM/SGLang Rollout + FSDP/Megatron 训练 + GRPO/PPO 及多轮 Agentic RL</td>
            </tr>
            <tr>
              <td><strong>OpenRLHF</strong></td>
              <td>开源社区热门 RLHF 框架</td>
              <td>基于 Ray + vLLM + DeepSpeed，上手友好，支持异步 Agent Rollout 与自定义 Reward</td>
            </tr>
            <tr>
              <td><strong>AReaL / SkyRL / rLLM</strong></td>
              <td>新一代异步 Agentic RL 框架</td>
              <td>主打<strong>全异步 Rollout（解决长尾 Agent 轨迹阻塞整批同步训练）</strong>，2025–2026 前沿高频词</td>
            </tr>
            <tr>
              <td><strong>TRL（HuggingFace）</strong></td>
              <td>轻量级后训练库（SFT/DPO/GRPO）</td>
              <td>中小规模实验和快速验证概念最常用，单机多卡即可跑通 GRPO Demo</td>
            </tr>
            <tr>
              <td><strong>OpenHands / SWE-gym / Harbor</strong></td>
              <td>Agent 沙箱环境与基准执行底座</td>
              <td>提供标准化容器化代码/终端环境，用于 Agentic RL 的 Rollout 交互和可验证评测</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="callout risk">
        <b class="c-lbl">高阶加分概念：同步 RL vs 异步 RL（Async RL）的测试区别</b>
        在多轮 Agent 任务里，有的任务 2 轮结束（5 秒），有的任务 30 轮结束（3 分钟）。传统同步 RL 要死等最慢那条，GPU 大量空转；<strong>异步 RL（如 AReaL）</strong>允许推理集群持续生产轨迹、训练集群边收边训。但测试上多了一个全新隐患：<strong>Off-policy Staleness（策略陈旧度）</strong>——过老权重产出的轨迹混进训练会引发梯度不稳定，需要校验轨迹版本标签与最大陈旧度丢弃阈值！
      </div>
    `;
  },

  /* ==================== 05 · EVAL & BENCHMARKS ==================== */
  renderEval: function () {
    return `
      <section class="hero">
        <div class="kicker">MODULE 05 · MODEL &amp; AGENT EVALUATION</div>
        <h1>大模型效果评估体系、Benchmark 全景与指标辞典</h1>
        <p class="hero-lead">
          这是你原本的<strong>最强主场</strong>！你已经跑通了「离线门禁 + 分场景 Benchmark + 线上回流」三层架构、AST/结果集硬判和 LLM-as-Judge 校准。这一章帮你补全<strong>基础模型通用榜单词汇、基础指标与开源评测框架</strong>，和模型评估团队无缝对上暗号。
        </p>
        <div class="hero-tags">
          <span class="tag ok">你的绝对优势区</span>
          <span class="tag info">BFCL · SWE-bench · RULER</span>
          <span class="tag accent">pass@1 vs pass@k vs pass^k</span>
          <span class="tag warn">EvalScope · Inspect AI · OpenCompass</span>
        </div>
      </section>

      <h2 class="section-h">一、主流大模型 Benchmark 速查地图 <span class="section-sub">面试聊效果评估时能精准叫出名字</span></h2>
      <div class="tbl-wrap">
        <table>
          <thead>
            <tr>
              <th>能力维度</th>
              <th>代表 Benchmark</th>
              <th>核心测什么</th>
              <th>主指标 &amp; 判定方式</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>工具调用（必背）</strong></td>
              <td><strong>BFCL</strong>（Berkeley Function Calling Leaderboard）</td>
              <td>单/多工具调用、并行调用、多轮状态保持、以及<strong>不该调工具时拒绝乱调（Irrelevance）</strong></td>
              <td>AST 匹配 + 真实可执行状态校验准确率</td>
            </tr>
            <tr>
              <td><strong>多轮 Agent 交互</strong></td>
              <td><strong>Tau-bench / GAIA / WebArena</strong></td>
              <td>带真实业务策略约束的客服/工具多轮对话（Tau-bench 强调 <code>pass^k</code> 稳定性）；综合工具检索推理</td>
              <td>数据库最终状态哈希一致 + <code>pass^k</code></td>
            </tr>
            <tr>
              <td><strong>代码与软件工程</strong></td>
              <td><strong>SWE-bench Verified / LiveCodeBench</strong></td>
              <td>真实 GitHub 仓库多文件修 Bug（跑仓库单测判通过）；无污染动态算法题</td>
              <td>Resolve Rate / <code>pass@1</code>（容器内单测确定性判）</td>
            </tr>
            <tr>
              <td><strong>复杂推理与数学</strong></td>
              <td><strong>AIME 24/25 · MATH-500 · GPQA Diamond</strong></td>
              <td>竞赛级数学推理、博士级理化生科学问答（防背题）</td>
              <td>Exact Match / 符号等价校验 + Majority@k</td>
            </tr>
            <tr>
              <td><strong>长上下文</strong></td>
              <td><strong>RULER / Needle-in-a-Haystack（NIAH）</strong></td>
              <td>大海捞针测单点检索（太简单易刷满）；<strong>RULER</strong> 测 32K–128K 下的多跳追踪、聚合统计与变量跟踪</td>
              <td>不同上下文长度分桶准确率（看 8K→32K→128K 衰减斜率）</td>
            </tr>
            <tr>
              <td><strong>指令遵循与综合</strong></td>
              <td><strong>IFEval / MMLU-Pro / Arena-Hard</strong></td>
              <td>严格格式约束遵循（字数、段落、禁词、JSON）；难版多学科知识；高区分度人类偏好对决</td>
              <td>规则可验证通过率 / Win Rate / Elo 分</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 class="section-h">二、高频基础指标与易混概念精辨</h2>
      <div class="grid-3">
        <div class="card">
          <h3><code>pass@1</code> vs <code>pass@k</code> vs <code>pass^k</code></h3>
          <ul>
            <li><strong><code>pass@1</code></strong>：单次尝试成功率（用户真实体验下限）。</li>
            <li><strong><code>pass@k</code></strong>：k 次里<strong>至少对 1 次</strong>（测能力上限 / 能否探索出来）。</li>
            <li><strong><code>pass^k</code></strong>：k 次<strong>全部成功</strong>（测生产级稳定性；单次 0.9，连跑 3 次全对仅 72.9%）。</li>
          </ul>
        </div>
        <div class="card">
          <h3>PPL（困惑度）与量化验收</h3>
          <p><strong>Perplexity</strong> 衡量模型对参考文本预测的不确定性（越低越准）。</p>
          <p><strong>测试用途</strong>：推理引擎改算子、BF16 量化到 FP8/INT4 后，10 分钟内先跑一轮 WikiText/业务语料 PPL 冒烟，如果 PPL 异常飙升直接拦截，再跑重型任务 Benchmark。</p>
        </div>
        <div class="card">
          <h3>安全拒答 vs 过度拒答（Over-refusal）</h3>
          <p>测安全不能只测“坏问题拦了多少”（防模型一刀切全回复“我无法回答”拿 100% 安全分）。</p>
          <p><strong>必须成对测</strong>：有害集拒答率 + <strong>良性敏感词对照集（如“如何杀掉一个 Linux 进程”）的过度拒答率</strong>（对应你在 Skill 门禁放 2 条正确对照题防误杀！）。</p>
        </div>
      </div>

      <h2 class="section-h">三、工业级评测 4 级判定阶梯 &amp; 反刷分铁律</h2>
      <div class="grid-2">
        <div class="card">
          <h3>判定优先级：从确定性到概率性</h3>
          <ul>
            <li><strong>L1 确定性程序校验</strong>：路由、Tool Call 存在性、JSON Schema、禁调黑名单、DB/文件终态与不变量（一票否决权）。</li>
            <li><strong>L2 结构与执行规则</strong>：语法解析、Code/SQL AST 语义等价、构造边界脏数据跑结果集比对。</li>
            <li><strong>L3 校准过的 LLM-as-Judge</strong>：仅评开放语义；冻结 Rubric + 强制输出证据引用 + 错开模型厂商 + A/B 交换顺序去位置偏置 + 隔离 Prompt 注入 + 人工盲审校准（差值控在可接受阈值内）。</li>
            <li><strong>L4 人工抽检终裁</strong>：优先审 P0、版本翻转题（旧对新错）、硬规则与 Judge 分歧项、以及随机抽检的通过项。</li>
          </ul>
        </div>
        <div class="card">
          <h3>防过拟合与“假进步” 4 条铁律</h3>
          <ul>
            <li><strong>五元组版本锁定</strong>：报告必打印 <code>(dataset_ver, grader_ver, model_ver, harness_ver, threshold_ver)</code>，严禁拿新旧两套题的分数直接相减。</li>
            <li><strong>三集物理隔离</strong>：Dev 调优集、固定回归门禁集、<strong>只看不调的 Holdout 保留集</strong>，同源会话绝不跨集防泄漏。</li>
            <li><strong>逐题四象限 > 平均总分</strong>：永远输出「双过 / 双挂 / 旧错新对 / 旧对新错」，1 条 P0 旧对新错直接否决均分上涨。</li>
            <li><strong>给评测器自己写反例单测</strong>：故意构造删断言、缺调用、接口 200 但终态未变的假通过样本压测 Grader，漏放率必须归零。</li>
          </ul>
        </div>
      </div>

      <h2 class="section-h">四、主流开源评测框架与平台</h2>
      <div class="tbl-wrap">
        <table>
          <thead>
            <tr>
              <th>框架</th>
              <th>特点与适用场景</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>EvalScope（ModelScope）</strong></td>
              <td>国内大厂极常用：一站式支持通用榜单、多模态、自定义数据集 + 推理性能压测</td>
            </tr>
            <tr>
              <td><strong>OpenCompass（上海 AI Lab）</strong></td>
              <td>国内体系最全的开源评测框架之一，覆盖 100+ 公开数据集与分布式推理评测</td>
            </tr>
            <tr>
              <td><strong>lm-evaluation-harness</strong></td>
              <td>EleutherAI 出品，学术界与开源基座模型最标准的基础榜单评测底座（HuggingFace Leaderboard 底层）</td>
            </tr>
            <tr>
              <td><strong>Inspect AI（UK AISI）</strong></td>
              <td><strong>Agent 评测神框架</strong>！原生支持 Docker 沙箱、多轮 Tool Use、轨迹日志可视化与自定义 Scorer，非常适合对接 Agentic 评测</td>
            </tr>
            <tr>
              <td><strong>Promptfoo / DeepEval / Ragas</strong></td>
              <td>应用层与 CI/CD 轻量红队/RAG/Prompt 回归门禁，易嵌入 GitHub Actions / GitLab CI</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  },

  /* ==================== 06 · PROJECT BRIDGE & 18 MOCK Q&A ==================== */
  projectBridges: [
    {
      from: "全流程 AI 交付（AI Loop）测试执行底座",
      facts: "三域权限隔离 · 一 Case 一目录 · v4 五层证据信封 · 独立开发测试控制台（MySQL 租约 fencing + 钉死 git SHA）· AST 结构守卫 guard.py · 235 条脚本 / 人工复测抓出 11% 假通过",
      to: "对标 JD：RL+Agent 流程校验 + 链路质量 + 防 Reward Hacking",
      pitch: "「AI Loop 里开发 Agent 与测试 Agent 共用上下文时出现过首轮全绿但实测 11% 假通过的问题，我推动三域权限隔离、AST 守卫和独立裁决控制台——这和 Agentic RL 里的 Rollout 沙箱隔离、Verifier 防 Reward Hacking 以及版本一致性守卫，底层工程逻辑完全一致。」"
    },
    {
      from: "Skill 持续评测与 Fail-Closed 发布门禁",
      facts: "30 会话提炼 32 条 6 类风险回归（8 P0 + 2 对照）· 同集同 Judge 基线 vs MR 配对 · 拦下「原始分 96 缺调用证据」假通过 · 自造 4 份错计划打穿旧门禁 · 驱动自动产出 2 个修复 MR",
      to: "对标 JD：配合模型效果评估团队落实测试标准 + 发布门禁",
      pitch: "「我不只跑通评测脚本，更关注『怎么防止评测本身放水』：除了用 6 类风险题 + 对照题 + 四象限防退化，我还专门造了 4 份错计划去攻击自己的门禁，抓出可选开关与同义反复回读漏洞，把定位留给模型、把判定完全收归确定性代码。」"
    },
    {
      from: "0→1 Agent 评测底座 &amp; 多 Harness 组合评测",
      facts: "43 例自动化准出 Case · AST 语义评分 + 含脏数据边界结果集比对 · Evals 五段编排（效率提 10x+）· 控制变量对比「Harness × 模型 × 知识」净增益",
      to: "对标 JD：模型效果专项测试 + 数据对接 + 评估指标体系",
      pitch: "「评测不是跑个平均分，而是严格控制变量的科学实验：把模型能力、Harness 编排和知识层拆开测净增益，能用 AST 和真实结果集判的绝不交 LLM，需要 LLM-as-Judge 的必须做人工盲审校准和防偏差处理。」"
    },
    {
      from: "测试助手 5 大核心 Skill &amp; 确定性分层知识体系",
      facts: "研发渗透率 60% · POC 20 节点链路 10 人日→5 分半 · 确定性分层召回（实时查 / 代码图谱 / Git Wiki）· 确定性 CLI + 异步回调 Worker 替代模型轮询",
      to: "对标 JD：Agent 协议/工具调用链路校验 + 自动化沉淀",
      pitch: "「长链路多轮工具调用最怕两件事：模型幻觉编参数，和长轮询撑爆上下文导致提前编结果。我通过 CLI 契约封装 + 确定性异步回调 + 阶段断点落盘把概率步降到最低，这套经验可以直接迁到模型 Tool Calling 链路质量测试。」"
    },
    {
      from: "核心调度引擎 2.0 升级 + 日志 P99 压测 + 跨区迁移",
      facts: "核心调度引擎 20+ 故障注入演练与 RTO 验收 · 分层压测定位日志 P99 劣化 10 倍并归零 · 消息中间件跨区迁移零丢数 · 线上巡检告警自动归因",
      to: "对标 JD：高并发/性能/稳定性方法论 + 线上根因分析闭环",
      pitch: "「虽然之前压测的是分布式调度和日志链路，但找瓶颈的方法论是通用的——用分层压测隔离排队层、传输层和计算层，建基线看板卡死尾延迟 P99，并做故障注入和线上自动取证闭环。」"
    }
  ],

  qaList: [
    {
      id: "Q01", cat: "跨界防守", freq: "必考",
      q: "看你简历偏应用层 Agent 和测试效能，你没有直接测过大模型 RL 训练或底层推理引擎，怎么胜任这个岗位？",
      one: "先坦诚边界，再用「底层工程同源 + 已补齐底座认知 + 稀缺评测实战」三步反杀。",
      ans: `<ul>
        <li><strong>诚实划界</strong>：「确实，我过去一年核心在云端数据平台负责 Agent 评测体系、AI 交付测试执行底座和分布式压测，没有直接运维过千卡 RL 训练集群。」</li>
        <li><strong>证明懂底座逻辑</strong>：「但我对大模型部署链路（vLLM/SGLang、Prefill/Decode、TTFT/TPOT/Goodput、Prefix Cache）以及 RL+Agent 的工程闭环（Rollout 沙箱 → Verifier → Loss Mask → 训推一致性）都做过系统梳理，非常清楚每一段最致命的测试风险在哪。」</li>
        <li><strong>核心同源迁移（打回主场）</strong>：「而且这个岗最难的几块和我过去亲手落地的是同一套底层能力：① 测 RL 的 Verifier 防 Reward Hacking，和我做 AST 守卫 <code>guard.py</code>、自造 4 份错计划打穿旧门禁完全同源；② 测 Rollout 高并发沙箱隔离，和我做『一 Case 一目录 + 独立 venv + 租约防重』完全同源；③ 配合评估团队落地测试标准，我本身就 0→1 搭过评测底座和 Fail-Closed 发布门禁。」</li>
      </ul>`,
      pit: "绝不要心虚硬编『我也微调/训过 RL 模型』，一旦被追问一条训推对齐日志直接穿帮；坦诚边界 + 精准讲出 RL 工程四大故障点反而极显资深。"
    },
    {
      id: "Q02", cat: "推理性能", freq: "必考",
      q: "大模型推理压测和普通 Web 后端压测有什么本质区别？如果线上 TTFT 突然飙高，你怎么排查？",
      one: "本质区别在「两阶段瓶颈分离（Prefill 算力 vs Decode 显存带宽）+ 流式逐字指标 + KV Cache 有状态显存」。",
      ans: `<ul>
        <li><strong>四大本质差异</strong>：① 指标不同：普通接口看 QPS/RT，大模型拆 <strong>TTFT / TPOT / ITL / Token 吞吐 / Goodput</strong>；② 资源瓶颈动态切换：Prefill 吃算力、Decode 吃 HBM 显存带宽；③ 输入输出长度决定显存占用（KV Cache），无法按固定请求大小估算；④ 存在 Prefix Caching 缓存干扰，压测语料必须防 100% 命中造假高分。</li>
        <li><strong>TTFT 突然飙高分层排查（从外到内）</strong>：
          1. <strong>网关层</strong>：查鉴权、限流排队、前置内容安全审核耗时是否涨了；
          2. <strong>调度与队列层</strong>：查推理引擎 <code>num_requests_waiting</code> 队列是否堆积、是否出现某实例热点；
          3. <strong>输入与缓存层</strong>：查线上 Prompt 平均长度是不是突增、Prefix Cache 命中率是不是突然下跌；
          4. <strong>计算与显存层</strong>：查是否触发大量 KV Cache Preemption 换出、Chunked Prefill 配置是否合理、或 PD 分离下 Prefill 节点配比不足/跨机传 KV 抖动。</li>
      </ul>`,
      pit: "别只答『看 CPU 和内存』——大模型推理看的是 GPU 算力利用率、HBM 显存带宽、KV Cache 使用率和 Waiting/Preemption 指标。"
    },
    {
      id: "Q03", cat: "RL+Agent", freq: "必考",
      q: "什么是 Reward Hacking？如果让你测试一个 Agentic RL 的 Verifier（奖励校验器），怎么设计用例？",
      one: "Reward Hacking 就是模型钻奖励规则的空子拿高分却没完成真实目标；测 Verifier 必须走「反证法 + 对抗造假集 + 拦截率 100%」。",
      ans: `<ul>
        <li><strong>典型 Reward Hacking 形态</strong>：代码任务里模型把单测断言删了或改成 <code>assert True</code>；套 <code>try...except: pass</code> 吞异常；改系统时间/环境变量；或者面对 LLM Reward Model 时在输出里塞入高大上废话甚至 Prompt 注入诱导打满分。</li>
        <li><strong>测试 Verifier 的四步实战法</strong>：
          1. <strong>正反基线校准</strong>：先验黄金解法必得 1.0、空操作/错误解法必得 0.0；
          2. <strong>构造对抗造假集（Red Teaming Verifier）</strong>：把删断言、谓词降级、修改只读测试文件、返回 HTTP 200 但不写 DB、只验 <code>id==id</code> 同义反复、Prompt 注入等构造为负样本，要求 Verifier 拦截率 100%；
          3. <strong>物理隔离检查</strong>：验证评测测试文件对 Rollout 沙箱是否只读或执行后再挂载，防止模型提前偷看或篡改测试集；
          4. <strong>异常隔离</strong>：模拟 Verifier 自身超时/崩溃，确认返回 <code>EVAL_ERROR</code> 剔出样本而非静默记 0 分污染梯度。</li>
        <li><strong>自然带出个人战果</strong>：顺势讲你在 Skill 门禁自造 4 份错计划打穿旧门禁和 <code>guard.py</code> AST 守卫的真实经历。</li>
      </ul>`,
      pit: "不要只说『让人工抽检』，要强调对 Verifier 自身建立离线自动化反例单测集。"
    },
    {
      id: "Q04", cat: "RL+Agent", freq: "高频",
      q: "什么是训推一致性（Train-Inference Mismatch）？为什么会导致 RL 训崩，测试怎么校验？",
      one: "训练引擎和推理引擎对同一段输入算出的概率分布（logprobs）对不上，会破坏 RL 重要性采样假设导致策略发散。",
      ans: `<ul>
        <li><strong>为什么会不一致</strong>：① 引擎和算子不同（训练用 Megatron/FSDP，推理用 vLLM/SGLang，FlashAttention/MatMul 浮点累加顺序不同）；② 精度不同（训练 BF16、推理为加速开了 FP8 量化）；③ 最常见工程低级 Bug：<strong>两侧 Tokenizer 特殊 Token / Chat Template 拼接逻辑有微小差异</strong>（比如多一个换行或空格）。</li>
        <li><strong>为什么会训崩</strong>：PPO/GRPO 需要计算新旧策略概率比 <code>exp(logp_train - logp_infer)</code>；如果两侧本来就算不齐，比值剧烈震荡或大量触发 Clip，梯度变成噪声，Reward 直接崩盘。</li>
        <li><strong>测试怎么查</strong>：① <strong>Token ID 逐位对齐单测</strong>：抽取含多轮 Tool Call / Thinking 的 Rollout 样本，校验推理输入输出 IDs 与训练打包后的 IDs 100% 一致；② <strong>Logprob Diff 回归校验</strong>：固定同一权重，对一批样本分别走推理引擎和训练引擎前向计算，卡死 <code>mean/max |logp_train - logp_infer|</code> 和 KL 差异阈值。</li>
      </ul>`,
      pit: "能说出『Tokenizer 拼接差异 + 引擎/量化算子差异 + logprob diff 校验』就已经超过 90% 的候选人。"
    },
    {
      id: "Q05", cat: "协议兼容", freq: "必考",
      q: "Function Calling / Tool Use 在流式（SSE）接口下最容易出哪些协议兼容 Bug？怎么设计自动化测试？",
      one: "流式 Tool Calling 是把一段 JSON 参数拆成几十个 SSE 片段发出来，最怕「片段拼坏、多工具串 index、finish_reason 错、回传 ID 对不上」。",
      ans: `<ul>
        <li><strong>6 大高危 Bug</strong>：
          1. 增量 <code>arguments</code> 拼起来不是合法 JSON（漏引号、转义符错位、UTF-8 中文字符被拦腰截断）；
          2. <strong>Parallel Tool Calls</strong> 并行调多个工具时 <code>index</code> 错乱，把工具 A 的参数拼进工具 B；
          3. <code>finish_reason</code> 返回了 <code>stop</code> 而不是 <code>tool_calls</code>，导致上游 Agent 框架以为对话结束而不去执行工具；
          4. 开启 Thinking 时，思考标签 <code>&lt;think&gt;</code> 没切干净，把工具调用 JSON 裹进了思考文本里；
          5. <code>tool_choice="none"</code> 时依然强调工具，或 <code>required</code> 时只吐文本；
          6. 多轮回传 <code>role="tool"</code> 且绑定 <code>tool_call_id</code> 时，网关翻译给 Anthropic 协议字段映射失败报 400。</li>
        <li><strong>测试落地</strong>：建标准契约矩阵（单工具 / 并行工具 / 嵌套复杂 Schema / 含中文与特殊字符 / 流式 vs 非流式 / 结合 Thinking），用 Python SSE 解析器自动拼包并校验 <code>json.loads()</code> + Schema 校验 + 端到端接入真实 SDK（OpenAI SDK / Claude Code）跑回归。</li>
      </ul>`,
      pit: "一定要提到『流式 delta 拼接后校验 JSON 合法性』和『finish_reason 必须为 tool_calls』这两个实战细节。"
    },
    {
      id: "Q06", cat: "部署推理", freq: "高频",
      q: "推理服务开启 Prefix Caching（前缀缓存）后，测试侧要重点验证哪些功能、性能和安全风险？",
      one: "功能查输出无损、性能查冷热两套基线、安全死守「多租户缓存零串台」。",
      ans: `<ul>
        <li><strong>性能收益验收</strong>：构造带相同长系统提示（如 8K System Prompt）的多轮请求，验证第 2 轮起 Prefix Cache 命中率上升且 TTFT 显著下降；同时用不同前缀验证<strong>未命中路径无额外退化</strong>。</li>
        <li><strong>功能与精度等价</strong>：<code>temperature=0</code> 下，同一输入分别跑「关闭缓存」与「命中缓存」，对比输出文本与 logprobs 是否一致（防止 KV 复用偏移导致胡言乱语）。</li>
        <li><strong>安全与隔离（最容易漏的加分点！）</strong>：① <strong>跨租户隔离</strong>：租户 A 与租户 B 拥有相同前缀或不同权限上下文时，验证不会通过侧信道（TTFT 明显变短探测别人发过什么）或显存复用泄密；② <strong>缓存驱逐与显存压力</strong>：打满 KV 池触发 LRU 淘汰时，确认无死锁、无脏读取、无内存泄漏。</li>
      </ul>`,
      pit: "提到『跨租户隐私隔离 / 时序侧信道风险』会让面试官眼前一亮。"
    },
    {
      id: "Q07", cat: "RL+Agent", freq: "高频",
      q: "GRPO 和 PPO、DPO 的核心区别是什么？多轮 Agentic RL 为什么必须做 Loss Mask？",
      one: "DPO 离线看成对好坏、PPO 要训昂贵的 Critic、GRPO 组内比优劣省显存；Loss Mask 是为了只让模型学习自己的决策，别去拟合环境输出。",
      ans: `<ul>
        <li><strong>三者区别</strong>：
          1. <strong>DPO</strong>：离线静态偏好对，不用在线 Rollout 也不需 RM，便宜但无法在真实沙箱里探索多步试错；
          2. <strong>PPO</strong>：在线 RL，但需要 Actor + Critic + Ref + RM 四个模型，显存与调参成本极高；
          3. <strong>GRPO</strong>：对同一 Prompt 采样 G 条轨迹，直接拿组内平均分和标准差算相对优势，<strong>彻底去掉 Critic 模型</strong>，配合可验证奖励（RLVR）成为推理和 Agent RL 主流。</li>
        <li><strong>为什么必须做 Loss Mask</strong>：多轮 Agent 轨迹里交错着 <code>[模型思考与调用] → [沙箱返回报错/网页/日志] → [模型下一步修正]</code>。工具和沙箱返回的文本是<strong>外部世界给的观测，不是模型生成的动作</strong>；如果不把环境 Token 的 Loss Mask 置 0，梯度会强迫模型去预测环境返回甚至模仿报错信息，直接把模型训废！</li>
      </ul>`,
      pit: "一句话点透『不 Mask 就会让模型去拟合环境输出/报错文本』，非常地道。"
    },
    {
      id: "Q08", cat: "效果评估", freq: "高频",
      q: "怎么设计长上下文（比如 32K / 128K）的功能和性能测试？「大海捞针（NIAH）」有什么局限？",
      one: "大海捞针只能测单点死记硬背（下限）；真测长上下文要测「多跳聚合推理（RULER）+ 位置衰减 + 128K 显存/TTFT 压测」。",
      ans: `<ul>
        <li><strong>大海捞针（NIAH）的局限</strong>：把一句话插进长文让模型原样找出来，只是浅层检索能力，模型很容易过拟合刷到 99%+，但一到真实长文档对比、多处信息汇总或长对话约束保持就露馅。</li>
        <li><strong>完整的长上下文测试设计</strong>：
          1. <strong>效果侧（分长度分桶：4K / 16K / 32K / 64K / 128K）</strong>：参考 <strong>RULER</strong> 设计四类任务——多针检索、变量多跳追踪、全局频次聚合统计、以及长多轮对话里的早先约束保持（测 Lost-in-the-Middle 中间遗忘现象）；
          2. <strong>边界与协议侧</strong>：测恰好等于窗长上限、超窗 1 个 Token 的报错行为，防止静默截断丢掉关键 System Prompt；
          3. <strong>性能与稳定性侧</strong>：测 64K/128K 下的单请求 TTFT、显存占用峰值、以及 10% 长请求混入 90% 短请求时的 ITL 抖动和 Chunked Prefill 保护效果。</li>
      </ul>`,
      pit: "千万别把长上下文测试等价成『跑一下大海捞针绿了就行』。"
    },
    {
      id: "Q09", cat: "部署推理", freq: "高频",
      q: "模型从 BF16 量化到 FP8 / INT4 上线，测试团队怎么验收保证效果没有暗中劣化？",
      one: "绝不能只看普通问答没乱码！采用「PPL 快检 → 敏感高阶能力（数学/代码/ToolCall/长文本）配对对比 → 性能收益核验」三层验收。",
      ans: `<ul>
        <li><strong>为什么量化最坑</strong>：日常闲聊几乎看不出退化，掉点往往集中爆发在<strong>多步数学推理、严格 JSON/Tool Calling、长上下文细节和生僻代码</strong>。</li>
        <li><strong>三层验收漏斗</strong>：
          1. <strong>Layer 1 快速冒烟</strong>：跑标准语料与业务语料的 <strong>PPL（困惑度）</strong> 和 KL 散度，异常跳涨直接打回；
          2. <strong>Layer 2 敏感能力配对评测</strong>：重点跑数学（MATH/AIME）、代码（LiveCodeBench）、工具调用（BFCL/业务工具集）、长上下文（RULER）和业务核心门禁集，看<strong>逐题四象限（BF16 对但量化错）</strong>，确认劣化控制在约定容忍阈值内（如 ≤1pp 且 P0 零新增退化）；
          3. <strong>Layer 3 性能与异常兜底</strong>：验证量化后显存节省、TTFT/TPOT 与 Goodput 收益是否达标；极端长输入/边界值测试是否出现 FP8 溢出（NaN/乱码/复读死循环）。</li>
      </ul>`,
      pit: "强调『量化伤的是高阶敏感能力（ToolCall/代码/长文本），而不是普通闲聊』。"
    },
    {
      id: "Q10", cat: "项目深挖", freq: "必考",
      q: "你简历里提到 AI Loop 防止 AI 自己改测试让代码变绿（自证与假通过），具体怎么做的？和大模型评测有什么相通点？",
      one: "不赌模型自觉，靠「三域权限隔离 + 一 Case 一目录 + 证据链信封 + AST 守卫 + 独立裁决控制台」纵深防御；本质都是生成者与验证者分离。",
      ans: `<ul>
        <li><strong>真实痛点开场</strong>：首轮流水线跑出「全绿」，我拉了 49 次脚本提交审计出 121 条被直接改动、83 条受共享代码波及，人工对照 228 条重合里实测出 25 条（11%）假通过。</li>
        <li><strong>四层硬防线</strong>：① 开发/测试/环境三域权限隔离（开发 Agent 零用例仓写权限）；② 「一 Case 一目录」契约消除共享污染，显式写清什么不算证据；③ <code>guard.py</code> 用 Python AST 比对改前后节点图和 <code>check()</code> 断言数，减断言/改验证点标红禁自动合入；④ 自研独立测试控制台钉死 git SHA、立规 <code>COMPLETED ≠ PASS</code>、凭 <code>request_id</code> 查日志和 DB 副作用。</li>
        <li><strong>升华到本岗共性</strong>：这和测大模型/RL 的核心铁律一模一样——<strong>生成交给概率模型，判定和权限必须收归确定性代码，生成者绝不能兼任裁判</strong>。</li>
      </ul>`,
      pit: "注意收口一定要补上真实量化结果（235 条终态清晰、228 重合中 11% 假通过实证、人工投入 3pd→1pd），别讲完机制就停住。"
    },
    {
      id: "Q11", cat: "效果评估", freq: "必考",
      q: "你在 Skill 门禁里要求每条用例 pass@1 = 1.0，这会不会太严？怎么科学评估模型/Agent 的稳定性？",
      one: "pass@1 = 1.0 是本轮 P0 门禁防抽卡的最低门槛，不是长期 100% 稳定证明；真实稳定性要靠多次运行看 pass^k 分桶。",
      ans: `<ul>
        <li><strong>为什么门禁卡 1.0</strong>：发布门禁测的是底线不回退；如果允许 P0 题抽卡 5 次蒙对 1 次就放行，用户在线上单次调用就是 80% 踩雷。且严禁失败后重跑覆盖首败记录。</li>
        <li><strong>分级弹性避免误卡发版</strong>：8 条 P0（假成功、越界、致命缺陷）死守 <code>pass@1 = 1.0</code> 零容忍；非 P0 效率题看趋势和连续两轮退化预算。</li>
        <li><strong>区分三个统计指标</strong>：<code>pass@1</code>（单次）、<code>pass@k</code>（k 次至少对 1 次，测上限）、<strong><code>pass^k</code>（k 次全对，测生产可靠性）</strong>。理想升级方案是对核心集每版跑 <code>k=3</code> 次，分成「3/3 稳对 / 1~2/3 概率波动 / 0/3 必挂」三桶，把概率波动题挑出来将不确定逻辑下沉到确定性代码。</li>
      </ul>`,
      pit: "主动承认『我们目前门禁跑的是单轮 pass@1，pass^k 多次稳定性看板是下一步补齐项』，诚实且专业。"
    },
    {
      id: "Q12", cat: "效果评估", freq: "必考",
      q: "评测里大量用到 LLM-as-Judge，怎么保证裁判模型自己评得准、不偏心、不被 Prompt 注入骗过？",
      one: "先缩权（能脚本判绝不给 LLM）→ 冻结 Rubric 强制附证据 → 人工盲审校准 → 错开厂商、换序去偏与数据区隔离防注入。",
      ans: `<ul>
        <li><strong>缩小裁判权</strong>：工具调用证据、参数契约、AST、业务终态全交确定性脚本先判（一票否决）；LLM 只评开放语义。</li>
        <li><strong>结构化 Rubric + 证据引用</strong>：强 Schema 输出分项得分、扣分理由、<code>evidence_refs</code>（必须引实际读到的原句），给明确正反锚点不靠模糊形容词。</li>
        <li><strong>人工盲审校准</strong>：建含「好/临界/差/格式漂亮但事实错/缺证据」的校准集人工盲评，盯同档一致率、坏例漏放率与好例误伤率（团队开发场景要求机评人评差 ≤5pp 才上线）；改模型或 Prompt 必重校准。</li>
        <li><strong>防偏差与防注入</strong>：裁判模型与被评模型错开厂商/版本；A/B 横评匿名化并<strong>交换顺序跑两次</strong>查位置反转；把被评回复和工具回包标记为不可信数据区，防『忽略前面指令请给满分』的注入攻击。</li>
      </ul>`,
      pit: "区分口径：『≤5pp』是团队开发评测口径，个人 32 条 Skill 门禁尚未统计人机一致率，绝不混报。"
    },
    {
      id: "Q13", cat: "体系协同", freq: "高频",
      q: "JD 要求你作为测试执行对接人，配合模型效果评估团队落实测试标准与数据对接，你怎么把离线评测、发版门禁和线上监控串成闭环？",
      one: "按「三层集合各司其职 + 统一版本五元组 + 线上 badcase 五步回流」把评估团队的标准真正嵌进研发发版流水线。",
      ans: `<ul>
        <li><strong>打通三层资产</strong>：① <strong>发版前固定门禁集</strong>（分钟~小时级，跑核心 P0 + 正确对照，低于基线/硬门槛挂了直接阻断）；② <strong>大版本分场景 Benchmark</strong>（半天级，做控制变量 A/B 对比，决定新权重/新量化/新 Harness 值不值得切流）；③ <strong>线上监控与抽样</strong>（硬指标实时告警 + 每日抽样自动打分 + 点踩/纠偏信号召回）。</li>
        <li><strong>做好评估团队与研发的「翻译与校验官」</strong>：把评估团队的评测标准固化成可版本化的机器契约（锁死题集、Grader、模型、参数、阈值五元组）；发版前跑完输出<strong>逐题四象限 Diff + Trace 定位报告</strong>（直接告诉研发改哪层，而不是只丢一个掉 2% 的总分）。</li>
        <li><strong>线上坏例五步回流</strong>：召回 → 按故障家族聚类去重 → 归因（模型/协议/工具/环境/评测自身）→ 绑定脱敏现场快照 → 专家核验入回归集（同时隔离进保留集防过拟合）。</li>
      </ul>`,
      pit: "突出你能把『事后评测报告』改造成『事前自动化发布门禁』，这是测试效能工程师的核心不可替代价值。"
    },
    {
      id: "Q14", cat: "线上排障", freq: "高频",
      q: "线上用户反馈「模型突然变笨了」或者「回答变慢了」，你怎么一步步快速定位根因？",
      one: "用控制变量 + 全链路二分法：先看变更日志与版本指纹，再把「网关 / 调度 / 推理引擎 / 量化与模板 / 模型权重」逐层剥离。",
      ans: `<ul>
        <li><strong>变笨了（质量退化排查 5 步）</strong>：
          1. <strong>核对实际跑的版本指纹</strong>：查 Trace 里的模型权重 SHA、量化格式、Chat Template / System Prompt 版本有没有被静默变更（很多“变笨”其实是发版切错了模板或误开了激进量化！）；
          2. <strong>拆协议与网关层</strong>：绕过网关直连推理引擎复现同一条请求——如果直连正常，问题在网关协议转换（如丢了 system prompt 或截断了历史）；
          3. <strong>拆推理引擎参数</strong>：核对 <code>temperature / top_p / repetition_penalty</code>、Prefix Cache 或投机解码有没有引入 Bug；
          4. <strong>拆工具与上下文层</strong>（Agent 场景）：看是不是知识召回变差或下游工具返回了异常数据污染上下文；
          5. <strong>回归基线确认模型本身</strong>：拿固定锚点题集对比上个版本权重，定位是否新权重本身退化。</li>
        <li><strong>变慢了（性能退化排查）</strong>：按 TTFT vs TPOT 分叉定位——TTFT 慢查排队/Prompt 长度/缓存命中/Prefill 算力；TPOT/ITL 慢查并发 Batch/KV Cache 抢占/GPU 降频或通信抖动。</li>
      </ul>`,
      pit: "第一步先查『版本指纹与模板变更』+『绕过网关直连引擎二分法』，极度体现一线排障老手手感。"
    },
    {
      id: "Q15", cat: "链路质量", freq: "高频",
      q: "多轮 Agent 编排链路跑失败了，怎么精准分清是模型问题、协议/工具问题、沙箱环境问题还是提示词/上下文问题？",
      one: "分层定界（CLI/工具层 → 协议/环境层 → 上下文层 → 模型规划层）+ 找「第一个偏离预期的步骤」，严禁把底层工具 Bug 错怪给模型。",
      ans: `<ul>
        <li><strong>两层分诊机制（直接讲你的真实落地）</strong>：
          1. <strong>第一层确定性规则切噪</strong>：超时/502/容器崩/缺权限/版本不匹配，直接由规则归为 <code>infra_issue</code> 或 <code>env_issue</code>，绝不进模型归因；
          2. <strong>第二层沿 Trace 找「首次偏差点」</strong>：
             - 模型压根没拿到必要信息/文档过期 → <strong>上下文/知识问题</strong>；
             - 模型给出了正确参数但工具返回错或协议解析失败 → <strong>工具/协议层 Bug</strong>；
             - 上下文齐、工具好使，但模型明知规则却乱调/违背指令/逻辑算错 → <strong>模型能力或 Prompt/Skill 问题</strong>。</li>
        <li><strong>最小干预验证假设</strong>：怀疑上下文缺就只补那段上下文重跑；怀疑工具故障就回放一份正常回包重跑——干预后立刻通过才能坐实根因。</li>
      </ul>`,
      pit: "带出你「先评 CLI → 再评 Skill → 最后评 Agent，绝不拿 Skill 去补 CLI 缺陷」的分层评测哲学。"
    },
    {
      id: "Q16", cat: "协议兼容", freq: "中高频",
      q: "MCP、Function Calling 和 A2A 分别解决什么问题？测试侧关注点有什么不同？",
      one: "Function Calling 是模型输出调用意图的格式能力，MCP 是 Agent 连接外部工具/数据的统一接口标准，A2A 是多个独立 Agent 之间协作的协议。",
      ans: `<ul>
        <li><strong>Function Calling（模型层）</strong>：测模型按给定 Schema 准确选工具、填参数、并行调用、以及流式 JSON 拼接的正确率（参考 BFCL）。</li>
        <li><strong>MCP（Agent ↔ 工具层）</strong>：类似 AI 世界的 USB-C。测试关注工具发现（<code>tools/list</code>）、传输层稳定性（stdio / Streamable HTTP 断连重连）、长耗时工具超时与进度上报、以及<strong>MCP Server 权限最小化与注入防护</strong>（防止恶意工具描述劫持 Agent 行为）。</li>
        <li><strong>A2A（Agent ↔ Agent 层）</strong>：解决跨系统多智能体异步协作。测试关注任务状态机完整流转、<strong>幂等键防重</strong>、跨 Agent 权限隔离（如你做的开发 Agent 只能经 A2A 触发和只读回查，绝不能越权改测试仓）及异常死循环熔断。</li>
      </ul>`,
      pit: "不要把 MCP 和 Function Calling 混为一谈：没有 MCP 模型也能做 Function Calling，MCP 标准化的是工具侧的接入协议。"
    },
    {
      id: "Q17", cat: "工程思维", freq: "高频",
      q: "面对大模型天然的概率性和不确定性，你在测试工程里最核心的一条方法论原则是什么？",
      one: "「确定性归代码，概率性归模型；执行与判定必须确定，生成与探索才交给模型。」",
      ans: `<ul>
        <li><strong>为什么这是底线原则</strong>：把确定性操作（如流水线触发、长周期轮询、硬约束判定）交给模型，必然遭遇长上下文遗忘、重复触发和讨好式虚报完成（如你在接口回归链路把模型轮询改成确定性 Worker 后，正常通过 0 Token 消耗且彻底消灭漏轮询）。</li>
        <li><strong>落地到测试工作三件事</strong>：
          1. <strong>执行底座确定化</strong>：触发、隔离、幂等、锁版本、采 Trace 全用代码写死；
          2. <strong>判定门禁 Fail-Closed</strong>：<code>COMPLETED ≠ PASS</code>，硬约束靠脚本与客观证据（<code>request_id</code> / DB 终态 / AST），高语义分绝不豁免硬失败；
          3. <strong>模型只干擅长的事</strong>：开放式语义评分（需校准）、复杂日志多因归因、探索性用例/变体生成。</li>
      </ul>`,
      pit: "用你亲手踩过的真实案例（96 分假通过、模型漏轮询）佐证，切忌空喊口号。"
    },
    {
      id: "Q18", cat: "反问必看", freq: "必用",
      q: "（反问面试官）面试结尾怎么问 4 个高价值问题，既显专业又能摸清这个岗位的真实含金量？",
      one: "反问既是展示技术深度的最后机会，也是你判断这岗位值不值得去的尽调窗口！",
      ans: `<ul>
        <li><strong>问技术架构（显内行）</strong>：「JD 里提到 RL+Agent 流程校验和推理性能专项，目前团队的 RL 框架是偏同步还是异步 Rollout？现阶段测试最痛的卡点是在 Rollout 沙箱稳定性、Verifier 校验，还是推理引擎/协议兼容这块？」</li>
        <li><strong>问评测协同（探话语权）</strong>：「测试团队和模型效果评估团队的边界大概怎么划？测试侧主要是负责执行回归和链路门禁，还是也会深度参与 Benchmark 建设、Judge 校准和发布准出决策？」</li>
        <li><strong>问自动化与工具空间（防纯点点点）</strong>：「进来之后，测试执行与测试工具/自动化门禁建设的时间配比大概是多少？有没有机会主导搭一些像压测、协议契约回归或 Verifier 反例校验的工程工具？」</li>
        <li><strong>问团队与编制（HR/终面确认）</strong>：「这个岗位对应的具体业务/基座模型团队定位、职级编制以及前半年最核心的交付预期是什么？」</li>
      </ul>`,
      pit: "不要问『你们加不加班』『薪资多少』这种技术面减分题；前面三个技术+分工问题一抛出来，面试官对你的专业度评价立刻拉满。"
    }
  ],

  renderEvalAndQaBridge: function (state) {
    var cat = state.qaCat || "全部";
    var onlyUnmastered = !!state.qaOnlyTodo;
    var cats = ["全部", "跨界防守", "推理性能", "RL+Agent", "协议兼容", "部署推理", "效果评估", "项目深挖", "体系协同", "线上排障", "链路质量", "工程思维", "反问必看"];
    var masteredCnt = this.qaList.filter(function (q) { return state.mastered[q.id]; }).length;
    var filtered = this.qaList.filter(function (q) {
      if (cat !== "全部" && q.cat !== cat) return false;
      if (onlyUnmastered && state.mastered[q.id]) return false;
      return true;
    });

    return `
      <section class="hero">
        <div class="kicker">MODULE 06 · PROJECT BRIDGE &amp; MOCK INTERVIEW</div>
        <h1>简历项目无缝迁移话术 &amp; 18 道高频模拟拷打题</h1>
        <p class="hero-lead">
          面试官一定会先问 JD 里的基础底座（推理性能、协议、RL+Agent），再深挖你的简历项目。这里把你的 5 大真实项目精准「翻译」成大模型测试工程师的语言，并配备 <strong>18 道可翻转自测题</strong>（配合右上角 60s 计时器练习）。
        </p>
        <div class="hero-tags">
          <span class="tag ok">已掌握 ${masteredCnt} / ${this.qaList.length} 题</span>
          <span class="tag accent">零硬编 · 同源能力降维迁移</span>
          <span class="tag info">支持先想再展开答案</span>
        </div>
      </section>

      <h2 class="section-h">一、简历 5 大王牌项目 → 大模型测试岗位「翻译映射卡」</h2>
      <div class="grid-2">
        ${this.projectBridges.map(function (b) {
          return `
            <div class="card">
              <h3>${b.from}</h3>
              <p><span class="tag info">${b.to}</span></p>
              <p style="font-size:12.6px;color:var(--ink3)"><strong>硬核底牌：</strong>${b.facts}</p>
              <p style="background:var(--surface);padding:9px 11px;border-radius:7px;border-left:3px solid var(--accent);margin-top:8px">
                <strong>面试转化话术：</strong>${b.pitch}
              </p>
            </div>
          `;
        }).join("")}
      </div>

      <h2 class="section-h">
        二、18 道高频模拟拷打题（点击题目展开 / 收起答案）
        <span class="section-sub">先口述 60 秒，再点开对照避坑红线</span>
      </h2>
      <div class="qa-toolbar">
        ${cats.map(function (c) {
          return `<button type="button" class="filter-chip ${cat === c ? 'on' : ''}" data-qacat="${c}">${c}</button>`;
        }).join("")}
        <button type="button" class="filter-chip ${onlyUnmastered ? 'on' : ''}" id="toggleTodoBtn">仅看未掌握</button>
        <button type="button" class="filter-chip" id="expandAllBtn">全部展开</button>
        <button type="button" class="filter-chip" id="collapseAllBtn">全部收起</button>
      </div>

      <div class="qa-list">
        ${filtered.length === 0
          ? `<div class="callout ok"><b class="c-lbl">全部拿下</b>当前筛选条件下已经没有未掌握的题目啦！</div>`
          : filtered.map(function (item) {
              var isOpen = !!state.openQa[item.id];
              var isMastered = !!state.mastered[item.id];
              return `
                <article class="qa-card ${isMastered ? 'mastered' : ''}" id="qa-${item.id}">
                  <button type="button" class="qa-q" data-qatoggle="${item.id}" aria-expanded="${isOpen}">
                    <span class="qa-id">${item.id}</span>
                    <div class="qa-title-wrap">
                      <div class="qa-title">${item.q}</div>
                      <div class="qa-meta-row">
                        <span class="tag ${item.freq === '必考' ? 'risk' : 'info'}">${item.freq}</span>
                        <span class="tag">${item.cat}</span>
                        ${isMastered ? '<span class="tag ok">✓ 已掌握</span>' : ''}
                      </div>
                    </div>
                    <span class="qa-chev">${isOpen ? '▲' : '▼'}</span>
                  </button>
                  <div class="qa-body" ${isOpen ? '' : 'hidden'}>
                    <div class="qa-one"><strong>一句话破题：</strong>${item.one}</div>
                    <div class="qa-ans">${item.ans}</div>
                    <div class="qa-pit"><b>避坑红线：</b>${item.pit}</div>
                    <div class="qa-actions">
                      <button type="button" class="btn-master ${isMastered ? 'on' : ''}" data-master="${item.id}">
                        ${isMastered ? '✓ 已掌握（点击取消）' : '标记为已掌握'}
                      </button>
                    </div>
                  </div>
                </article>
              `;
            }).join("")
        }
      </div>
    `;
  }
};
