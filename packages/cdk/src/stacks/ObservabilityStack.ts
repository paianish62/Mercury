import { Stack, StackProps } from 'aws-cdk-lib';
import { Dashboard, MathExpression } from 'aws-cdk-lib/aws-cloudwatch';
import { Alarm, ComparisonOperator } from 'aws-cdk-lib/aws-cloudwatch';
import { SnsAction } from 'aws-cdk-lib/aws-cloudwatch-actions';
import { Topic } from 'aws-cdk-lib/aws-sns';
import { Function } from 'aws-cdk-lib/aws-lambda';
import { Table } from 'aws-cdk-lib/aws-dynamodb';
import { Stream } from 'aws-cdk-lib/aws-kinesis';
import { Construct } from 'constructs';

export interface ObservabilityStackProps extends StackProps {
  lambdas: Function[];
  stream: Stream;
  tables: {
    orders: Table;
    inventory: Table;
    views: Table;
  };
}

export class ObservabilityStack extends Stack {
  constructor(scope: Construct, id: string, props: ObservabilityStackProps) {
    super(scope, id, props);

    const { lambdas, stream, tables } = props;

    const alarmTopic = new Topic(this, 'MercuryAlarms', {
      topicName: 'mercury-alarms',
    });

    const dashboard = new Dashboard(this, 'MercuryDashboard', {
      dashboardName: 'MercuryOverview',
      periodOverride: 1,
    });

    lambdas.forEach((lambda) => {
      const errorRate = new MathExpression({
        expression: 'errors / invocations * 100',
        label: `${lambda.functionName} Error Rate (%)`,
        usingMetrics: {
          errors: lambda.metricErrors({ statistic: 'sum' }),
          invocations: lambda.metricInvocations({ statistic: 'sum' }),
        },
        period: 300,
      });

      const duration = lambda.metricDuration({ statistic: 'Average' });
      const throttles = lambda.metricThrottles();

      dashboard.addWidgets(errorRate, duration, throttles);

      new Alarm(this, `${lambda.functionName}ErrorRateAlarm`, {
        metric: errorRate,
        threshold: 5,
        evaluationPeriods: 1,
        comparisonOperator: ComparisonOperator.GREATER_THAN_THRESHOLD,
        alarmActions: [new SnsAction(alarmTopic)],
      });

      new Alarm(this, `${lambda.functionName}DurationAlarm`, {
        metric: duration,
        threshold: 5000,
        evaluationPeriods: 2,
        comparisonOperator: ComparisonOperator.GREATER_THAN_THRESHOLD,
        alarmActions: [new SnsAction(alarmTopic)],
      });
    });

    const kinesisIteratorAge = stream.metricGetRecordsIteratorAge({
      statistic: 'Maximum',
    });

    dashboard.addWidgets(kinesisIteratorAge);

    new Alarm(this, 'KinesisIteratorAgeAlarm', {
      metric: kinesisIteratorAge,
      threshold: 60000,
      evaluationPeriods: 2,
      comparisonOperator: ComparisonOperator.GREATER_THAN_THRESHOLD,
      alarmActions: [new SnsAction(alarmTopic)],
    });
  }
}

