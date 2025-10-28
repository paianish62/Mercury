import { Stack, StackProps } from 'aws-cdk-lib';
import { CfnBudget } from 'aws-cdk-lib/aws-budgets';
import { Construct } from 'constructs';

export class BudgetStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    new CfnBudget(this, 'MercuryMonthlyBudget', {
      budget: {
        budgetName: 'Mercury-Monthly',
        budgetLimit: {
          amount: '200',
          unit: 'USD',
        },
        timeUnit: 'MONTHLY',
        budgetType: 'COST',
      },
      notificationsWithSubscribers: [
        {
          notification: {
            notificationType: 'ACTUAL',
            comparisonOperator: 'GREATER_THAN',
            threshold: 80,
          },
          subscribers: [
            {
              subscriptionType: 'EMAIL',
              address: 'admin@example.com', // TODO: Replace with actual email
            },
          ],
        },
      ],
    });
  }
}

