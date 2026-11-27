# 大模型测试工程师 · 冲刺学习作战台

面向「大模型测试工程师（Serving 推理性能 · 接口协议兼容 · RL+Agent 全流程校验 · 模型效果评测）」岗位的交互式备面学习站点，基于纯静态 HTML / CSS / Vanilla JS 构建，支持明暗主题、本地进度持久化、全文检索与移动端阅读。

## 模块结构

1. **总览与作战地图**：JD 能力对账矩阵、7 天冲刺打卡计划、跨赛道迁移总心法
2. **大模型部署链路与推理架构**：Prefill/Decode 本质、vLLM/SGLang、KV Cache、Continuous Batching、Prefix Caching、PD 分离、量化与投机解码
3. **推理性能专项测试**：TTFT / TPOT / ITL / Goodput 指标体系、交互式性能 & KV Cache 实验室、避坑清单与 Python 异步 SSE 压测脚本
4. **主流接口协议与兼容测试**：OpenAI / Anthropic / MCP / A2A、SSE 流式与 Tool Calling 增量解析、Structured Outputs、Thinking 模型与网关适配 Checklist
5. **RL + Agent 后训练全流程校验**：PPO / DPO / GRPO / RLVR 原理、6 阶段交互式故障注入地图、Rollout 沙箱隔离、Verifier 防 Reward Hacking、Loss Mask 与训推一致性（Train-Inference Mismatch）
6. **模型与 Agent 效果评估体系**：主流 Benchmark 全景图、指标辞典（PPL / `pass^k` / KL / 过度拒答）、四级判定阶梯与开源评测生态
7. **简历项目迁移 & 18 题精讲**：业务/效能项目到基座模型测试的无缝翻译话术 + 18 道核心深度题
8. **基模加餐 & 通用八股速通**：MoE 专家并行与热点、快慢思考 Overthinking、Transformer/KV 显存公式、计网/OS/MySQL/Redis/SQL 与测试方法论
9. **手撕 Coding 8 题**：SSE Tool Calls 拼接、RPM/TPM 双限流器、TTL LRU 缓存、异步压测分位数、分级退避轮询 + 3 道大厂高频算法（附测试边界 Case）
10. **模拟面试官抽题舱**：50 题全量随机出题、一键生成 6 题全真模拟面试卷、口述草稿区、薄弱错题本回炉与本地持久化进度

## 本地预览

直接用浏览器打开 `index.html`，或启动静态服务：

```bash
python3 -m http.server 8080
```
