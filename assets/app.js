(function () {
  "use strict";

  var CORE = window.PREP_CORE;
  var RLEVAL = window.PREP_RL_EVAL;
  var BASICS = window.PREP_BASICS_CODING;
  var DRILL = window.PREP_DRILL;
  var STORE_KEY = "llmt:state:v1";

  var state = loadState();
  var timerSec = 0;
  var timerId = null;

  function loadState() {
    var def = {
      tab: "overview",
      checks: {},
      mastered: {},
      weak: {},
      openQa: { Q01: true },
      openCode: { C01: true },
      qaCat: "全部",
      qaOnlyTodo: false,
      codeTrack: "全部",
      rlStage: 2,
      drillPool: "all",
      drillDeck: [],
      drillIdx: 0,
      drillReveal: false,
      drillNote: "",
      sim: { prompt: 2048, output: 512, conc: 16, cache: 0, prec: "bf16" }
    };
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        return Object.assign(def, parsed, {
          sim: Object.assign(def.sim, parsed.sim || {}),
          weak: parsed.weak || {}
        });
      }
    } catch (e) {}
    return def;
  }

  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        checks: state.checks,
        mastered: state.mastered,
        weak: state.weak,
        rlStage: state.rlStage,
        sim: state.sim
      }));
    } catch (e) {}
  }

  /* ---------- 导航与渲染 ---------- */
  function renderSidebar() {
    var navEl = document.getElementById("sideNav");
    navEl.innerHTML = CORE.nav.map(function (item) {
      return `
        <button type="button" class="nav-btn ${state.tab === item.id ? "active" : ""}" data-tab="${item.id}">
          <span class="nav-num">${item.num}</span>
          <span>
            <span>${item.title}</span>
            <span class="nav-sub">${item.sub}</span>
          </span>
        </button>
      `;
    }).join("");
  }

  function updateProgress() {
    var chkTotal = CORE.plan7Days.length;
    var chkDone = CORE.plan7Days.filter(function (p) { return state.checks[p.id]; }).length;
    var allQ = DRILL.getAllQuestions();
    var qaTotal = allQ.length;
    var qaDone = allQ.filter(function (q) { return state.mastered[q.id]; }).length;
    var pct = Math.round(((chkDone + qaDone) / (chkTotal + qaTotal)) * 100);

    document.getElementById("progVal").textContent = pct + "%";
    document.getElementById("sideProgBar").style.width = pct + "%";
    document.getElementById("chkDone").textContent = chkDone;
    document.getElementById("chkTotal").textContent = chkTotal;
    document.getElementById("qaDone").textContent = qaDone;
    document.getElementById("qaTotal").textContent = qaTotal;
  }

  function renderPager() {
    var idx = CORE.nav.findIndex(function (n) { return n.id === state.tab; });
    var prev = idx > 0 ? CORE.nav[idx - 1] : null;
    var next = idx < CORE.nav.length - 1 ? CORE.nav[idx + 1] : null;
    return `
      <div class="pager">
        ${prev ? `<button type="button" class="pager-btn" data-tab="${prev.id}">← 上一章：${prev.title}</button>` : "<span></span>"}
        ${next ? `<button type="button" class="pager-btn" data-tab="${next.id}">下一章：${next.title} →</button>` : "<span></span>"}
      </div>
    `;
  }

  function renderStage(scrollTop) {
    var stage = document.getElementById("stageContent");
    var html = "";
    switch (state.tab) {
      case "overview": html = CORE.renderOverview(state); break;
      case "serving":  html = CORE.renderServing(); break;
      case "perf":     html = CORE.renderPerf(); break;
      case "protocol": html = CORE.renderProtocol(); break;
      case "rl":       html = RLEVAL.renderRL(state); break;
      case "eval":     html = RLEVAL.renderEval(); break;
      case "qa":       html = RLEVAL.renderEvalAndQaBridge(state); break;
      case "basics":   html = BASICS.renderBasics(); break;
      case "coding":   html = BASICS.renderCoding(state); break;
      case "drill":    html = DRILL.renderDrill(state); break;
      default:         html = CORE.renderOverview(state);
    }
    stage.innerHTML = html + renderPager();
    renderSidebar();
    updateProgress();

    if (state.tab === "perf") bindPerfSimulator();
    if (state.tab === "drill") bindDrillInputs();
    if (scrollTop !== false) window.scrollTo({ top: 0, behavior: "instant" });
  }

  function bindDrillInputs() {
    var sel = document.getElementById("drillPoolSel");
    if (sel) {
      sel.addEventListener("change", function () {
        state.drillPool = sel.value;
        drawSingleByPool(state.drillPool);
      });
    }
    var notes = document.getElementById("drillNotes");
    if (notes) {
      notes.addEventListener("input", function () {
        state.drillNote = notes.value;
      });
    }
  }

  function filterByPool(all, pool) {
    if (pool === "resume") return all.filter(function (q) { return q.cat === "简历深挖" || q.cat === "跨界防守" || q.cat === "项目深挖"; });
    if (pool === "llm") return all.filter(function (q) { return ["RL+Agent", "推理性能", "协议兼容", "部署推理", "效果评估", "体系协同", "线上排障", "链路质量", "工程思维"].indexOf(q.cat) !== -1; });
    if (pool === "basics") return all.filter(function (q) { return q.cat === "基础八股"; });
    if (pool === "coding") return all.filter(function (q) { return q.cat === "手撕Coding"; });
    return all;
  }

  function drawSingleByPool(pool) {
    var all = filterByPool(DRILL.getAllQuestions(), pool);
    if (!all.length) all = DRILL.getAllQuestions();
    var shuffled = all.slice().sort(function (a, b) {
      var wa = state.weak[a.id] ? 0 : (state.mastered[a.id] ? 2 : 1);
      var wb = state.weak[b.id] ? 0 : (state.mastered[b.id] ? 2 : 1);
      if (wa !== wb) return wa - wb;
      return Math.random() - 0.5;
    });
    state.drillDeck = shuffled.slice(0, Math.min(8, shuffled.length)).map(function (x) { return x.id; });
    state.drillIdx = 0;
    state.drillReveal = false;
    state.drillNote = "";
    renderStage(false);
  }

  function goTab(id, anchorId) {
    if (!CORE.nav.some(function (n) { return n.id === id; })) id = "overview";
    state.tab = id;
    if (location.hash !== "#" + id) {
      history.replaceState(null, "", "#" + id);
    }
    closeDrawer();
    renderStage(!anchorId);
    if (anchorId) {
      setTimeout(function () {
        var el = document.getElementById(anchorId);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 30);
    }
  }

  /* ---------- 推理性能模拟器 ---------- */
  function bindPerfSimulator() {
    var slPrompt = document.getElementById("slPrompt");
    var slOutput = document.getElementById("slOutput");
    var slConc = document.getElementById("slConc");
    var slCache = document.getElementById("slCache");
    var precSeg = document.getElementById("precSeg");
    if (!slPrompt) return;

    slPrompt.value = state.sim.prompt;
    slOutput.value = state.sim.output;
    slConc.value = state.sim.conc;
    slCache.value = state.sim.cache;
    Array.prototype.forEach.call(precSeg.querySelectorAll("button"), function (b) {
      b.classList.toggle("on", b.getAttribute("data-prec") === state.sim.prec);
    });

    function recalc() {
      var prompt = Number(slPrompt.value);
      var output = Number(slOutput.value);
      var conc = Number(slConc.value);
      var cachePct = Number(slCache.value);
      var prec = state.sim.prec;

      state.sim = { prompt: prompt, output: output, conc: conc, cache: cachePct, prec: prec };
      saveState();

      document.getElementById("valPrompt").textContent = prompt;
      document.getElementById("valOutput").textContent = output;
      document.getElementById("valConc").textContent = conc;
      document.getElementById("valCache").textContent = cachePct + "%";

      // 教学级定性近似模型（8×80GB GPU 上部署 70B 级 GQA 模型）
      var kvBytesPerTok = prec === "bf16" ? 320 * 1024 : (prec === "fp8" ? 160 * 1024 : 240 * 1024); // ~320KB/tok (BF16)
      var availKvBytes = prec === "bf16" ? 340e9 : (prec === "fp8" ? 440e9 : 480e9);
      var totalTokensInFlight = conc * (prompt + output * 0.65);
      var kvUsagePct = (totalTokensInFlight * kvBytesPerTok) / availKvBytes * 100;

      // Prefill 算力耗时（受缓存命中率缩减） + 排队放大
      var effPrompt = prompt * (1 - cachePct / 100);
      var prefillSpeed = prec === "bf16" ? 18000 : (prec === "fp8" ? 31000 : 22000); // tokens/s per cluster
      var queueFactor = 1 + Math.max(0, conc - 8) * 0.045 + (kvUsagePct > 85 ? (kvUsagePct - 85) * 0.08 : 0);
      var ttft = Math.max(0.08, (effPrompt / prefillSpeed) * queueFactor + 0.05);

      // Decode 带宽受限耗时（ms/token）
      var baseTpot = prec === "bf16" ? 20 : (prec === "fp8" ? 12.5 : 14);
      var batchPenalty = 1 + (conc - 1) * 0.016 + (prompt > 8192 ? (prompt - 8192) / 32768 * 0.45 : 0);
      var preemptPenalty = kvUsagePct > 92 ? (1 + (kvUsagePct - 92) * 0.12) : 1;
      var tpotMs = baseTpot * batchPenalty * preemptPenalty;

      var e2e = ttft + (tpotMs / 1000) * Math.max(output - 1, 1);
      var sysTps = (conc * output) / e2e;

      var ttftEl = document.getElementById("outTtft");
      var tpotEl = document.getElementById("outTpot");
      var e2eEl = document.getElementById("outE2e");
      var tpsEl = document.getElementById("outTps");
      var kvEl = document.getElementById("outKv");
      var badge = document.getElementById("simSloBadge");
      var advice = document.getElementById("simAdvice");

      ttftEl.textContent = ttft.toFixed(2) + " s";
      tpotEl.textContent = tpotMs.toFixed(1) + " ms";
      e2eEl.textContent = e2e.toFixed(1) + " s";
      tpsEl.textContent = Math.round(sysTps) + " tok/s";
      kvEl.textContent = Math.min(199, kvUsagePct).toFixed(0) + "%";

      ttftEl.className = "metric-v " + (ttft <= 2 ? "ok" : (ttft <= 5 ? "warn" : "risk"));
      tpotEl.className = "metric-v " + (tpotMs <= 50 ? "ok" : (tpotMs <= 80 ? "warn" : "risk"));
      kvEl.className = "metric-v " + (kvUsagePct < 75 ? "ok" : (kvUsagePct < 92 ? "warn" : "risk"));

      var tips = [];
      if (kvUsagePct >= 95) {
        badge.className = "tag risk";
        badge.textContent = "SLO 状态：KV 显存过载（触发 Preemption / OOM 风险）";
        tips.push("<strong>高危预警</strong>：并发 × 上下文长度已撑爆可用 KV Cache 池！引擎被迫频繁踢出在途请求（Preemption），ITL P99 会剧烈抖动甚至 OOM。测试应验证限流排队与显存保护是否生效，或切 FP8 / 扩容。");
      } else if (ttft > 2.0 || tpotMs > 50) {
        badge.className = "tag warn";
        badge.textContent = "SLO 状态：超出 Goodput 延迟红线";
        if (ttft > 2.0) tips.push("<strong>TTFT 超标</strong>：输入过长或并发排队导致首字慢，可测开启 Chunked Prefill、Prefix Caching 或 PD 分离的改善效果。");
        if (tpotMs > 50) tips.push("<strong>TPOT 超标</strong>：Decode 显存带宽吃紧，吐字开始低于流畅阅读线，需降并发水位或验证量化（FP8/INT4）收益与精度折损。");
      } else {
        badge.className = "tag ok";
        badge.textContent = "SLO 状态：满足 Goodput 达标区间";
        tips.push("<strong>健康运行区间</strong>：当前配置同时满足 TTFT ≤ 2.0s 且 TPOT ≤ 50ms，可继续阶梯加压寻找 Goodput 拐点上限。");
      }
      if (cachePct >= 70) {
        tips.push("<strong>压测避坑提醒</strong>：当前 Prefix Cache 命中率高达 " + cachePct + "%，若为压测构造的重复 Prompt，测出的 TTFT 会严重虚低，且务必补充多租户缓存隔离测试！");
      }
      if (prec !== "bf16") {
        tips.push("<strong>量化验收提醒</strong>：开启 " + prec.toUpperCase() + " 后速度和显存明显优化，上线前务必对 BFCL 工具调用、代码/数学和 32K+ 长文本跑配对精度回归，严防隐性掉点！");
      }

      advice.className = "callout " + (kvUsagePct >= 95 ? "risk" : (ttft > 2 || tpotMs > 50 ? "warn" : "ok"));
      advice.innerHTML = "<b class='c-lbl'>QA 诊断视角</b>" + tips.join(" ");
    }

    [slPrompt, slOutput, slConc, slCache].forEach(function (el) {
      el.addEventListener("input", recalc);
    });
    precSeg.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-prec]");
      if (!btn) return;
      state.sim.prec = btn.getAttribute("data-prec");
      Array.prototype.forEach.call(precSeg.querySelectorAll("button"), function (b) {
        b.classList.toggle("on", b === btn);
      });
      recalc();
    });
    recalc();
  }

  /* ---------- 全局全文检索 ---------- */
  function buildSearchIndex() {
    var items = [
      { tab: "overview", cat: "总览", title: "JD 对账矩阵 & 7 天冲刺计划", text: "大模型测试工程师 匹配度 7天计划 正式编 迁移公式" },
      { tab: "serving", cat: "部署推理", title: "Prefill vs Decode / KV Cache / PagedAttention", text: "算力密集 显存带宽密集 PagedAttention Preemption OOM vLLM SGLang TensorRT-LLM" },
      { tab: "serving", cat: "部署推理", title: "Continuous Batching / Prefix Caching / PD 分离", text: "连续批处理 前缀缓存 RadixAttention 多租户隔离 PD分离 Mooncake RDMA" },
      { tab: "serving", cat: "部署推理", title: "模型量化（BF16/FP8/INT4）与投机解码", text: "量化 FP8 INT4 AWQ GPTQ PPL 投机解码 Speculative Decoding MTP 无损加速" },
      { tab: "perf", cat: "推理性能", title: "TTFT / TPOT / ITL / E2E / Throughput / Goodput", text: "首字延迟 每Token延迟 有效吞吐 SLO 拐点 vllm bench serve EvalScope AIPerf Poisson 断连" },
      { tab: "perf", cat: "推理性能", title: "交互式性能模拟器 & Python 异步 SSE 压测脚本", text: "模拟器 KV Cache 显存压力 asyncio httpx stream" },
      { tab: "protocol", cat: "接口协议", title: "OpenAI / Anthropic / MCP / A2A 协议全景", text: "chat completions responses messages API SSE [DONE] finish_reason usage 计费" },
      { tab: "protocol", cat: "接口协议", title: "Tool Calling 流式拼接 / Thinking / Structured Outputs", text: "Function Calling Parallel Tool Calls JSON Schema XGrammar reasoning_content 网关转换 429" },
      { tab: "rl", cat: "RL+Agent", title: "SFT vs PPO vs DPO vs GRPO / RLVR 对比", text: "强化学习 后训练 DeepSeek R1 可验证奖励 Critic 组内相对优势 异步RL AReaL veRL OpenRLHF TRL" },
      { tab: "eval", cat: "效果评估", title: "主流 Benchmark 全景（BFCL / SWE-bench / RULER / MMLU-Pro）", text: "Tau-bench GAIA AIME GPQA LiveCodeBench IFEval 大海捞针 NIAH PPL 过度拒答 Over-refusal" },
      { tab: "eval", cat: "效果评估", title: "四级判定阶梯 · pass@k / pass^k · 开源评测框架", text: "LLM-as-Judge 校准 防过拟合 EvalScope OpenCompass Inspect AI lm-evaluation-harness" },
      { tab: "basics", cat: "基模加餐", title: "MoE 专家并行热点 & 快慢思考 Overthinking", text: "混合专家 EP All-to-All 路由倾斜 Token Dropping enable_thinking reasoning_content 过度思考 双TTFT" },
      { tab: "basics", cat: "通用八股", title: "计网 / OS / MySQL / Redis / SQL / Transformer KV 公式", text: "TCP TIME_WAIT SSE WebSocket 轮询 Python GIL asyncio MySQL MVCC CAS Fencing Redis 穿透 击穿 雪崩 NULL <=> GQA O(n2) nvidia-smi dmesg" }
    ];
    RLEVAL.rlStages.forEach(function (st, idx) {
      items.push({
        tab: "rl", rlIdx: idx, cat: "RL 6阶段",
        title: st.step + " · " + st.name,
        text: st.role + " " + st.what + " " + st.bugs.join(" ") + " " + st.test + " " + st.tools
      });
    });
    RLEVAL.qaList.forEach(function (q) {
      items.push({
        tab: "qa", qaId: q.id, cat: "模拟题 · " + q.cat,
        title: q.id + " · " + q.q,
        text: q.one + " " + q.ans.replace(/<[^>]+>/g, " ") + " " + q.pit
      });
    });
    DRILL.extraQa.forEach(function (q) {
      items.push({
        tab: "drill", drillQid: q.id, cat: "抽题库 · " + q.cat,
        title: q.id + " · " + q.q,
        text: q.one + " " + q.ans.replace(/<[^>]+>/g, " ") + " " + q.pit
      });
    });
    BASICS.codingList.forEach(function (c) {
      items.push({
        tab: "coding", codeId: c.id, cat: "手撕Coding · " + c.track,
        title: c.id + " · " + c.title,
        text: c.desc + " " + c.focus + " " + c.edgeCases.join(" ")
      });
    });
    return items;
  }

  var searchIndex = buildSearchIndex();
  var searchInput = document.getElementById("globalSearch");
  var searchPop = document.getElementById("searchResults");

  searchInput.addEventListener("input", function () {
    var kw = searchInput.value.trim().toLowerCase();
    if (!kw) {
      searchPop.hidden = true;
      return;
    }
    var hits = searchIndex.filter(function (it) {
      return (it.title + " " + it.text + " " + it.cat).toLowerCase().indexOf(kw) !== -1;
    }).slice(0, 10);

    if (!hits.length) {
      searchPop.innerHTML = `<div style="padding:10px 12px;font-size:12.8px;color:var(--ink3)">未找到包含「${kw}」的内容</div>`;
    } else {
      searchPop.innerHTML = hits.map(function (h, i) {
        return `
          <button type="button" class="sr-item" data-sidx="${i}">
            <div class="sr-cat">${h.cat}</div>
            <div class="sr-title">${h.title}</div>
            <div class="sr-snip">${h.text.slice(0, 72)}...</div>
          </button>
        `;
      }).join("");
      searchPop._hits = hits;
    }
    searchPop.hidden = false;
  });

  searchPop.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-sidx]");
    if (!btn) return;
    var hit = searchPop._hits[Number(btn.getAttribute("data-sidx"))];
    searchPop.hidden = true;
    searchInput.value = "";
    if (typeof hit.rlIdx === "number") state.rlStage = hit.rlIdx;
    if (hit.qaId) {
      state.qaCat = "全部";
      state.qaOnlyTodo = false;
      state.openQa[hit.qaId] = true;
      goTab("qa", "qa-" + hit.qaId);
    } else if (hit.drillQid) {
      state.drillDeck = [hit.drillQid];
      state.drillIdx = 0;
      state.drillReveal = true;
      goTab("drill");
    } else if (hit.codeId) {
      state.codeTrack = "全部";
      state.openCode[hit.codeId] = true;
      goTab("coding", "code-" + hit.codeId);
    } else {
      goTab(hit.tab);
    }
  });

  document.addEventListener("click", function (e) {
    if (!e.target.closest(".search-wrap")) searchPop.hidden = true;
  });

  /* ---------- 全局事件委托 ---------- */
  document.addEventListener("click", function (e) {
    var tabBtn = e.target.closest("[data-tab]");
    if (tabBtn) {
      goTab(tabBtn.getAttribute("data-tab"));
      return;
    }

    var rlBtn = e.target.closest("button[data-rl]");
    if (rlBtn) {
      state.rlStage = Number(rlBtn.getAttribute("data-rl"));
      saveState();
      renderStage(false);
      return;
    }

    var qaToggle = e.target.closest("button[data-qatoggle]");
    if (qaToggle) {
      var qid = qaToggle.getAttribute("data-qatoggle");
      state.openQa[qid] = !state.openQa[qid];
      renderStage(false);
      return;
    }

    var masterBtn = e.target.closest("button[data-master]");
    if (masterBtn) {
      var mid = masterBtn.getAttribute("data-master");
      state.mastered[mid] = !state.mastered[mid];
      saveState();
      renderStage(false);
      return;
    }

    var catBtn = e.target.closest("button[data-qacat]");
    if (catBtn) {
      state.qaCat = catBtn.getAttribute("data-qacat");
      renderStage(false);
      return;
    }

    if (e.target.id === "toggleTodoBtn") {
      state.qaOnlyTodo = !state.qaOnlyTodo;
      renderStage(false);
      return;
    }
    if (e.target.id === "expandAllBtn") {
      RLEVAL.qaList.forEach(function (q) { state.openQa[q.id] = true; });
      renderStage(false);
      return;
    }
    if (e.target.id === "collapseAllBtn") {
      state.openQa = {};
      renderStage(false);
      return;
    }

    /* 手撕 Coding 交互 */
    var codeTrackBtn = e.target.closest("button[data-codetrack]");
    if (codeTrackBtn) {
      state.codeTrack = codeTrackBtn.getAttribute("data-codetrack");
      renderStage(false);
      return;
    }
    var codeToggle = e.target.closest("button[data-codetoggle]");
    if (codeToggle) {
      var cid0 = codeToggle.getAttribute("data-codetoggle");
      state.openCode[cid0] = !state.openCode[cid0];
      renderStage(false);
      return;
    }

    /* 模拟面试官抽题舱交互 */
    if (e.target.id === "btnGenRound") {
      state.drillDeck = DRILL.buildMockRound(DRILL.getAllQuestions(), state);
      state.drillIdx = 0;
      state.drillReveal = false;
      state.drillNote = "";
      renderStage(false);
      return;
    }
    if (e.target.id === "btnDrawRand") {
      drawSingleByPool(state.drillPool || "all");
      return;
    }
    if (e.target.id === "btnDrawWeak") {
      var allQ = DRILL.getAllQuestions();
      var weakList = allQ.filter(function (q) { return state.weak[q.id]; }).map(function (q) { return q.id; });
      if (!weakList.length) {
        alert("目前薄弱错题本为空，点击「讲磕巴了」可以把不熟练的题加入回炉池！");
        return;
      }
      state.drillDeck = weakList;
      state.drillIdx = 0;
      state.drillReveal = false;
      state.drillNote = "";
      renderStage(false);
      return;
    }
    var jumpBtn = e.target.closest("button[data-drilljump]");
    if (jumpBtn) {
      state.drillIdx = Number(jumpBtn.getAttribute("data-drilljump"));
      state.drillReveal = false;
      state.drillNote = "";
      renderStage(false);
      return;
    }
    if (e.target.id === "btnToggleReveal") {
      state.drillReveal = !state.drillReveal;
      renderStage(false);
      return;
    }
    if (e.target.id === "btnDrillOk") {
      var curIdOk = (state.drillDeck || [])[state.drillIdx || 0];
      if (curIdOk) {
        state.mastered[curIdOk] = !state.mastered[curIdOk];
        if (state.mastered[curIdOk]) delete state.weak[curIdOk];
        saveState();
        renderStage(false);
      }
      return;
    }
    if (e.target.id === "btnDrillWeak") {
      var curIdW = (state.drillDeck || [])[state.drillIdx || 0];
      if (curIdW) {
        state.weak[curIdW] = !state.weak[curIdW];
        if (state.weak[curIdW]) delete state.mastered[curIdW];
        saveState();
        renderStage(false);
      }
      return;
    }
    if (e.target.id === "btnDrillNext") {
      if (state.drillDeck && state.drillDeck.length) {
        state.drillIdx = (state.drillIdx + 1) % state.drillDeck.length;
        state.drillReveal = false;
        state.drillNote = "";
        renderStage(false);
      }
      return;
    }

    var copyBtn = e.target.closest("button[data-copy]");
    if (copyBtn) {
      var cid = copyBtn.getAttribute("data-copy");
      var codeEl = document.getElementById(cid);
      if (codeEl && navigator.clipboard) {
        navigator.clipboard.writeText(codeEl.textContent).then(function () {
          var old = copyBtn.textContent;
          copyBtn.textContent = "已复制 ✓";
          setTimeout(function () { copyBtn.textContent = old; }, 1400);
        });
      }
    }
  });

  document.addEventListener("change", function (e) {
    var chk = e.target.closest("input[data-check]");
    if (chk) {
      var id = chk.getAttribute("data-check");
      state.checks[id] = chk.checked;
      saveState();
      renderStage(false);
    }
  });

  /* ---------- 顶栏工具：计时器 / 主题 / 移动端抽屉 ---------- */
  var timerBtn = document.getElementById("timerBtn");
  function fmtTimer(s) {
    var m = String(Math.floor(s / 60)).padStart(2, "0");
    var r = String(s % 60).padStart(2, "0");
    return "⏱ " + m + ":" + r;
  }
  function paintTimer() {
    timerBtn.textContent = fmtTimer(timerSec);
    timerBtn.className = "pill" + (timerSec === 0 ? "" : (timerSec <= 60 ? " t-ok" : (timerSec <= 90 ? " t-warn" : " t-over")));
  }
  timerBtn.addEventListener("click", function () {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    } else {
      timerId = setInterval(function () {
        timerSec += 1;
        paintTimer();
      }, 1000);
    }
  });
  timerBtn.addEventListener("dblclick", function () {
    if (timerId) { clearInterval(timerId); timerId = null; }
    timerSec = 0;
    paintTimer();
  });

  document.getElementById("themeBtn").addEventListener("click", function () {
    var cur = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", cur);
    try { localStorage.setItem("llmt:theme", cur); } catch (e) {}
  });

  document.getElementById("brandHome").addEventListener("click", function () {
    goTab("overview");
  });

  var sidebar = document.getElementById("sidebar");
  var drawerMask = document.getElementById("drawerMask");
  function closeDrawer() {
    sidebar.classList.remove("open");
    drawerMask.hidden = true;
  }
  document.getElementById("menuToggle").addEventListener("click", function () {
    var open = !sidebar.classList.contains("open");
    sidebar.classList.toggle("open", open);
    drawerMask.hidden = !open;
  });
  drawerMask.addEventListener("click", closeDrawer);

  /* ---------- 初始化 ---------- */
  var initHash = (location.hash || "").replace(/^#/, "");
  if (CORE.nav.some(function (n) { return n.id === initHash; })) {
    state.tab = initHash;
  }
  window.addEventListener("hashchange", function () {
    var h = (location.hash || "").replace(/^#/, "");
    if (CORE.nav.some(function (n) { return n.id === h; }) && h !== state.tab) {
      state.tab = h;
      renderStage(true);
    }
  });

  renderStage(true);
})();
