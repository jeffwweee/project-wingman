# Phase 3: Orchestrator Implementation Plan

## Overview

Build the orchestrator layer that coordinates agents, manages tasks, and handles message routing.

**Goals:**
- OR-001: Task decomposition - Complex requests spawn appropriate agents
- OR-002: Parallel execution - Multiple agents run in parallel
- OR-003: Sequential execution - Agents can wait for others

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  GATEWAY (Node.js)                                              │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ MAIN ORCHESTRATOR (tmux: claude)                        │   │
│  │ • Always running                                         │   │
│  │ • Watches inbox/messages/                                │   │
│  │ • Interactive conversation                               │   │
│  │ • Spawns subagents via handoff packets                   │   │
│  └─────────────────────────────────────────────────────────┘   │
│         │                    │                                  │
│         ▼                    ▼                                  │
│  ┌─────────────────┐  ┌─────────────────┐                      │
│  │  SUBAGENT CLI   │  │   CRON CLI      │                      │
│  │ (tmux: agent-N) │  │ (tmux: cron)    │                      │
│  │ • Parallel      │  │ • Scheduled     │                      │
│  │ • Task-specific │  │ • Digests       │                      │
│  └─────────────────┘  └─────────────────┘                      │
└─────────────────────────────────────────────────────────────────┘
```

---

## File Structure

```
wingman/gateway/src/orchestrator/
├── index.ts                    # Main export
├── Orchestrator.ts             # Main orchestrator class
├── types.ts                    # TypeScript interfaces
│
├── decomposition/
│   ├── TaskDecomposer.ts       # Break complex requests
│   ├── TaskAnalyzer.ts         # Analyze request complexity
│   └── types.ts
│
├── agents/
│   ├── AgentFactory.ts         # Create agent instances
│   ├── AgentPool.ts            # Manage active agents
│   ├── SessionManager.ts       # Tmux session management
│   └── types.ts
│
├── execution/
│   ├── ParallelExecutor.ts     # Run agents in parallel
│   ├── SequentialExecutor.ts   # Run agents in order
│   ├── ResultAggregator.ts     # Combine results
│   └── types.ts
│
├── handoff/
│   ├── HandoffManager.ts       # Create/read handoff packets
│   ├── PacketWriter.ts         # Write to inbox/handoffs/
│   ├── ResultReader.ts         # Read from outbox/results/
│   └── types.ts
│
├── integration/
│   ├── ChannelRouter.ts        # Connect channels to orchestrator
│   ├── MemoryBridge.ts         # Access workspace memory
│   └── PermissionGuard.ts      # Check permissions
│
└── __tests__/
    └── *.test.ts
```

---

## Subtasks

### 3.1 Core Orchestrator Module

| ID | Task | Description |
|----|------|-------------|
| 3.1.1 | Define types | Create interfaces for Task, HandoffPacket, Agent, Session |
| 3.1.2 | Orchestrator class | Main class with start/stop/process methods |
| 3.1.3 | Message routing | Route incoming messages to appropriate handlers |

### 3.2 Task Decomposition

| ID | Task | Description |
|----|------|-------------|
| 3.2.1 | Task analyzer | Determine if request needs decomposition |
| 3.2.2 | Task decomposer | Split complex requests into atomic tasks |
| 3.2.3 | Dependency resolver | Identify task dependencies (sequential vs parallel) |

### 3.3 Agent Spawning

| ID | Task | Description |
|----|------|-------------|
| 3.3.1 | Agent interface | Define Agent abstract class/interface |
| 3.3.2 | Agent factory | Create agents based on task type |
| 3.3.3 | Session manager | Spawn/terminate tmux sessions |
| 3.3.4 | Agent pool | Track active agents, limit concurrency |

### 3.4 Execution Engine

| ID | Task | Description |
|----|------|-------------|
| 3.4.1 | Parallel executor | Execute independent tasks concurrently |
| 3.4.2 | Sequential executor | Execute dependent tasks in order |
| 3.4.3 | Result aggregator | Combine results from multiple agents |
| 3.4.4 | Timeout handling | Handle agent timeouts gracefully |

### 3.5 Handoff System

| ID | Task | Description |
|----|------|-------------|
| 3.5.1 | Handoff packet format | Define JSON schema for handoffs |
| 3.5.2 | Packet writer | Create handoff files with context |
| 3.5.3 | Result reader | Watch for and read result files |
| 3.5.4 | Context injection | Inject memory/project context into handoffs |

### 3.6 Integration

| ID | Task | Description |
|----|------|-------------|
| 3.6.1 | Channel router | Route channel messages to orchestrator |
| 3.6.2 | Memory bridge | Access MEMORY.md, project context |
| 3.6.3 | Permission guard | Enforce permission tiers |

---

## Feature Mapping

| Feature | Subtasks |
|---------|----------|
| **OR-001: Task decomposition** | 3.2.1, 3.2.2, 3.2.3 |
| **OR-002: Parallel execution** | 3.4.1, 3.3.3, 3.3.4 |
| **OR-003: Sequential execution** | 3.4.2, 3.2.3 |

---

## Implementation Order

### Week 1
```
Day 1-2: 3.1.1 → Define types
Day 2-3: 3.1.2 → Orchestrator class (basic)
Day 3-4: 3.2.1 → Task analyzer
Day 4-5: 3.2.2 → Task decomposer
Day 5:   3.5.1 → Handoff packet format
```

### Week 2
```
Day 1-2: 3.3.1 → Agent interface
Day 2-3: 3.3.2 → Agent factory
Day 3-4: 3.3.3 → Session manager (tmux)
Day 4:   3.4.1 → Parallel executor
Day 4-5: 3.4.2 → Sequential executor
Day 5:   3.4.3 → Result aggregator
Day 5:   3.6.1 → Channel router integration
```

---

## Handoff Packet Schema

```json
{
  "task_id": "task-001",
  "task_type": "research|email|digest|file",
  "created_at": "2026-02-20T10:00:00Z",
  "instructions": "Research AcmeCorp and provide a summary",
  "context": {
    "workspace_path": "/home/user/wingman-workspace",
    "active_project": "alpha",
    "memory_summary": "User prefers bullet points...",
    "relevant_files": []
  },
  "input_paths": [],
  "output_path": "outbox/results/task-001/",
  "callback": true,
  "expires_at": "2026-02-20T11:00:00Z"
}
```

---

## Key Interfaces (Draft)

```typescript
// types.ts
interface Task {
  id: string;
  type: TaskType;
  instructions: string;
  dependencies: string[];
  status: 'pending' | 'running' | 'completed' | 'failed';
  priority: number;
}

interface HandoffPacket {
  task_id: string;
  task_type: string;
  created_at: string;
  instructions: string;
  context: TaskContext;
  input_paths: string[];
  output_path: string;
  callback: boolean;
  expires_at: string;
}

interface Agent {
  id: string;
  type: string;
  status: 'idle' | 'running' | 'completed' | 'failed';
  session_id?: string;
  started_at?: string;
  completed_at?: string;
}

interface Session {
  id: string;
  tmux_session: string;
  agent_id: string;
  workspace_path: string;
  status: 'active' | 'terminated';
}
```

---

## Testing Strategy

1. **Unit tests** for each module
2. **Integration tests** for handoff flow
3. **E2E tests** for full message → agent → response flow

---

## Dependencies

- Existing: `channels/` (Phase 2), `workspace/` (Phase 1)
- External: `node-cron` (already installed)

---

## References

- [ARCHITECTURE.md](./ARCHITECTURE.md) - Full architecture details
- [MVP_REQUIREMENTS.md](./MVP_REQUIREMENTS.md) - Phase 3 requirements (lines 97-107)
