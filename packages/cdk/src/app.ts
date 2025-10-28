import { App } from 'aws-cdk-lib';
import { EventBusStack } from './stacks/EventBusStack';
import { DataStack } from './stacks/DataStack';
import { ApiStack } from './stacks/ApiStack';
import { ObservabilityStack } from './stacks/ObservabilityStack';
import { BudgetStack } from './stacks/BudgetStack';

const app = new App();

const eventBusStack = new EventBusStack(app, 'MercuryEventBusStack', {
  env: {
    region: process.env.AWS_REGION || 'us-west-2',
  },
});

const dataStack = new DataStack(app, 'MercuryDataStack', {
  env: {
    region: process.env.AWS_REGION || 'us-west-2',
  },
});

const apiStack = new ApiStack(app, 'MercuryApiStack', {
  stream: eventBusStack.stream,
  tables: {
    orders: dataStack.ordersTable,
    inventory: dataStack.inventoryTable,
    views: dataStack.viewsTable,
    idempotency: dataStack.idempotencyTable,
  },
  env: {
    region: process.env.AWS_REGION || 'us-west-2',
  },
});

const observabilityStack = new ObservabilityStack(app, 'MercuryObservabilityStack', {
  lambdas: apiStack.lambdas,
  stream: eventBusStack.stream,
  tables: {
    orders: dataStack.ordersTable,
    inventory: dataStack.inventoryTable,
    views: dataStack.viewsTable,
  },
  env: {
    region: process.env.AWS_REGION || 'us-west-2',
  },
});

new BudgetStack(app, 'MercuryBudgetStack', {
  env: {
    region: process.env.AWS_REGION || 'us-west-2',
  },
});

app.synth();

