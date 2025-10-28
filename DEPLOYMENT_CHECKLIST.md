# Mercury Deployment Checklist

## Pre-Deployment

### 1. AWS Credentials
- [ ] Configure AWS SSO or credentials
  ```bash
  aws configure sso
  aws sso login --profile your-profile
  ```
- [ ] Set environment variables
  ```bash
  export AWS_PROFILE=your-profile
  export AWS_REGION=us-west-2
  ```

### 2. Dependencies
- [ ] Install pnpm
  ```bash
  npm install -g pnpm
  ```
- [ ] Install all dependencies
  ```bash
  pnpm install
  ```

### 3. Environment Configuration
- [ ] Copy `.env.example` to `.env`
  ```bash
  cp .env.example .env
  ```
- [ ] Update `.env` with your AWS profile and region

## Build

### 1. Build all packages
```bash
pnpm build
```

Expected outputs:
- `libs/events/dist/` - Event types compiled
- `services/order-service/dist/` - Order service Lambda
- `services/inventory-service/dist/` - Inventory service Lambda
- `services/read-api/dist/` - Read API Lambda
- `packages/cdk/dist/` - CDK app

### 2. Verify build
```bash
# Check dist directories exist
find . -name "dist" -type d | grep -v node_modules
```

## Deployment

### 1. Bootstrap CDK (first time only)
```bash
cd packages/cdk
npx cdk bootstrap aws://ACCOUNT-ID/us-west-2
```

### 2. Deploy Infrastructure
```bash
# From root
pnpm deploy

# Or from CDK package
cd packages/cdk
pnpm deploy
```

Expected stacks:
- ✓ MercuryEventBusStack (Kinesis stream)
- ✓ MercuryDataStack (DynamoDB tables)
- ✓ MercuryApiStack (API Gateway + Lambda)
- ✓ MercuryObservabilityStack (CloudWatch dashboards)
- ✓ MercuryBudgetStack (AWS Budget)

### 3. Get API Gateway URL
```bash
aws cloudformation describe-stacks \
  --stack-name MercuryApiStack \
  --query 'Stacks[0].Outputs' \
  --output table
```

Note the `MercuryApiStack` API Gateway URL.

## Post-Deployment

### 1. Update Dashboard API URL
- [ ] Update `dashboard/src/components/OrderForm.tsx` with API Gateway URL
- [ ] Update `dashboard/src/components/OrderStatusFeed.tsx` with API Gateway URL
- [ ] Update `dashboard/src/components/InventoryTable.tsx` with API Gateway URL

### 2. Seed Inventory (Optional)
```bash
aws dynamodb put-item \
  --table-name mercury-inventory \
  --item '{"sku":{"S":"SKU-001"},"region":{"S":"us-west-2"},"quantity":{"N":"100"},"version":{"N":"1"}}'
```

### 3. Test API
```bash
# Create an order
curl -X POST https://YOUR_API_URL/orders \
  -H "Content-Type: application/json" \
  -H "X-Idempotency-Key: test-key-123" \
  -d '{
    "userId": "user-123",
    "items": [{"sku": "SKU-001", "quantity": 2, "price": 29.99}]
  }'
```

### 4. Monitor
- [ ] CloudWatch Dashboard: `MercuryOverview`
- [ ] Check Lambda logs for errors
- [ ] Verify Kinesis stream has events
- [ ] Check DynamoDB tables for data

## Verification

### 1. Check Lambda Functions
```bash
aws lambda list-functions | grep mercury
```

### 2. Check DynamoDB Tables
```bash
aws dynamodb list-tables | grep mercury
```

### 3. Check Kinesis Streams
```bash
aws kinesis list-streams | grep mercury
```

### 4. Test Idempotency
```bash
# Same request twice with same idempotency key
curl -X POST https://YOUR_API_URL/orders \
  -H "Content-Type: application/json" \
  -H "X-Idempotency-Key: same-key" \
  -d '{...}'

# Should return 200 with first response
```

## Rollback

If deployment fails:
```bash
pnpm destroy  # Deletes all stacks
```

## Troubleshooting

### CDK Bootstrap Issues
- Ensure AWS credentials are set
- Verify region is correct
- Check IAM permissions

### Lambda Build Issues
- Ensure TypeScript compiler is working
- Check Lambda code size limits (not zipped yet)
- Verify environment variables are set

### Kinesis Consumer Not Running
- Check EventSourceMapping status
- Verify IAM permissions
- Check Lambda timeout settings

## Next Steps

1. Add Route53 health checks
2. Set up CI/CD pipeline
3. Configure WAF rules
4. Add more comprehensive tests
5. Set up log aggregation

