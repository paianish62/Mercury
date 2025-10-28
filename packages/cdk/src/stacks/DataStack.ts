import { Stack, StackProps } from 'aws-cdk-lib';
import { Table, BillingMode, AttributeType, StreamViewType, GlobalSecondaryIndex } from 'aws-cdk-lib/aws-dynamodb';
import { Construct } from 'constructs';

export interface DataStackProps extends StackProps {
  stream?: any;
}

export class DataStack extends Stack {
  public readonly ordersTable: Table;
  public readonly inventoryTable: Table;
  public readonly viewsTable: Table;
  public readonly idempotencyTable: Table;

  constructor(scope: Construct, id: string, props?: DataStackProps) {
    super(scope, id, props);

    this.ordersTable = new Table(this, 'OrdersTable', {
      tableName: 'mercury-orders',
      partitionKey: { name: 'orderId', type: AttributeType.STRING },
      sortKey: { name: 'version', type: AttributeType.NUMBER },
      billingMode: BillingMode.PAY_PER_REQUEST,
      stream: StreamViewType.NEW_AND_OLD_IMAGES,
      timeToLiveAttribute: 'ttl',
      removalPolicy: props?.removalPolicy || undefined,
    });

    this.inventoryTable = new Table(this, 'InventoryTable', {
      tableName: 'mercury-inventory',
      partitionKey: { name: 'sku', type: AttributeType.STRING },
      sortKey: { name: 'region', type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      removalPolicy: props?.removalPolicy || undefined,
    });

    this.viewsTable = new Table(this, 'ViewsTable', {
      tableName: 'mercury-views',
      partitionKey: { name: 'pk', type: AttributeType.STRING },
      sortKey: { name: 'sk', type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      removalPolicy: props?.removalPolicy || undefined,
    });

    this.viewsTable.addGlobalSecondaryIndex({
      indexName: 'OrderStatusIndex',
      partitionKey: { name: 'sk', type: AttributeType.STRING },
      sortKey: { name: 'orderId', type: AttributeType.STRING },
    });

    this.idempotencyTable = new Table(this, 'IdempotencyTable', {
      tableName: 'mercury-idempotency',
      partitionKey: { name: 'key', type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: 'expiresAt',
      removalPolicy: props?.removalPolicy || undefined,
    });
  }
}

