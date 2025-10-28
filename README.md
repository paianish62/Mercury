# Mercury - Multi-Region Order & Inventory System

A CQRS + Event Sourcing architecture on AWS with pnpm monorepo, TypeScript, and AWS CDK v2.

## Architecture

- **Event Store**: Kinesis Data Streams for domain events
- **Write Model**: DynamoDB Global Tables for orders and inventory (CQRS command side)
- **Read Model**: DynamoDB materialized views (CQRS query side)
- **Services**: 
  - `order-service`: Creates orders with idempotency
  - `inventory-service`: Kinesis consumer for inventory reservations
  - `read-api`: Materialized view builder + query API
- **Observability**: CloudWatch Dashboards, Alarms, X-Ray tracing
- **Dashboard**: React + Vite for real-time order/inventory views

## Quick Start

### Prerequisites

- Node.js 18+
- pnpm (`npm install -g pnpm`)
- AWS CLI configured with SSO or credentials

### AWS Authentication Setup

**Using AWS SSO (Recommended)**:

```bash
# Configure SSO profile
aws configure sso

# Login
aws sso login --profile your-profile

# Export credentials
export AWS_PROFILE=your-profile
export AWS_REGION=us-west-2
```

**Using Default Credentials**:

```bash
# Set region
export AWS_REGION=us-west-2
```

**IMPORTANT**: Never hard-code AWS credentials. The code uses the AWS SDK Default Credential Provider Chain.

### Installation & Deployment

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Deploy infrastructure
pnpm deploy
```

### Development

```bash
# Lint all packages
pnpm lint

# Format code
pnpm format

# Run dashboard in dev mode
pnpm dev:dashboard

# Run tests
pnpm test
```

## Project Structure

```
mercury/
├── packages/
│   └── cdk/                    # AWS CDK infrastructure
│       └── src/stacks/
│           ├── EventBusStack.ts      # Kinesis stream
│           ├── DataStack.ts           # DynamoDB tables
│           ├── ApiStack.ts           # API Gateway + Lambda
│           ├── ObservabilityStack.ts # CloudWatch + Alarms
│           └── BudgetStack.ts       # Cost budgets
├── services/
│   ├── order-service/         # POST /orders (idempotency)
│   ├── inventory-service/     # Kinesis consumer for reservations
│   └── read-api/              # Materialized views + GET endpoints
├── libs/
│   └── events/                # Shared event types and codec
├── dashboard/                 # React + Vite dashboard
└── tests/load/                # k6 load test scripts
```

## Key Features

### Idempotency

- Uses `X-Idempotency-Key` header
- Stores key + response in DynamoDB (TTL: 1 hour)
- Returns 200 with prior response on duplicate

### Optimistic Locking

- Uses DynamoDB `conditionExpression` with `version` attribute
- Prevents lost updates in concurrent scenarios

### Event Flow

1. Client POST /orders → `order-service` Lambda
2. Order validated → `OrderCreated` event published to Kinesis
3. Order record written to DynamoDB with version=1
4. `inventory-service` Lambda consumes `OrderCreated`
5. Inventory reserved with optimistic lock (or emits `ReservationFailed`)
6. `read-api` Lambda builds materialized views
7. Dashboard queries views via GET endpoints

### Security

- **No hard-coded credentials**: All AWS SDK clients use Default Credential Provider Chain
- IAM roles assigned to Lambdas with least-privilege permissions
- API Gateway CORS configured

## Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
AWS_REGION=us-west-2
AWS_PROFILE=your-profile
```

## Testing

```bash
# Unit tests (Vitest)
pnpm test

# Load tests (k6)
cd tests/load
k6 run order-flow.js
```

## Monitoring

View dashboards in AWS Console:
- **CloudWatch Dashboard**: "MercuryOverview"
- **Metrics**: Lambda errors, duration, throttles
- **Alarms**: Error rate > 5%, Duration > 5s
- **X-Ray**: Distributed tracing enabled

## Cleanup

```bash
# Destroy all infrastructure
pnpm destroy
```

## Troubleshooting

### Lambda timeouts
- Check CloudWatch logs for errors
- Verify Kinesis stream exists and has IAM permissions
- Ensure DynamoDB tables are configured correctly

### Idempotency not working
- Check IDEMPOTENCY_TABLE env var is set
- Verify Lambda has read/write permissions on table

### Kinesis consumer not running
- Check EventSourceMapping status in API Stack
- Ensure Lambda has kinesis:GetRecords permission
- Check stream shard count is > 0

## License

Proprietary - All Rights Reserved

