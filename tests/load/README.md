# Load Testing with k6

## Installation

```bash
# Install k6 (macOS)
brew install k6

# Or download from https://k6.io/download/
```

## Running Tests

```bash
# Run basic load test
k6 run order-flow.js

# Run with custom API URL
API_URL=https://your-api.execute-api.us-west-2.amazonaws.com/prod k6 run order-flow.js

# Increase load
k6 run --vus 100 --duration 5m order-flow.js

# Dry run (1 user, 1 iteration)
k6 run --dry-run order-flow.js
```

## Test Scenarios

- **order-flow.js**: Simulates order creation flow with idempotency
- Tests: ~50 concurrent users over 2 minutes
- Validates: Response time < 500ms, Error rate < 5%

## Metrics

Results saved to `load-test-results.json` after run.

