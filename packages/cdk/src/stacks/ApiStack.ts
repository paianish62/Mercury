import { Stack, StackProps, Duration } from 'aws-cdk-lib';
import { Runtime, Function, EventSourceMapping, Tracing, Code, StartingPosition } from 'aws-cdk-lib/aws-lambda';
import { RestApi, LambdaIntegration, Cors } from 'aws-cdk-lib/aws-apigateway';
import { Table } from 'aws-cdk-lib/aws-dynamodb';
import { Stream } from 'aws-cdk-lib/aws-kinesis';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

export interface ApiStackProps extends StackProps {
  stream: Stream;
  tables: {
    orders: Table;
    inventory: Table;
    views: Table;
    idempotency: Table;
  };
}

export class ApiStack extends Stack {
  public readonly orderServiceLambda: Function;
  public readonly inventoryServiceLambda: Function;
  public readonly readApiLambda: Function;
  public readonly lambdas: Function[];

  constructor(scope: Construct, id: string, props: ApiStackProps) {
    super(scope, id, props);

    const { stream, tables } = props;

    this.orderServiceLambda = new Function(this, 'OrderService', {
      functionName: 'mercury-order-service',
      runtime: Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: Code.fromAsset('../../services/order-service/dist'),
      timeout: Duration.seconds(30),
      memorySize: 512,
      environment: {
        ORDERS_TABLE: tables.orders.tableName,
        IDEMPOTENCY_TABLE: tables.idempotency.tableName,
        KINESIS_STREAM_NAME: stream.streamName,
        AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
      },
      tracing: Tracing.ACTIVE,
    });

    tables.orders.grantReadWriteData(this.orderServiceLambda);
    tables.idempotency.grantReadWriteData(this.orderServiceLambda);
    stream.grantWrite(this.orderServiceLambda);

    this.inventoryServiceLambda = new Function(this, 'InventoryService', {
      functionName: 'mercury-inventory-service',
      runtime: Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: Code.fromAsset('../../services/inventory-service/dist'),
      timeout: Duration.seconds(60),
      memorySize: 512,
      environment: {
        INVENTORY_TABLE: tables.inventory.tableName,
        KINESIS_STREAM_NAME: stream.streamName,
        AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
      },
      tracing: Tracing.ACTIVE,
    });

    tables.inventory.grantReadWriteData(this.inventoryServiceLambda);
    stream.grantWrite(this.inventoryServiceLambda);
    stream.grantRead(this.inventoryServiceLambda);

    new EventSourceMapping(this, 'InventoryServiceEventSource', {
      eventSourceArn: stream.streamArn,
      target: this.inventoryServiceLambda,
      batchSize: 10,
      startingPosition: StartingPosition.LATEST,
      retryAttempts: 3,
    });

    this.readApiLambda = new Function(this, 'ReadApi', {
      functionName: 'mercury-read-api',
      runtime: Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: Code.fromAsset('../../services/read-api/dist'),
      timeout: Duration.seconds(30),
      memorySize: 512,
      environment: {
        VIEWS_TABLE: tables.views.tableName,
        AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
      },
      tracing: Tracing.ACTIVE,
    });

    tables.views.grantReadData(this.readApiLambda);
    stream.grantRead(this.readApiLambda);

    new EventSourceMapping(this, 'ReadApiEventSource', {
      eventSourceArn: stream.streamArn,
      target: this.readApiLambda,
      batchSize: 5,
      startingPosition: StartingPosition.LATEST,
      retryAttempts: 3,
    });

    const api = new RestApi(this, 'MercuryApi', {
      restApiName: 'Mercury API',
      defaultCorsPreflightOptions: {
        allowOrigins: Cors.ALL_ORIGINS,
        allowMethods: Cors.ALL_METHODS,
      },
    });

    const ordersResource = api.root.addResource('orders');
    ordersResource.addMethod('POST', new LambdaIntegration(this.orderServiceLambda));

    const readApiResource = api.root.addResource('read');
    readApiResource.addMethod('GET', new LambdaIntegration(this.readApiLambda));

    const inventoryResource = readApiResource.addResource('inventory');
    inventoryResource.addMethod('GET', new LambdaIntegration(this.readApiLambda));

    this.lambdas = [this.orderServiceLambda, this.inventoryServiceLambda, this.readApiLambda];
  }
}

