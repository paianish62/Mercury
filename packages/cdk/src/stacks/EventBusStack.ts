import { Stack, StackProps } from 'aws-cdk-lib';
import { Stream } from 'aws-cdk-lib/aws-kinesis';
import { Role, ServicePrincipal, PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

export class EventBusStack extends Stack {
  public readonly stream: Stream;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    this.stream = new Stream(this, 'DomainEventsStream', {
      streamName: 'mercury-domain-events',
      shardCount: 3,
      retentionPeriod: 24,
    });

    const producerRole = new Role(this, 'EventProducerRole', {
      assumedBy: new ServicePrincipal('lambda.amazonaws.com'),
      description: 'Role for Lambdas to publish domain events to Kinesis',
    });

    this.stream.grantWrite(producerRole);

    const consumerRole = new Role(this, 'EventConsumerRole', {
      assumedBy: new ServicePrincipal('lambda.amazonaws.com'),
      description: 'Role for Lambdas to consume domain events from Kinesis',
    });

    consumerRole.addToPolicy(
      new PolicyStatement({
        actions: ['kinesis:DescribeStream', 'kinesis:GetShardIterator', 'kinesis:GetRecords'],
        resources: [this.stream.streamArn],
      })
    );
  }
}

