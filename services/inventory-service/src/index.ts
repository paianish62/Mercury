import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { KinesisClient, PutRecordCommand } from '@aws-sdk/client-kinesis';
import { KinesisStreamEvent } from 'aws-lambda';
import { EventCodec, OrderCreated, InventoryReserved, ReservationFailed } from '@mercury/events';

const docClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const kinesis = new KinesisClient({});

const INVENTORY_TABLE = process.env.INVENTORY_TABLE!;
const STREAM_NAME = process.env.KINESIS_STREAM_NAME!;

export const handler = async (event: KinesisStreamEvent) => {
  for (const record of event.Records) {
    try {
      const data = Buffer.from(record.kinesis.data, 'base64').toString('utf-8');
      const domainEvent = EventCodec.decode(data);

      if (domainEvent.type === 'OrderCreated') {
        await processOrderCreated(domainEvent as OrderCreated);
      }
    } catch (error) {
      console.error('Error processing record:', error);
      throw error;
    }
  }
};

async function processOrderCreated(event: OrderCreated) {
  const { orderId, items } = event.payload;

  try {
    const reservations = [];

    for (const item of items) {
      const result = await reserveInventory(item.sku, 'us-west-2', item.quantity);
      if (result) {
        reservations.push(result);
      }
    }

    if (reservations.length === items.length) {
      const inventoryReservedEvent: InventoryReserved = {
        type: 'InventoryReserved',
        id: crypto.randomUUID(),
        ts: Date.now(),
        payload: {
          orderId,
          reservations,
        },
      };

      await kinesis.send(
        new PutRecordCommand({
          StreamName: STREAM_NAME,
          Data: Buffer.from(EventCodec.encode(inventoryReservedEvent)),
          PartitionKey: orderId,
        })
      );
    } else {
      const reservationFailedEvent: ReservationFailed = {
        type: 'ReservationFailed',
        id: crypto.randomUUID(),
        ts: Date.now(),
        payload: {
          orderId,
          reason: 'Insufficient inventory',
        },
      };

      await kinesis.send(
        new PutRecordCommand({
          StreamName: STREAM_NAME,
          Data: Buffer.from(EventCodec.encode(reservationFailedEvent)),
          PartitionKey: orderId,
        })
      );
    }
  } catch (error) {
    console.error('Error processing inventory:', error);
    throw error;
  }
}

async function reserveInventory(sku: string, region: string, quantity: number) {
  try {
    await docClient.send(
      new UpdateCommand({
        TableName: INVENTORY_TABLE,
        Key: { sku, region },
        UpdateExpression: 'ADD quantity :neg_quantity SET version = version + :one',
        ConditionExpression: 'quantity >= :quantity',
        ExpressionAttributeValues: {
          ':neg_quantity': -quantity,
          ':quantity': quantity,
          ':one': 1,
        },
      })
    );

    return { sku, region, quantity };
  } catch (error: any) {
    if (error.name === 'ConditionalCheckFailedException') {
      return null;
    }
    throw error;
  }
}

