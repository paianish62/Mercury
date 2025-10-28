import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { APIGatewayProxyHandler } from 'aws-lambda';
import { EventCodec } from '@mercury/events';

const docClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const VIEWS_TABLE = process.env.VIEWS_TABLE!;

export const handler: APIGatewayProxyHandler = async (event) => {
  const path = event.path || '';
  const method = event.httpMethod;

  if (method === 'GET' && path.includes('/orders/')) {
    return getOrderById(event.pathParameters?.orderId || '');
  }

  if (method === 'GET' && path.includes('/inventory')) {
    return getInventory(event.queryStringParameters || {});
  }

  return {
    statusCode: 404,
    body: JSON.stringify({ error: 'Not found' }),
  };
};

async function getOrderById(orderId: string) {
  try {
    const result = await docClient.send(
      new GetCommand({
        TableName: VIEWS_TABLE,
        Key: {
          pk: `ORDER#${orderId}`,
          sk: 'STATUS',
        },
      })
    );

    if (!result.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({ error: 'Order not found' }),
      };
    }

    return {
      statusCode: 200,
      body: JSON.stringify(result.Item),
    };
  } catch (error) {
    console.error('Error fetching order:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
}

async function getInventory(queryParams: Record<string, string | undefined>) {
  const sku = queryParams.sku;

  if (!sku) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'sku query parameter is required' }),
    };
  }

  try {
    const result = await docClient.send(
      new QueryCommand({
        TableName: VIEWS_TABLE,
        KeyConditionExpression: 'pk = :pk',
        ExpressionAttributeValues: {
          ':pk': `INVENTORY#${sku}`,
        },
      })
    );

    return {
      statusCode: 200,
      body: JSON.stringify({ items: result.Items || [] }),
    };
  } catch (error) {
    console.error('Error fetching inventory:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
}

