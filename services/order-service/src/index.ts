import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { KinesisClient, PutRecordCommand } from '@aws-sdk/client-kinesis';
import { APIGatewayProxyHandler } from 'aws-lambda';
import { v4 as uuidv4 } from 'uuid';
import { EventCodec, OrderCreated } from '@mercury/events';

const docClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const kinesis = new KinesisClient({});

const ORDERS_TABLE = process.env.ORDERS_TABLE!;
const IDEMPOTENCY_TABLE = process.env.IDEMPOTENCY_TABLE!;
const STREAM_NAME = process.env.KINESIS_STREAM_NAME!;

interface CreateOrderRequest {
  userId: string;
  items: Array<{ sku: string; quantity: number; price: number }>;
}

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    const idempotencyKey = event.headers['x-idempotency-key'] || event.headers['X-Idempotency-Key'];
    
    if (!idempotencyKey) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'X-Idempotency-Key header is required' }),
      };
    }

    const idempotencyCheck = await docClient.send(
      new GetCommand({
        TableName: IDEMPOTENCY_TABLE,
        Key: { key: idempotencyKey },
      })
    );

    if (idempotencyCheck.Item) {
      return {
        statusCode: 200,
        body: JSON.stringify(idempotencyCheck.Item.responseBody),
      };
    }

    const body: CreateOrderRequest = JSON.parse(event.body || '{}');
    const orderId = uuidv4();
    const timestamp = Date.now();

    const totalAmount = body.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const orderCreatedEvent: OrderCreated = {
      type: 'OrderCreated',
      id: uuidv4(),
      ts: timestamp,
      payload: {
        orderId,
        userId: body.userId,
        items: body.items,
        totalAmount,
      },
    };

    await kinesis.send(
      new PutRecordCommand({
        StreamName: STREAM_NAME,
        Data: Buffer.from(EventCodec.encode(orderCreatedEvent)),
        PartitionKey: orderId,
      })
    );

  const order = {
    orderId,
    version: 1,
    userId: body.userId,
    items: body.items,
    totalAmount,
    status: 'CREATED',
    createdAt: timestamp,
    ttl: Math.floor(timestamp / 1000) + 86400 * 90,
  };

  await docClient.send(
    new PutCommand({
      TableName: ORDERS_TABLE,
      Item: order,
    })
  );

    const responseBody = { orderId, ...order };

    await docClient.send(
      new PutCommand({
        TableName: IDEMPOTENCY_TABLE,
        Item: {
          key: idempotencyKey,
          orderId,
          responseBody,
          expiresAt: Math.floor(timestamp / 1000) + 3600,
        },
      })
    );

    return {
      statusCode: 201,
      body: JSON.stringify(responseBody),
    };
  } catch (error) {
    console.error('Error creating order:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
};

