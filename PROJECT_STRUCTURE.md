# Mercury Project Structure

```
mercury/
├── packages/
│   └── cdk/                           # AWS CDK Infrastructure
│       ├── src/
│       │   ├── app.ts                 # CDK app entry point
│       │   └── stacks/
│       │       ├── EventBusStack.ts   # Kinesis stream + IAM roles
│       │       ├── DataStack.ts       # DynamoDB tables (orders, inventory, views, idempotency)
│       │       ├── ApiStack.ts       # API Gateway + Lambda functions
│       │       ├── ObservabilityStack.ts  # CloudWatch dashboards + alarms
│       │       └── BudgetStack.ts    # AWS Budgets
│       ├── cdk.json
│       ├── package.json
│       └── tsconfig.json
│
├── services/
│   ├── order-service/                 # Order creation handler
│   │   ├── src/
│   │   │   └── index.ts              # POST /orders with idempotency
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── inventory-service/              # Kinesis consumer for inventory
│   │   ├── src/
│   │   │   └── index.ts              # Consumes OrderCreated, reserves inventory
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── read-api/                      # Materialized views + query API
│       ├── src/
│       │   └── index.ts              # GET /orders/:id, GET /inventory
│       ├── package.json
│       └── tsconfig.json
│
├── libs/
│   └── events/                        # Shared event types
│       ├── src/
│       │   ├── index.ts              # Event types, EventCodec
│       │   └── index.spec.ts        # Tests
│       ├── package.json
│       ├── tsconfig.json
│       └── vitest.config.ts
│
├── dashboard/                         # React + Vite UI
│   ├── src/
│   │   ├── components/
│   │   │   ├── OrderForm.tsx         # Create order form
│   │   │   ├── OrderStatusFeed.tsx   # Real-time order status
│   │   │   ├── InventoryTable.tsx    # Inventory by region view
│   │   │   └── SLOWidgets.tsx       # SLO metrics placeholder
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── tests/
│   └── load/                         # k6 load tests
│       ├── order-flow.js            # Order creation load test
│       └── README.md
│
├── .env.example                      # Environment variables template
├── .eslintrc.json                   # ESLint config
├── .gitignore
├── .prettierrc                      # Prettier config
├── package.json                     # Root workspace config
├── pnpm-workspace.yaml              # pnpm workspaces
├── tsconfig.json                    # Root TypeScript config
└── README.md                        # Project documentation
```

## Key Design Decisions

### CQRS + Event Sourcing
- **Write**: Kinesis Stream (event store) + DynamoDB Global Tables (command side)
- **Read**: DynamoDB materialized views (query side)
- **Events**: `OrderCreated`, `InventoryReserved`, `ReservationFailed`

### Idempotency Pattern
- Uses `X-Idempotency-Key` header
- Stores key + orderId in DynamoDB with TTL
- Returns 200 + prior response on duplicate

### Optimistic Locking
- DynamoDB `ConditionExpression` with `version` attribute
- Prevents lost updates in concurrent scenarios

### Security
- **No hard-coded credentials**: AWS SDK uses Default Credential Provider Chain
- Environment variables: `AWS_PROFILE`, `AWS_REGION`
- All IAM roles follow least-privilege principle

### Observability
- CloudWatch Dashboards with custom metrics
- Alarms for error rates, latency, throttles
- X-Ray distributed tracing enabled on all Lambdas
- SNS topic for alarm notifications

### Infrastructure as Code
- AWS CDK v2 with TypeScript
- Stacks organized by concern (EventBus, Data, Api, Observability, Budget)
- Lambda event source mappings for Kinesis consumers
- On-demand DynamoDB billing for cost efficiency

